// Shekh Pro – background service worker (Manifest V3)
const DEFAULT_SETTINGS = {
  bubbleEnabled: true,
  bubblePosition: "bottom-right",
  theme: "dark",
  sound: true,
  autoOpen: false,
};
const LOVABLE_RE = /^https:\/\/lovable\.dev\//;
importScripts("workflow.js");
const W = globalThis.ShekhWorkflow;
// Primary / Secondary server with automatic failover. Both hosts serve the same Shekh Pro backend.
async function apiFetch(path, init) {
  const { server = "primary" } = await chrome.storage.local.get("server");
  let lastError;
  for (const name of W.serverOrder(server)) {
    try {
      const response = await fetch(W.servers[name] + path, init);
      if (W.shouldFailover(response.status)) { lastError = new Error(`Server ${name} unavailable (${response.status}).`); continue; }
      await chrome.storage.local.set({ activeServer: name, serverCheckedAt: Date.now() });
      return response;
    } catch (e) {
      if (e && e.name === "AbortError") throw e;
      lastError = e;
    }
  }
  await chrome.storage.local.set({ activeServer: "offline", serverCheckedAt: Date.now() });
  throw lastError || new Error("Both Shekh Pro servers are unavailable.");
}
const activeJobs = new Map();
async function aiRequest(msg) {
  const { deviceToken } = await chrome.storage.local.get("deviceToken");
  if (!deviceToken) throw new Error("Activate a license first.");
  const payload = { action: msg.action, deviceToken };
  if (msg.jobId) payload.jobId = msg.jobId;
  if (msg.action === "run") { payload.prompt = msg.prompt; payload.task = msg.task; }
  if (msg.action === "cancel") activeJobs.get(msg.jobId)?.abort();
  const abort = new AbortController();
  if (msg.action === "run") activeJobs.set(msg.jobId, abort);
  const key = "ai-job:" + msg.jobId;
  let job = { id: msg.jobId, prompt: msg.prompt, status: "pending", charged: 0, response: "" };
  try {
    if (msg.action === "run") await chrome.storage.local.set({ [key]: job });
    const response = await apiFetch("/api/public/extension-ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: abort.signal });
    if (!response.ok) { const body = await response.json().catch(() => ({})); throw new Error(body.error || `Internal AI unavailable (${response.status}).`); }
    if (!response.headers.get("content-type")?.includes("application/x-ndjson")) {
      const body = await response.json();
      if (body.job && msg.jobId) await chrome.storage.local.set({ [key]: body.job });
      return body;
    }
    if (!response.body) throw new Error("Empty AI response.");
    const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = "";
    while (true) {
      const part = await reader.read(); buffer += decoder.decode(part.value || new Uint8Array(), { stream: !part.done });
      const lines = buffer.split("\n"); buffer = lines.pop() || "";
      for (const line of lines) {
        if (!line.trim()) continue;
        const event = JSON.parse(line);
        if (event.error) throw new Error(event.error);
        if (event.job) job = event.job;
        else { if (event.delta) job.response += event.delta; if (event.status) job.status = event.status; }
        await chrome.storage.local.set({ [key]: job });
      }
      if (part.done) break;
    }
    return { job };
  } catch (error) {
    if (msg.action === "run") await chrome.storage.local.set({ [key]: { ...job, status: "unknown", error: "Connection interrupted. Recover job history before retrying." } });
    throw error;
  } finally { if (msg.action === "run") activeJobs.delete(msg.jobId); }
}

async function historySummary(msg) {
  const { deviceToken } = await chrome.storage.local.get("deviceToken");
  if (!deviceToken) throw new Error("Activate a license first.");
  const response = await apiFetch("/api/public/extension-ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "summary", deviceToken, requestId: msg.requestId, prompt: msg.prompt, response: msg.response || "" }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `AI summary unavailable (${response.status}).`);
  return body;
}

// Non-identifying device label for the user's own device list.
function deviceInfo() {
  const ua = navigator.userAgentData;
  const brands = (ua && ua.brands || []).map(b => b.brand).filter(b => !/not.?a.?brand|chromium/i.test(b));
  const browser = brands.find(b => b !== "Google Chrome") || brands[0] || "Chromium browser";
  const platform = (ua && ua.platform) || "Unknown OS";
  return { name: browser + " on " + platform, browser, platform };
}

async function licenseRequest(msg) {
  let { deviceToken } = await chrome.storage.local.get("deviceToken");
  if (!deviceToken) {
    deviceToken = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, "0")).join("");
    await chrome.storage.local.set({ deviceToken });
  }
  const payload = { action: msg.action, deviceToken };
  if (msg.action === "activate") payload.code = msg.code;
  if (msg.action === "activate" || msg.action === "status") payload.device = deviceInfo();
  if (msg.action === "prepare") { payload.requestId = msg.requestId; payload.text = msg.text; }
  const response = await apiFetch("/api/public/license", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  if (!response.headers.get("content-type")?.includes("application/json")) throw new Error("License service is not publicly available yet. The owner needs to publish Shekh Pro.");
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "License request failed.");
  return body;
}

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  const { settings } = await chrome.storage.local.get("settings");
  await chrome.storage.local.set({ settings: { ...DEFAULT_SETTINGS, ...(settings || {}) } });
  if (reason === "install") {
    chrome.tabs.create({ url: "https://lovable.dev/" });
  }
});

function setBadge(tabId, ok) {
  chrome.action.setBadgeText({ tabId, text: ok ? "ON" : "" }).catch(() => {});
  chrome.action.setBadgeBackgroundColor({ tabId, color: "#087BFF" }).catch(() => {});
}

async function sendToTab(tabId, msg) {
  try {
    return await chrome.tabs.sendMessage(tabId, msg);
  } catch (e) {
    return { ok: false, error: "no-content-script", detail: String(e && e.message || e) };
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  // Only accept messages from this extension's own pages / content scripts.
  if (sender.id !== chrome.runtime.id) return false;
  (async () => {
    switch (msg && msg.type) {
      case "ai": {
        try { sendResponse(await aiRequest(msg)); }
        catch (e) { sendResponse({ error: e.message || "AI connection unavailable." }); }
        break;
      }
      case "summary": {
        try { sendResponse(await historySummary(msg)); }
        catch (e) { sendResponse({ error: e.message || "AI summary unavailable." }); }
        break;
      }
      case "license": {
        try { sendResponse(await licenseRequest(msg)); }
        catch (e) { sendResponse({ error: e.message || "License service unavailable." }); }
        break;
      }
      case "server": {
        if (msg.set === "primary" || msg.set === "secondary") await chrome.storage.local.set({ server: msg.set });
        const { server = "primary", activeServer = null } = await chrome.storage.local.get(["server", "activeServer"]);
        sendResponse({ ok: true, server, activeServer });
        break;
      }
      case "getSettings": {
        const { settings } = await chrome.storage.local.get("settings");
        sendResponse({ ok: true, settings: { ...DEFAULT_SETTINGS, ...(settings || {}) } });
        break;
      }
      case "contentReady": {
        if (sender.tab) setBadge(sender.tab.id, true);
        sendResponse({ ok: true });
        break;
      }
      case "tabStatus": {
        // Called by the popup for the tab it is looking at.
        const tab = msg.tabId ? await chrome.tabs.get(msg.tabId).catch(() => null) : null;
        if (!tab || !tab.url || !LOVABLE_RE.test(tab.url)) {
          sendResponse({ ok: true, onLovable: false });
          break;
        }
        const status = await sendToTab(tab.id, { type: "status" });
        sendResponse({ ok: true, onLovable: true, status });
        break;
      }
      case "openPanel": {
        const res = await sendToTab(msg.tabId, { type: "openPanel", mode: msg.mode });
        sendResponse(res);
        break;
      }
      default:
        sendResponse({ ok: false, error: "unknown-message" });
    }
  })();
  return true; // async response
});

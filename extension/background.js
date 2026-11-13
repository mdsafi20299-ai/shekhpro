// Shekh Pro – background service worker (Manifest V3)
const DEFAULT_SETTINGS = {
  bubbleEnabled: true,
  bubblePosition: "bottom-right",
  theme: "light",
  sound: true,
  autoOpen: false,
};
const LOVABLE_RE = /^https:\/\/lovable\.dev\//;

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
        const res = await sendToTab(msg.tabId, { type: "openPanel" });
        sendResponse(res);
        break;
      }
      default:
        sendResponse({ ok: false, error: "unknown-message" });
    }
  })();
  return true; // async response
});

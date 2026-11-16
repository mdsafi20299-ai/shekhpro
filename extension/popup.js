const SITE = "https://shekhpro.lovable.app";
const DEFAULTS = { bubbleEnabled: true, bubblePosition: "bottom-right", theme: "dark", sound: true, autoOpen: false };
const $ = (id) => document.getElementById(id);
let activeTab = null;
let onLovableReady = false;
const VERSION = chrome.runtime.getManifest().version;
$("version").textContent = VERSION;

function setPill(el, text, kind) {
  el.textContent = text;
  el.className = "pp-pill" + (kind ? " " + kind : "");
}
const fmtDate = (s) => s ? new Date(s).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";

async function loadDashboard() {
  const conn = $("conn");
  const res = await chrome.runtime.sendMessage({ type: "license", action: "status" });
  if (!res || res.error) {
    conn.textContent = "Offline"; conn.dataset.kind = "bad";
    $("d-ai").textContent = "Unavailable";
    $("d-license").textContent = res && res.error ? "Unknown" : "—";
    return;
  }
  conn.textContent = "Connected"; conn.dataset.kind = "ok";
  $("d-ai").textContent = res.active ? (res.unlimited || res.credits >= 2 ? "Ready" : "Needs credits") : "Activate key";
  $("d-license").textContent = res.active ? "Active" : "Not activated";
  $("d-credits").textContent = res.active ? String(res.credits) : "—";
  $("d-used").textContent = res.active ? String(res.usedCredits ?? 0) : "—";
  $("d-expiry").textContent = res.active ? (res.unlimited ? "Unlimited" : res.expiresAt ? fmtDate(res.expiresAt) : "No expiry") : "—";
  $("d-device").textContent = res.active && res.device ? (res.device.name || "This device") : "—";
  if (res.latestVersion && globalThis.ShekhWorkflow.newerVersion(res.latestVersion, VERSION)) {
    $("update").hidden = false;
    $("latest").textContent = res.latestVersion;
    $("notes").textContent = res.releaseNotes || "A newer Shekh Pro version is available.";
  }
}
$("get-update").addEventListener("click", () => { chrome.tabs.create({ url: SITE + "/extension" }); window.close(); });
$("open-profile").addEventListener("click", () => { chrome.tabs.create({ url: SITE + "/profile" }); window.close(); });
$("open-settings").addEventListener("click", () => { const d = $("settings"); d.open = !d.open; if (d.open) d.scrollIntoView({ behavior: "smooth" }); });
document.querySelectorAll(".pp-features button").forEach((btn) => btn.addEventListener("click", async () => {
  if (!onLovableReady) { setPill($("lov-status"), "Open Lovable first", "warn"); return; }
  const res = await chrome.runtime.sendMessage({ type: "openPanel", tabId: activeTab.id, mode: { mode: btn.dataset.mode, kind: btn.dataset.kind, voice: !!btn.dataset.voice, txt: !!btn.dataset.txt } });
  if (res && res.ok) window.close(); else setPill($("lov-status"), "Reload needed", "warn");
}));

async function refreshStatus() {
  [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const res = await chrome.runtime.sendMessage({ type: "tabStatus", tabId: activeTab && activeTab.id });
  const pill = $("lov-status");
  const detail = $("lov-detail");
  $("open-assistant").disabled = true;
  if (!res || !res.onLovable) {
    setPill(pill, "Not open", "");
    detail.textContent = "Open lovable.dev in this tab to use Shekh Pro.";
    return;
  }
  const s = res.status;
  if (!s || !s.ok) {
    setPill(pill, "Reload needed", "warn");
    detail.textContent = "Lovable was opened before Shekh Pro was installed. Reload the Lovable tab.";
    return;
  }
  $("open-assistant").disabled = false;
  onLovableReady = true;
  if (s.manualOnly) {
    setPill(pill, "Shekh Pro AI ready", "ok");
    detail.textContent = "Prompts go only to Shekh Pro AI. The extension never uses Lovable's Ask Bar or Send.";
  } else if (s.chatInputFound) {
    setPill(pill, "Connected to Lovable", "ok");
    detail.textContent = s.projectId ? "Project " + s.projectId : "Lovable home – messages start a new project.";
  } else if (s.loggedOut) {
    setPill(pill, "Not signed in", "warn");
    detail.textContent = "Sign in to Lovable to send messages.";
  } else {
    setPill(pill, "Chat not found", "warn");
    detail.textContent = s.projectId ? "The editor is still loading, or Lovable changed its layout." : "Open a project or the Lovable home page.";
  }
}

$("open-lovable").addEventListener("click", () => {
  if (activeTab && activeTab.url && activeTab.url.startsWith("https://lovable.dev/")) chrome.tabs.update(activeTab.id, { active: true });
  else chrome.tabs.create({ url: "https://lovable.dev/" });
  window.close();
});
$("open-assistant").addEventListener("click", async () => {
  const res = await chrome.runtime.sendMessage({ type: "openPanel", tabId: activeTab.id });
  if (res && res.ok) window.close();
  else setPill($("lov-status"), "Reload needed", "warn");
});

async function loadSettings() {
  const { settings } = await chrome.storage.local.get("settings");
  const s = { ...DEFAULTS, ...(settings || {}) };
  $("s-bubble").checked = s.bubbleEnabled;
  $("s-pos").value = s.bubblePosition;
  $("s-theme").value = s.theme;
  $("s-sound").checked = s.sound;
  $("s-auto").checked = s.autoOpen;
}
let savedTimer;
async function saveSettings() {
  const settings = {
    bubbleEnabled: $("s-bubble").checked,
    bubblePosition: $("s-pos").value,
    theme: $("s-theme").value,
    sound: $("s-sound").checked,
    autoOpen: $("s-auto").checked,
  };
  await chrome.storage.local.set({ settings });
  $("saved").hidden = false;
  clearTimeout(savedTimer);
  savedTimer = setTimeout(() => ($("saved").hidden = true), 1200);
}
["s-bubble", "s-pos", "s-theme", "s-sound", "s-auto"].forEach((id) => $(id).addEventListener("change", saveSettings));

$("clear").addEventListener("click", async () => {
  if (!confirm("Clear all Shekh Pro chat history on this computer?")) return;
  const all = await chrome.storage.local.get(null);
  const keys = Object.keys(all).filter((k) => k.startsWith("history:"));
  await chrome.storage.local.remove(keys);
  $("clear").textContent = "History cleared";
  setTimeout(() => ($("clear").textContent = "Clear chat history"), 1500);
});

async function showServer(set) {
  const r = await chrome.runtime.sendMessage(set ? { type: "server", set } : { type: "server" });
  if (!r || !r.ok) return;
  document.querySelectorAll("[data-server]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.server === r.server)));
  const a = r.activeServer;
  $("server-active").textContent = a === "offline" ? "Both offline" : a ? "Using " + (a === "primary" ? "Primary" : "Secondary") + (a !== r.server ? " (auto-switched)" : "") : "Not checked yet";
  $("server-active").dataset.kind = a === "offline" ? "bad" : a && a !== r.server ? "warn" : a ? "ok" : "";
}
document.querySelectorAll("[data-server]").forEach((b) => b.addEventListener("click", async () => {
  await showServer(b.dataset.server);
  await loadDashboard().catch(() => { $("conn").textContent = "Offline"; });
  showServer();
}));

loadSettings();
refreshStatus();
showServer();
loadDashboard().catch(() => { $("conn").textContent = "Offline"; }).finally(() => showServer());

const DEFAULTS = { bubbleEnabled: true, bubblePosition: "bottom-right", theme: "dark", sound: true, autoOpen: false };
const $ = (id) => document.getElementById(id);
let activeTab = null;

$("version").textContent = chrome.runtime.getManifest().version;

function setPill(el, text, kind) {
  el.textContent = text;
  el.className = "pp-pill" + (kind ? " " + kind : "");
}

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
  if (s.manualOnly) {
    setPill(pill, "Manual send ready", "ok");
    detail.textContent = "Open the assistant, activate a license, then prepare and copy your prompt.";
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

loadSettings();
refreshStatus();

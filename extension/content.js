/* Shekh Pro – Prompt.txt is auto-sent once; completion tracking stays in this content script. */
(() => {
  if (window.__shekhProLoaded) return;
  window.__shekhProLoaded = true;

  // ---------------------------------------------------------------- constants
  const VERSION = chrome.runtime.getManifest().version;
  const DEFAULTS = { bubbleEnabled: true, bubblePosition: "bottom-right", theme: "dark", sound: true, autoOpen: false };
  const TEXT_EXT = ["txt", "md", "json", "css", "scss", "js", "jsx", "ts", "tsx", "html", "htm", "xml", "csv", "yml", "yaml", "svg", "sql", "py", "env.example"];
  const BINARY_EXT = ["png", "jpg", "jpeg", "webp", "gif", "pdf"];
  const MAX_TEXT_BYTES = 512 * 1024; // 512 KB per text file
  const MAX_BINARY_BYTES = 10 * 1024 * 1024; // 10 MB per image / PDF
  const MAX_FILES = 10;
  const MAX_HISTORY = 60;

  let settings = { ...DEFAULTS };
  let attachments = []; // {id, file, kind:'text'|'binary', name, size, progress, text?}
  let sending = false;
  let currentKey = pageKey();
  let history = [];

  // ---------------------------------------------------------------- helpers
  const $ = (sel, root) => (root || shadow).querySelector(sel);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const norm = (s) => (s || "").replace(/\s+/g, " ").trim();
  const uid = () => Math.random().toString(36).slice(2, 10);

  function projectId() {
    const m = location.pathname.match(/^\/projects\/([^/?#]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  }
  function pageKey() {
    return projectId() ? "project:" + projectId() : "home";
  }
  function isOurs(el) {
    return el === host || (host && host.contains(el));
  }
  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 14) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== "hidden" && cs.display !== "none" && Number(cs.opacity) > 0.05;
  }
  function formatSize(b) {
    if (b < 1024) return b + " B";
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + " KB";
    return (b / 1024 / 1024).toFixed(1) + " MB";
  }
  function extOf(name) {
    const n = name.toLowerCase();
    if (n.endsWith(".env.example")) return "env.example";
    const i = n.lastIndexOf(".");
    return i >= 0 ? n.slice(i + 1) : "";
  }

  let license = { active: false };
  let mode = "code"; // task preset: code, bugfix, or prompt
  let lovableMode = "build"; // actual Lovable editor mode: build, plan, or chat
  let prepared = null;
  let engine = "lovable";
  // Out of credits → open the Buy Plan page.
  function maybeBuyPlan(msg) {
    if (/credit|recharge|balance/i.test(msg || "")) { try { window.open("https://shekhpromt.lovable.app/plan", "_blank"); } catch (_) {} }
  }
  async function licenseCall(action, extra = {}) {
    const result = await chrome.runtime.sendMessage({ type: "license", action, ...extra });
    if (!result || result.error) throw new Error(result?.error || "License service unavailable.");
    license = result;
    updateLicense();
    return result;
  }
  function updateLicense() {
    $(".sp-activation").hidden = !!license.active;
    $(".sp-workspace").hidden = !license.active;
    $(".sp-credit").textContent = license.active
      ? (license.unlimited ? "Credits: UNLIMITED" : `Credits: ${license.credits} / ${license.initialCredits}`)
      : "License activation";
    if (typeof applyEngineText === "function") applyEngineText();
  }
  // ---------------------------------------------------------------- UI
  const host = document.createElement("div");
  host.id = "shekh-pro-root";
  host.style.cssText = "all: initial; position: fixed; z-index: 2147483646; inset: auto;";
  const shadow = host.attachShadow({ mode: "open" });
  const logoUrl = chrome.runtime.getURL("assets/logo.png");

  shadow.innerHTML = `
    <link rel="stylesheet" href="${chrome.runtime.getURL("styles.css")}">
    <div class="sp" data-theme="dark" data-pos="bottom-right">
      <button class="sp-bubble" type="button" aria-label="Open Shekh Pro assistant" title="Shekh Pro">
        <span class="sp-ring"></span>
        <img alt="Shekh Pro" src="${logoUrl}">
      </button>
      <div class="sp-note" role="status" hidden></div>
      <section class="sp-panel" role="dialog" aria-label="Shekh Pro assistant" hidden>
        <header class="sp-head">
          <img class="sp-head-logo" alt="" src="${logoUrl}">
          <div class="sp-head-text">
            <strong>Shekh <em>Pro</em> <i class="sp-verified" aria-hidden="true">✓</i></strong>
            <span class="sp-sub">Prompt.txt → Lovable</span><span class="sp-credit">License activation</span><span class="sp-target" hidden></span>
          </div>
          <button class="sp-icon sp-hist-toggle" type="button" aria-label="History" title="History" aria-pressed="false">🕘</button><button class="sp-lang" type="button" aria-label="Language">বাং</button><div class="sp-theme" role="group" aria-label="Theme"><button class="sp-light" type="button" aria-label="Light mode">☀ Light</button><button class="sp-dark" type="button" aria-label="Dark mode">☾ Dark</button></div>
          <button class="sp-icon sp-min" type="button" aria-label="Minimize" title="Minimize">
            <svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>
          </button>
          <button class="sp-icon sp-close" type="button" aria-label="Close" title="Close">
            <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
        </header>
        <div class="sp-body">
          <form class="sp-activation"><img src="${logoUrl}" alt="Shekh Pro"><h2>Activate Shekh Pro</h2><input class="sp-license-input" aria-label="License key" placeholder="Enter license key" required maxlength="100"><button class="sp-activate" type="submit">Active</button><p class="sp-act-msg" role="alert"></p><p>Key required · 2 Shekh Pro credits after Lovable finishes</p></form>
          <div class="sp-workspace" hidden>
          <div class="sp-history-view" hidden></div><div class="sp-credit-safe" role="status">Shekh Pro → Lovable · 2 Shekh Pro credits after the work is done</div><div class="sp-job-status" role="status">Ready</div><div class="sp-messages" aria-live="polite"></div>
          <div class="sp-toast" role="alert" hidden></div>
          <div class="sp-engine-fields" hidden>
            <div class="sp-kind" role="group" aria-label="Prompt engine action"><button type="button" data-kind="improve" aria-pressed="true">Improve</button><button type="button" data-kind="generate" aria-pressed="false">Generate</button></div>
            <div class="sp-field-grid">
              <input data-field="projectType" maxlength="80" placeholder="Project type (e.g. SaaS, shop)" aria-label="Project type">
              <input data-field="platform" maxlength="80" placeholder="Platform (e.g. Lovable, web)" aria-label="Development platform">
              <input data-field="language" maxlength="80" placeholder="Language (e.g. TypeScript)" aria-label="Programming language">
              <input data-field="output" maxlength="120" placeholder="Desired output" aria-label="Desired output">
            </div>
            <textarea data-field="context" rows="2" maxlength="4000" placeholder="Project context (optional)" aria-label="Project context"></textarea>
          </div>
          <div class="sp-attachments"></div>
          <form class="sp-composer">
            <div class="sp-ask"><span class="sp-spark" aria-hidden="true">✦</span><textarea class="sp-input" rows="2" placeholder="Ask anything..." aria-label="Message"></textarea></div>
            <input class="sp-file" type="file" multiple hidden
              accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.md,.json,.css,.scss,.js,.jsx,.ts,.tsx,.html,.htm,.xml,.csv,.yml,.yaml,.svg,.sql,.py">
            <div class="sp-row">
              <button class="sp-attach" type="button" aria-label="Attach files"><svg viewBox="0 0 24 24"><path d="M21 11l-8.5 8.5a5 5 0 01-7-7L14 4a3.5 3.5 0 015 5l-8.5 8.5a2 2 0 01-3-3L15 7"/></svg>Attach File</button>
              <button class="sp-voice" type="button" aria-label="Voice input" title="Voice input">🎙</button><button class="sp-prepare" type="button" hidden>Prompt.txt</button><button class="sp-stop" type="button" hidden>■ Stop</button><button class="sp-recover" type="button" title="Recover jobs">↻</button><button class="sp-send" type="submit" aria-label="Send Prompt.txt to Lovable">
                <svg class="sp-send-icon" viewBox="0 0 24 24"><path d="M13 2H5v20h7M13 2v6h6v4M8 13h5M8 17h3M15 19h7M19 16l3 3-3 3"/></svg><span class="sp-send-label">Prompt.txt</span>
                <span class="sp-spinner" aria-hidden="true"></span>
              </button>
            </div>
          </form>
          <div class="sp-modes" role="group" aria-label="Lovable editor mode"><button type="button" data-lovable-mode="build" aria-pressed="true">◈ Build</button><button type="button" data-lovable-mode="plan" aria-pressed="false">▦ Plan</button><button type="button" data-lovable-mode="chat" aria-pressed="false">☰ Chat</button></div><div class="sp-modes sp-task-modes" role="group" aria-label="Prompt task"><button type="button" data-mode="code" aria-pressed="true">⌘ Code</button><button type="button" data-mode="bugfix" aria-pressed="false">🐞 Bug Fix</button><button type="button" data-mode="prompt" aria-pressed="false">✎ Prompt</button></div>
          <div class="sp-foot">
            <span class="sp-foot-note">Shekh Pro · Prompt.txt → sent to Lovable</span>
            <button type="button" class="sp-link sp-manual">Copy prompt</button>
            <button type="button" class="sp-link sp-txt">Download TXT</button>
            <button type="button" class="sp-link sp-capture" hidden>Capture errors</button>
          </div>
          </div>
        </div>
      </section>
    </div>`;

  const root = $(".sp");
  const bubble = $(".sp-bubble");
  const panel = $(".sp-panel");
  const messagesEl = $(".sp-messages");
  const toastEl = $(".sp-toast");
  const attachEl = $(".sp-attachments");
  const form = $(".sp-composer");
  const textarea = $(".sp-input");
  const fileInput = $(".sp-file");
  const sendBtn = $(".sp-send");

  function mount() {
    // v2.11: no floating bubble on Lovable — inline.js adds the Ask Bar Prompt.txt button instead.
    return;
  }

  function applySettings() {
    root.dataset.theme = settings.theme === "dark" ? "dark" : "light";
    root.dataset.pos = settings.bubblePosition === "bottom-left" ? "bottom-left" : "bottom-right";
    bubble.hidden = true;
    if (!settings.bubbleEnabled && panel.hidden) host.style.display = "none";
    else host.style.display = "";
  }

  function updateTarget() {
    $(".sp-target").textContent = "Lovable";
    $(".sp-target").title = "Prompt.txt is sent straight to Lovable.";
  }

  function openPanel() {
    host.style.display = "";
    panel.hidden = false;
    panel.classList.remove("is-min");
    bubble.classList.add("is-hidden");
    updateTarget();
    licenseCall("status").catch(e => showToast(e.message));
    renderHistory();

    setTimeout(() => (license.active ? textarea : $(".sp-license-input")).focus(), 50);
  }
  function closePanel() {
    panel.hidden = true;
    bubble.classList.remove("is-hidden");
    applySettings();
  }

  function showToast(text, kind = "error") {
    toastEl.textContent = text;
    toastEl.dataset.kind = kind;
    toastEl.hidden = false;
    clearTimeout(showToast.t);
    showToast.t = setTimeout(() => (toastEl.hidden = true), kind === "error" ? 9000 : 4000);
  }

  function showNote(text, kind = "info") {
    const el = $(".sp-note");
    el.textContent = text; el.dataset.kind = kind; el.hidden = false;
    clearTimeout(showNote.t);
    showNote.t = setTimeout(() => (el.hidden = true), kind === "error" ? 8000 : 5000);
  }

  function addMessage(msg) {
    const shouldSummarize = msg.role === "user" && !msg.summary && !msg.summaryStatus;
    if (shouldSummarize) { msg.summaryStatus = "pending"; msg.summaryRequestedAt = Date.now(); }
    history.push(msg);
    if (history.length > MAX_HISTORY) history = history.slice(-MAX_HISTORY);
    const saved = saveHistory();
    renderHistory();
    if (shouldSummarize && msg.jobId && msg.requestId) void saved.then(() => requestHistorySummary(msg.jobId, currentKey));
  }

  function renderHistory() {
    messagesEl.textContent = "";
    if (!history.length) {
      const empty = document.createElement("div");
      empty.className = "sp-empty";
      const img = document.createElement("img");
      img.src = logoUrl;
      img.alt = "";
      const p = document.createElement("p");
      p.textContent = projectId()
        ? "Build something great."
        : "Your next idea starts here.";
      empty.append(img, p);
      messagesEl.append(empty);
      return;
    }
    for (const m of history) {
      const row = document.createElement("div");
      row.className = "sp-msg sp-msg-" + m.role;
      const bubbleEl = document.createElement("div");
      bubbleEl.className = "sp-msg-bubble";
      bubbleEl.textContent = m.text; // textContent: user content is never parsed as HTML
      row.append(bubbleEl);
      if (m.role === "assistant" && m.text) row.append(codeActions(m.text));
      if (m.files && m.files.length) {
        const f = document.createElement("div");
        f.className = "sp-msg-files";
        f.textContent = "📎 " + m.files.join(", ");
        row.append(f);
      }
      if (m.status) {
        const s = document.createElement("div");
        s.className = "sp-msg-status sp-" + m.status;
        s.textContent = m.status === "completed" ? (lang === "bn" ? "সম্পন্ন" : "Completed") : m.status === "failed" ? "✕ " + (m.error || "Failed · 0 credits") : m.status;
        row.append(s);
      }
      messagesEl.append(row);
    }
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function saveFile(name, text) {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const a = document.createElement("a"); a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  async function copyText(text, label) {
    try { await navigator.clipboard.writeText(text); showToast((lang === "bn" ? "কপি হয়েছে: " : "Copied: ") + label, "success"); }
    catch { showToast("Clipboard unavailable. Select the text and copy."); }
  }
  // One-click Copy / Download per code block in an AI answer.
  function codeActions(text) {
    const wrap = document.createElement("div"); wrap.className = "sp-code-actions";
    const btn = (label, fn) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.addEventListener("click", fn); return b; };
    const blocks = workflow.codeBlocks(text);
    for (const block of blocks) {
      const item = document.createElement("div"); item.className = "sp-code-item";
      const name = document.createElement("span"); name.textContent = block.path || block.filename; name.title = block.path || block.filename;
      item.append(name, btn(lang === "bn" ? "কপি" : "Copy", () => copyText(block.code, block.filename)), btn("⬇", () => saveFile(block.filename, block.code)));
      wrap.append(item);
    }
    const all = document.createElement("div"); all.className = "sp-code-item sp-code-all";
    all.append(btn(lang === "bn" ? "সব কপি" : "Copy all", () => copyText(text, lang === "bn" ? "পুরো উত্তর" : "full answer")), btn(lang === "bn" ? "উত্তর ডাউনলোড" : "Download answer", () => saveFile("shekh-pro-answer.md", text)));
    wrap.append(all);
    return wrap;
  }
  // Errors forwarded by errors-main.js plus visible error text on the page.
  const pageErrors = [];
  window.addEventListener("message", (e) => {
    if (e.source !== window || e.data?.source !== "shekh-pro-errors" || typeof e.data.message !== "string") return;
    pageErrors.push(e.data.message); if (pageErrors.length > 30) pageErrors.shift();
  });
  function visibleErrors() {
    const found = [];
    for (const el of document.querySelectorAll('pre, code, [role="alert"], [data-sonner-toast], [class*="error" i]')) {
      if (isOurs(el) || !isVisible(el)) continue;
      const t = (el.innerText || "").trim();
      if (t.length > 8 && t.length < 3000 && /(error|exception|uncaught|failed to|TS\d{4}|cannot find|is not defined)/i.test(t)) found.push(t);
    }
    return found.slice(-10);
  }
  function captureErrors() {
    const report = workflow.errorReport([...visibleErrors(), ...pageErrors]);
    if (!report) return showToast(lang === "bn" ? "এই পেজে কোনো এরর পাওয়া যায়নি। এররটি নিজে পেস্ট করুন।" : "No errors found on this page. Paste the error yourself.", "info");
    textarea.value = report; autoresize(); resetPreparation();
    showToast(lang === "bn" ? "এরর যোগ হয়েছে। দেখে Prompt.txt → Send চাপুন।" : "Errors added. Review, then Prompt.txt → Send.", "success");
  }

  async function loadHistory() {
    const key = "history:" + currentKey;
    const data = await chrome.storage.local.get(key);
    history = Array.isArray(data[key]) ? data[key] : [];
    renderHistory();
    for (const item of history) {
      if (item.role === "user" && item.summaryStatus === "pending" && item.jobId && Date.now() - (item.summaryRequestedAt || 0) > 15000) {
        void requestHistorySummary(item.jobId, currentKey);
      }
    }
  }
  function saveHistory() {
    return chrome.storage.local.set({ ["history:" + currentKey]: history });
  }
  async function requestHistorySummary(jobId, pageKey) {
    const key = "history:" + pageKey;
    try {
      const current = await chrome.storage.local.get(key);
      const records = Array.isArray(current[key]) ? current[key] : [];
      const entry = records.find(item => item.jobId === jobId);
      if (!entry || entry.summaryStatus !== "pending" || !entry.requestId) return;
      const requestedAt = Date.now();
      await chrome.storage.local.set({ [key]: records.map(item => item.jobId === jobId ? { ...item, summaryRequestedAt: requestedAt } : item) });
      const result = await chrome.runtime.sendMessage({ type: "summary", requestId: entry.requestId, prompt: entry.text, response: entry.response || "" });
      const latest = await chrome.storage.local.get(key);
      const latestRecords = Array.isArray(latest[key]) ? latest[key] : [];
      const updated = latestRecords.map(item => {
        if (item.jobId !== jobId) return item;
        if (typeof result?.summary === "string" && !result.error) return { ...item, summary: result.summary, summaryStatus: "ready", summaryRequestedAt: requestedAt };
        if (result?.pending) return { ...item, summaryStatus: "pending", summaryRequestedAt: requestedAt };
        return { ...item, summaryStatus: "failed" };
      });
      await chrome.storage.local.set({ [key]: updated });
      if (pageKey === currentKey) {
        history = updated;
        renderHistory();
        if (!$((".sp-history-view")).hidden) renderHistoryView();
      }
    } catch {
      const latest = await chrome.storage.local.get(key).catch(() => ({}));
      const latestRecords = Array.isArray(latest[key]) ? latest[key] : [];
      const updated = latestRecords.map(item => item.jobId === jobId ? { ...item, summaryStatus: "failed" } : item);
      await chrome.storage.local.set({ [key]: updated }).catch(() => {});
      if (pageKey === currentKey) {
        history = updated;
        renderHistory();
        if (!$((".sp-history-view")).hidden) renderHistoryView();
      }
    }
  }

  // ---------------------------------------------------------------- attachments
  function renderAttachments() {
    attachEl.textContent = "";
    attachEl.hidden = attachments.length === 0;
    for (const a of attachments) {
      const chip = document.createElement("div");
      chip.className = "sp-chip";
      if (a.kind === "binary" && a.file.type.startsWith("image/")) {
        const img = document.createElement("img");
        img.src = a.preview || (a.preview = URL.createObjectURL(a.file));
        img.alt = "";
        chip.append(img);
      } else {
        const ic = document.createElement("span");
        ic.className = "sp-chip-ic";
        ic.textContent = a.kind === "text" ? "TXT" : extOf(a.name).toUpperCase();
        chip.append(ic);
      }
      const info = document.createElement("div");
      info.className = "sp-chip-info";
      const n = document.createElement("span");
      n.className = "sp-chip-name";
      n.textContent = a.name;
      const meta = document.createElement("span");
      meta.className = "sp-chip-meta";
      meta.textContent = formatSize(a.size) + (a.kind === "text" ? " · added as text" : " · preview only; not sent to AI");
      info.append(n, meta);
      if (a.progress < 100) {
        const bar = document.createElement("span");
        bar.className = "sp-progress";
        bar.style.setProperty("--p", a.progress + "%");
        info.append(bar);
      }
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "sp-chip-rm";
      rm.setAttribute("aria-label", "Remove " + a.name);
      rm.textContent = "×";
      rm.addEventListener("click", () => {
        if (a.preview) URL.revokeObjectURL(a.preview);
        attachments = attachments.filter((x) => x.id !== a.id);
        resetPreparation();
        renderAttachments();
      });
      chip.append(info, rm);
      attachEl.append(chip);
    }
  }

  function readTextFile(a) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onprogress = (e) => {
        if (e.lengthComputable) {
          a.progress = Math.round((e.loaded / e.total) * 100);
          renderAttachments();
        }
      };
      r.onload = () => {
        a.text = String(r.result);
        a.progress = 100;
        renderAttachments();
        resolve();
      };
      r.onerror = () => reject(r.error);
      r.readAsText(a.file);
    });
  }

  async function addFiles(list) {
    if (sending) return;
    resetPreparation();
    for (const file of list) {
      if (attachments.length >= MAX_FILES) {
        showToast(`You can attach up to ${MAX_FILES} files.`);
        break;
      }
      const ext = extOf(file.name);
      let kind = null;
      if (BINARY_EXT.includes(ext)) kind = "binary";
      else if (TEXT_EXT.includes(ext) || file.type.startsWith("text/")) kind = "text";
      if (!kind) {
        showToast(`“${file.name}” isn't a supported file type.`);
        continue;
      }
      if (kind === "text" && file.size > MAX_TEXT_BYTES) {
        showToast(`“${file.name}” is too large (max ${formatSize(MAX_TEXT_BYTES)} for text files).`);
        continue;
      }
      if (kind === "binary" && file.size > MAX_BINARY_BYTES) {
        showToast(`“${file.name}” is too large (max ${formatSize(MAX_BINARY_BYTES)}).`);
        continue;
      }
      if (attachments.some((a) => a.name === file.name && a.size === file.size)) continue;
      const a = { id: uid(), file, kind, name: file.name, size: file.size, progress: kind === "text" ? 0 : 100 };
      attachments.push(a);
      renderAttachments();
      if (kind === "text") {
        try {
          await readTextFile(a);
        } catch (_) {
          attachments = attachments.filter((x) => x.id !== a.id);
          renderAttachments();
          showToast(`Couldn't read “${file.name}”.`);
        }
      }
    }
  }

  let engineKind = "improve";
  function engineFields() {
    const f = {};
    shadow.querySelectorAll("[data-field]").forEach(el => (f[el.dataset.field] = el.value));
    return f;
  }
  function buildMessage(text) {
    let out = mode === "prompt" && text ? globalThis.ShekhWorkflow.engineeredPrompt(engineKind, engineFields(), text) : text;
    const textFiles = attachments.filter((a) => a.kind === "text" && a.text != null);
    for (const a of textFiles) {
      const lang = extOf(a.name);
      out += `\n\nAttached file: ${a.name}\n\`\`\`${lang}\n${a.text.replace(/```/g, "ˋˋˋ")}\n\`\`\``;
    }
    return out;
  }

  // ---------------------------------------------------------------- sending
  function setSending(on) {
    sending = on;
    sendBtn.disabled = on || !textarea.value.trim();
    $(".sp-prepare").disabled = on;
    $(".sp-stop").hidden = !on;
    sendBtn.classList.toggle("is-loading", on);
    textarea.readOnly = on;
  }

  // Host submission requires explicit confirmation.
  const workflow = globalThis.ShekhWorkflow;
  function status(text) { $(".sp-job-status").textContent = text; }
  function resetPreparation() { prepared = null; renderAttachments(); setSending(false); status(lang === "bn" ? "প্রস্তুত করুন" : "Ready"); }
  async function preparePrompt() {
    if (sending) return;
    const text = buildMessage(textarea.value.trim());
    if (!textarea.value.trim()) return showToast(lang === "bn" ? "প্রম্পট লিখুন।" : "Type a prompt first.");
    if (attachments.some(a => a.progress < 100)) return showToast("Wait for files to load.");
    if (attachments.some(a => a.kind === "binary")) return showToast("Remove image/PDF previews before preparing a text-only Prompt.txt.");
    status(lang === "bn" ? "prompt.txt তৈরি হচ্ছে" : "Preparing Prompt.txt");
    const file = workflow.promptFile(text);
    prepared = { text, engine: "lovable", file };
    renderAttachments();
    const chip = document.createElement("div"); chip.className = "sp-chip"; chip.textContent = "📎 " + file.name + " · " + formatSize(file.size); attachEl.append(chip); attachEl.hidden = false;
    status(lang === "bn" ? "Lovable-এ পাঠানোর জন্য প্রস্তুত" : "Prompt.txt ready for Lovable");
    setSending(false);
  }
  let activeJob = null;
  const fmtTime = t => t ? new Date(t).toLocaleString(lang === "bn" ? "bn-BD" : undefined, { dateStyle: "medium", timeStyle: "short" }) : "—";
  function lovableCreditLine(m) {
    const used = workflow.lovableCreditsUsed(m.engine || "lovable");
    if (used === 0) return lang === "bn" ? "Lovable editor ক্রেডিট: ০ (editor-এ পাঠানো হয়নি)" : "Lovable editor credits: 0 (not sent to the editor)";
    return lang === "bn" ? "Lovable editor ক্রেডিট: পরিমাণ এক্সটেনশন দেখতে পারে না — lovable.dev-এ দেখুন" : "Lovable editor credits: the extension cannot read the amount — check lovable.dev";
  }
  // History page: each prompt, its reply and when it was answered.
  function renderHistoryView() {
    const view = $(".sp-history-view"); view.textContent = "";
    const h = document.createElement("h3"); h.textContent = lang === "bn" ? "ইতিহাস" : "History"; view.append(h);
    const items = history.filter(m => m.role === "user").slice().reverse();
    if (!items.length) { const p = document.createElement("p"); p.className = "sp-hist-empty"; p.textContent = lang === "bn" ? "এখনো কিছু পাঠানো হয়নি।" : "Nothing sent yet."; view.append(p); return; }
    for (const m of items) {
      const card = document.createElement("article"); card.className = "sp-hist-card";
      const tag = document.createElement("span"); tag.className = "sp-hist-tag"; tag.dataset.engine = m.engine || "lovable";
      tag.textContent = (m.engine === "shekh" ? "Shekh Pro · no editor send" : "Lovable") + " · " + (m.submissionStatus || "");
      const q = document.createElement("p"); q.className = "sp-hist-q"; q.textContent = m.text;
      const summary = document.createElement("p"); summary.className = "sp-hist-summary";
      if (m.summary) summary.textContent = (lang === "bn" ? "AI সারাংশ: " : "AI summary: ") + m.summary;
      else if (m.summaryStatus === "pending") summary.textContent = lang === "bn" ? "AI সারাংশ তৈরি হচ্ছে…" : "Preparing AI summary…";
      else if (m.summaryStatus === "failed") summary.textContent = lang === "bn" ? "AI সারাংশ পাওয়া যায়নি।" : "AI summary unavailable.";
      const a = document.createElement("p"); a.className = "sp-hist-a";
      a.textContent = m.response || (m.engine === "shekh" ? (m.error || (lang === "bn" ? "উত্তর নে��" : "No answer")) : (lang === "bn" ? "Lovable-এর উত্তর পড়া যায়নি — Lovable চ্যাটে দেখুন।" : "Couldn't read Lovable's reply — open the Lovable chat."));
      const meta = document.createElement("dl"); meta.className = "sp-hist-meta";
      const row = (k, v) => { const dt = document.createElement("dt"); dt.textContent = k; const dd = document.createElement("dd"); dd.textContent = v; meta.append(dt, dd); };
      row(lang === "bn" ? "পাঠানো" : "Sent", fmtTime(m.at));
      row(lang === "bn" ? "উত্তর" : "Answered", m.completedAt && /Completed/.test(m.submissionStatus || "") ? fmtTime(m.completedAt) : "—");
      row("Shekh Pro", m.creditStatus || "0 credits");
      row("Lovable", lovableCreditLine(m).split(": ").slice(1).join(": "));
      if (m.summary || m.summaryStatus) row("AI Gateway", lang === "bn" ? "সারাংশে workspace AI credit ব্যবহার হতে পারে" : "workspace AI credits may be used for the summary");
      card.append(tag, q);
      if (m.summary || m.summaryStatus) card.append(summary);
      card.append(a, meta);
      if (m.response) card.append(codeActions(m.response));
      view.append(card);
    }
  }
  function toggleHistoryView(on) {
    const show = on ?? $(".sp-history-view").hidden;
    $(".sp-history-view").hidden = !show;
    $(".sp-hist-toggle").setAttribute("aria-pressed", String(show));
    for (const sel of [".sp-messages", ".sp-composer", ".sp-modes", ".sp-engine", ".sp-attachments", ".sp-job-status", ".sp-credit-safe"]) { const el = $(sel); if (el) el.style.display = show ? "none" : ""; }
    if (show) renderHistoryView();
  }
  $(".sp-hist-toggle").addEventListener("click", () => toggleHistoryView());
  function setEngine(next) {
    if (sending) return;
    engine = workflow.engine(next); resetPreparation();
    shadow.querySelectorAll("[data-engine]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.engine === engine)));
    chrome.storage.local.set({ engine });
    applyEngineText();
  }
  function applyEngineText() {
    const bn = lang === "bn";
    $(".sp-credit-safe").textContent = engine === "shekh"
      ? (bn ? "Shekh Pro উত্তর এখানে দেবে · Lovable editor-এ পাঠানো হয় না · Gateway usage workspace-এ হতে পারে" : "Shekh Pro answers here · nothing is sent to the Lovable editor · Gateway use may appear in workspace usage")
      : license.unlimited
        ? (bn ? "Shekh Pro → Lovable · Shekh Pro ক্রেডিট UNLIMITED · Lovable-এর নিজস্ব ক্রেডিট/বিলিং আলাদা" : "Shekh Pro → Lovable · UNLIMITED Shekh Pro credits · Lovable's own credits and billing still apply")
        : (bn ? "Shekh Pro → Lovable · কাজ শেষ হলে ২ Shekh Pro ক্রেডিট কাটবে · Lovable-ও নিজের ক্রেডিট নেয়" : "Shekh Pro → Lovable · 2 Shekh Pro credits after the work is done · Lovable also uses its own credits");
    $(".sp-sub").textContent = engine === "shekh" ? "Shekh Pro · Internal AI" : T().sub;
    $(".sp-send-label").textContent = engine === "shekh" ? (bn ? "পাঠান" : "Send") : "Prompt.txt";
    sendBtn.setAttribute("aria-label", engine === "shekh" ? "Send to Shekh Pro Internal AI" : "Send Prompt.txt to Lovable");
    $(".sp-foot-note").textContent = engine === "shekh" ? (bn ? "উত্তর এখানে দেখাবে; Lovable প্রজেক্টে নিজে প্রয়োগ করুন" : "Answer shows here; apply it to your project yourself") : T().foot;
  }
  shadow.querySelectorAll("[data-engine]").forEach(b => b.addEventListener("click", () => setEngine(b.dataset.engine)));
  chrome.storage.local.remove("engine"); // No in-panel chat: every prompt goes to Lovable.
  async function onSend() {
    if (sending) return;
    try {
      await licenseCall("status");
      if (!license.active) {
        maybeBuyPlan("Insufficient credits");
        return showToast(lang === "bn" ? "আগে Shekh Pro কী চালু করুন।" : "Activate your Shekh Pro key first.");
      }
      if (globalThis.ShekhHostBridge.ensureMode && !(await globalThis.ShekhHostBridge.ensureMode(lovableMode))) {
        return showToast(lang === "bn" ? "Lovable মোড নির্বাচন করা যায়নি। সঠিক মোড নিজে নির্বাচন করে আবার চেষ্টা করুন।" : "Could not verify the selected Lovable mode. Choose it manually and try again.");
      }
      await preparePrompt();
    } catch (e) { return showToast(e.message); }
    if (sending || !workflow.canSend(prepared, buildMessage(textarea.value.trim()), sending)) return;
    if (!license.unlimited && Number(license.credits) < workflow.creditCost) { maybeBuyPlan("Insufficient credits"); return showToast(lang === "bn" ? "ক্রেডিট নেই। Plan পেজ থেকে কিনুন।" : "Not enough Shekh Pro credits. Buy a plan."); }
    const request = prepared;
    const submitted = history.filter(m => m.role === "user" && m.submissionStatus === "Submitted").map(m => m.text);
    if (workflow.isDuplicate(request.text, submitted)) return showToast(lang === "bn" ? "এই মেসেজ আগেই পাঠানো হয়েছে। নতুন কিছু লিখুন।" : "This message was already submitted. Change it before sending again.");
    const jobId = workflow.jobId(), requestId = crypto.randomUUID(), startedAt = Date.now();
    const baseline = globalThis.ShekhHostBridge.replyState?.() || { text: globalThis.ShekhHostBridge.lastReply(), count: 0 };
    const steps = { detecting: ["Detecting Ask Bar", "Ask Bar খোঁজা হচ্ছে"], attaching: ["Attaching File", "ফাইল যুক্ত হচ্ছে"], verifying: ["Verifying Attachment", "ফাইল যাচাই হচ্ছে"], ready: ["Attached", "ফাইল যুক্ত হয়েছে"], sending: ["Sending to Lovable", "Lovable-এ পাঠানো হচ্ছে"] };
    const step = k => status((lang === "bn" ? steps[k][1] : steps[k][0]) + " · " + jobId);
    setSending(true);
    try {
      await globalThis.ShekhHostBridge.attach(request.file, { message: workflow.brandedMessage(request.text), onStatus: step });
      step("sending");
      await globalThis.ShekhHostBridge.send(request.file.name);
    } catch (e) {
      addMessage({ role: "user", text: request.text, files: [request.file.name], jobId, requestId, at: startedAt, attachmentStatus: "Not attached", submissionStatus: "Failed", creditStatus: "0 credits", status: "Failed · 0 credits · " + e.message });
      showToast(e.message);
      status(lang === "bn" ? "Failed · Download TXT দিয়ে নিজে যুক্ত করুন" : "Failed · use Download TXT and attach manually");
      return setSending(false);
    }
    textarea.value = ""; prepared = null; attachments.forEach(a => a.preview && URL.revokeObjectURL(a.preview)); attachments = []; renderAttachments(); autoresize();
    setSending(false);
    showToast(lang === "bn" ? "Prompt.txt Lovable-এ পাঠানো হয়েছে।" : "Prompt.txt sent to Lovable.", "success");
    const job = { jobId, requestId, text: request.text, fileName: request.file.name, startedAt, baselineReply: baseline.text, baselineReplyCount: baseline.count, stage: "sent", sentAt: Date.now() };
    await chrome.storage.local.set({ pendingJob: job });
    closePanel(); // Show Lovable's chat so the user can watch it work.
    void trackSentJob(job);
  }
  /** Follows one auto-sent job: Lovable works → finishes → charge 2 Shekh Pro credits once. */
  async function trackJob(job) {
    const bridge = globalThis.ShekhHostBridge;
    const save = patch => { Object.assign(job, patch); return chrome.storage.local.set({ pendingJob: job }); };
    if (typeof job.baselineReplyCount !== "number") {
      const baseline = bridge.replyState?.() || { text: bridge.lastReply(), count: 0 };
      await save({ baselineReply: baseline.text, baselineReplyCount: baseline.count });
    }
    const finish = async (submissionStatus, creditStatus, text) => {
      await chrome.storage.local.remove("pendingJob");
      const response = submissionStatus === "Completed" ? (bridge.lastReply?.() || "") : "";
      addMessage({ role: "user", text: job.text, engine: "lovable", response, files: [job.fileName], jobId: job.jobId, requestId: job.requestId, at: job.startedAt, completedAt: Date.now(), attachmentStatus: "Successfully Attached", submissionStatus, creditStatus, status: text + " · " + job.jobId });
      status(text);
    };
    if (job.stage === "attached") {
      const sent = await bridge.waitForUserSend(job.fileName);
      if (sent !== "sent") return finish("Not sent", "0 credits", lang === "bn" ? "পাঠানো হয়নি · ০ ক্রেডিট" : "Not sent · 0 credits");
      await save({ stage: "sent", sentAt: Date.now() });
    }
    status((lang === "bn" ? "Lovable কাজ করছে…" : "Lovable is working…") + " · " + job.jobId);
    const outcome = await bridge.waitForCompletion({ sawWorking: !!job.sawWorking, baselineReply: job.baselineReply || "", baselineReplyCount: job.baselineReplyCount ?? 0, onWorking: () => save({ sawWorking: true }) });
    if (!workflow.shouldCharge(outcome)) return finish("Submitted", "0 credits", lang === "bn" ? "কাজ শেষ হওয়া যাচাই হয়নি · ০ ক্রেডিট" : "Completion not detected · 0 credits");
    try {
      await licenseCall("prepare", { requestId: job.requestId, text: job.text });
      await licenseCall("status").catch(() => {});
      await finish(
        "Completed",
        license.unlimited ? "UNLIMITED" : "2 credits",
        license.unlimited
          ? (lang === "bn" ? "কাজ সম্পন্ন · Shekh Pro unlimited entitlement · কোনো Shekh Pro ক্রেডিট কাটা হয়নি" : "Completed · Shekh Pro unlimited entitlement · no Shekh Pro credits charged")
          : (lang === "bn" ? "কাজ সম্পন্ন · ২ Shekh Pro ক্রেডিট কাটা হয়েছে" : "Completed · 2 Shekh Pro credits charged")
      );
    } catch (e) {
      maybeBuyPlan(e.message);
      await finish("Completed", "Charge failed", (lang === "bn" ? "কাজ সম্পন্ন · ক্রেডিট কাটা যায়নি: " : "Completed · credit charge failed: ") + e.message);
    }
  }
  const activeTrackers = new Map();
  function trackSentJob(job) {
    if (activeTrackers.has(job.jobId)) return activeTrackers.get(job.jobId);
    activeJob = job.jobId;
    const tracker = trackJob(job).finally(() => {
      activeTrackers.delete(job.jobId);
      if (activeJob === job.jobId) activeJob = null;
    });
    activeTrackers.set(job.jobId, tracker);
    return tracker;
  }
  globalThis.ShekhProContentWorkflow = { trackSentJob };
  $(".sp-stop").addEventListener("click", async () => {
    if (!activeJob) return;
    const jobId = activeJob;
    status(lang === "bn" ? "বাতিল হচ্ছে…" : "Cancelling…");
    await chrome.runtime.sendMessage({ type: "ai", action: "cancel", jobId }).catch(() => {});
  });
  async function manualFallback() {
    const answer = [...history].reverse().find(m => m.role === "assistant");
    const text = textarea.value.trim() ? buildMessage(textarea.value.trim()) : answer?.text || history[history.length-1]?.text;
    if (!text) return showToast("Nothing to copy.");
    try { await navigator.clipboard.writeText(text); showToast(lang === "bn" ? "কপি হয়েছে; নিজে প্রয়োগ করুন।" : "Copied. Apply manually; no edit claimed.", "info"); }
    catch { showToast("Clipboard unavailable. Select the result and copy."); }
  }
  $(".sp-prepare").addEventListener("click", preparePrompt);
  $(".sp-recover").hidden = true;
  $(".sp-stop").hidden = true;
  function chime() {
    try {
      const ctx = new AudioContext();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(880, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.12);
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
      o.connect(g).connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.32);
      setTimeout(() => ctx.close(), 500);
    } catch (_) {}
  }

  function autoresize() {
    textarea.style.height = "auto";
    textarea.style.height = Math.min(textarea.scrollHeight, 160) + "px";
  }

  // ---------------------------------------------------------------- language
  const I18N = {
    en: { ph: "Ask anything...", attach: "Attach File", send: "Send Prompt.txt to Lovable", act: "Activate Shekh Pro", actBtn: "Active", key: "Enter license key", copy: "Copy result", foot: "Shekh Pro · Prompt.txt → sent to Lovable", sub: "Prompt.txt • Lovable", lang: "বাং", creditsLeft: "Credits:" },
    bn: { ph: "যেকোনো কিছু লিখুন...", attach: "ফাইল যুক্ত করুন", send: "Prompt.txt Lovable-এ পাঠান", act: "Shekh Pro চালু করুন", actBtn: "চালু করুন", key: "লাইসেন্স কি লিখুন", copy: "ফলাফল কপি", foot: "Shekh Pro · Prompt.txt → সরাসরি Lovable-এ পাঠানো হয়", sub: "Prompt.txt • Lovable", lang: "EN", creditsLeft: "ক্রেডিট:" },
  };
  let lang = "en";
  const T = () => I18N[lang];
  function applyLang() {
    const t = T();
    textarea.placeholder = t.ph;
    $(".sp-attach").lastChild.textContent = t.attach;
    $(".sp-send-label").textContent = "Prompt.txt";
    $(".sp-activation h2").textContent = t.act;
    $(".sp-activate").textContent = t.actBtn;
    $(".sp-license-input").placeholder = t.key;
    $(".sp-manual").textContent = lang === "bn" ? "ফলাফল কপি" : "Copy result";
    $(".sp-foot-note").textContent = t.foot;
    $(".sp-credit-safe").textContent = lang === "bn" ? "Shekh Pro → Lovable · কাজ শেষ হলে ২ Shekh Pro ক্রেডিট কাটবে" : "Shekh Pro → Lovable · 2 Shekh Pro credits after the work is done";
    $(".sp-sub").textContent = t.sub;
    $(".sp-txt").textContent = lang === "bn" ? "TXT ডাউনলোড" : "Download TXT";
    $(".sp-capture").textContent = lang === "bn" ? "এরর ধরুন" : "Capture errors";
    $(".sp-lang").textContent = t.lang;
    applyEngineText();
    renderHistory();
    if (!$(".sp-history-view").hidden) renderHistoryView();
  }
  $(".sp-lang").addEventListener("click", () => { lang = lang === "en" ? "bn" : "en"; chrome.storage.local.set({ lang }); applyLang(); });
  chrome.storage.local.get("lang").then(r => { if (r.lang === "bn") { lang = "bn"; applyLang(); } });

  // ---------------------------------------------------------------- events
  $(".sp-activation").addEventListener("submit", async e => {
    e.preventDefault();
    const btn = $(".sp-activate"); if (btn.disabled) return; btn.disabled = true;
    try { await licenseCall("activate", { code: $(".sp-license-input").value.trim() }); $(".sp-license-input").value = ""; $(".sp-act-msg").textContent = ""; showToast("License active", "success"); textarea.focus(); }
    catch(e) { const m = /invalid|redeemed|not found/i.test(e.message) ? "Invalid license key" : e.message; showToast(m); $(".sp-act-msg").textContent = m; maybeBuyPlan(e.message); } finally { btn.disabled = false; }
  });
  for (const theme of ["light", "dark"]) $(".sp-" + theme).addEventListener("click", () => chrome.storage.local.set({ settings: { ...settings, theme } }));
  function setLovableMode(next) {
    if (sending) return;
    const target = ["build", "plan", "chat"].includes(next) ? next : "build";
    lovableMode = target;
    shadow.querySelectorAll("[data-lovable-mode]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lovableMode === target)));
    chrome.storage.local.set({ lovableMode: target });
    status((lang === "bn" ? "Lovable মোড: " : "Lovable mode: ") + target.toUpperCase());
  }
  shadow.querySelectorAll("[data-lovable-mode]").forEach(btn => btn.addEventListener("click", () => setLovableMode(btn.dataset.lovableMode)));

  function setMode(next) {
    if (sending || !shadow.querySelector(`[data-mode="${next}"]`)) return;
    mode = next; resetPreparation();
    shadow.querySelectorAll("[data-mode]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === next)));
    $(".sp-engine-fields").hidden = next !== "prompt";
    $(".sp-capture").hidden = next !== "bugfix";
    textarea.placeholder = next === "prompt" ? (engineKind === "improve" ? "Paste the prompt to improve..." : "Describe your idea...") : next === "bugfix" ? "Paste the error or describe the bug..." : T().ph;
  }
  function setKind(next) {
    engineKind = next === "generate" ? "generate" : "improve"; resetPreparation();
    shadow.querySelectorAll("[data-kind]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.kind === engineKind)));
    if (mode === "prompt") setMode("prompt");
  }
  shadow.querySelectorAll("[data-mode]").forEach(btn => btn.addEventListener("click", () => setMode(btn.dataset.mode)));
  shadow.querySelectorAll("[data-kind]").forEach(btn => btn.addEventListener("click", () => setKind(btn.dataset.kind)));
  shadow.querySelectorAll("[data-field]").forEach(el => {
    el.addEventListener("input", () => resetPreparation());
    ["keydown", "keyup", "keypress"].forEach(t => el.addEventListener(t, e => e.stopPropagation()));
  });

  // Voice input: uses the browser's own speech recognition when available.
  let recognition = null;
  function startVoice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return showToast(lang === "bn" ? "এই ব্রাউজারে ভয়েস ইনপুট নেই।" : "Voice input isn't supported in this browser.");
    if (recognition) { recognition.stop(); return; }
    recognition = new SR();
    recognition.lang = lang === "bn" ? "bn-BD" : "en-US";
    recognition.interimResults = false;
    recognition.onresult = (e) => {
      const said = [...e.results].map(r => r[0].transcript).join(" ").trim();
      if (said) { textarea.value = (textarea.value ? textarea.value + " " : "") + said; autoresize(); resetPreparation(); }
    };
    recognition.onerror = (e) => showToast(e.error === "not-allowed" ? (lang === "bn" ? "মাইক্রোফোনের অনুমতি দিন।" : "Allow microphone access to use voice input.") : "Voice input stopped: " + e.error);
    recognition.onend = () => { recognition = null; $(".sp-voice").classList.remove("is-on"); };
    $(".sp-voice").classList.add("is-on");
    status(lang === "bn" ? "শুনছি…" : "Listening…");
    recognition.start();
  }
  $(".sp-voice").addEventListener("click", startVoice);
  $(".sp-capture").addEventListener("click", captureErrors);
  $(".sp-txt").addEventListener("click", () => {
    const answer = [...history].reverse().find(m => m.role === "assistant");
    const text = answer?.text || (textarea.value.trim() ? buildMessage(textarea.value.trim()) : "");
    if (!text) return showToast(lang === "bn" ? "ডাউনলোড করার মতো কিছু নেই।" : "Nothing to download yet.");
    const url = URL.createObjectURL(workflow.promptFile(text));
    const a = document.createElement("a"); a.href = url; a.download = "prompt.txt"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    showToast(lang === "bn" ? "Prompt.txt ডাউনলোড হয়েছে।" : "Prompt.txt downloaded.", "success");
  });
  // Draggable bubble: drag anywhere, tap to open. Position persists.
  let drag = null, moved = false;
  function placeAt(x, y) {
    const w = 46, m = 6;
    x = Math.max(m, Math.min(window.innerWidth - w - m, x)); y = Math.max(m, Math.min(window.innerHeight - w - m, y));
    root.style.left = x + "px"; root.style.top = y + "px"; root.style.right = "auto"; root.style.bottom = "auto";
    root.dataset.side = x > window.innerWidth / 2 ? "right" : "left";
    root.dataset.vside = y > window.innerHeight / 2 ? "bottom" : "top";
    return { x, y };
  }
  bubble.addEventListener("pointerdown", e => { drag = { dx: e.clientX - bubble.getBoundingClientRect().left, dy: e.clientY - bubble.getBoundingClientRect().top, sx: e.clientX, sy: e.clientY }; moved = false; bubble.setPointerCapture(e.pointerId); });
  bubble.addEventListener("pointermove", e => { if (!drag) return; if (Math.hypot(e.clientX-drag.sx, e.clientY-drag.sy) > 5) moved = true; if (moved) placeAt(e.clientX - drag.dx, e.clientY - drag.dy); });
  bubble.addEventListener("pointerup", () => { if (drag && moved) { const r = bubble.getBoundingClientRect(); chrome.storage.local.set({ bubblePos: { x: r.left / window.innerWidth, y: r.top / window.innerHeight } }); } drag = null; });
  bubble.addEventListener("click", e => { if (moved) { e.preventDefault(); moved = false; return; } openPanel(); });
  chrome.storage.local.get("bubblePos").then(d => { if (d.bubblePos) placeAt(d.bubblePos.x * window.innerWidth, d.bubblePos.y * window.innerHeight); });
  $(".sp-close").addEventListener("click", closePanel);
  $(".sp-min").addEventListener("click", () => panel.classList.toggle("is-min"));
  $(".sp-head").addEventListener("dblclick", () => panel.classList.toggle("is-min"));
  $(".sp-attach").addEventListener("click", () => fileInput.click());
  $(".sp-manual").addEventListener("click", manualFallback);
  fileInput.addEventListener("change", () => {
    addFiles([...fileInput.files]);
    fileInput.value = "";
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    onSend();
  });
  textarea.addEventListener("input", () => { autoresize(); resetPreparation(); });
  textarea.addEventListener("keydown", (e) => {
    e.stopPropagation(); // keep Lovable's own keyboard shortcuts from firing while typing here
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      onSend();
    }
  });
  ["keyup", "keypress"].forEach((t) => textarea.addEventListener(t, (e) => e.stopPropagation()));
  panel.addEventListener("dragover", (e) => e.preventDefault());
  panel.addEventListener("drop", (e) => {
    e.preventDefault();
    if (e.dataTransfer && e.dataTransfer.files.length) addFiles([...e.dataTransfer.files]);
  });

  // SPA navigation: Lovable changes pages without reloading.
  let lastHref = location.href;
  function onLocationMaybeChanged() {
    mount();
    if (location.href === lastHref) return;
    lastHref = location.href;
    const key = pageKey();
    if (key !== currentKey) {
      currentKey = key;
      updateTarget();
      loadHistory();
    }
  }
  setInterval(onLocationMaybeChanged, 600);
  window.addEventListener("popstate", onLocationMaybeChanged);
  new MutationObserver(() => mount()).observe(document.documentElement, { childList: true });

  // Messages from popup / background
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (sender.id !== chrome.runtime.id) return false;
    if (msg.type === "status") {
      const askBar = globalThis.ShekhHostBridge?.composer();
      sendResponse({
        ok: true,
        projectId: projectId(),
        page: projectId() ? "editor" : "home",
        chatInputFound: !!askBar,
        askBarFound: !!askBar,
        promptButtonReady: !!askBar?.send,
        loggedOut: false,
        manualOnly: false,
        version: VERSION,
      });
    } else if (msg.type === "openPanel") {
      openPanel();
      const o = msg.mode || {};
      if (o.mode && o.mode !== "history") setMode(o.mode);
      if (o.kind) setKind(o.kind);
      if (o.voice) setTimeout(startVoice, 150);
      if (o.txt) status(lang === "bn" ? "লিখুন, তারপর Prompt.txt চাপুন" : "Type, then press Prompt.txt");
      if (o.mode === "history") toggleHistoryView(true);
      sendResponse({ ok: true });
    }
    return false;
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;

    if (changes.settings) {
      settings = { ...DEFAULTS, ...(changes.settings.newValue || {}) };
      applySettings();
    }
    if (changes["history:" + currentKey]) {
      history = Array.isArray(changes["history:" + currentKey].newValue) ? changes["history:" + currentKey].newValue : [];
      renderHistory();
      if (!$((".sp-history-view")).hidden) renderHistoryView();
    }
  });

  // ---------------------------------------------------------------- boot
  (async () => {
    const data = await chrome.storage.local.get(["settings", "lovableMode"]);
    settings = { ...DEFAULTS, ...(data.settings || {}) };
    lovableMode = ["build", "plan", "chat"].includes(data.lovableMode) ? data.lovableMode : "build";
    shadow.querySelectorAll("[data-lovable-mode]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lovableMode === lovableMode)));
    mount();
    applySettings();
    updateTarget();
    applyEngineText();
    await loadHistory();
    renderAttachments();
    applyLang(); setSending(false);
    licenseCall("status").catch(() => {});
    if (settings.autoOpen && settings.bubbleEnabled) openPanel();
    // Resume a job interrupted by Lovable opening a new page after Send.
    const { pendingJob } = await chrome.storage.local.get("pendingJob");
    if (pendingJob && Date.now() - pendingJob.startedAt < 30 * 60000) void trackSentJob(pendingJob);
    else if (pendingJob) chrome.storage.local.remove("pendingJob");
    chrome.runtime.sendMessage({ type: "contentReady" }).catch(() => {});
  })();
})();

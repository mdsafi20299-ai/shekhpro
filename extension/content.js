/* Shekh Pro – content script for https://lovable.dev
 * Injects a floating assistant (inside a closed-off Shadow DOM so it never touches
 * Lovable's own styles) and delivers messages into Lovable's own chat box using
 * normal DOM interactions: typing into the box and pressing Lovable's send button.
 */
(() => {
  if (window.__shekhProLoaded) return;
  window.__shekhProLoaded = true;

  // ---------------------------------------------------------------- constants
  const VERSION = chrome.runtime.getManifest().version;
  const DEFAULTS = { bubbleEnabled: true, bubblePosition: "bottom-right", theme: "light", sound: true, autoOpen: false };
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
  function labelOf(el) {
    return [el.getAttribute("placeholder"), el.getAttribute("aria-label"), el.getAttribute("data-placeholder"), el.getAttribute("title"), el.id, el.getAttribute("name")]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
  }
  function readValue(el) {
    if (!el) return "";
    if ("value" in el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT")) return el.value;
    return el.innerText || el.textContent || "";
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

  // Wait until fn() returns something truthy, re-checking whenever the page changes.
  function waitFor(fn, timeout = 8000) {
    return new Promise((resolve) => {
      const first = fn();
      if (first) return resolve(first);
      let done = false;
      const finish = (v) => {
        if (done) return;
        done = true;
        obs.disconnect();
        clearInterval(iv);
        clearTimeout(to);
        resolve(v);
      };
      const check = () => {
        const v = fn();
        if (v) finish(v);
      };
      const obs = new MutationObserver(check);
      obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true });
      const iv = setInterval(check, 250);
      const to = setTimeout(() => finish(null), timeout);
    });
  }

  // ---------------------------------------------------------------- Lovable detection
  const NEGATIVE_INPUT = /search|filter|find|rename|email|password|url|domain|title|name of/;
  const POSITIVE_INPUT = /ask|lovable|message|chat|prompt|build|idea|describe|create|want|change|edit|instruction/;

  function findChatInput() {
    const nodes = document.querySelectorAll('textarea, [contenteditable="true"], [contenteditable=""], [role="textbox"]');
    let best = null;
    let bestScore = -Infinity;
    for (const el of nodes) {
      if (isOurs(el) || !isVisible(el)) continue;
      if (el.disabled || el.readOnly || el.getAttribute("aria-disabled") === "true") continue;
      // Skip nested editables inside another editable we will already consider.
      if (el.parentElement && el.parentElement.closest('[contenteditable="true"]')) continue;
      const label = labelOf(el);
      let score = 0;
      if (NEGATIVE_INPUT.test(label)) score -= 12;
      if (POSITIVE_INPUT.test(label)) score += 5;
      if (el.closest("form")) score += 4;
      if (findSendButton(el)) score += 4;
      const r = el.getBoundingClientRect();
      if (r.width > 240) score += 2;
      if (projectId() && r.top > window.innerHeight * 0.45) score += 1; // editor chat sits low in the left column
      if (el.tagName === "TEXTAREA" || el.isContentEditable) score += 1;
      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    }
    return bestScore >= 5 ? best : null;
  }

  const NEGATIVE_BTN = /attach|upload|file|image|photo|voice|mic|record|stop|cancel|plan|mode|select|menu|more|settings|close|visual|edit|history|share|publish/;
  const POSITIVE_BTN = /send|submit|go|ask|build|start/;

  function findSendButton(input) {
    let scope = input;
    let best = null;
    let bestScore = -Infinity;
    for (let depth = 0; depth < 7 && scope && scope !== document.body; depth++) {
      scope = scope.parentElement;
      if (!scope) break;
      const buttons = scope.querySelectorAll('button, [role="button"]');
      for (const b of buttons) {
        if (isOurs(b)) continue;
        const r = b.getBoundingClientRect();
        if (r.width < 12 || r.height < 12) continue;
        const label = [b.getAttribute("aria-label"), b.getAttribute("title"), b.getAttribute("data-testid"), b.id, norm(b.textContent)]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        let score = 0;
        if (b.getAttribute("type") === "submit") score += 5;
        if (POSITIVE_BTN.test(label)) score += 5;
        if (NEGATIVE_BTN.test(label)) score -= 10;
        if (b.querySelector("svg") && norm(b.textContent).length === 0) score += 1;
        // The send button is usually the right-most button in the composer.
        const ir = input.getBoundingClientRect();
        if (r.left > ir.left + ir.width * 0.5) score += 1;
        score -= depth * 0.3;
        if (score > bestScore) {
          bestScore = score;
          best = b;
        }
      }
      if (bestScore >= 5) break;
    }
    return bestScore >= 4 ? best : null;
  }

  function looksLoggedOut() {
    const els = document.querySelectorAll("a, button");
    for (const el of els) {
      if (isOurs(el)) continue;
      const t = norm(el.textContent).toLowerCase();
      if ((t === "log in" || t === "sign in" || t === "login") && isVisible(el)) return true;
    }
    return false;
  }

  function composerRoot(input) {
    return input.closest("form") || input.parentElement?.parentElement?.parentElement || input.parentElement || document.body;
  }

  // ---------------------------------------------------------------- writing into Lovable's box
  function setNativeValue(el, value) {
    const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value").set;
    setter.call(el, value); // bypass React's value tracker so onChange fires
    el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: value }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  async function writeIntoInput(el, text) {
    el.focus();
    if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
      setNativeValue(el, text);
    } else {
      // Rich editors (ProseMirror / Lexical / Slate) listen for real editing commands.
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
      let ok = false;
      try {
        ok = document.execCommand("insertText", false, text);
      } catch (_) {}
      if (!ok || norm(readValue(el)) !== norm(text)) {
        const dt = new DataTransfer();
        dt.setData("text/plain", text);
        el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
      }
    }
    await sleep(120);
    return norm(readValue(el)) === norm(text);
  }

  function countAttachmentMarkers(root) {
    // Images/thumbnails or chips with file names that appear in the composer after attaching.
    let n = root.querySelectorAll("img, [data-attachment], [class*='attachment'], [class*='Attachment'], [class*='thumbnail']").length;
    return n;
  }

  async function attachBinaryFiles(input, files) {
    if (!files.length) return { ok: true, method: "none" };
    const root = composerRoot(input);
    const before = countAttachmentMarkers(root);
    const textBefore = norm(root.innerText);
    const dt = new DataTransfer();
    files.forEach((f) => dt.items.add(f));

    const verify = async () => {
      const ok = await waitFor(() => {
        if (!root.isConnected) return false;
        if (countAttachmentMarkers(root) > before) return true;
        const t = norm(root.innerText);
        return t !== textBefore && files.some((f) => t.includes(f.name));
      }, 4000);
      return !!ok;
    };

    // 1) Lovable's own hidden file input in the composer (its normal attach workflow).
    let fileInput = root.querySelector('input[type="file"]');
    if (!fileInput) {
      let s = input;
      for (let i = 0; i < 7 && s && !fileInput; i++) {
        s = s.parentElement;
        fileInput = s && s.querySelector('input[type="file"]');
      }
    }
    if (fileInput) {
      try {
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event("input", { bubbles: true }));
        fileInput.dispatchEvent(new Event("change", { bubbles: true }));
        if (await verify()) return { ok: true, method: "file-input" };
      } catch (_) {}
    }
    // 2) Paste the files into the chat box (Lovable accepts pasted images).
    try {
      input.focus();
      const pdt = new DataTransfer();
      files.forEach((f) => pdt.items.add(f));
      input.dispatchEvent(new ClipboardEvent("paste", { clipboardData: pdt, bubbles: true, cancelable: true }));
      if (await verify()) return { ok: true, method: "paste" };
    } catch (_) {}
    // 3) Drag-and-drop onto the composer.
    try {
      const ddt = new DataTransfer();
      files.forEach((f) => ddt.items.add(f));
      for (const type of ["dragenter", "dragover", "drop"]) {
        root.dispatchEvent(new DragEvent(type, { dataTransfer: ddt, bubbles: true, cancelable: true }));
      }
      if (await verify()) return { ok: true, method: "drop" };
    } catch (_) {}
    return { ok: false };
  }

  async function pressSend(input) {
    const btn = await waitFor(() => {
      const b = findSendButton(input);
      return b && !b.disabled && b.getAttribute("aria-disabled") !== "true" ? b : null;
    }, 4000);
    if (btn) {
      btn.click();
      return "button";
    }
    const form = input.closest("form");
    if (form && typeof form.requestSubmit === "function") {
      form.requestSubmit();
      return "form";
    }
    const opts = { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true };
    input.dispatchEvent(new KeyboardEvent("keydown", opts));
    input.dispatchEvent(new KeyboardEvent("keypress", opts));
    input.dispatchEvent(new KeyboardEvent("keyup", opts));
    return "enter";
  }

  // Confirm Lovable actually took the message: its box clears (or is re-rendered empty).
  async function confirmAccepted(input, text) {
    const target = norm(text).slice(0, 80);
    const ok = await waitFor(() => {
      const el = input.isConnected ? input : findChatInput();
      const v = norm(readValue(el));
      return !v.includes(target) ? true : null;
    }, 7000);
    return !!ok;
  }

  async function deliver(text, files) {
    const startKey = pageKey();
    const input = await waitFor(findChatInput, 9000);
    if (!input) {
      if (looksLoggedOut()) throw err("not-logged-in", "You're not signed in to Lovable. Sign in, open a project, then try again.");
      if (!projectId()) throw err("no-editor", "No Lovable chat box found on this page. Open a project (or the Lovable home page prompt) and try again.");
      throw err("input-not-found", "Lovable's chat box wasn't found. The editor may still be loading, or Lovable changed its layout. Use “Copy & focus” to send it yourself.");
    }
    const existing = norm(readValue(input));
    if (existing) throw err("draft-present", "Lovable's chat box already has text in it. Send or clear it there first, so nothing gets overwritten.");

    const binary = await attachBinaryFiles(input, files);
    if (!binary.ok) throw err("attach-failed", "Lovable didn't accept the attached file(s) automatically. Nothing was sent. Remove the files and send text only, or drag them into Lovable's chat yourself.");
    if (pageKey() !== startKey) throw err("project-changed", "You switched projects while sending, so it was stopped.");

    const written = await writeIntoInput(input, text);
    if (!written) throw err("write-failed", "Couldn't type into Lovable's chat box. Lovable may have changed. Use “Copy & focus” to send it yourself.");
    if (pageKey() !== startKey) throw err("project-changed", "You switched projects while sending, so it was stopped.");

    await pressSend(input);
    const accepted = await confirmAccepted(input, text);
    if (!accepted) throw err("not-confirmed", "Lovable didn't confirm the message. It may still be in Lovable's chat box — check there before sending again.");
    return { method: binary.method };
  }

  function err(code, message) {
    const e = new Error(message);
    e.code = code;
    return e;
  }

  // ---------------------------------------------------------------- UI
  const host = document.createElement("div");
  host.id = "shekh-pro-root";
  host.style.cssText = "all: initial; position: fixed; z-index: 2147483646; inset: auto;";
  const shadow = host.attachShadow({ mode: "closed" });
  const logoUrl = chrome.runtime.getURL("assets/logo.png");

  shadow.innerHTML = `
    <link rel="stylesheet" href="${chrome.runtime.getURL("styles.css")}">
    <div class="sp" data-theme="light" data-pos="bottom-right">
      <button class="sp-bubble" type="button" aria-label="Open Shekh Pro assistant" title="Shekh Pro">
        <span class="sp-ring"></span>
        <img alt="Shekh Pro" src="${logoUrl}">
      </button>
      <section class="sp-panel" role="dialog" aria-label="Shekh Pro assistant" hidden>
        <header class="sp-head">
          <img class="sp-head-logo" alt="" src="${logoUrl}">
          <div class="sp-head-text">
            <strong>Shekh Pro</strong>
            <span class="sp-target"></span>
          </div>
          <button class="sp-icon sp-min" type="button" aria-label="Minimize" title="Minimize">
            <svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>
          </button>
          <button class="sp-icon sp-close" type="button" aria-label="Close" title="Close">
            <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
        </header>
        <div class="sp-body">
          <div class="sp-messages" aria-live="polite"></div>
          <div class="sp-toast" role="alert" hidden></div>
          <div class="sp-attachments"></div>
          <form class="sp-composer">
            <button class="sp-attach" type="button" aria-label="Attach files" title="Attach files">
              <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
            </button>
            <input class="sp-file" type="file" multiple hidden
              accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.md,.json,.css,.scss,.js,.jsx,.ts,.tsx,.html,.htm,.xml,.csv,.yml,.yaml,.svg,.sql,.py">
            <textarea class="sp-input" rows="1" placeholder="Ask Shekh Pro to build or edit your project..." aria-label="Message"></textarea>
            <button class="sp-send" type="submit" aria-label="Send" title="Send (Enter)">
              <svg class="sp-send-icon" viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6"/></svg>
              <span class="sp-spinner" aria-hidden="true"></span>
            </button>
          </form>
          <div class="sp-foot">
            <span>Enter to send · Shift+Enter for new line</span>
            <button type="button" class="sp-link sp-manual">Copy &amp; focus</button>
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
    if (!host.isConnected) document.documentElement.appendChild(host);
  }

  function applySettings() {
    root.dataset.theme = settings.theme === "dark" ? "dark" : "light";
    root.dataset.pos = settings.bubblePosition === "bottom-left" ? "bottom-left" : "bottom-right";
    bubble.hidden = !settings.bubbleEnabled && panel.hidden;
    if (!settings.bubbleEnabled && panel.hidden) host.style.display = "none";
    else host.style.display = "";
  }

  function updateTarget() {
    const id = projectId();
    $(".sp-target").textContent = id ? "Project · " + id.slice(0, 8) + (id.length > 8 ? "…" : "") : "Lovable home – new project";
    $(".sp-target").title = id ? "Messages go to project " + id : "Messages go to the Lovable home prompt (creates a new project)";
  }

  function openPanel() {
    host.style.display = "";
    panel.hidden = false;
    panel.classList.remove("is-min");
    bubble.classList.add("is-hidden");
    updateTarget();
    renderHistory();
    setTimeout(() => textarea.focus(), 50);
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

  function addMessage(msg) {
    history.push(msg);
    if (history.length > MAX_HISTORY) history = history.slice(-MAX_HISTORY);
    saveHistory();
    renderHistory();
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
        ? "Tell Shekh Pro what to change. Your message goes straight into this project's Lovable chat."
        : "Describe a new app. Shekh Pro puts it into Lovable's home prompt to start a new project.";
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
      if (m.files && m.files.length) {
        const f = document.createElement("div");
        f.className = "sp-msg-files";
        f.textContent = "📎 " + m.files.join(", ");
        row.append(f);
      }
      if (m.status) {
        const s = document.createElement("div");
        s.className = "sp-msg-status sp-" + m.status;
        s.textContent = m.status === "sent" ? "✓ Delivered to Lovable" : m.status === "failed" ? "✕ " + (m.error || "Not sent") : "Sending…";
        row.append(s);
      }
      messagesEl.append(row);
    }
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  async function loadHistory() {
    const key = "history:" + currentKey;
    const data = await chrome.storage.local.get(key);
    history = Array.isArray(data[key]) ? data[key] : [];
    renderHistory();
  }
  function saveHistory() {
    chrome.storage.local.set({ ["history:" + currentKey]: history });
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
      meta.textContent = formatSize(a.size) + (a.kind === "text" ? " · added as text" : " · uploaded to Lovable");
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

  function buildMessage(text) {
    let out = text;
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
    sendBtn.disabled = on;
    sendBtn.classList.toggle("is-loading", on);
    textarea.readOnly = on;
  }

  async function onSend() {
    if (sending) return; // no duplicate submissions
    const text = textarea.value.trim();
    if (!text) {
      showToast("Type an instruction first.", "info");
      return;
    }
    if (attachments.some((a) => a.progress < 100)) {
      showToast("Wait for attachments to finish loading.", "info");
      return;
    }
    setSending(true);
    const files = attachments.map((a) => a.name);
    const msg = { id: uid(), role: "user", text, files, status: "sending", at: Date.now() };
    addMessage(msg);
    try {
      const fullText = buildMessage(text);
      const binaries = attachments.filter((a) => a.kind === "binary").map((a) => a.file);
      await deliver(fullText, binaries);
      msg.status = "sent";
      textarea.value = "";
      autoresize();
      attachments.forEach((a) => a.preview && URL.revokeObjectURL(a.preview));
      attachments = [];
      renderAttachments();
      showToast("Delivered to Lovable.", "success");
      if (settings.sound) chime();
    } catch (e) {
      msg.status = "failed";
      msg.error = e.message || "Message submission failed.";
      showToast(msg.error, "error");
    } finally {
      saveHistory();
      renderHistory();
      setSending(false);
      textarea.focus();
    }
  }

  async function manualFallback() {
    const text = buildMessage(textarea.value.trim());
    if (!text.trim()) return showToast("Type an instruction first.", "info");
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      return showToast("Couldn't copy to the clipboard. Select the text and copy it yourself.");
    }
    const input = findChatInput();
    if (input) {
      input.focus();
      showToast("Copied. Lovable's chat box is focused — press Ctrl+V (⌘V) and send.", "info");
    } else {
      showToast("Copied. Open Lovable's chat box, paste it with Ctrl+V (⌘V) and send.", "info");
    }
  }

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

  // ---------------------------------------------------------------- events
  bubble.addEventListener("click", openPanel);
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
  textarea.addEventListener("input", autoresize);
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
      const input = findChatInput();
      sendResponse({
        ok: true,
        projectId: projectId(),
        page: projectId() ? "editor" : "home",
        chatInputFound: !!input,
        loggedOut: !input && looksLoggedOut(),
        version: VERSION,
      });
    } else if (msg.type === "openPanel") {
      openPanel();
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
    if (changes["history:" + currentKey] && !changes["history:" + currentKey].newValue) {
      history = [];
      renderHistory();
    }
  });

  // ---------------------------------------------------------------- boot
  (async () => {
    const data = await chrome.storage.local.get("settings");
    settings = { ...DEFAULTS, ...(data.settings || {}) };
    mount();
    applySettings();
    updateTarget();
    await loadHistory();
    renderAttachments();
    if (settings.autoOpen && settings.bubbleEnabled) openPanel();
    chrome.runtime.sendMessage({ type: "contentReady" }).catch(() => {});
  })();
})();

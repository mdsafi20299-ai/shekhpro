/* Scoped host adapter. Never execute prompt text as JavaScript. */
(() => {
  const instruction = "Carry out what is required in the file.";
  const INPUTS = 'textarea, [contenteditable="true"]';
  function visible(el) {
    if (!el || !el.isConnected) return false;
    const rect = el.getBoundingClientRect();
    const style = el.ownerDocument?.defaultView?.getComputedStyle(el);
    return rect.width > 0 && rect.height > 0 && style?.display !== "none" && style?.visibility !== "hidden";
  }
  function isOurs(el) { return !!el.closest("#shekh-pro-root, #shekh-pro-inline"); }
  function usableInput(el) { return visible(el) && !isOurs(el) && !el.disabled && !el.readOnly && el.getAttribute("aria-disabled") !== "true"; }
  function acceptsPrompt(upload) {
    const accept = String(upload.getAttribute("accept") || "").toLowerCase().trim();
    return !accept || accept.split(",").some(value => [".txt", "text/plain", "text/*", "*/*"].includes(value.trim()));
  }
  function findUpload(scope, doc) {
    const within = [...scope.querySelectorAll('input[type="file"]')].filter(acceptsPrompt);
    if (within.length === 1) return within[0];
    if (within.length > 1) return null;
    const all = [...doc.querySelectorAll('input[type="file"]')].filter(el => !isOurs(el) && acceptsPrompt(el));
    return all.length === 1 ? all[0] : null;
  }
  function sendControls(scope) {
    return [...scope.querySelectorAll('button, [role="button"], input[type="submit"]')]
      .filter(el => {
        if (!visible(el) || isOurs(el)) return false;
        const label = [el.getAttribute("aria-label"), el.getAttribute("title"), el.getAttribute("data-testid"), el.innerText, el.textContent]
          .filter(Boolean).join(" ").toLowerCase();
        return el.matches('button[type="submit"], input[type="submit"]') || /\bsend\b|\bsubmit\b/.test(label) || !!el.querySelector('svg.lucide-arrow-up, svg.lucide-send, svg.lucide-arrow-up-right');
      });
  }
  function actionControls(scope) {
    return [...scope.querySelectorAll('button, [role="button"], input[type="submit"]')].filter(el => visible(el) && !isOurs(el));
  }
  function ancestors(input, doc) {
    const list = [];
    let node = input.parentElement;
    let depth = 0;
    while (node && node !== doc.body && depth < 12) {
      list.push(node);
      node = node.parentElement;
      depth += 1;
    }
    return list;
  }
  function composer(doc = document) {
    const inputs = [...doc.querySelectorAll(INPUTS)].filter(usableInput);
    const candidates = [];
    for (const input of inputs) {
      const scopes = ancestors(input, doc);
      let candidate = null;
      for (const scope of scopes) {
        const editors = [...scope.querySelectorAll(INPUTS)].filter(usableInput);
        if (editors.length !== 1 || editors[0] !== input) continue;
        const sends = sendControls(scope);
        if (sends.length === 1) {
          candidate = { input, scope, upload: findUpload(scope, doc), send: sends[0] };
          break;
        }
      }
      if (!candidate) {
        for (const scope of scopes) {
          const editors = [...scope.querySelectorAll(INPUTS)].filter(usableInput);
          if (editors.length !== 1 || editors[0] !== input) continue;
          const hinted = scope.matches('form, [data-testid*="chat-input" i], [data-testid*="composer" i], [aria-label*="ask" i]');
          const upload = findUpload(scope, doc);
          if (hinted || upload || actionControls(scope).length) {
            candidate = { input, scope, upload, send: null };
            break;
          }
        }
      }
      if (candidate) candidates.push(candidate);
    }
    const ready = candidates.filter(candidate => candidate.send);
    if (ready.length === 1) return ready[0];
    if (ready.length > 1) return null;
    return candidates.length === 1 ? candidates[0] : null;
  }
  function modeName(el) {
    const raw = norm(el.getAttribute("aria-label") || el.getAttribute("title") || el.innerText || el.textContent || "");
    const label = raw.toLowerCase().replace(/[▾⌄⌄]/g, "").trim();
    if (/^build(?:\s+mode)?$/.test(label)) return "build";
    if (/^chat(?:\s+mode)?$/.test(label)) return "chat";
    if (/^plan(?:\\s+mode)?$/.test(label)) return "plan";
    return "";
  }
  /** Select and verify the exact visible Lovable mode; never guess when controls are ambiguous. */
  async function ensureMode(target = "build", { doc = document, timeout = 3000 } = {}) {
    const desired = ["build", "chat", "plan"].includes(String(target).toLowerCase()) ? String(target).toLowerCase() : "build";
    const current = composer(doc);
    if (!current) return false;
    const controls = [...current.scope.querySelectorAll('button, [role="button"]')].filter(el => visible(el) && !isOurs(el));
    if (controls.some(el => modeName(el) === desired)) return true;
    const selector = controls.find(el => ["build", "chat", "plan"].includes(modeName(el)));
    if (!selector) return false;
    selector.click();
    const started = Date.now();
    while (Date.now() - started < timeout) {
      const menus = [...doc.querySelectorAll('[role="menu"], [role="listbox"]')].filter(visible);
      let options = menus.flatMap(menu => [...menu.querySelectorAll('[role="menuitem"], [role="option"], button, [role="button"]')])
        .filter(el => visible(el) && !isOurs(el) && modeName(el) === desired);
      if (!options.length) {
        options = [...doc.querySelectorAll('[role="menuitem"], [role="option"], button, [role="button"]')]
          .filter(el => visible(el) && !isOurs(el) && el !== selector && modeName(el) === desired);
      }
      const semanticOptions = options.filter(el => el.matches('[role="menuitem"], [role="option"]'));
      if (semanticOptions.length) options = semanticOptions;
      if (options.length === 1) {
        options[0].click();
        await sleep(150);
        const updated = composer(doc);
        return !!updated && [...updated.scope.querySelectorAll('button, [role="button"]')]
          .filter(el => visible(el) && !isOurs(el)).some(el => modeName(el) === desired);
      }
      if (options.length > 1) return false;
      await sleep(100);
    }
    return false;
  }
  async function ensureBuild(options = {}) { return ensureMode("build", options); }
  const text = el => 'value' in el ? el.value : el.textContent || '';
  function write(input, value) {
    input.focus();
    if ('value' in input) {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
      if (!setter) throw new Error('Unsupported Lovable input. Attach Prompt.txt manually.');
      setter.call(input, value);
    } else {
      // Rich editors: insertText keeps their own state in sync; fall back to plain text.
      const ok = typeof document.execCommand === "function" && document.execCommand("insertText", false, value);
      if (!ok || !(input.textContent || "").trim()) input.textContent = value;
    }
    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: value }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const norm = v => String(v || "").replace(/\s+/g, " ").trim();
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  /** Attach Prompt.txt and write the message in Lovable's Ask Bar. Sending is a separate step (send). */
  async function attach(file, { doc = document, timeout = 15000, message = instruction, onStatus = () => {} } = {}) {
    onStatus("detecting");
    const target = composer(doc);
    if (!target) throw new Error('Lovable composer not found or ambiguous. Download Prompt.txt and attach it manually.');
    if (!target.upload) throw new Error('Lovable file upload control was not found. Download Prompt.txt and attach it manually.');
    if (text(target.input).trim() || target.upload.files?.length || /Prompt\.txt/i.test(target.scope.textContent || '')) {
      throw new Error('Lovable already has a draft or file. Clear or send it first; nothing was overwritten.');
    }
    const accept = target.upload.accept.toLowerCase();
    if (accept && !accept.split(',').some(a => ['.txt', 'text/plain', 'text/*', '*/*'].includes(a.trim()))) {
      throw new Error('This Lovable uploader does not accept TXT files. Download Prompt.txt and attach it manually.');
    }
    onStatus("attaching");
    const dt = new DataTransfer(); dt.items.add(file);
    target.upload.files = dt.files;
    target.upload.dispatchEvent(new Event('change', { bubbles: true }));
    onStatus("verifying");
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const current = composer(doc);
      if (!current || current.input !== target.input) throw new Error('Lovable composer changed. Check its draft before trying again.');
      if (hasChip(current.scope, file.name)) {
        if (!text(current.input).trim()) write(current.input, message);
        if (norm(text(current.input)) !== norm(message)) throw new Error('Lovable draft changed. Review it before sending.');
        onStatus("ready");
        return { attached: true, input: current.input, fileName: file.name };
      }
      await sleep(100);
    }
    throw new Error('Prompt.txt did not appear in Lovable. Attach it manually; no automatic retry.');
  }
  /** Presses Lovable's Send exactly once, only while our Prompt.txt and message are the draft. */
  async function send(fileName, { doc = document, timeout = 8000 } = {}) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const c = composer(doc);
      if (!c || !c.send || !hasChip(c.scope, fileName) || !text(c.input).trim()) throw new Error('Lovable draft changed before sending. Check it and press Send yourself.');
      if (!c.send.disabled && c.send.getAttribute('aria-disabled') !== 'true') { c.send.click(); return true; }
      await sleep(150);
    }
    throw new Error('Lovable Send stayed disabled. Prompt.txt is attached — press Send yourself.');
  }
  function hasChip(scope, name) {
    return [...scope.querySelectorAll('*')].some(el => !['INPUT', 'TEXTAREA'].includes(el.tagName) && visible(el) && el.textContent?.trim() === name);
  }
  /** Resolves "sent" once the user pressed Lovable Send (draft and file left the composer), "cancelled" if the file was removed but text stayed. */
  async function waitForUserSend(fileName, { doc = document, timeout = 30 * 60000, signal } = {}) {
    const start = Date.now();
    while (Date.now() - start < timeout && !signal?.aborted) {
      const c = composer(doc);
      if (c) {
        const chip = hasChip(c.scope, fileName), draft = text(c.input).trim();
        if (!chip && !draft) return "sent";
        if (!chip && draft) return "cancelled";
      }
      await sleep(400);
    }
    return "timeout";
  }
  /** Lovable shows a Stop control while its AI is working. */
  function working(doc = document) {
    return [...doc.querySelectorAll('button[aria-label*="stop" i], button[title*="stop" i], [data-testid*="stop" i]')]
      .some(el => visible(el) && !el.closest('#shekh-pro-root'));
  }
  /** "completed" only after Lovable was seen working and then stayed idle; otherwise "unverified" (no charge). */
  async function waitForCompletion({ doc = document, startWithin = 90000, timeout = 30 * 60000, idleMs = 5000, sawWorking = false, baselineReply = "", baselineReplyCount = 0, onWorking = () => {}, signal } = {}) {
    const start = Date.now(); let idleSince = 0;
    while (Date.now() - start < timeout && !signal?.aborted) {
      if (working(doc)) { if (!sawWorking) { sawWorking = true; onWorking(); } idleSince = 0; }
      else if (sawWorking) {
        idleSince ||= Date.now();
        if (Date.now() - idleSince >= idleMs) {
          const current = replyState(doc);
          if (current.count > baselineReplyCount || (current.text && current.text !== baselineReply)) return "completed";
          return "unverified";
        }
      }
      else if (Date.now() - start > startWithin) return "unverified";
      await sleep(500);
    }
    return "unverified";
  }
  /** Best-effort read of Lovable's newest reply text (read-only). Returns "" when it can't be found. */
  function replyState(doc = document) {
    const sel = '[data-message-role="assistant"], [data-role="assistant"], [data-testid*="assistant" i], [data-author="assistant"]';
    const els = [...doc.querySelectorAll(sel)].filter(el => visible(el) && !el.closest('#shekh-pro-root'));
    const last = els[els.length - 1];
    return { count: els.length, text: last ? String(last.innerText || last.textContent || "").trim().slice(0, 8000) : "" };
  }
  const lastReply = (doc = document) => replyState(doc).text;
  globalThis.ShekhHostBridge = { instruction, composer, ensureMode, ensureBuild, attach, send, waitForUserSend, waitForCompletion, working, replyState, lastReply };
})();
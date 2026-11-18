/* Scoped host adapter. Never execute prompt text as JavaScript. */
(() => {
  const instruction = "Carry out what is required in the file.";
  function visible(el) {
    return !!el && el.isConnected && el.getBoundingClientRect().width > 0 && getComputedStyle(el).display !== "none" && getComputedStyle(el).visibility !== "hidden";
  }
  function composer(doc = document) {
    const candidates = [...doc.querySelectorAll('textarea, [contenteditable="true"][role="textbox"], .tiptap[contenteditable="true"]')]
      .filter(el => visible(el) && !el.closest('#shekh-pro-root') && !el.disabled && !el.readOnly)
      .map(input => {
        const scope = input.closest('form') || input.closest('[data-testid="chat-input"]');
        if (!scope) return null;
        const uploads = [...scope.querySelectorAll('input[type="file"]')];
        const sends = [...scope.querySelectorAll('button[type="submit"], button[aria-label*="send" i], button[title*="send" i]')].filter(visible);
        return uploads.length === 1 && sends.length === 1 ? { input, scope, upload: uploads[0], send: sends[0] } : null;
      }).filter(Boolean);
    return candidates.length === 1 ? candidates[0] : null;
  }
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
      if (!c || !hasChip(c.scope, fileName) || !text(c.input).trim()) throw new Error('Lovable draft changed before sending. Check it and press Send yourself.');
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
  async function waitForCompletion({ doc = document, startWithin = 90000, timeout = 30 * 60000, idleMs = 5000, sawWorking = false, onWorking = () => {}, signal } = {}) {
    const start = Date.now(); let idleSince = 0;
    while (Date.now() - start < timeout && !signal?.aborted) {
      if (working(doc)) { if (!sawWorking) { sawWorking = true; onWorking(); } idleSince = 0; }
      else if (sawWorking) { idleSince ||= Date.now(); if (Date.now() - idleSince >= idleMs) return "completed"; }
      else if (Date.now() - start > startWithin) return "unverified";
      await sleep(500);
    }
    return "unverified";
  }
  /** Best-effort read of Lovable's newest reply text (read-only). Returns "" when it can't be found. */
  function lastReply(doc = document) {
    const sel = '[data-message-role="assistant"], [data-role="assistant"], [data-testid*="assistant" i], [data-author="assistant"]';
    const els = [...doc.querySelectorAll(sel)].filter(el => visible(el) && !el.closest('#shekh-pro-root'));
    const last = els[els.length - 1];
    return last ? String(last.innerText || last.textContent || "").trim().slice(0, 8000) : "";
  }
  globalThis.ShekhHostBridge = { instruction, composer, attach, send, waitForUserSend, waitForCompletion, working, lastReply };
})();
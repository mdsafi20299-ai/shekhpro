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
  async function submit(file, { doc = document, timeout = 15000, message = instruction, onStatus = () => {} } = {}) {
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
    // Wait for the host to render the attachment and finish its upload, not just input.files.
    onStatus("verifying");
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const current = composer(doc);
      if (!current || current.input !== target.input) throw new Error('Lovable composer changed. Check its draft before trying again.');
      const attached = [...current.scope.querySelectorAll('*')].some(el => !['INPUT', 'TEXTAREA'].includes(el.tagName) && visible(el) && el.textContent?.trim() === file.name);
      if (attached) {
        if (!text(current.input).trim()) write(current.input, message);
        if (norm(text(current.input)) !== norm(message)) throw new Error('Lovable draft changed. Review it and send manually.');
        const uploading = current.scope.querySelector('[aria-busy="true"], [role="progressbar"]');
        if (!uploading && !current.send.disabled && current.send.getAttribute('aria-disabled') !== 'true') {
          onStatus("sending");
          current.send.click();
          return { submitted: true }; // Click requested; never claim AI completion or successful project edits.
        }
      }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error('Upload/send did not become ready. Check the Lovable draft and send manually; no automatic retry.');
  }
  globalThis.ShekhHostBridge = { instruction, composer, submit };
})();
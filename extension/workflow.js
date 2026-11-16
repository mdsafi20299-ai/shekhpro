/* Browser-safe workflow rules; no host-page writes or private credentials. */
(function (root) {
  const rules = {
    canSend(prepared, text, busy) { return !busy && !!prepared && prepared.text === text && (prepared.engine === "internal" || prepared.attached === true || prepared.injected === true); },
    servers: { primary: "https://shekhpro.lovable.app", secondary: "https://project--b3f0420e-5246-48a7-b17d-99da206e483d.lovable.app" },
    serverOrder(choice) { return choice === "secondary" ? ["secondary", "primary"] : ["primary", "secondary"]; },
    shouldFailover(status) { return status === 0 || status === 404 || status >= 500; },
    lovableMessage(text) { return "🔵 Shekh Pro ✓\n\n" + String(text || "").trim(); },
    injectText(input, text) {
      if (!input) return false;
      input.focus();
      if (input.tagName === "TEXTAREA" || input.tagName === "INPUT") {
        const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), "value")?.set;
        setter ? setter.call(input, text) : (input.value = text);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
        return input.value === text;
      }
      const sel = input.ownerDocument.getSelection(); const range = input.ownerDocument.createRange();
      range.selectNodeContents(input); sel.removeAllRanges(); sel.addRange(range);
      if (!input.ownerDocument.execCommand("insertText", false, text)) { input.textContent = text; input.dispatchEvent(new InputEvent("input", { bubbles: true, data: text })); }
      return input.textContent.trim().length > 0;
    },
    attachFile(input, file) {
      const fileInput = input?.closest("form")?.querySelector('input[type="file"]');
      if (!fileInput) return false;
      try { const dt = new DataTransfer(); dt.items.add(file); fileInput.files = dt.files; fileInput.dispatchEvent(new Event("change", { bubbles: true })); return true; } catch (_) { return false; }
    },
    sendButton(input) {
      const form = input?.closest("form"); if (!form) return null;
      const btn = form.querySelector('button[type="submit"]') || [...form.querySelectorAll("button")].find(b => /send|submit/i.test((b.getAttribute("aria-label") || "") + " " + (b.textContent || "")));
      return btn && !btn.disabled && btn.getAttribute("aria-disabled") !== "true" ? btn : null;
    },
    promptFile(text) { return new File([text], "Prompt.txt", { type: "text/plain" }); },
    compatibleComposer(doc) {
      const inputs = [...doc.querySelectorAll('textarea[name="chatinput"], form textarea, form [contenteditable="true"]')].filter(el => el.offsetParent !== null);
      return inputs.length === 1 ? inputs[0] : null;
    },
    hasPromptAttachment(input) {
      const form = input?.closest("form");
      return !!form && [...form.querySelectorAll('[data-attachment], [title], [aria-label], button, span')].some(el => /(^|\s)Prompt\.txt(\s|$)/.test([el.textContent, el.getAttribute("title"), el.getAttribute("aria-label")].filter(Boolean).join(" ")));
    },
    newerVersion(latest, current) {
      const a = String(latest || "").split(".").map(n => parseInt(n, 10) || 0), b = String(current || "").split(".").map(n => parseInt(n, 10) || 0);
      for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d > 0; }
      return false;
    },
    engineeredPrompt(kind, fields, text) {
      const lines = [kind === "improve" ? "Improve this existing prompt into an optimized master prompt." : "Generate an optimized master prompt from this idea."];
      const labels = { projectType: "Project type", platform: "Development platform", language: "Programming language", context: "Project context", output: "Desired output" };
      for (const k of Object.keys(labels)) if (fields && String(fields[k] || "").trim()) lines.push(labels[k] + ": " + String(fields[k]).trim());
      lines.push("", kind === "improve" ? "Prompt to improve:" : "Idea:", text);
      return lines.join("\n");
    },
    safeFilename(name, lang, index) {
      const ext = { js: "js", jsx: "jsx", ts: "ts", tsx: "tsx", javascript: "js", typescript: "ts", html: "html", css: "css", json: "json", sql: "sql", py: "py", python: "py", bash: "sh", sh: "sh", md: "md", yaml: "yml", yml: "yml" }[String(lang || "").toLowerCase()] || "txt";
      const base = String(name || "").split(/[\\/]/).pop().replace(/[^\w.\-]/g, "").replace(/^\.+/, "").slice(0, 80);
      return base && /\.[a-z0-9]{1,8}$/i.test(base) ? base : "shekh-pro-" + (index + 1) + "." + ext;
    },
    codeBlocks(text) {
      const src = String(text || ""), out = [], re = /```([^\n`]*)\n([\s\S]*?)```/g;
      let m;
      while ((m = re.exec(src))) {
        const info = m[1].trim().split(/\s+/), lang = (info[0] || "").split(":")[0];
        let file = (info[0] || "").includes(":") ? info[0].split(":").slice(1).join(":") : info.slice(1).join(" ").replace(/^(title|file(name)?)=/i, "").replace(/["']/g, "");
        if (!file) { const prev = src.slice(0, m.index).trimEnd().split("\n").pop() || ""; const f = prev.match(/([\w.\-/]+\.[a-z0-9]{1,8})\b/i); if (f) file = f[1]; }
        out.push({ lang, path: file || "", filename: rules.safeFilename(file, lang, out.length), code: m[2].replace(/\n$/, "") });
      }
      return out;
    },
    errorReport(lines) {
      const seen = new Set(), keep = [];
      for (const raw of lines || []) { const line = String(raw || "").replace(/\s+\n/g, "\n").trim().slice(0, 800); if (line && !seen.has(line)) { seen.add(line); keep.push(line); } }
      if (!keep.length) return "";
      return ("Fix these errors from my Lovable project:\n\n" + keep.slice(-15).join("\n\n")).slice(0, 6000);
    },
  };
  root.ShekhWorkflow = rules;
})(globalThis);
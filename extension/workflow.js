/* Browser-safe workflow rules; no host-page writes or private credentials. */
(function (root) {
  const rules = {
    canSend(prepared, text, busy) { return !busy && !!prepared && prepared.engine === "lovable" && prepared.text === text && prepared.file?.name === "prompt.txt"; },
    isDuplicate(text, submitted) { return Array.isArray(submitted) && submitted.includes(String(text || "")); },
    brandedMessage(prompt, mode = "build") {
      const src = String(prompt || "").trim();
      const preview = src.length > 800 ? src.slice(0, 800) + " …" : src;
      const instructions = {
        build: "Implement the requested project changes in Lovable Build mode.",
        plan: "Create a clear, actionable implementation plan from the attached prompt. Do not claim that project files were changed.",
        chat: "Answer in Lovable Chat mode with guidance or code examples. Do not claim that project files were changed or that a Build was executed.",
      };
      const instruction = instructions[this.lovableMode(mode)];
      return ["*Shekh Pro ...*", "Powered by Shekh Pro Extension", "", instruction, "", "Prompt preview:", preview].join("\\n");
    },
    creditCost: 2,
    /** "lovable" = Prompt.txt in Lovable's Ask Bar; the legacy no-editor mode is not exposed in the current UI. */
    engines: ["lovable", "shekh"],
    lovableMode(value) { return ["build", "plan", "chat"].includes(String(value || "").toLowerCase()) ? String(value).toLowerCase() : "build"; },
    engine(value) { return value === "shekh" ? "shekh" : "lovable"; },
    /** Lovable editor credits: zero only when no editor request is sent; otherwise the extension cannot read the amount. */
    lovableCreditsUsed(engine) { return engine === "shekh" ? 0 : null; },
    canRunInternal(text, busy, credits, unlimited) { return !busy && !!String(text || "").trim() && (!!unlimited || Number(credits) >= 2); },
    /** Shekh Pro credits are charged only after Lovable was seen working and then finished. */
    shouldCharge(outcome) { return outcome === "completed"; },
    jobId() { return "sp-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8); },
    servers: { primary: "https://shekhpromt.lovable.app", secondary: "https://project--4490a23d-6fd7-41e9-9de0-a62577e8dc03.lovable.app" },
    serverOrder(choice) { return choice === "secondary" ? ["secondary", "primary"] : ["primary", "secondary"]; },
    shouldFailover(status) { return status === 0 || status === 404 || status >= 500; },
    promptFile(text) { return new File([new TextEncoder().encode(String(text))], "prompt.txt", { type: "text/plain;charset=utf-8" }); },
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
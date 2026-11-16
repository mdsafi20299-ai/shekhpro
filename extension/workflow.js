/* Browser-safe workflow rules; no host-page writes or private credentials. */
(function (root) {
  const rules = {
    canSend(prepared, text, busy) { return !busy && !!prepared && prepared.text === text && (prepared.engine === "internal" || prepared.attached === true); },
    promptFile(text) { return new File([text], "Prompt.txt", { type: "text/plain" }); },
    compatibleComposer(doc) {
      const inputs = [...doc.querySelectorAll('textarea[name="chatinput"], form textarea')].filter(el => el.offsetParent !== null);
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
  };
  root.ShekhWorkflow = rules;
})(globalThis);
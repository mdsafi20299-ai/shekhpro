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
  };
  root.ShekhWorkflow = rules;
})(globalThis);
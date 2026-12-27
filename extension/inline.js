/* Ask Bar integration: blue glow + one-click Prompt.txt submit. Never executes prompt text. */
(() => {
  if (globalThis.__shekhProInlineInstalled) return;
  globalThis.__shekhProInlineInstalled = true;
  const bridge = globalThis.ShekhHostBridge, workflow = globalThis.ShekhWorkflow;
  if (!bridge || !workflow) return;
  let busy = false, checking = false, glowed = null, originalGlow = null;

  const btnHost = document.createElement("span");
  btnHost.id = "shekh-pro-inline";
  btnHost.style.cssText = "all: initial; display: inline-flex; align-items: center; margin-right: 6px; vertical-align: middle;";
  const sh = btnHost.attachShadow({ mode: "open" });
  sh.innerHTML = `<style>
    :host{--brand:#2165ff;--ink:#fff;--halo:rgba(59,130,246,.45)}
    button{all:unset;box-sizing:border-box;cursor:pointer;font:700 13px/1 system-ui,sans-serif;letter-spacing:.01em;color:var(--ink);background:linear-gradient(135deg,#3985ff,var(--brand));padding:11px 16px;border-radius:999px;box-shadow:inset 0 1px 0 rgba(255,255,255,.24),0 4px 18px var(--halo);white-space:nowrap;transition:filter .15s ease,transform .15s ease}
    button:hover{filter:brightness(1.12);transform:translateY(-1px)} button:focus-visible{outline:2px solid #93c5fd;outline-offset:2px} button[disabled]{opacity:.55;cursor:wait;transform:none}
  </style><button type="button" title="Turn the Ask Bar text into Prompt.txt">Prompt.txt</button>`;
  const button = sh.querySelector("button");
  const GLOW = new Map([
    ["box-shadow", "0 0 0 2px #3985ff, 0 0 26px 8px rgba(59,130,246,.55), 0 0 64px 20px rgba(37,99,235,.32)"],
  ]);

  // Overlay (also isolated in its own Shadow DOM).
  const ovHost = document.createElement("div");
  ovHost.style.cssText = "all: initial; position: fixed; inset: 0; z-index: 2147483647; display: none;";
  const ov = ovHost.attachShadow({ mode: "open" });
  ov.innerHTML = `<style>
    .bg{position:fixed;inset:0;display:grid;place-items:center;background:rgba(2,6,23,.55);font-family:system-ui,sans-serif}
    .box{width:min(320px,86vw);background:#0b1220;color:#e2e8f0;border:1px solid #3b82f6;border-radius:16px;padding:20px;box-shadow:0 0 30px rgba(59,130,246,.55);text-align:center}
    .t{font-weight:700;font-size:15px;margin-bottom:12px}.bar{height:10px;background:#1e293b;border-radius:99px;overflow:hidden}
    .fill{height:100%;width:0;background:linear-gradient(90deg,#2563eb,#60a5fa)}.pct{margin-top:10px;font-size:22px;font-weight:800;color:#60a5fa}
    .msg{margin-top:6px;font-size:13px;color:#94a3b8;min-height:16px}
  </style><div class="bg"><div class="box"><div class="t">Shekh Pro</div><div class="bar"><div class="fill"></div></div><div class="pct">0%</div><div class="msg"></div></div></div>`;
  const toast = (text) => { const t = document.createElement("div"); t.textContent = text;
    t.style.cssText = "all:initial;position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;background:#0b1220;color:#e2e8f0;border:1px solid #3b82f6;border-radius:10px;padding:10px 14px;font:13px system-ui,sans-serif;box-shadow:0 0 16px rgba(59,130,246,.5);max-width:90vw";
    document.documentElement.appendChild(t); setTimeout(() => t.remove(), 5000); };

  function loading(ms = 3000) {
    return new Promise(resolve => {
      const fill = ov.querySelector(".fill"), pct = ov.querySelector(".pct"), msg = ov.querySelector(".msg");
      if (!ovHost.isConnected) document.documentElement.appendChild(ovHost);
      ovHost.style.display = "block"; msg.textContent = "Sending Prompt.txt…";
      const start = performance.now();
      const tick = now => {
        const p = Math.min(100, Math.round(((now - start) / ms) * 100));
        fill.style.width = p + "%"; pct.textContent = p + "%";
        if (p < 100) return requestAnimationFrame(tick);
        msg.textContent = "Sent to Lovable ✓";
        setTimeout(() => { ovHost.style.display = "none"; resolve(); }, 700);
      };
      requestAnimationFrame(tick);
    });
  }

  const text = el => ("value" in el ? el.value : el.innerText || el.textContent || "");
  function clear(input) {
    input.focus();
    if ("value" in input) {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(input, "");
    } else {
      document.execCommand("selectAll", false); document.execCommand("delete", false);
      if ((input.textContent || "").trim()) input.textContent = "";
    }
    input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "deleteContentBackward" }));
  }
  function license(action, extra = {}) { return chrome.runtime.sendMessage({ type: "license", action, ...extra }); }

  let activationHost = null;
  function showActivation() {
    if (activationHost?.isConnected) return;
    activationHost = document.createElement("div");
    activationHost.id = "shekh-pro-activation";
    const root = activationHost.attachShadow({ mode: "open" });
    root.innerHTML = `<style>
      :host{all:initial;--brand:#3985ff;--surface:#101827;--ink:#f1f5f9;--muted:#a6b4cd;--danger:#fda4af;position:fixed;inset:0;z-index:2147483647;font-family:system-ui,sans-serif}
      *{box-sizing:border-box}.backdrop{height:100%;display:grid;place-items:center;padding:20px;background:rgba(2,6,23,.76);backdrop-filter:blur(8px)}
      .card{width:min(360px,100%);max-height:90dvh;overflow:auto;padding:26px;border:1px solid var(--brand);border-radius:24px;background:var(--surface);color:var(--ink);box-shadow:0 0 45px rgba(59,130,246,.3)}
      .head{display:flex;justify-content:space-between;align-items:center}.brand{font-size:12px;font-weight:800;letter-spacing:.12em;color:var(--brand)}
      h2{font-size:23px;margin:18px 0 8px}p{font-size:13px;line-height:1.6;color:var(--muted);margin:0 0 22px}
      label{display:block;font-size:13px;font-weight:650;margin-bottom:8px}input{width:100%;border:1px solid var(--muted);border-radius:12px;background:transparent;color:var(--ink);padding:14px;font:14px system-ui}
      button{cursor:pointer;font:700 14px system-ui}.close{border:0;background:transparent;color:var(--muted);width:36px;height:36px;font-size:24px}
      .activate{width:100%;margin-top:14px;padding:13px;border:0;border-radius:999px;background:linear-gradient(135deg,var(--brand),#2165ff);color:var(--ink);box-shadow:0 5px 20px rgba(59,130,246,.3)}
      button:disabled{opacity:.55;cursor:wait}input:focus-visible,button:focus-visible{outline:2px solid var(--brand);outline-offset:3px}
      .message{font-size:13px;line-height:1.5;margin-top:14px;color:var(--muted)}.message[data-error=true]{color:var(--danger)}
    </style><div class="backdrop"><section class="card" role="dialog" aria-modal="true" aria-labelledby="activation-title">
      <div class="head"><span class="brand">SHEKH PRO</span><button class="close" type="button" aria-label="Close activation">×</button></div>
      <h2 id="activation-title">Activate your license</h2><p>Your prompt stays in the Ask Bar. Activate your key first, then tap Prompt.txt again to send.</p>
      <form><label for="license-key">Your Licence Key</label><input id="license-key" type="password" placeholder="Enter your licence key" autocomplete="off" required>
      <button class="activate" type="submit">Active</button><div class="message" role="status" aria-live="polite"></div></form>
    </section></div>`;
    const host = activationHost, input = root.querySelector("input"), submit = root.querySelector(".activate"), closeButton = root.querySelector(".close"), message = root.querySelector(".message");
    let submitting = false;
    const close = () => { if (submitting) return; input.value = ""; host.remove(); activationHost = null; button.focus(); };
    closeButton.addEventListener("click", close);
    root.addEventListener("keydown", event => {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); }
      if (event.key === "Tab") {
        const controls = [closeButton, input, submit].filter(el => !el.disabled);
        const index = controls.indexOf(root.activeElement);
        event.preventDefault(); controls[(index + (event.shiftKey ? -1 : 1) + controls.length) % controls.length].focus();
      }
    });
    root.querySelector("form").addEventListener("submit", async event => {
      event.preventDefault();
      if (submitting || !input.value.trim()) return;
      submitting = true; submit.disabled = true; closeButton.disabled = true; input.disabled = true;
      message.dataset.error = "false"; message.textContent = "Activating…";
      try {
        const result = await license("activate", { code: input.value.trim() });
        if (!result?.active || result.error) throw new Error(result?.error || "This key could not be activated. Check your key and try again.");
        submitting = false; close();
        toast("License active. Tap Prompt.txt again to send your draft.");
      } catch (error) {
        message.dataset.error = "true"; message.textContent = error instanceof Error ? error.message : "Activation failed. Try again.";
      } finally {
        submitting = false; submit.disabled = false; closeButton.disabled = false; input.disabled = false;
        if (host.isConnected) input.focus();
      }
    });
    document.documentElement.appendChild(host); input.focus();
  }

  async function onClick() {
    if (busy || checking || activationHost?.isConnected) return;
    let c = bridge.composer();
    if (!c) return toast("Lovable Ask Bar not found.");
    const prompt = text(c.input).trim();
    if (!prompt) return toast("Write your request in the Ask Bar first.");
    checking = true;
    const lic = await license("status").catch(() => null);
    checking = false;
    if (!lic?.active) return showActivation();
    if (!lic.unlimited && Number(lic.credits) < workflow.creditCost) { toast("Not enough Shekh Pro credits."); try { window.open("https://shekhpromt.lovable.app/plan", "_blank"); } catch (_) {} return; }
    const savedMode = await chrome.storage.local.get("lovableMode");
    const lovableMode = ["build", "plan", "chat"].includes(savedMode.lovableMode) ? savedMode.lovableMode : "build";
    try {
      if (typeof bridge.ensureMode !== "function" || !(await bridge.ensureMode(lovableMode))) {
        return toast("Could not verify " + lovableMode.toUpperCase() + " mode. Choose it manually and try again.");
      }
    } catch (_) { return toast("Could not verify " + lovableMode.toUpperCase() + " mode. Choose it manually and try again."); }
    c = bridge.composer();
    if (!c || text(c.input).trim() !== prompt) return toast("The Ask Bar changed. Review your draft and try again.");
    busy = true; button.disabled = true;
    const file = workflow.promptFile(prompt), jobId = workflow.jobId(), startedAt = Date.now(), requestId = crypto.randomUUID();
    const baseline = bridge.replyState?.() || { text: bridge.lastReply(), count: 0 };
    try {
      clear(c.input);
      await new Promise(r => setTimeout(r, 120));
      await bridge.attach(file, { message: workflow.brandedMessage(prompt) });
      await bridge.send(file.name);
    } catch (e) {
      busy = false; button.disabled = false;
      const again = bridge.composer(); if (again && !text(again.input).trim()) { again.input.focus(); document.execCommand("insertText", false, prompt); }
      return toast(e.message);
    }
    const job = { jobId, requestId, text: prompt, fileName: file.name, startedAt, baselineReply: baseline.text, baselineReplyCount: baseline.count, stage: "sent", sentAt: Date.now() };
    await chrome.storage.local.set({ pendingJob: job }).catch(() => {});
    toast("Prompt.txt sent to Lovable. Shekh Pro will verify completion before charging.");
    const tracking = globalThis.ShekhProContentWorkflow?.trackSentJob?.(job);
    try {
      await loading(3000);
      if (tracking) await tracking;
      else toast("Sent, but completion tracking is unavailable. No Shekh Pro credit was charged.");
    } catch (_) {
      toast("Sent, but completion could not be verified. No Shekh Pro credit was charged.");
    } finally {
      busy = false; button.disabled = false;
    }
  }
  button.addEventListener("click", onClick);

  function place() {
    const c = bridge.composer();
    const box = c?.scope || null;
    if (glowed && (glowed !== box || !glowed.isConnected)) {
      for (const [property, value] of GLOW) {
        if (glowed.style.getPropertyValue(property) !== value) continue;
        const old = originalGlow?.get(property);
        if (old?.value) glowed.style.setProperty(property, old.value, old.priority);
        else glowed.style.removeProperty(property);
      }
      glowed = null;
      originalGlow = null;
    }
    if (!c) { btnHost.remove(); return; }
    if (glowed !== box) {
      originalGlow = new Map([...GLOW.keys()].map(property => [property, {
        value: box.style.getPropertyValue(property),
        priority: box.style.getPropertyPriority(property),
      }]));
      glowed = box;
    }
    for (const [property, value] of GLOW) box.style.setProperty(property, value, "important");
    const anchor = c.send || [...box.querySelectorAll('button')].find(el => /stop/i.test([el.getAttribute('aria-label'), el.getAttribute('title'), el.getAttribute('data-testid')].join(' ')));
    button.disabled = busy || !c.send;
    if (!anchor?.isConnected || !anchor.parentElement) { btnHost.remove(); return; }
    if (btnHost.parentElement !== anchor.parentElement || btnHost.nextElementSibling !== anchor) {
      anchor.parentElement.insertBefore(btnHost, anchor);
    }
  }
  let queued = false;
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; place(); }); } })
    .observe(document.documentElement, { childList: true, subtree: true });
  place();
})();

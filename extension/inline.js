/* Ask Bar integration: blue glow + one-click Prompt.txt submit. Never executes prompt text. */
(() => {
  if (globalThis.__shekhProInlineInstalled) return;
  globalThis.__shekhProInlineInstalled = true;
  const bridge = globalThis.ShekhHostBridge, workflow = globalThis.ShekhWorkflow;
  if (!bridge || !workflow) return;
  const MARK = "Shekhpro";
  let busy = false, glowed = null, originalGlow = null;

  const btnHost = document.createElement("span");
  btnHost.id = "shekh-pro-inline";
  btnHost.style.cssText = "all: initial; display: inline-flex; align-items: center; margin-right: 6px; vertical-align: middle;";
  const sh = btnHost.attachShadow({ mode: "open" });
  sh.innerHTML = `<style>
    button{all:unset;box-sizing:border-box;cursor:pointer;font:650 13px/1 system-ui,sans-serif;letter-spacing:.01em;color:#fff;background:linear-gradient(135deg,#2563eb,#4f46e5);padding:9px 14px;border-radius:999px;box-shadow:0 4px 14px rgba(59,130,246,.34);white-space:nowrap;transition:filter .15s ease,transform .15s ease}
    button:hover{filter:brightness(1.12);transform:translateY(-1px)} button:focus-visible{outline:2px solid #93c5fd;outline-offset:2px} button[disabled]{opacity:.55;cursor:wait;transform:none}
  </style><button type="button" title="Turn the Ask Bar text into Prompt.txt">Prompt.txt</button>`;
  const button = sh.querySelector("button");
  const GLOW = new Map([
    ["box-shadow", "0 0 22px 7px rgba(59,130,246,.68), 0 0 44px 15px rgba(59,130,246,.38)"],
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

  async function onClick() {
    if (busy) return;
    let c = bridge.composer();
    if (!c) return toast("Lovable Ask Bar not found.");
    const prompt = text(c.input).trim();
    if (!prompt) return toast("Write your request in the Ask Bar first.");
    const lic = await license("status").catch(() => null);
    if (!lic?.active) return toast("Activate your Shekh Pro key from the extension popup first.");
    if (!lic.unlimited && Number(lic.credits) < workflow.creditCost) { toast("Not enough Shekh Pro credits."); try { window.open("https://shekhpro.lovable.app/plan", "_blank"); } catch (_) {} return; }
    try {
      if (typeof bridge.ensureBuild === "function" && !(await bridge.ensureBuild())) return toast("Could not select Build mode. Choose Build manually and try again.");
    } catch (_) { return toast("Could not select Build mode. Choose Build manually and try again."); }
    c = bridge.composer();
    if (!c || text(c.input).trim() !== prompt) return toast("The Ask Bar changed. Review your draft and try again.");
    busy = true; button.disabled = true;
    const file = workflow.promptFile(prompt), jobId = workflow.jobId(), startedAt = Date.now(), requestId = crypto.randomUUID();
    const baseline = bridge.replyState?.() || { text: bridge.lastReply(), count: 0 };
    try {
      clear(c.input);
      await new Promise(r => setTimeout(r, 120));
      await bridge.attach(file, { message: MARK });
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

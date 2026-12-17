/* Ask Bar integration: blue glow + blue Prompt.txt button beside Lovable Send. Never executes prompt text. */
(() => {
  if (globalThis.__shekhProInlineInstalled) return;
  globalThis.__shekhProInlineInstalled = true;
  const bridge = globalThis.ShekhHostBridge, workflow = globalThis.ShekhWorkflow;
  if (!bridge || !workflow) return;
  const MARK = "Shekhpro";
  let busy = false, glowed = null, originalGlow = null;

  const btnHost = document.createElement("span");
  btnHost.id = "shekh-pro-inline";
  btnHost.style.cssText = "all: initial; display: inline-flex; align-items: center; margin-right: 6px;";
  const sh = btnHost.attachShadow({ mode: "open" });
  sh.innerHTML = `<style>
    button{all:unset;cursor:pointer;font:600 12px/1 system-ui,sans-serif;color:#fff;background:linear-gradient(135deg,#2563eb,#3b82f6);padding:7px 10px;border-radius:999px;box-shadow:0 0 10px rgba(59,130,246,.7);white-space:nowrap}
    button:hover{filter:brightness(1.12)} button[disabled]{opacity:.55;cursor:wait}
  </style><button type="button" title="Turn the Ask Bar text into Prompt.txt">Prompt.txt</button>`;
  const button = sh.querySelector("button");
  const GLOW = new Map([
    ["box-shadow", "0 0 0 1.5px #3b82f6, 0 0 24px 5px rgba(59,130,246,.72)"],
    ["outline", "2px solid rgba(59,130,246,.9)"],
    ["outline-offset", "3px"],
    ["border-radius", "18px"],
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
      ovHost.style.display = "block"; msg.textContent = "Injecting script…";
      const start = performance.now();
      const tick = now => {
        const p = Math.min(100, Math.round(((now - start) / ms) * 100));
        fill.style.width = p + "%"; pct.textContent = p + "%";
        if (p < 100) return requestAnimationFrame(tick);
        msg.textContent = "Script injected ✓";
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

  async function saveHistory(entry) {
    const m = location.pathname.match(/^\/projects\/([^/?#]+)/);
    const key = "history:" + (m ? "project:" + decodeURIComponent(m[1]) : "home");
    const data = await chrome.storage.local.get(key);
    const list = Array.isArray(data[key]) ? data[key] : [];
    list.push(entry); await chrome.storage.local.set({ [key]: list.slice(-200) });
  }

  async function onClick() {
    if (busy) return;
    const c = bridge.composer();
    if (!c) return toast("Lovable Ask Bar not found.");
    const prompt = text(c.input).trim();
    if (!prompt) return toast("Write your request in the Ask Bar first.");
    const lic = await license("status").catch(() => null);
    if (!lic?.active) return toast("Activate your Shekh Pro key from the extension popup first.");
    if (!lic.unlimited && Number(lic.credits) < workflow.creditCost) { toast("Not enough Shekh Pro credits."); try { window.open("https://shekhpro.lovable.app/plan", "_blank"); } catch (_) {} return; }
    busy = true; button.disabled = true;
    const file = workflow.promptFile(prompt), jobId = workflow.jobId(), startedAt = Date.now();
    try {
      clear(c.input);
      await new Promise(r => setTimeout(r, 120));
      await bridge.attach(file, { message: MARK });
    } catch (e) {
      busy = false; button.disabled = false;
      const again = bridge.composer(); if (again && !text(again.input).trim()) { again.input.focus(); document.execCommand("insertText", false, prompt); }
      return toast(e.message);
    }
    toast("Prompt.txt ready — press Lovable Send.");
    const sent = await bridge.waitForUserSend(file.name);
    if (sent !== "sent") { busy = false; button.disabled = false; return; }
    await loading(3000);
    const outcome = await bridge.waitForCompletion({});
    let creditStatus = "0 credits", submissionStatus = "Submitted";
    if (workflow.shouldCharge(outcome)) {
      submissionStatus = "Completed";
      const r = await license("prepare", { requestId: crypto.randomUUID(), text: prompt }).catch(e => ({ error: e.message }));
      creditStatus = r?.error ? "Charge failed" : "2 credits";
    }
    await saveHistory({ role: "user", text: prompt, engine: "lovable", response: submissionStatus === "Completed" ? bridge.lastReply() : "", files: [file.name], jobId, at: startedAt, completedAt: Date.now(), attachmentStatus: "Successfully Attached", submissionStatus, creditStatus, status: submissionStatus + " · " + creditStatus + " · " + jobId });
    toast(creditStatus === "2 credits" ? "Done · 2 Shekh Pro credits charged" : "Finished · " + creditStatus);
    busy = false; button.disabled = false;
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

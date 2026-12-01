/* Runs in lovable.dev's page world. Forwards error text only to the local Shekh Pro panel;
   it does not submit prompts or error text by itself. */
(function () {
  if (window.__shekhProErrors) return;
  window.__shekhProErrors = true;
  const send = (kind, message) => { try { window.postMessage({ source: "shekh-pro-errors", kind, message: String(message || "").slice(0, 2000) }, location.origin); } catch (_) { /* ignore */ } };
  const text = (x) => x instanceof Error ? (x.stack || x.message) : typeof x === "string" ? x : (() => { try { return JSON.stringify(x); } catch (_) { return String(x); } })();
  window.addEventListener("error", (e) => send("error", (e.message || "Error") + (e.filename ? ` (${e.filename}:${e.lineno}:${e.colno})` : "")));
  window.addEventListener("unhandledrejection", (e) => send("promise", text(e.reason)));
  const original = console.error;
  console.error = function (...args) { try { send("console", args.map(text).join(" ")); } catch (_) { /* ignore */ } return original.apply(this, args); };
})();

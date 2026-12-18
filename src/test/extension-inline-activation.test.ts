import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

function setup(activate: () => Promise<unknown>) {
  document.body.innerHTML = '<form><textarea>Build my page</textarea><button type="button">Send</button></form>';
  const input = document.querySelector("textarea")!;
  const scope = document.querySelector("form")!;
  const send = scope.querySelector("button")!;
  const attach = vi.fn(), sendPrompt = vi.fn();
  const request = vi.fn(async (msg: { action: string }) => msg.action === "activate" ? activate() : { active: false });
  const state = { ShekhHostBridge: { composer: () => ({ input, scope, send }), attach, send: sendPrompt }, ShekhWorkflow: { creditCost: 2 } };
  const Observer = class { observe() {} };
  new Function("globalThis", "chrome", "MutationObserver", "requestAnimationFrame", readFileSync("extension/inline.js", "utf8"))(state, { runtime: { sendMessage: request } }, Observer, () => 0);
  const button = document.querySelector("#shekh-pro-inline")!.shadowRoot!.querySelector("button")!;
  return { input, button, attach, sendPrompt, request };
}
async function open(button: HTMLButtonElement) {
  button.click();
  await vi.waitFor(() => expect(document.querySelector("#shekh-pro-activation")).not.toBeNull());
  return document.querySelector("#shekh-pro-activation")!.shadowRoot!;
}
afterEach(() => { document.body.innerHTML = ""; document.querySelector("#shekh-pro-activation")?.remove(); });

describe("Ask Bar license activation", () => {
  it("opens activation without sending or charging an inactive draft", async () => {
    const ctx = setup(async () => ({ active: false }));
    await open(ctx.button);
    expect(ctx.input.value).toBe("Build my page");
    expect(ctx.attach).not.toHaveBeenCalled();
    expect(ctx.sendPrompt).not.toHaveBeenCalled();
    expect(ctx.request.mock.calls.map(([msg]) => msg.action)).toEqual(["status"]);
  });
  it("keeps a rejected key and draft unsent, and displays the server error", async () => {
    const ctx = setup(async () => ({ error: "Invalid key" }));
    const root = await open(ctx.button);
    root.querySelector("input")!.value = "TEST-INVALID";
    root.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(root.querySelector('[role="status"]')!.textContent).toBe("Invalid key"));
    expect(ctx.input.value).toBe("Build my page");
    expect(ctx.sendPrompt).not.toHaveBeenCalled();
  });
  it("accepts only server-confirmed activation and still requires a new send click", async () => {
    const ctx = setup(async () => ({ active: true, credits: 10 }));
    const root = await open(ctx.button);
    root.querySelector("input")!.value = "TEST-ACTIVE";
    root.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(document.querySelector("#shekh-pro-activation")).toBeNull());
    expect(ctx.input.value).toBe("Build my page");
    expect(ctx.attach).not.toHaveBeenCalled();
    expect(ctx.sendPrompt).not.toHaveBeenCalled();
    expect(ctx.request.mock.calls.map(([msg]) => msg.action)).toEqual(["status", "activate"]);
  });
});
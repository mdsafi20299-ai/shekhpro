import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";

type Composer = { input: HTMLElement; scope: HTMLElement; send: HTMLElement | null };
type Bridge = {
  composer: () => Composer | null;
  ensureBuild: (options?: { doc?: Document; timeout?: number }) => Promise<boolean>;
  send: (fileName: string, options?: { doc?: Document; timeout?: number }) => Promise<boolean>;
  replyState: (doc?: Document) => { count: number; text: string };
  waitForCompletion: (options?: { doc?: Document; startWithin?: number; timeout?: number; idleMs?: number; sawWorking?: boolean; baselineReply?: string; baselineReplyCount?: number }) => Promise<string>;
};
function bridgeFor(html: string) {
  document.body.innerHTML = html;
  for (const el of document.querySelectorAll<HTMLElement>("*")) {
    el.getBoundingClientRect = () => ({ width: 100, height: 40, x: 0, y: 0, top: 0, left: 0, right: 100, bottom: 40, toJSON: () => ({}) });
  }
  return new Function(readFileSync("extension/host-bridge.js", "utf8") + "; return globalThis.ShekhHostBridge;")() as Bridge;
}
function detect(html: string) { return bridgeFor(html).composer(); }
afterEach(() => { document.body.innerHTML = ""; });
describe("Ask Bar identification", () => {
  it("finds a labeled Send outside a form", () => {
    expect(detect('<div><textarea></textarea><button aria-label="Send"></button></div>')?.send?.getAttribute("aria-label")).toBe("Send");
  });
  it("finds a recognizable icon-only Send", () => {
    expect(detect('<div><textarea></textarea><button><svg class="lucide lucide-arrow-up"></svg></button></div>')?.send?.tagName).toBe("BUTTON");
  });
  it("retains the composer while Stop replaces Send", () => {
    const composer = detect('<form><textarea></textarea><button type="button" aria-label="Stop"></button></form>');
    expect(composer).not.toBeNull();
    expect(composer?.send).toBeNull();
  });
  it("rejects ambiguous composers rather than targeting the wrong input", () => {
    expect(detect('<div><textarea></textarea><button aria-label="Send"></button></div><div><textarea></textarea><button aria-label="Send"></button></div>')).toBeNull();
  });
  it("switches a visible Chat mode selector to Build", async () => {
    const bridge = bridgeFor('<form><textarea>Keep this draft</textarea><button type="button">Chat</button><button aria-label="Send"></button></form>');
    const chat = document.querySelector<HTMLButtonElement>("form button");
    expect(chat).not.toBeNull();
    let buildClicks = 0;
    chat?.addEventListener("click", () => {
      const menu = document.createElement("div");
      menu.setAttribute("role", "menu");
      menu.getBoundingClientRect = () => ({ width: 100, height: 50, x: 0, y: 0, top: 0, left: 0, right: 100, bottom: 50, toJSON: () => ({}) });
      const build = document.createElement("button");
      build.setAttribute("role", "menuitem");
      build.textContent = "Build";
      build.getBoundingClientRect = () => ({ width: 100, height: 30, x: 0, y: 0, top: 0, left: 0, right: 100, bottom: 30, toJSON: () => ({}) });
      build.addEventListener("click", () => { buildClicks += 1; if (chat) chat.textContent = "Build"; menu.remove(); });
      menu.append(build);
      document.body.append(menu);
    });
    expect(await bridge.ensureBuild()).toBe(true);
    expect(buildClicks).toBe(1);
    expect(document.querySelector("textarea")?.value).toBe("Keep this draft");
  });
  it("presses Lovable Send exactly once for the verified Prompt.txt draft", async () => {
    const bridge = bridgeFor('<form><textarea>Shekhpro</textarea><span>prompt.txt</span><button type="button" aria-label="Send"></button></form>');
    const send = document.querySelector<HTMLButtonElement>('button[aria-label="Send"]');
    let clicks = 0;
    send?.addEventListener("click", () => { clicks += 1; });
    expect(await bridge.send("prompt.txt")).toBe(true);
    expect(clicks).toBe(1);
  });
  it("only marks work complete after a new assistant reply appears", async () => {
    const bridge = bridgeFor('<form><textarea></textarea><button type="button" aria-label="Stop"></button><div data-message-role="assistant">Earlier reply</div></form>');
    const baseline = bridge.replyState();
    const stop = document.querySelector('button[aria-label="Stop"]');
    setTimeout(() => {
      stop?.remove();
      const reply = document.createElement("div");
      reply.setAttribute("data-message-role", "assistant");
      reply.textContent = "New completed reply";
      reply.getBoundingClientRect = () => ({ width: 100, height: 40, x: 0, y: 0, top: 0, left: 0, right: 100, bottom: 40, toJSON: () => ({}) });
      document.body.append(reply);
    }, 20);
    await expect(bridge.waitForCompletion({ sawWorking: true, baselineReply: baseline.text, baselineReplyCount: baseline.count, idleMs: 0, timeout: 2000 })).resolves.toBe("completed");
  });
  it("does not mark a stopped request complete when no new assistant reply appears", async () => {
    const bridge = bridgeFor('<form><textarea></textarea><button type="button" aria-label="Stop"></button><div data-message-role="assistant">Earlier reply</div></form>');
    const baseline = bridge.replyState();
    document.querySelector('button[aria-label="Stop"]')?.remove();
    await expect(bridge.waitForCompletion({ sawWorking: true, baselineReply: baseline.text, baselineReplyCount: baseline.count, idleMs: 0, timeout: 2000 })).resolves.toBe("unverified");
  });
});
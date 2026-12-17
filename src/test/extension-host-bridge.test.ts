import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";

type Composer = { input: HTMLElement; scope: HTMLElement; send: HTMLElement | null };
type Bridge = { composer: () => Composer | null };
function detect(html: string) {
  document.body.innerHTML = html;
  for (const el of document.querySelectorAll<HTMLElement>("*")) {
    el.getBoundingClientRect = () => ({ width: 100, height: 40, x: 0, y: 0, top: 0, left: 0, right: 100, bottom: 40, toJSON: () => ({}) });
  }
  return (new Function(readFileSync("extension/host-bridge.js", "utf8") + "; return globalThis.ShekhHostBridge;")() as Bridge).composer();
}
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
});
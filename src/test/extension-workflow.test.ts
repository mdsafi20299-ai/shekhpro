import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const rules = new Function(readFileSync("extension/workflow.js", "utf8") + "; return globalThis.ShekhWorkflow;")() as {
  canSend: (prepared: null | { text: string; engine: string; file?: File }, text: string, busy: boolean) => boolean;
  promptFile: (text: string) => File;
};
const prepared = (text: string, engine = "lovable") => ({ text, engine, file: rules.promptFile(text) });
describe("local Prompt.txt submission guards", () => {
  it("cannot send before Prompt.txt preparation", () => expect(rules.canSend(null, "prompt", false)).toBe(false));
  it("only permits a Lovable request with Prompt.txt", () => expect(rules.canSend(prepared("prompt"), "prompt", false)).toBe(true));
  it("rejects any other engine", () => expect(rules.canSend(prepared("prompt", "shekh"), "prompt", false)).toBe(false));
  it("cannot submit duplicates while busy", () => expect(rules.canSend(prepared("prompt"), "prompt", true)).toBe(false));
  it("invalidates preparation after editing", () => expect(rules.canSend(prepared("old"), "new", false)).toBe(false));
  it("requires the actual prepared file", () => expect(rules.canSend({text: "prompt", engine: "shekh"}, "prompt", false)).toBe(false));
  it("exports plain text without interpreting instructions as code", () => { const file = rules.promptFile("hello"); expect(file.name).toBe("prompt.txt"); expect(file.type).toBe("text/plain;charset=utf-8"); expect(file.size).toBe(5); });
});

describe("Prompt.txt is sent through Lovable's Ask Bar", () => {
  it("manifest loads the Lovable composer adapter before the panel", () => {
    const m = JSON.parse(readFileSync("extension/manifest.json", "utf8"));
    expect(m.content_scripts[1].js).toEqual(["workflow.js", "host-bridge.js", "content.js", "inline.js"]);
    expect(m.content_scripts[1].matches).toContain("https://lovable.dev/*");
  });
  it("Prompt.txt button attaches then sends straight to Lovable", () => {
    const src = readFileSync("extension/content.js", "utf8");
    expect(src.indexOf("ShekhHostBridge.attach(request.file,")).toBeGreaterThan(-1);
    expect(src.indexOf("ShekhHostBridge.send(request.file.name)")).toBeGreaterThan(src.indexOf("ShekhHostBridge.attach(request.file,"));
    expect(src.match(/ShekhHostBridge\.send\(request\.file\.name\)/g)).toHaveLength(1);
  });
  it("Ask Bar Prompt.txt now auto-selects Build when possible and sends once without waiting for manual Send", () => {
    const src = readFileSync("extension/inline.js", "utf8");
    expect(src).toContain("bridge.ensureMode(lovableMode)");
    expect(src.indexOf("await bridge.attach(file,")).toBeGreaterThan(-1);
    expect(src).toContain("message: workflow.brandedMessage(prompt, lovableMode)");
    expect(src.indexOf("await bridge.send(file.name)")).toBeGreaterThan(src.indexOf("await bridge.attach(file,"));
    expect(src).not.toContain("waitForUserSend(file.name)");
  });
  it("shows license activation in the browser-action popup", () => {
    const html = readFileSync("extension/popup.html", "utf8");
    const script = readFileSync("extension/popup.js", "utf8");
    expect(html).toContain('id="license-activation"');
    expect(html).toContain('id="license-code"');
    expect(script).toContain('action: "activate"');
  });
  it("extension panel has no chat or credit-free switch", () => {
    const src = readFileSync("extension/content.js", "utf8");
    expect(src).not.toContain('data-engine="shekh"');
    expect(src).not.toContain('type: "ai", action: "run"');
  });
  it("extension exposes explicit Lovable Build, Plan, and Chat modes", () => { const src = readFileSync("extension/content.js", "utf8"); expect(src).toContain('data-lovable-mode="build"'); expect(src).toContain('data-lovable-mode="plan"'); expect(src).toContain('data-lovable-mode="chat"'); });
  it("charges 2 Shekh Pro credits only after Lovable completed", () => {
    const r = rules as unknown as { creditCost: number; shouldCharge: (o: string) => boolean };
    expect(r.creditCost).toBe(2);
    expect(r.shouldCharge("completed")).toBe(true);
    expect(r.shouldCharge("unverified")).toBe(false);
    expect(r.shouldCharge("cancelled")).toBe(false);
  });
  it("Lovable message starts with the italic Shekh Pro ... brand line and keeps the file instruction", () => {
    const r = rules as unknown as { brandedMessage: (p: string) => string };
    const msg = r.brandedMessage("Build a login page");
    expect(msg.startsWith("*Shekh Pro ...*\nPowered by Shekh Pro Extension")).toBe(true);
    expect(msg).toContain("Implement the requested project changes in Lovable Build mode.");
    expect(msg).not.toContain("Lovable Zone");
  });
  it("blocks submitting the same message twice", () => {
    const r = rules as unknown as { isDuplicate: (t: string, s: string[]) => boolean };
    expect(r.isDuplicate("hello", ["hello"])).toBe(true);
    expect(r.isDuplicate("hello 2", ["hello"])).toBe(false);
  });
});

describe("Credit-free mode (Shekh Pro · Credit-free)", () => {
  const r = rules as unknown as { engine: (v: string) => string; lovableCreditsUsed: (e: string) => number | null; canRunInternal: (t: string, b: boolean, c: number, u?: boolean) => boolean };
  it("uses no Lovable editor credit only when no Lovable editor request is sent", () => expect(r.lovableCreditsUsed("shekh")).toBe(0));
  it("never invents a Lovable credit number for Lovable sends", () => expect(r.lovableCreditsUsed("lovable")).toBeNull());
  it("unknown engine falls back to Lovable", () => expect(r.engine("x")).toBe("lovable"));
  it("needs 2 Shekh Pro credits to run", () => { expect(r.canRunInternal("hi", false, 1)).toBe(false); expect(r.canRunInternal("hi", false, 2)).toBe(true); });
  it("unlimited accounts can run with 0 credits", () => expect(r.canRunInternal("hi", false, 0, true)).toBe(true));
  it("cannot run while busy", () => expect(r.canRunInternal("hi", true, 10)).toBe(false));
});

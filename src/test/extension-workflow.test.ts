import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const rules = new Function(readFileSync("extension/workflow.js", "utf8") + "; return globalThis.ShekhWorkflow;")() as {
  canSend: (prepared: null | { text: string; engine: string; file?: File }, text: string, busy: boolean) => boolean;
  promptFile: (text: string) => File;
};
const prepared = (text: string, engine = "shekh") => ({ text, engine, file: rules.promptFile(text) });
describe("local Prompt.txt submission guards", () => {
  it("cannot send before Prompt.txt preparation", () => expect(rules.canSend(null, "prompt", false)).toBe(false));
  it("only permits a Shekh Pro AI request with Prompt.txt", () => expect(rules.canSend(prepared("prompt"), "prompt", false)).toBe(true));
  it("rejects Lovable Ask Bar submission", () => expect(rules.canSend(prepared("prompt", "lovable"), "prompt", false)).toBe(false));
  it("cannot submit duplicates while busy", () => expect(rules.canSend(prepared("prompt"), "prompt", true)).toBe(false));
  it("invalidates preparation after editing", () => expect(rules.canSend(prepared("old"), "new", false)).toBe(false));
  it("requires the actual prepared file", () => expect(rules.canSend({text: "prompt", engine: "shekh"}, "prompt", false)).toBe(false));
  it("exports plain text without interpreting instructions as code", () => { const file = rules.promptFile("hello"); expect(file.name).toBe("Prompt.txt"); expect(file.type).toBe("text/plain"); expect(file.size).toBe(5); });
});

describe("no Lovable Ask Bar writes", () => {
  it("manifest does not load the Lovable composer adapter", () => {
    const m = JSON.parse(readFileSync("extension/manifest.json", "utf8"));
    expect(JSON.stringify(m.content_scripts)).not.toContain("host-bridge");
  });
  it("panel sends Prompt.txt to Shekh Pro AI, never Lovable Send", () => {
    const src = readFileSync("extension/content.js", "utf8");
    expect(src).not.toContain("ShekhHostBridge");
    expect(src).toContain('type: "ai", action: "run"');
  });
});

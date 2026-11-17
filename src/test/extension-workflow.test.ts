import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const rules = new Function(readFileSync("extension/workflow.js", "utf8") + "; return globalThis.ShekhWorkflow;")() as {
  canSend: (prepared: null | { text: string; engine: string; file?: File }, text: string, busy: boolean) => boolean;
  promptFile: (text: string) => File;
};
const prepared = (text: string, engine = "lovable") => ({ text, engine, file: rules.promptFile(text) });
describe("local Prompt.txt submission guards", () => {
  it("cannot send before Prompt.txt preparation", () => expect(rules.canSend(null, "prompt", false)).toBe(false));
  it("only permits a local Lovable request with Prompt.txt", () => expect(rules.canSend(prepared("prompt"), "prompt", false)).toBe(true));
  it("rejects internal AI submission", () => expect(rules.canSend(prepared("prompt", "internal"), "prompt", false)).toBe(false));
  it("cannot submit duplicates while busy", () => expect(rules.canSend(prepared("prompt"), "prompt", true)).toBe(false));
  it("invalidates preparation after editing", () => expect(rules.canSend(prepared("old"), "new", false)).toBe(false));
  it("requires the actual prepared file", () => expect(rules.canSend({text: "prompt", engine: "lovable"}, "prompt", false)).toBe(false));
  it("exports plain text without interpreting instructions as code", () => { const file = rules.promptFile("hello"); expect(file.name).toBe("Prompt.txt"); expect(file.type).toBe("text/plain"); expect(file.size).toBe(5); });
});

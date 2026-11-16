import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const rules = new Function(readFileSync("extension/workflow.js", "utf8") + "; return globalThis.ShekhWorkflow;")() as {
  canSend: (prepared: null | { text: string; engine: string; attached?: boolean }, text: string, busy: boolean) => boolean;
  promptFile: (text: string) => File;
};
describe("extension prompt submission guards", () => {
  it("cannot send before preparation", () => expect(rules.canSend(null, "prompt", false)).toBe(false));
  it("does not allow Lovable-engine prompts to send, even if marked attached", () => expect(rules.canSend({ text: "prompt", engine: "lovable", attached: true }, "prompt", false)).toBe(false));
  it("only sends prepared Shekh Pro AI prompts", () => expect(rules.canSend({ text: "prompt", engine: "internal" }, "prompt", false)).toBe(true));
  it("cannot submit duplicates while busy", () => expect(rules.canSend({ text: "prompt", engine: "internal" }, "prompt", true)).toBe(false));
  it("invalidates prepared content after editing", () => expect(rules.canSend({ text: "old", engine: "internal" }, "new", false)).toBe(false));
  it("permits prepared internal AI without host attachments", () => expect(rules.canSend({ text: "prompt", engine: "internal" }, "prompt", false)).toBe(true));
  it("exports an actual plain text file", () => { const file = rules.promptFile("hello"); expect(file.name).toBe("Prompt.txt"); expect(file.type).toBe("text/plain"); expect(file.size).toBe(5); });
});
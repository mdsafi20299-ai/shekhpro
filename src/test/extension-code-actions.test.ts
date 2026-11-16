import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const rules = new Function(readFileSync("extension/workflow.js", "utf8") + "; return globalThis.ShekhWorkflow;")() as {
  codeBlocks: (text: string) => { lang: string; path: string; filename: string; code: string }[];
  errorReport: (lines: string[]) => string;
};

describe("answer code blocks", () => {
  it("uses the path from the fence info string", () => {
    expect(rules.codeBlocks("```tsx src/App.tsx\nexport default 1\n```")[0]).toMatchObject({ path: "src/App.tsx", filename: "App.tsx", code: "export default 1" });
  });
  it("uses a filename written on the line before the block", () => {
    expect(rules.codeBlocks("**src/styles.css**\n```css\na{}\n```")[0]?.filename).toBe("styles.css");
  });
  it("names unnamed blocks by language", () => expect(rules.codeBlocks("```sql\nselect 1\n```")[0]?.filename).toBe("shekh-pro-1.sql"));
  it("strips unsafe characters from download names", () => expect(rules.codeBlocks("```js ../<evil>.js\nx\n```")[0]?.filename).toBe("evil.js"));
});

describe("bug fix error capture", () => {
  it("returns nothing when no errors are found", () => expect(rules.errorReport(["", "  "])).toBe(""));
  it("removes duplicate errors", () => expect(rules.errorReport(["TypeError: x", "TypeError: x"]).match(/TypeError: x/g)).toHaveLength(1));
});

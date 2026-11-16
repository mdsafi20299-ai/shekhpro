import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const rules = new Function(readFileSync("extension/workflow.js", "utf8") + "; return globalThis.ShekhWorkflow;")() as {
  serverOrder: (choice: string) => string[];
  shouldFailover: (status: number) => boolean;
};

describe("primary / secondary server", () => {
  it("tries primary first by default", () => expect(rules.serverOrder("primary")).toEqual(["primary", "secondary"]));
  it("tries secondary first when chosen, then falls back to primary", () => expect(rules.serverOrder("secondary")).toEqual(["secondary", "primary"]));
  it("switches server on 5xx and missing route", () => { expect(rules.shouldFailover(502)).toBe(true); expect(rules.shouldFailover(404)).toBe(true); });
  it("does not switch server on a real answer like inactive license", () => { expect(rules.shouldFailover(401)).toBe(false); expect(rules.shouldFailover(200)).toBe(false); });
});


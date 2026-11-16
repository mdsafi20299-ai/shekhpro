import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const rules = new Function(readFileSync("extension/workflow.js", "utf8") + "; return globalThis.ShekhWorkflow;")() as {
  serverOrder: (choice: string) => string[];
  shouldFailover: (status: number) => boolean;
  canSend: (prepared: { text: string; engine: string; injected?: boolean }, text: string, busy: boolean) => boolean;
  lovableMessage: (text: string) => string;
};

describe("primary / secondary server", () => {
  it("tries primary first by default", () => expect(rules.serverOrder("primary")).toEqual(["primary", "secondary"]));
  it("tries secondary first when chosen, then falls back to primary", () => expect(rules.serverOrder("secondary")).toEqual(["secondary", "primary"]));
  it("switches server on 5xx and missing route", () => { expect(rules.shouldFailover(502)).toBe(true); expect(rules.shouldFailover(404)).toBe(true); });
  it("does not switch server on a real answer like inactive license", () => { expect(rules.shouldFailover(401)).toBe(false); expect(rules.shouldFailover(200)).toBe(false); });
});

describe("Lovable ask bar send", () => {
  it("allows Send only after the prompt was placed in Lovable's ask bar", () => {
    expect(rules.canSend({ text: "p", engine: "lovable", injected: false }, "p", false)).toBe(false);
    expect(rules.canSend({ text: "p", engine: "lovable", injected: true }, "p", false)).toBe(true);
  });
  it("labels the message as Shekh Pro", () => expect(rules.lovableMessage("hi")).toBe("🔵 Shekh Pro ✓\n\nhi"));
});

import { describe, expect, it } from "vitest";
import "./workflow.js";

const W = globalThis.ShekhWorkflow;

describe("Shekh Pro workflow safety and LAST ZONE migration compatibility", () => {
  it("accepts only explicit Lovable Build, Plan, and Chat modes", () => {
    expect(W.lovableMode("build")).toBe("build");
    expect(W.lovableMode("plan")).toBe("plan");
    expect(W.lovableMode("chat")).toBe("chat");
    for (const invalid of ["", "unknown", "free-build", null, 7]) {
      expect(W.lovableMode(invalid)).toBe("build");
    }
  });
  it("requires the exact prepared Prompt.txt draft before sending", () => {
    const prepared = { engine: "lovable", text: "Build the page", file: { name: "prompt.txt" } };
    expect(W.canSend(prepared, "Build the page", false)).toBe(true);
    expect(W.canSend(prepared, "Changed draft", false)).toBe(false);
    expect(W.canSend(prepared, "Build the page", true)).toBe(false);
    expect(W.canSend({ ...prepared, file: { name: "other.txt" } }, "Build the page", false)).toBe(false);
  });

  it("changes Prompt.txt instructions to match Build, Plan, and Chat", () => {
    expect(W.brandedMessage("Make a page", "build")).toContain("Implement the requested project changes");
    expect(W.brandedMessage("Make a page", "plan")).toContain("Do not claim that project files were changed");
    expect(W.brandedMessage("Make a page", "chat")).toContain("Do not claim that a Build was executed");
  });

  it("blocks duplicate submissions", () => {
    expect(W.isDuplicate("same prompt", ["same prompt"])).toBe(true);
    expect(W.isDuplicate("new prompt", ["same prompt"])).toBe(false);
    expect(W.isDuplicate("", null)).toBe(false);
  });

  it("charges only after verified completion", () => {
    expect(W.shouldCharge("completed")).toBe(true);
    for (const state of ["pending", "running", "failed", "cancelled", "unknown", "timeout"]) {
      expect(W.shouldCharge(state)).toBe(false);
    }
  });

  it("uses HTTPS-only Shekh Pro backend endpoints", () => {
    expect(W.servers.primary).toMatch(/^https:\/\//);
    expect(W.servers.secondary).toMatch(/^https:\/\//);
    expect(W.servers.primary).not.toMatch(/^http:\/\//);
    expect(W.servers.secondary).not.toMatch(/^http:\/\//);
  });

  it("orders the selected server first and retains failover", () => {
    expect(W.serverOrder("primary")).toEqual(["primary", "secondary"]);
    expect(W.serverOrder("secondary")).toEqual(["secondary", "primary"]);
    expect(W.shouldFailover(0)).toBe(true);
    expect(W.shouldFailover(404)).toBe(true);
    expect(W.shouldFailover(503)).toBe(true);
    expect(W.shouldFailover(401)).toBe(false);
  });

  it("compares semantic version components", () => {
    expect(W.newerVersion("2.12.0", "2.11.7")).toBe(true);
    expect(W.newerVersion("2.11.7", "2.11.7")).toBe(false);
    expect(W.newerVersion("2.10.9", "2.11.0")).toBe(false);
  });

  it("creates safe code filenames without path traversal", () => {
    expect(W.safeFilename("../secret.js", "js", 0)).toBe("secret.js");
    expect(W.safeFilename("", "typescript", 1)).toBe("shekh-pro-2.ts");
  });

  it("extracts code blocks and preserves code content", () => {
    const blocks = W.codeBlocks("src/app.ts\n```ts\nexport const ok = true;\n```");
    expect(blocks).toHaveLength(1);
    expect(blocks[0].filename).toBe("app.ts");
    expect(blocks[0].code).toBe("export const ok = true;");
  });

  it("deduplicates and bounds captured error reports", () => {
    const report = W.errorReport([" TypeError: failed ", "TypeError: failed", ""]);
    expect(report).toBe("Fix these errors from my Lovable project:\n\nTypeError: failed");
  });
});

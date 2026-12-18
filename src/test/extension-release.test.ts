import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EXTENSION_VERSION, isNewerVersion } from "@/lib/extension-release";

const rules = new Function(readFileSync("extension/workflow.js", "utf8") + "; return globalThis.ShekhWorkflow;")() as {
  newerVersion: (a: string, b: string) => boolean;
  engineeredPrompt: (kind: string, fields: Record<string, string>, text: string) => string;
};

describe("extension updates", () => {
  it("website version matches the packaged manifest", () => {
    expect(JSON.parse(readFileSync("extension/manifest.json", "utf8")).version).toBe(EXTENSION_VERSION);
  });
  it("allows API requests to the current site and stable backup host", () => {
    const manifest = JSON.parse(readFileSync("extension/manifest.json", "utf8")) as { host_permissions: string[] };
    expect(manifest.host_permissions).toContain("https://shekhpromt.lovable.app/*");
    expect(manifest.host_permissions).toContain("https://project--4490a23d-6fd7-41e9-9de0-a62577e8dc03.lovable.app/*");
    expect(manifest.host_permissions).not.toContain("https://shekhpro.lovable.app/*");
  });
  it("2.0.1 is newer than 2.0.0", () => { expect(isNewerVersion("2.0.1", "2.0.0")).toBe(true); expect(rules.newerVersion("2.0.1", "2.0.0")).toBe(true); });
  it("same version is not an update", () => expect(rules.newerVersion("2.0.0", "2.0.0")).toBe(false));
  it("2.0.0 is newer than 1.10.0 numerically", () => expect(rules.newerVersion("2.0.0", "1.10.0")).toBe(true));
  it("older version is not an update", () => expect(isNewerVersion("1.6.0", "2.0.0")).toBe(false));
});

describe("prompt engine", () => {
  it("includes filled fields and the raw prompt", () => {
    const out = rules.engineeredPrompt("generate", { projectType: "Shop", language: "TypeScript", platform: "" }, "sell shoes");
    expect(out).toContain("Project type: Shop");
    expect(out).toContain("Programming language: TypeScript");
    expect(out).not.toContain("Development platform");
    expect(out).toContain("sell shoes");
  });
});

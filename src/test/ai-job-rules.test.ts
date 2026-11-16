import { describe, expect, it } from "vitest";
import { PROMPT_COST, validatedOutput } from "@/lib/ai/job-rules";

describe("internal AI completion policy", () => {
  it("charges exactly two credits for validated completion", () => { expect(PROMPT_COST).toBe(2); expect(validatedOutput(" answer ", "stop")).toBe("answer"); });
  it.each(["length", "error", "content-filter", "tool-calls", "unknown"])("rejects incomplete finish %s", (reason) => { expect(() => validatedOutput("partial", reason)).toThrow(); });
  it("rejects empty output even on a normal finish", () => { expect(() => validatedOutput("   ", "stop")).toThrow(); });
});
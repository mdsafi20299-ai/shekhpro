import { describe, expect, it } from "vitest";
import { cn } from "../lib/utils";
describe("class name utility", () => {
  it("returns a string for numeric class values", () => {
    expect(cn(8, "p-2")).toBe("8 p-2");
  });
});
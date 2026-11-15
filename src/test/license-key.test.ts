import { describe, expect, it } from "vitest";
import { keyCanWork, randomLicenseKey } from "@/lib/license-key";

describe("Create Key", () => {
  it("makes a random SHEKH-XXXX-XXXX-XXXX key", () => {
    expect(randomLicenseKey()).toMatch(/^SHEKH-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  });
  it("makes a different key each time", () => {
    expect(new Set(Array.from({ length: 50 }, randomLicenseKey)).size).toBe(50);
  });
  it("a key with 0 credits does not work", () => {
    expect(keyCanWork(0)).toBe(false);
  });
  it("a key with credits for one prompt (2) works", () => {
    expect(keyCanWork(2)).toBe(true);
  });
});

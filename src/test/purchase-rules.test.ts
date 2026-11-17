import { describe, expect, it } from "vitest";
import { canCreatePurchasedKey, purchasePack } from "@/lib/purchase-rules";

describe("purchase entitlement", () => {
  it("allows a paid key only after payment approval", () => {
    expect(canCreatePurchasedKey([{ status: "pending" }, { status: "rejected" }])).toBe(false);
    expect(canCreatePurchasedKey([{ status: "approved" }])).toBe(true);
  });
  it("resolves pack prices and credits from the catalog, not buyer input", () => {
    expect(purchasePack("pack-50")).toEqual({ id: "pack-50", credits: 50, bdt: 125 });
    expect(() => purchasePack("forged-pack")).toThrow();
  });
});
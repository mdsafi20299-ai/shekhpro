import { describe, expect, it } from "vitest";
import { PLANS, formatBdt } from "@/lib/plans";

const byId = (id: string) => {
  const plan = PLANS.find((item) => item.id === id);
  if (!plan) throw new Error(`Missing plan: ${id}`);
  return plan;
};

describe("Shekh Pro plan prices", () => {
  it("1 day costs ৳125", () => expect(byId("day-1").bdt).toBe(125));
  it("2 days cost ৳250", () => expect(byId("day-2").bdt).toBe(250));
  it("7 days cost ৳875", () => expect(byId("day-7").bdt).toBe(875));
  it("1 month costs ৳3,750 and is most popular", () => {
    expect([byId("month-1").bdt, byId("month-1").popular]).toEqual([3750, true]);
  });
  it("unlimited is lifetime for ৳8,000", () => {
    expect([byId("unlimited").days, byId("unlimited").bdt]).toEqual([null, 8000]);
    expect(formatBdt(8000)).toBe("৳8,000");
  });
  it("plans store no prices in another currency", () => {
    expect(PLANS.every((plan) => !("usd" in plan))).toBe(true);
  });
});

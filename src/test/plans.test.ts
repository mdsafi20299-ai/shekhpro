import { describe, expect, it } from "vitest";
import { PLANS, formatBdt } from "@/lib/plans";

const byId = (id: string) => PLANS.find((p) => p.id === id)!;

describe("Shekh Pro plan prices", () => {
  it("1 day costs $1 / ৳125", () => expect([byId("day-1").usd, byId("day-1").bdt]).toEqual([1, 125]));
  it("2 days cost $2 / ৳250", () => expect([byId("day-2").usd, byId("day-2").bdt]).toEqual([2, 250]));
  it("7 days cost $7 / ৳875", () => expect([byId("day-7").usd, byId("day-7").bdt]).toEqual([7, 875]));
  it("1 month costs $30 / ৳3,750 and is most popular", () => {
    expect([byId("month-1").usd, byId("month-1").bdt, byId("month-1").popular]).toEqual([30, 3750, true]);
  });
  it("unlimited is lifetime for ৳8,000", () => {
    expect([byId("unlimited").days, byId("unlimited").bdt]).toEqual([null, 8000]);
    expect(formatBdt(8000)).toBe("৳8,000");
  });
});

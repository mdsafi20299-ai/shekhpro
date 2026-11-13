import { describe, expect, it } from "vitest";
import { dhakaDay, maskKey, safeRedirect, trialStatus, TRIAL_DAYS, DAILY_REWARD } from "../lib/account-rules";

describe("account rules", () => {
  it("standard trial lasts exactly 10 days", () => {
    expect(TRIAL_DAYS).toBe(10);
    const start = new Date("2026-01-01T00:00:00Z");
    const trial = { kind: "standard", started_at: start.toISOString(), expires_at: new Date(start.getTime() + 10 * 864e5).toISOString() };
    expect(trialStatus(trial, start)).toMatchObject({ state: "active", daysLeft: 10 });
    expect(trialStatus(trial, new Date(start.getTime() + 10 * 864e5 - 1000))).toMatchObject({ state: "active", daysLeft: 1 });
    expect(trialStatus(trial, new Date(start.getTime() + 10 * 864e5))).toMatchObject({ state: "expired" });
  });
  it("unlimited trial never expires", () => {
    expect(trialStatus({ kind: "unlimited", started_at: "2020-01-01T00:00:00Z", expires_at: null }, new Date("2099-01-01"))).toEqual({ state: "unlimited" });
  });
  it("daily reward is 100 and the day turns at midnight Bangladesh time", () => {
    expect(DAILY_REWARD).toBe(100);
    expect(dhakaDay(new Date("2026-11-12T17:59:59Z"))).toBe("2026-11-12");
    expect(dhakaDay(new Date("2026-11-12T18:00:00Z"))).toBe("2026-11-13");
  });
  it("masks license keys", () => {
    expect(maskKey("SHEKH-PRO-999")).toBe("SHEKH-•••-•••");
  });
  it("rejects off-site redirects after login", () => {
    expect(safeRedirect("//evil.com")).toBe("/profile");
    expect(safeRedirect("https://evil.com")).toBe("/profile");
    expect(safeRedirect("/extension?download=1")).toBe("/extension?download=1");
  });
});

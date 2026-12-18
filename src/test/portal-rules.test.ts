import { describe, expect, it } from "vitest";
import { portalCharges } from "@/lib/portal-rules";

describe("free Portal prompts", () => {
  it("charges zero Shekh Pro credits", () => expect(portalCharges().shekh).toBe(0));
  it("does not submit a Lovable editor prompt or use editor prompt credits", () => expect(portalCharges().lovableEditor).toBe(0));
});
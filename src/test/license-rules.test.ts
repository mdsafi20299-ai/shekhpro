import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
const sql = readFileSync("drizzle/migrations/0000_shekh_license_credits.sql", "utf8");
describe("trial credit database rules", () => {
  it("issues 50 trial credits", () => { expect(sql).toMatch(/credits integer NOT NULL DEFAULT 50/); });
  it("charges 2 credits per prepared prompt", () => { expect(sql).toContain("SET credits=credits-2"); });
  it("blocks negative balances", () => { expect(sql).toContain("IF l.credits<2 THEN RAISE EXCEPTION"); });
  it("returns existing requests before charging", () => { expect(sql.indexOf("IF FOUND THEN RETURN")).toBeLessThan(sql.indexOf("SET credits=credits-2")); });
  it("only redeems unused licenses", () => { expect(sql).toContain("l.status<>'unused'"); });
});
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync("drizzle/migrations/0009_login_gift_and_multiple_personal_keys.sql", "utf8");
describe("login gift and personal key rules", () => {
  it("grants exactly 25 credits once to verified accounts", () => {
    expect(sql).toMatch(/VALUES\(uid,25,w\.balance\+25,'login_gift'/);
    expect(sql).toContain("WHERE kind = 'login_gift'");
    expect(sql).toContain("IF u.email_confirmed_at IS NOT NULL THEN");
    expect(sql).toContain("total_received=total_received+25");
  });
  it("creates additional keys without giving extra credits", () => {
    const keySql = sql.slice(sql.indexOf("FUNCTION public.shekh_create_my_key"));
    expect(keySql).toContain("VALUES(p_code_hash,p_label,0,0,uid,now())");
    expect(keySql).not.toContain("existing.code_label");
    expect(keySql).toContain("'created',true");
  });
  it("still requires 2 credits for activation even for unlimited trials", () => {
    const migration = readFileSync("drizzle/migrations/0004_license_requires_credits.sql", "utf8");
    expect(migration).toContain("IF coalesce(bal, 0) < 2 THEN RAISE EXCEPTION");
    expect(migration).toContain("ELSIF l.credits < 2 THEN");
  });
});
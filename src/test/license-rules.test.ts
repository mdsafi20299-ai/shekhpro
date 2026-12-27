import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveUnlimitedEntitlement } from "@/lib/licenses.server";

const sql = readFileSync("supabase/migrations/20261227000000_unlimited_accounts_and_device_binding.sql", "utf8");
const prepare = sql.slice(sql.indexOf("CREATE OR REPLACE FUNCTION public.shekh_prepare"), sql.indexOf("REVOKE ALL ON FUNCTION public.shekh_prepare"));
const aiBegin = sql.slice(sql.indexOf("CREATE OR REPLACE FUNCTION public.shekh_ai_begin"), sql.indexOf("CREATE OR REPLACE FUNCTION public.shekh_ai_finish"));
const aiFinish = sql.slice(sql.indexOf("CREATE OR REPLACE FUNCTION public.shekh_ai_finish"), sql.indexOf("REVOKE ALL ON FUNCTION public.shekh_ai_begin"));

describe("verified unlimited account credit rules", () => {
  it("limits the non-expiring entitlement to the three verified allowlisted emails", () => {
    for (const email of ["mdsafi20299@gmail.com", "mdsafi20277@gmail.com", "agentbuild23@gmail.com"]) {
      expect(sql).toContain(email);
    }
    expect(sql).toContain("u.email_confirmed_at IS NOT NULL");
    expect(sql).toContain("CREATE OR REPLACE FUNCTION public.shekh_user_has_unlimited_access");
  });

  it("treats the database allowlist as authoritative over stale legacy trial flags", () => {
    expect(resolveUnlimitedEntitlement({ data: true, error: null }, "standard")).toBe(true);
    expect(resolveUnlimitedEntitlement({ data: false, error: null }, "unlimited")).toBe(false);
    expect(resolveUnlimitedEntitlement({ data: null, error: null }, "unlimited")).toBe(false);
    expect(resolveUnlimitedEntitlement({ data: null, error: new Error("RPC unavailable") }, "unlimited")).toBe(true);
    expect(resolveUnlimitedEntitlement({ data: null, error: new Error("RPC unavailable") }, "standard")).toBe(false);
  });

  it("keeps duplicate completion requests idempotent before applying a charge", () => {
    expect(prepare.indexOf("SELECT * INTO tx")).toBeGreaterThanOrEqual(0);
    expect(prepare.indexOf("IF FOUND THEN")).toBeLessThan(prepare.indexOf("IF unlimited THEN"));
  });

  it("records unlimited prompt requests without decrementing the wallet", () => {
    const unlimitedBranch = prepare.slice(prepare.indexOf("IF unlimited THEN"), prepare.indexOf("IF l.owner_user_id IS NOT NULL THEN", prepare.indexOf("IF unlimited THEN")));
    expect(unlimitedBranch).toContain("VALUES(l.id,p_request_id,0,coalesce(bal,0),'unlimited_prompt')");
    expect(unlimitedBranch).not.toContain("balance = balance - 2");
    expect(unlimitedBranch).toContain("'unlimited', true");
  });

  it("retains the two-credit charge for ordinary account and standalone licenses", () => {
    expect(prepare).toContain("balance = balance - 2");
    expect(prepare).toContain("IF l.credits < 2 THEN");
    expect(prepare).toContain("'manual_prompt_prepared'");
  });

  it("skips internal AI reservations and charges only for unlimited accounts", () => {
    expect(aiBegin).toContain("IF NOT unlimited THEN");
    expect(aiBegin).toContain("Insufficient available credits");
    expect(aiFinish).toContain("IF p_status='completed' AND NOT unlimited THEN");
    expect(aiFinish).toContain("charged=CASE WHEN p_status='completed' AND NOT unlimited THEN 2 ELSE 0 END");
  });
});

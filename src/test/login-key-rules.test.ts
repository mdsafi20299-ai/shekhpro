import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync("supabase/migrations/20261227000000_unlimited_accounts_and_device_binding.sql", "utf8");
const activate = sql.slice(sql.indexOf("CREATE OR REPLACE FUNCTION public.shekh_activate"), sql.indexOf("REVOKE ALL ON FUNCTION public.shekh_activate"));
const release = sql.slice(sql.indexOf("CREATE OR REPLACE FUNCTION public.shekh_release_device"), sql.indexOf("REVOKE ALL ON FUNCTION public.shekh_release_device"));
const accountSync = sql.slice(sql.indexOf("CREATE OR REPLACE FUNCTION public.shekh_account_sync"), sql.indexOf("REVOKE ALL ON FUNCTION public.shekh_account_sync"));

describe("license device binding and account sync rules", () => {
  it("preserves the one-time verified login gift", () => {
    expect(sql).toContain("CREATE UNIQUE INDEX IF NOT EXISTS account_transactions_login_once");
    expect(accountSync).toContain("VALUES(uid,25,w.balance+25,'login_gift','One-time welcome credits')");
    expect(accountSync).toContain("ON CONFLICT DO NOTHING");
  });

  it("returns an existing activation for the same active device", () => {
    expect(activate).toContain("l.status = 'active' AND l.device_hash = p_device_hash");
    expect(activate).toContain("'already', true");
  });

  it("rejects a different device after the first activation", () => {
    expect(activate).toContain("l.bound_device_hash IS NOT NULL AND l.bound_device_hash <> p_device_hash");
    expect(activate).toContain("This license is permanently bound to another device");
    expect(activate).toContain("bound_device_hash = coalesce(bound_device_hash, p_device_hash)");
  });

  it("backfills existing active devices and retains the binding after release", () => {
    expect(sql).toContain("SET bound_device_hash = device_hash");
    expect(release).toContain("device_hash=NULL");
    expect(release).not.toContain("bound_device_hash=NULL");
    expect(release).toContain("'deviceBound',true");
  });
});

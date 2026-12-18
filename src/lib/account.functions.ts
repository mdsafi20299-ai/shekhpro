import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { hashSecret } from "./licenses.server";
import { purchasePack, canCreatePurchasedKey } from "./purchase-rules";

type Sync = { email: string; createdAt: string; verified: boolean; special: boolean; rewardedToday: boolean; rewardDay: string; referralCode?: string; referralCount?: number; streak?: number; claimedToday?: boolean };

export const getAccount = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const sb = context.supabase;
  const sync = await sb.rpc("shekh_account_sync");
  if (sync.error) throw new Error(sync.error.message);
  const [profile, trial, wallet, tx, licenses, version, payments, prompts] = await Promise.all([
    sb.from("profiles").select("full_name,avatar_url,created_at").eq("id", context.userId).maybeSingle(),
    sb.from("account_trials").select("kind,started_at,expires_at").eq("user_id", context.userId).maybeSingle(),
    sb.from("account_wallets").select("balance,total_received,total_used").eq("user_id", context.userId).maybeSingle(),
    sb.from("account_transactions").select("id,amount,balance,kind,note,created_at").eq("user_id", context.userId).order("created_at", { ascending: false }).limit(30),
    sb.from("licenses").select("id,code_label,credits,initial_credits,status,activated_at,claimed_at,device_name,device_browser,device_platform,last_active_at").eq("owner_user_id", context.userId).order("claimed_at", { ascending: false }),
    sb.from("extension_versions").select("version,created_at").eq("published", true).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    sb.from("payment_requests").select("id,pack_label,amount_bdt,credits,method,sender_number,trx_id,status,admin_note,created_at").eq("user_id", context.userId).order("created_at", { ascending: false }).limit(20),
    sb.from("prompt_history").select("id,text,summary,source,created_at").eq("user_id", context.userId).order("created_at", { ascending: false }).limit(30),
  ]);
  for (const r of [profile, trial, wallet, tx, licenses, version, payments, prompts]) if (r.error) throw new Error("Could not load your account.");
  return {
    userId: context.userId,
    account: sync.data as unknown as Sync,
    profile: profile.data,
    trial: trial.data,
    wallet: wallet.data ?? { balance: 0, total_received: 0, total_used: 0 },
    transactions: tx.data ?? [],
    licenses: licenses.data ?? [],
    latestVersion: version.data,
    payments: payments.data ?? [],
    prompts: prompts.data ?? [],
  };
});

const rechargeInput = z.object({
  packId: z.string().trim().min(1).max(40),
  packLabel: z.string().trim().min(1).max(80),
  amountBdt: z.number().int().positive().max(1000000),
  credits: z.number().int().positive().max(1000000),
  method: z.enum(["bkash", "nagad"]),
  senderNumber: z.string().trim().regex(/^01\d{9}$/, "Enter a valid 11-digit mobile number."),
  trxId: z.string().trim().min(4).max(40),
});

export const submitRecharge = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => rechargeInput.parse(v))
  .handler(async ({ data, context }) => {
    const pack = purchasePack(data.packId);
    const { error } = await context.supabase.from("payment_requests").insert({
      user_id: context.userId,
      pack_label: `${pack.credits} credits`,
      amount_bdt: pack.bdt,
      credits: pack.credits,
      method: data.method,
      sender_number: data.senderNumber,
      trx_id: data.trxId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const startTrial = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data, error } = await context.supabase.rpc("shekh_start_trial");
  if (error) throw new Error(error.message);
  return data as unknown as { kind: string };
});

export const claimLicense = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ code: z.string().trim().min(4).max(100) }).parse(v))
  .handler(async ({ data, context }) => {
    const res = await context.supabase.rpc("shekh_claim_license", { p_code_hash: await hashSecret(data.code.trim()) });
    if (res.error) throw new Error(res.error.message);
    return res.data as unknown as { label: string; already: boolean };
  });

export const updateProfileName = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ fullName: z.string().trim().min(1).max(80) }).parse(v))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("profiles").update({ full_name: data.fullName, updated_at: new Date().toISOString() }).eq("id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const claimDaily = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data, error } = await context.supabase.rpc("shekh_claim_daily");
  if (error) throw new Error(error.message);
  return data as unknown as { reward: number; streak: number; balance: number };
});

export const applyReferral = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ code: z.string().trim().min(3).max(20) }).parse(v))
  .handler(async ({ data, context }) => {
    const { data: r, error } = await context.supabase.rpc("shekh_apply_referral", { p_code: data.code });
    if (error) throw new Error(error.message);
    return r as unknown as { applied: boolean; reason?: string };
  });

export const createMyKey = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { randomLicenseKey } = await import("./license-key");
  const code = randomLicenseKey();
  const { data, error } = await context.supabase.rpc("shekh_create_my_key", { p_code_hash: await hashSecret(code), p_label: code });
  if (error) throw new Error(error.message);
  return data as unknown as { label: string; created: boolean };
});

export const createPurchasedKey = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const payments = await context.supabase.from("payment_requests").select("status").eq("user_id", context.userId).eq("status", "approved").limit(1);
  if (payments.error) throw new Error("Could not verify payment approval.");
  if (!canCreatePurchasedKey(payments.data ?? [])) throw new Error("Your payment must be approved before you can receive a purchase key.");
  const { randomLicenseKey } = await import("./license-key");
  const code = randomLicenseKey();
  const result = await context.supabase.rpc("shekh_create_my_key", { p_code_hash: await hashSecret(code), p_label: code });
  if (result.error) throw new Error(result.error.message);
  return result.data as unknown as { label: string; created: boolean };
});


/** Frees a key from its current device. The database allows only the key owner or an admin. */
export const releaseDevice = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => z.object({ licenseId: z.string().uuid() }).parse(value))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("shekh_release_device", { p_license_id: data.licenseId });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

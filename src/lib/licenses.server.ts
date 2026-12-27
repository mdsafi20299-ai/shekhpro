import { z } from "zod";

const device = z.object({
  name: z.string().trim().max(80).optional(),
  browser: z.string().trim().max(60).optional(),
  platform: z.string().trim().max(60).optional(),
}).optional();
const token = z.string().min(40).max(100);

export const licenseRequest = z.discriminatedUnion("action", [
  z.object({ action: z.literal("activate"), code: z.string().trim().min(6).max(100), deviceToken: token, device }),
  z.object({ action: z.literal("status"), deviceToken: token, device }),
  z.object({ action: z.literal("prepare"), deviceToken: token, requestId: z.string().uuid(), text: z.string().trim().min(1).max(100000) }),
]);

export async function hashSecret(text: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join("");
}

/**
 * The database entitlement RPC is authoritative when available. The legacy
 * trial flag is only a compatibility fallback for deployments before migration.
 */
export function resolveUnlimitedEntitlement(
  entitlement: { error?: unknown; data?: unknown },
  legacyTrialKind?: string | null,
) {
  return entitlement.error
    ? legacyTrialKind === "unlimited"
    : entitlement.data === true;
}

type Db = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];

/** Dashboard details shown in the extension popup. Credits always come from the database. */
async function dashboard(db: Db, deviceHash: string) {
  const { data, error } = await db.from("licenses").select("id,credits,initial_credits,status,code_label,owner_user_id,activated_at,device_name,device_browser,device_platform,last_active_at").eq("device_hash", deviceHash).maybeSingle();
  if (error) throw error;
  const latest = await db.from("extension_versions").select("version,release_notes").eq("published", true).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const update = latest.data ? { latestVersion: latest.data.version, releaseNotes: latest.data.release_notes } : {};
  if (!data || data.status !== "active") return { active: false, ...update };
  const deviceInfo = { name: data.device_name, browser: data.device_browser, platform: data.device_platform, activatedAt: data.activated_at, lastActiveAt: data.last_active_at };
  if (data.owner_user_id) {
    const [wallet, trial, entitlement] = await Promise.all([
      db.from("account_wallets").select("balance,total_received,total_used").eq("user_id", data.owner_user_id).maybeSingle(),
      db.from("account_trials").select("kind,expires_at").eq("user_id", data.owner_user_id).maybeSingle(),
      db.rpc("shekh_user_has_unlimited_access", { p_user_id: data.owner_user_id }),
    ]);
    if (wallet.error) throw new Error("Could not sync account credits.");
    const unlimited = resolveUnlimitedEntitlement(entitlement, trial.data?.kind);
    return {
      active: true, label: data.code_label, account: true,
      credits: wallet.data?.balance ?? 0, initialCredits: wallet.data?.total_received ?? 0, usedCredits: wallet.data?.total_used ?? 0,
      expiresAt: unlimited ? null : trial.data?.expires_at ?? null, unlimited,
      device: deviceInfo, ...update,
    };
  }
  return {
    active: true, label: data.code_label, account: false,
    credits: data.credits, initialCredits: data.initial_credits, usedCredits: Math.max(0, data.initial_credits - data.credits),
    expiresAt: null, unlimited: false, device: deviceInfo, ...update,
  };
}

export async function handleLicense(body: unknown) {
  const input = licenseRequest.parse(body);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const deviceHash = await hashSecret(input.deviceToken);
  if (input.action === "prepare") {
    const result = await supabaseAdmin.rpc("shekh_prepare", { p_device_hash: deviceHash, p_request_id: input.requestId, p_text: input.text });
    if (result.error) throw new Error(result.error.message);
    return { active: true, ...(result.data as Record<string, unknown>) };
  }
  if (input.action === "activate") {
    const result = await supabaseAdmin.rpc("shekh_activate", { p_code_hash: await hashSecret(input.code), p_device_hash: deviceHash });
    if (result.error) throw new Error(result.error.message);
  }
  // Record which device uses the key (only the device holding the key can update it).
  const d = input.device;
  await supabaseAdmin.from("licenses").update({
    last_active_at: new Date().toISOString(),
    ...(d?.name ? { device_name: d.name } : {}),
    ...(d?.browser ? { device_browser: d.browser } : {}),
    ...(d?.platform ? { device_platform: d.platform } : {}),
  }).eq("device_hash", deviceHash).eq("status", "active");
  return dashboard(supabaseAdmin, deviceHash);
}

import { z } from "zod";

export const licenseRequest = z.discriminatedUnion("action", [
  z.object({ action: z.literal("activate"), code: z.string().trim().min(6).max(100), deviceToken: z.string().min(40).max(100) }),
  z.object({ action: z.literal("status"), deviceToken: z.string().min(40).max(100) }),
  z.object({ action: z.literal("prepare"), deviceToken: z.string().min(40).max(100), requestId: z.string().uuid(), text: z.string().trim().min(1).max(100000) }),
]);

export async function hashSecret(text: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join("");
}

export async function handleLicense(body: unknown) {
  const input = licenseRequest.parse(body);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const deviceHash = await hashSecret(input.deviceToken);
  if (input.action === "status") {
    const { data, error } = await supabaseAdmin.from("licenses").select("credits,initial_credits,status,code_label").eq("device_hash", deviceHash).maybeSingle();
    if (error) throw error;
    if (!data || data.status !== "active") return { active: false };
    return { active: true, credits: data.credits, initialCredits: data.initial_credits, label: data.code_label };
  }
  const result = input.action === "activate"
    ? await supabaseAdmin.rpc("shekh_activate", { p_code_hash: await hashSecret(input.code), p_device_hash: deviceHash })
    : await supabaseAdmin.rpc("shekh_prepare", { p_device_hash: deviceHash, p_request_id: input.requestId, p_text: input.text });
  if (result.error) throw new Error(result.error.message);
  return { active: true, ...(result.data as Record<string, unknown>) };
}
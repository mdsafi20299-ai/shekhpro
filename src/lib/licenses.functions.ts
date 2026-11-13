import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { hashSecret } from "./licenses.server";

export const adminOverview = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: admin } = await context.supabase.rpc("shekh_is_admin");
  if (!admin) throw new Error("Administrator access is required.");
  const [licenses, transactions, versions] = await Promise.all([
    context.supabase.from("licenses").select("id,code_label,credits,initial_credits,status,activated_at,created_at").order("created_at", { ascending: false }).limit(100),
    context.supabase.from("credit_transactions").select("*").order("created_at", { ascending: false }).limit(100),
    context.supabase.from("extension_versions").select("*").order("created_at", { ascending: false }).limit(30),
  ]);
  if (licenses.error || transactions.error || versions.error) throw new Error("Could not load administration records.");
  return { licenses: licenses.data ?? [], transactions: transactions.data ?? [], versions: versions.data ?? [] };
});

export const manageLicense = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => z.discriminatedUnion("action", [
    z.object({ action: z.literal("create"), code: z.string().trim().min(6).max(100) }),
    z.object({ action: z.literal("status"), id: z.string().uuid(), status: z.enum(["disabled", "revoked", "active"]) }),
  ]).parse(value)).handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("shekh_is_admin");
    if (!admin) throw new Error("Administrator access is required.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.action === "create") {
      const { error } = await supabaseAdmin.from("licenses").insert({ code_hash: await hashSecret(data.code), code_label: data.code });
      if (error) throw new Error(error.message);
    } else {
      const { data: license } = await supabaseAdmin.from("licenses").select("device_hash").eq("id", data.id).single();
      if (!license) throw new Error("License not found.");
      const status = data.status === "active" && !license.device_hash ? "unused" : data.status;
      const { error } = await supabaseAdmin.from("licenses").update({ status }).eq("id", data.id);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });
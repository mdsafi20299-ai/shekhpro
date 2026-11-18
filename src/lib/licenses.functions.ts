import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { hashSecret } from "./licenses.server";
import { randomLicenseKey } from "./license-key";

export const adminOverview = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: admin } = await context.supabase.rpc("shekh_is_admin");
  if (!admin) throw new Error("Administrator access is required.");
  const [licenses, transactions, versions, users, payments] = await Promise.all([
    context.supabase.from("licenses").select("id,code_label,credits,initial_credits,status,activated_at,created_at,device_name,device_browser,device_platform,last_active_at").order("created_at", { ascending: false }).limit(100),
    context.supabase.from("credit_transactions").select("*").order("created_at", { ascending: false }).limit(100),
    context.supabase.from("extension_versions").select("*").order("created_at", { ascending: false }).limit(30),
    context.supabase.rpc("shekh_admin_users"),
    context.supabase.from("payment_requests").select("*").order("created_at", { ascending: false }).limit(100),
  ]);
  if (licenses.error || transactions.error || versions.error || users.error || payments.error) throw new Error("Could not load administration records.");
  return { licenses: licenses.data ?? [], transactions: transactions.data ?? [], versions: versions.data ?? [], users: users.data ?? [], payments: payments.data ?? [] };
});

export const grantUserCredits = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({
    userId: z.string().uuid(),
    amount: z.number().int().min(-100000).max(100000).refine((n) => n !== 0, "Amount cannot be zero."),
    note: z.string().trim().max(200).optional(),
  }).parse(v)).handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("shekh_admin_grant_credit", {
      p_target: data.userId, p_amount: data.amount, ...(data.note ? { p_note: data.note } : {}),
    });
    if (error) throw new Error(error.message);
    return result as unknown as { balance: number };
  });

export const reviewPayment = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({
    requestId: z.string().uuid(),
    approve: z.boolean(),
    note: z.string().trim().max(200).optional(),
  }).parse(v)).handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("shekh_review_payment", {
      p_request_id: data.requestId, p_approve: data.approve, ...(data.note ? { p_note: data.note } : {}),
    });
    if (error) throw new Error(error.message);
    return result as unknown as { status: string };
  });

export const manageLicense = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => z.discriminatedUnion("action", [
    z.object({ action: z.literal("create"), code: z.string().trim().min(6).max(100).optional(), credits: z.number().int().min(0).max(100000).default(50) }),
    z.object({ action: z.literal("status"), id: z.string().uuid(), status: z.enum(["disabled", "revoked", "active"]) }),
  ]).parse(value)).handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("shekh_is_admin");
    if (!admin) throw new Error("Administrator access is required.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.action === "create") {
      const code = data.code ?? randomLicenseKey();
      const { error } = await supabaseAdmin.from("licenses").insert({ code_hash: await hashSecret(code), code_label: code, credits: data.credits, initial_credits: data.credits });
      if (error) throw new Error(error.code === "23505" ? "That key already exists." : error.message);
      return { ok: true, code, credits: data.credits };
    } else {
      const { data: license } = await supabaseAdmin.from("licenses").select("device_hash").eq("id", data.id).single();
      if (!license) throw new Error("License not found.");
      const status = data.status === "active" && !license.device_hash ? "unused" : data.status;
      const { error } = await supabaseAdmin.from("licenses").update({ status }).eq("id", data.id);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });
export const recordPayment = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({
    userId: z.string().uuid(),
    amountBdt: z.number().int().min(1).max(1000000),
    credits: z.number().int().min(1).max(100000),
    method: z.enum(["bkash", "nagad"]),
    sender: z.string().trim().max(30).default(""),
    trxId: z.string().trim().min(4).max(40),
    note: z.string().trim().max(200).optional(),
  }).parse(v)).handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("shekh_admin_record_payment", {
      p_target: data.userId, p_amount_bdt: data.amountBdt, p_credits: data.credits, p_method: data.method,
      p_sender: data.sender, p_trx_id: data.trxId, ...(data.note ? { p_note: data.note } : {}),
    });
    if (error) throw new Error(error.message);
    return result as unknown as { id: string; balance: number };
  });

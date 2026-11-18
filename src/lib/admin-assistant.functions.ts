import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { validateAdminProposal } from "./admin-assistant-rules";

export const askAdminAssistant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => z.object({ message: z.string().trim().min(1).max(4000), lang: z.enum(["en", "bn"]) }).parse(value))
  .handler(async ({ data, context }) => {
    const admin = await context.supabase.rpc("shekh_is_admin");
    if (admin.error || !admin.data) throw new Error("Administrator access is required.");
    const [payments, users, licenses] = await Promise.all([
      context.supabase.from("payment_requests").select("id,pack_label,amount_bdt,credits,method,trx_id,status,user_id").order("created_at", { ascending: false }).limit(100),
      context.supabase.rpc("shekh_admin_users"),
      context.supabase.from("licenses").select("id,code_label,status,credits").order("created_at", { ascending: false }).limit(100),
    ]);
    if (payments.error || users.error || licenses.error) throw new Error("Could not load administration records.");
    const records = { payments: payments.data ?? [], users: users.data ?? [], licenses: licenses.data ?? [] };
    const { proposeAdminAction } = await import("./ai/admin.server");
    return validateAdminProposal(await proposeAdminAction(data.message, records, data.lang), records);
  });
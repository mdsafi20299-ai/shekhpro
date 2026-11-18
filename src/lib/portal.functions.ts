import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const sendPortalPrompt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ id: z.string().uuid(), prompt: z.string().trim().min(1).max(12000) }).parse(v))
  .handler(async ({ data, context }) => {
    const begun = await context.supabase.rpc("shekh_portal_begin", { p_id: data.id, p_prompt: data.prompt });
    if (begun.error) throw new Error(begun.error.message);
    const start = begun.data as unknown as { run: boolean };
    if (!start.run) return { id: data.id };
    // Caller verified and job ownership established by the authenticated RPC above.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let response: string | undefined;
    let error: string | undefined;
    try {
      const { answerPortal } = await import("./ai/portal.server");
      response = await answerPortal(data.prompt);
    } catch {
      error = "Reply unavailable. No credits charged. Please try again.";
    }
    const done = await supabaseAdmin.rpc("shekh_portal_finish", { p_id: data.id, p_user: context.userId, p_response: response ?? "", ...(error ? { p_error: error } : {}) });
    if (done.error) throw new Error("Could not save the reply. Refresh History before retrying.");
    return { id: data.id };
  });
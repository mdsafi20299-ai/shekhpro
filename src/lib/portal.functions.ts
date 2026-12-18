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
      error = "Reply unavailable. No Shekh Pro credits were deducted; AI Gateway usage, if any, is separate.";
    }
    const done = await supabaseAdmin.rpc("shekh_portal_finish", { p_id: data.id, p_user: context.userId, p_response: response ?? "", ...(error ? { p_error: error } : {}) });
    if (done.error) throw new Error("Could not save the reply. Refresh History before retrying.");
    if (response) {
      try {
        const { summarizePromptHistory } = await import("./ai/history-summary.server");
        const summary = await summarizePromptHistory(data.prompt, response);
        const saved = await supabaseAdmin.from("portal_prompt_jobs").update({ summary }).eq("id", data.id).eq("user_id", context.userId).eq("status", "completed");
        if (saved.error) console.warn("Could not save the Portal history summary.");
      } catch {
        // A missing summary must not turn a successfully completed, zero-Shekh-credit Portal reply into a failure.
      }
    }
    return { id: data.id };
  });
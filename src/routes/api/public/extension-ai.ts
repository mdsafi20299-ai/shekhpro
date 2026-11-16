import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/extension-ai")({
  server: { handlers: { POST: async ({ request }) => {
    try {
      const { handleExtensionAI } = await import("@/lib/ai/extension.server");
      return await handleExtensionAI(request);
    } catch (error) {
      return Response.json({ error: error instanceof Error ? error.message : "Internal AI unavailable." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }
  } } },
});
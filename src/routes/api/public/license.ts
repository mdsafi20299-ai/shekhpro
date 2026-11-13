import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/license")({
  server: { handlers: {
    POST: async ({ request }) => {
      try {
        const { handleLicense } = await import("@/lib/licenses.server");
        const result = await handleLicense(await request.json());
        return Response.json(result, { headers: { "Cache-Control": "no-store" } });
      } catch (error) {
        const message = error instanceof Error ? error.message : "License request failed.";
        return Response.json({ error: message }, { status: 400, headers: { "Cache-Control": "no-store" } });
      }
    },
  } },
});
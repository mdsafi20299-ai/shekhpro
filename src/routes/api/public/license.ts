import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { handleLicense } from "@/lib/licenses.server";

// The extension authenticates with a random, device-bound capability, never a public license code after activation.
const processLicense = createServerFn({ method: "POST" }).inputValidator((data: unknown) => data).handler(async ({ data }) => handleLicense(data));

export const Route = createFileRoute("/api/public/license")({
  server: { handlers: {
    POST: async ({ request }) => {
      try {
        const result = await processLicense({ data: await request.json() });
        return Response.json(result, { headers: { "Cache-Control": "no-store" } });
      } catch (error) {
        const message = error instanceof Error ? error.message : "License request failed.";
        return Response.json({ error: message }, { status: 400, headers: { "Cache-Control": "no-store" } });
      }
    },
  } },
});
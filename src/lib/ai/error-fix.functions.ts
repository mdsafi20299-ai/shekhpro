import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  errorText: z.string().trim().min(5, "Paste the error first.").max(8000),
  code: z.string().max(12000).default(""),
});

export const explainError = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data }) => {
    const { explainBuildError } = await import("./error-fix.server");
    return explainBuildError(data.errorText, data.code);
  });

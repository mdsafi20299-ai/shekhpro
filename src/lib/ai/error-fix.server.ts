import { createOpenAI } from "@ai-sdk/openai";
import { APICallError, streamText } from "ai";

const GATEWAY = "https://ai.gateway.lovable.dev/v1";
const MODEL = "openai/gpt-6-astra";

const INSTRUCTIONS = `You are Shekh Pro's build-error doctor for Lovable projects (TanStack Start, React 19, TypeScript, Vite, Tailwind v4).
The user pastes a TypeScript or build error, optionally with code. Answer in the same language the user writes in (Bangla or English).
Use exactly these sections with markdown headings:
## What it means — one or two plain sentences.
## Likely causes — a short numbered list, most likely first, citing the file/line from the error when present.
## How to fix — concrete steps and a small corrected code snippet when useful.
## Prompt for Lovable — one ready-to-paste instruction the user can send to Lovable's chat to fix it.
If the error text looks like a sentence or instruction pasted where code should be (e.g. a property name that is a whole sentence), say so clearly. Never invent files you cannot see; say what extra code would help.`;

export type ErrorFixResult = { ok: true; text: string } | { ok: false; status: number; message: string };

export async function explainBuildError(errorText: string, code: string): Promise<ErrorFixResult> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return { ok: false, status: 401, message: "AI is not configured for this app yet." };

  const provider = createOpenAI({
    baseURL: GATEWAY,
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
  });

  const userText = `Error:\n\`\`\`\n${errorText}\n\`\`\`${code.trim() ? `\n\nRelated code:\n\`\`\`\n${code}\n\`\`\`` : ""}`;

  try {
    const result = streamText({
      model: provider.responses(MODEL),
      instructions: INSTRUCTIONS,
      messages: [{ role: "user", content: userText }],
      providerOptions: {
        openai: {
          forceReasoning: true,
          reasoningEffort: "low",
          reasoningSummary: "auto",
          store: false,
          include: ["reasoning.encrypted_content"],
        },
      },
    });
    const text = (await result.text).trim();
    if (!text) return { ok: false, status: 502, message: "The AI did not return an answer. Please try again later." };
    return { ok: true, text };
  } catch (error) {
    const err = findApiError(error);
    if (err) {
      const status = err.statusCode ?? 500;
      if (status === 402) return { ok: false, status, message: "AI credits are used up. Add credits to keep using this helper." };
      if (status === 429) return { ok: false, status, message: "Too many requests right now. Please wait a minute and try again." };
      return { ok: false, status, message: safeMessage(err.responseBody) ?? "The AI could not answer this time." };
    }
    console.error(error);
    return { ok: false, status: 500, message: "Something went wrong while asking the AI." };
  }
}

function findApiError(error: unknown): APICallError | undefined {
  let cur: unknown = error;
  for (let i = 0; i < 5 && cur; i++) {
    if (APICallError.isInstance(cur)) return cur;
    cur = (cur as { cause?: unknown; lastError?: unknown }).lastError ?? (cur as { cause?: unknown }).cause;
  }
  return undefined;
}

function safeMessage(body?: string): string | undefined {
  if (!body) return undefined;
  try {
    const j = JSON.parse(body) as { message?: string; error?: { message?: string } };
    return j.error?.message ?? j.message;
  } catch {
    return undefined;
  }
}

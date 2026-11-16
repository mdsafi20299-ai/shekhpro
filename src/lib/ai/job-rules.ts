export const PROMPT_COST = 2;
export function validatedOutput(text: string, finishReason: string) {
  if (finishReason !== "stop" || !text.trim()) throw new Error("Incomplete AI result. No credits charged.");
  return text.trim();
}
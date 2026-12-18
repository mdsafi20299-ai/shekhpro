import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ streamResponse: vi.fn() }));
vi.mock("@lovable.dev/ai-gateway", () => ({
  streamResponse: mocks.streamResponse,
  GatewayError: class GatewayError extends Error {},
}));
import { summarizePromptHistory } from "@/lib/ai/history-summary.server";

describe("AI Gateway history summaries", () => {
  beforeEach(() => {
    mocks.streamResponse.mockReset();
    mocks.streamResponse.mockImplementation(async () => (async function* () {
      yield { type: "response.output_text.delta", delta: "Build a sign-in page " };
      yield { type: "response.output_text.delta", delta: "and report the finished result." };
    })());
  });

  it("streams a concise summary using the workspace default Responses model", async () => {
    await expect(summarizePromptHistory("Build a sign-in page", "The page was completed.")).resolves.toBe("Build a sign-in page and report the finished result.");
    expect(mocks.streamResponse).toHaveBeenCalledWith(expect.objectContaining({
      model: "openai/gpt-6-astra",
      max_output_tokens: 120,
      reasoning: { effort: "low" },
    }));
  });

  it("does not return an empty summary", async () => {
    mocks.streamResponse.mockImplementationOnce(async () => (async function* () {})());
    await expect(summarizePromptHistory("A prompt with no output", "")).rejects.toThrow("AI summary is unavailable.");
  });
});
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  stream: vi.fn(),
  update: vi.fn(),
}));
vi.mock("@/lib/licenses.server", () => ({ hashSecret: async () => "test-device-hash" }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => table === "licenses"
      ? { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: "test-license", status: "active" } }) }) }) }
      : { update: mocks.update },
    rpc: mocks.rpc,
  },
}));
vi.mock("@/lib/ai/responses.server.ts", () => ({ createResponsesCall: mocks.stream }));
import { handleExtensionAI } from "@/lib/ai/extension.server";

const jobId = "bd9a13d4-73f8-4ee5-a2f3-032e20c046a3";
function request(action = "run", signal?: AbortSignal) {
  return new Request("http://localhost:8080/api/public/extension-ai", {
    method: "POST", ...(signal ? { signal } : {}),
    body: JSON.stringify({ action, deviceToken: "a".repeat(64), jobId,
      ...(action === "run" ? { prompt: "Explain a simple function", task: "chat" } : {}) }),
  });
}
afterEach(() => vi.unstubAllEnvs());
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("LOVABLE_API_KEY", "test-only-key");
  const query = { eq: vi.fn() };
  query.eq.mockReturnValue(query);
  mocks.update.mockReturnValue(query);
  mocks.rpc.mockImplementation(async (name: string, args: { p_status?: string }) => ({
    data: name === "shekh_ai_begin" ? { run: true, job: { id: jobId } }
      : { id: jobId, status: args.p_status, charged: args.p_status === "completed" ? 2 : 0 },
  }));
});

describe("Internal AI completion-only debit boundary", () => {
  it("finishes a broken upstream stream as failed with zero credits", async () => {
    mocks.stream.mockReturnValue({ result: {
      fullStream: (async function* () { yield { type: "text-delta", text: "partial" }; throw new TypeError("Network connection lost"); })(),
      finishReason: Promise.resolve("stop"),
    } });
    const response = await handleExtensionAI(request());
    const events = (await response.text()).trim().split("\n").map(line => JSON.parse(line));
    expect(events.at(-1).job).toMatchObject({ status: "failed", charged: 0 });
    expect(mocks.rpc.mock.calls.filter(([name, args]) => name === "shekh_ai_finish" && args.p_status === "completed")).toHaveLength(0);
  });

  it("never debits when Stop aborts before the first answer", async () => {
    const abort = new AbortController();
    mocks.stream.mockImplementation((aiRequest: Request) => ({ result: {
      fullStream: (async function* () { abort.abort(); expect(aiRequest.signal.aborted).toBe(true); yield { type: "text-delta", text: "partial" }; })(),
      finishReason: Promise.resolve("stop"),
    } }));
    const response = await handleExtensionAI(request("run", abort.signal));
    const events = (await response.text()).trim().split("\n").map(line => JSON.parse(line));
    expect(events.at(-1).job).toMatchObject({ status: "cancelled", charged: 0 });
    expect(mocks.rpc.mock.calls.filter(([name, args]) => name === "shekh_ai_finish" && args.p_status === "completed")).toHaveLength(0);
  });

  it("confirms exactly one two-credit completion only after all output arrives", async () => {
    mocks.stream.mockReturnValue({ result: {
      fullStream: (async function* () {
        expect(mocks.rpc.mock.calls.some(([name]) => name === "shekh_ai_finish")).toBe(false);
        yield { type: "text-delta", text: "Complete answer" };
        expect(mocks.rpc.mock.calls.some(([name]) => name === "shekh_ai_finish")).toBe(false);
      })(), finishReason: Promise.resolve("stop"),
    } });
    const response = await handleExtensionAI(request());
    const events = (await response.text()).trim().split("\n").map(line => JSON.parse(line));
    expect(events.at(-1).job).toMatchObject({ status: "completed", charged: 2 });
    const completed = mocks.rpc.mock.calls.filter(([name, args]) => name === "shekh_ai_finish" && args.p_status === "completed");
    expect(completed).toHaveLength(1);
    expect(completed[0]?.[1].p_response).toBe("Complete answer");
  });
});
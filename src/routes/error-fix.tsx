import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Bug, Copy, Loader2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { explainError } from "@/lib/ai/error-fix.functions";

export const Route = createFileRoute("/error-fix")({
  head: () => ({
    meta: [
      { title: "Error Doctor – Fix Lovable build errors | Shekh Pro" },
      { name: "description", content: "Paste a TypeScript or build error from Lovable and get the likely cause, a fix, and a ready prompt." },
      { property: "og:title", content: "Error Doctor – Shekh Pro" },
      { property: "og:description", content: "AI-powered explanations and fixes for Lovable TypeScript and build errors." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ErrorFixPage,
});

function ErrorFixPage() {
  const ask = useServerFn(explainError);
  const [errorText, setErrorText] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function submit() {
    if (loading) return;
    if (errorText.trim().length < 5) {
      setProblem("Paste the error first.");
      return;
    }
    setLoading(true);
    setProblem(null);
    setAnswer(null);
    try {
      const res = await ask({ data: { errorText, code } });
      if (res.ok) setAnswer(res.text);
      else setProblem(res.message);
    } catch {
      setProblem("Could not reach the AI. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-5">
      <div className="text-center">
        <div className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl bg-gradient-brand text-primary-foreground shadow-glow">
          <Bug className="size-7" />
        </div>
        <h1 className="font-display text-3xl font-extrabold text-navy">
          Error <span className="text-gradient-brand">Doctor</span>
        </h1>
        <p className="mt-2 text-muted-foreground">Paste a TypeScript or build error from Lovable. Get the cause and the fix.</p>
      </div>

      <div className="glass space-y-3 rounded-3xl p-4">
        <label className="block text-sm font-semibold text-navy" htmlFor="err">Error message</label>
        <textarea
          id="err"
          value={errorText}
          onChange={(e) => setErrorText(e.target.value)}
          rows={5}
          placeholder="src/routes/__root.tsx(3,12): error TS2339: Property ... does not exist on type 'Window'."
          className="w-full rounded-2xl border border-border bg-background p-3 font-mono text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
        />
        <label className="block text-sm font-semibold text-navy" htmlFor="code">Related code (optional)</label>
        <textarea
          id="code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          rows={4}
          placeholder="Paste the lines around the error"
          className="w-full rounded-2xl border border-border bg-background p-3 font-mono text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
        />
        <button
          onClick={submit}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-brand px-6 py-3 font-display font-semibold text-primary-foreground transition disabled:opacity-60"
        >
          {loading ? <Loader2 className="size-5 animate-spin" /> : <Wand2 className="size-5" />}
          {loading ? "Checking…" : "Find the fix"}
        </button>
        {problem && <p role="alert" className="text-sm font-medium text-destructive">{problem}</p>}
      </div>

      {answer && (
        <div className="glass rounded-3xl p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-navy">Diagnosis</h2>
            <button
              onClick={() => navigator.clipboard.writeText(answer).then(() => toast.success("Copied"), () => toast.error("Copy failed"))}
              className="flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold text-primary hover:bg-primary/10"
            >
              <Copy className="size-4" /> Copy
            </button>
          </div>
          <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">{answer}</div>
        </div>
      )}
    </section>
  );
}

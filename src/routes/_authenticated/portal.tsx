import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { sendPortalPrompt } from "@/lib/portal.functions";
import { portalCharges } from "@/lib/portal-rules";
import { Textarea } from "@/components/ui/textarea";
import { MessageSquareText, Loader2, RefreshCw, Copy, Coins, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/portal")({
  head: () => ({ meta: [
    { title: "Shekh Pro — Portal prompts & replies" },
    { name: "description", content: "Send Portal prompts without Shekh Pro prompt charges and read private replies without opening the Lovable editor." },
    { property: "og:title", content: "Shekh Pro portal" },
    { property: "og:description", content: "Portal prompts with no Shekh Pro prompt charge and private reply history." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: PortalPage,
});

type Job = { id: string; prompt: string; response: string | null; summary: string | null; status: string; charged: number; created_at: string; completed_at: string | null; error: string | null; task: string };

const STATUS: Record<string, { label: string; cls: string }> = {
  completed: { label: "সম্পূর্ণ", cls: "bg-primary/10 text-primary" },
  pending: { label: "অপেক্ষমাণ", cls: "bg-muted text-muted-foreground" },
  processing: { label: "চলছে", cls: "bg-accent/20 text-navy" },
  failed: { label: "ব্যর্থ · ০ Shekh Pro", cls: "bg-destructive/10 text-destructive" },
  cancelled: { label: "বাতিল · ০ Shekh Pro", cls: "bg-destructive/10 text-destructive" },
};

const fmt = (d: string | null) => (d ? new Date(d).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" }) : "—");

function PortalPage() {
  const send = useServerFn(sendPortalPrompt);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const balances = useQuery({ queryKey: ["portal-balance"], queryFn: async () => {
    const { data, error } = await supabase.from("account_wallets").select("balance").maybeSingle();
    if (error) throw error;
    return data?.balance ?? 0;
  } });
  const q = useQuery({
    queryKey: ["portal-jobs"],
    queryFn: async () => {
      const [legacy, free] = await Promise.all([supabase
        .from("extension_ai_jobs")
        .select("id, prompt, response, summary, status, charged, created_at, completed_at, error, task")
        .order("created_at", { ascending: false })
        .limit(100), supabase.from("portal_prompt_jobs").select("id,prompt,response,summary,status,charged,created_at,completed_at,error").order("created_at", { ascending: false }).limit(100)]);
      if (legacy.error || free.error) throw legacy.error || free.error;
      return [...(legacy.data ?? []), ...(free.data ?? []).map(j => ({ ...j, task: "chat" }))].sort((a,b) => b.created_at.localeCompare(a.created_at)).slice(0,100) as Job[];
    },
    refetchInterval: 20000,
  });
  const jobs = q.data ?? [];
  const total = jobs.reduce((s, j) => s + (j.charged || 0), 0);
  async function submit() {
    if (busy || !prompt.trim()) return;
    setBusy(true);
    const id = crypto.randomUUID();
    try {
      await send({ data: { id, prompt: prompt.trim() } });
      setPrompt("");
    } catch (e) { toast.error(e instanceof Error ? e.message : "পাঠানো যায়নি"); }
    finally { setBusy(false); await q.refetch(); await balances.refetch(); }
  }

  return (
    <div className="space-y-5">
      <section className="border-b border-border pb-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-navy"><MessageSquareText className="size-6 text-primary" /> Portal</h1>
            <p className="mt-1 text-sm text-muted-foreground">প্রতি প্রম্পটে Shekh Pro {portalCharges().shekh} এবং Lovable editor {portalCharges().lovableEditor} ক্রেডিট। উত্তর ও AI সারাংশের জন্য workspace AI Gateway ব্যবহার হতে পারে; এখানে তার ব্যালেন্স দেখানো হয় না। Portal Lovable প্রজেক্টে পরিবর্তন প্রয়োগ করে না।</p>
          </div>
          <Button variant="outline" size="icon" aria-label="রিফ্রেশ" onClick={() => q.refetch()} disabled={q.isFetching}>
            {q.isFetching ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
          </Button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 border-y border-border py-3">
          <div><p className="text-xs text-muted-foreground">Shekh Pro ব্যালেন্স</p><strong>{balances.isError ? "অনুপলব্ধ" : balances.data === undefined ? "…" : balances.data.toLocaleString("bn-BD")}</strong></div>
          <div><p className="text-xs text-muted-foreground">Lovable editor balance</p><strong>অনুপলব্ধ</strong><a className="block text-xs text-primary underline" href="https://lovable.dev" target="_blank" rel="noreferrer">Lovable-এ দেখুন</a><span className="block text-xs text-muted-foreground">Workspace AI Gateway usage may be separate.</span></div>
        </div>
        <form className="mt-4 space-y-3" onSubmit={e => { e.preventDefault(); void submit(); }}>
          <Textarea aria-label="Portal prompt" placeholder="আপনার প্রম্পট…" value={prompt} maxLength={12000} disabled={busy} onChange={e => setPrompt(e.target.value)} />
          <Button type="submit" disabled={busy || !prompt.trim()}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}{busy ? "উত্তর আসছে…" : "পাঠান · ০ Shekh Pro ক্রেডিট"}</Button>
        </form>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-primary/5 p-3"><p className="text-xs text-muted-foreground">মোট প্রম্পট</p><p className="font-display text-xl font-bold text-navy">{jobs.length.toLocaleString("bn-BD")}</p></div>
          <div className="rounded-2xl bg-primary/5 p-3"><p className="flex items-center gap-1 text-xs text-muted-foreground"><Coins className="size-3" /> কাটা Shekh Pro ক্রেডিট</p><p className="font-display text-xl font-bold text-navy">{total.toLocaleString("bn-BD")}</p></div>
        </div>
      </section>

      {q.isLoading ? (
        <p className="flex items-center justify-center gap-2 py-10 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> লোড হচ্ছে…</p>
      ) : q.isError ? (
        <p className="rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">ইতিহাস লোড করা যায়নি। রিফ্রেশ চাপুন।</p>
      ) : jobs.length === 0 ? (
        <div className="glass rounded-3xl p-6 text-center text-sm text-muted-foreground">
          এখনো কোনো Portal প্রম্পট নেই।
          <div className="mt-3"><Button asChild variant="outline"><Link to="/extension">এক্সটেনশন</Link></Button></div>
        </div>
      ) : (
        <ul className="space-y-3">{jobs.map((j) => <JobCard key={j.id} job={j} />)}</ul>
      )}
    </div>
  );
}

function JobCard({ job }: { job: Job }) {
  const [open, setOpen] = useState(false);
  const s = STATUS[job.status] ?? { label: job.status, cls: "bg-muted text-muted-foreground" };
  const reply = job.response?.trim() || (job.status === "failed" || job.status === "cancelled" ? job.error || "কোনো উত্তর নেই।" : "উত্তর এখনো আসেনি।");
  const long = reply.length > 600;
  return (
    <li className="glass rounded-3xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className={`rounded-full px-2 py-0.5 font-semibold ${s.cls}`}>{s.label}</span>
        <span className="text-muted-foreground">{job.charged.toLocaleString("bn-BD")} ক্রেডিট</span>
      </div>
      <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">প্রম্পট · {fmt(job.created_at)}</p>
      <p className="mt-1 line-clamp-4 whitespace-pre-wrap break-words text-sm text-navy">{job.prompt}</p>
      {job.summary && <p className="mt-2 rounded-xl bg-primary/5 p-3 text-sm text-primary"><strong>AI সারাংশ: </strong>{job.summary}</p>}
      <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">উত্তর · {fmt(job.completed_at)}</p>
      <div className={`mt-1 whitespace-pre-wrap break-words rounded-2xl bg-muted/50 p-3 text-sm text-foreground ${long && !open ? "max-h-60 overflow-hidden" : ""}`}>{reply}</div>
      <div className="mt-2 flex gap-2">
        {long && <Button variant="ghost" size="sm" onClick={() => setOpen(!open)}>{open ? "কম দেখুন" : "আরো দেখুন"}</Button>}
        {job.response && (
          <Button variant="ghost" size="sm" onClick={() => navigator.clipboard.writeText(job.response ?? "").then(() => toast.success("কপি হয়েছে"))}>
            <Copy className="size-4" /> কপি
          </Button>
        )}
      </div>
    </li>
  );
}

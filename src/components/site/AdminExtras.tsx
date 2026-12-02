import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Send, ShieldCheck, Moon, Languages, Copy, Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useAuth, displayName } from "@/lib/auth-context";
import { useLang } from "@/lib/i18n";
import { getAccount, updateProfileName } from "@/lib/account.functions";
import { askAdminAssistant } from "@/lib/admin-assistant.functions";
import { manageLicense, grantUserCredits, reviewPayment } from "@/lib/licenses.functions";
import type { AdminProposal } from "@/lib/admin-assistant-rules";
import { UserAvatar } from "./AppShell";

export function AdminChat({ lang, refetch }: { lang: "en" | "bn"; refetch: () => Promise<unknown> }) {
  const ask = useServerFn(askAdminAssistant);
  const manage = useServerFn(manageLicense);
  const grant = useServerFn(grantUserCredits);
  const review = useServerFn(reviewPayment);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<{ role: string; text: string }[]>([]);
  const [proposal, setProposal] = useState<AdminProposal | null>(null);
  const [error, setError] = useState("");
  async function send() {
    if (!message.trim() || busy || proposal) return;
    const text = message.trim(); setBusy(true); setError("");
    setMessages(s => [...s, { role: "user", text }]);
    try {
      const response = await ask({ data: { message: text, lang } });
      setMessages(s => [...s, { role: "assistant", text: response.reply }]);
      setProposal(response.action === "none" ? null : response); setMessage("");
    } catch (e) { setError(e instanceof Error ? e.message : "AI request failed."); }
    finally { setBusy(false); }
  }
  async function confirm() {
    if (!proposal || busy) return;
    setBusy(true);
    try {
      let receipt = "";
      if (proposal.action === "create_key" && proposal.amount !== null) {
        const result = await manage({ data: { action: "create", credits: proposal.amount } });
        if ("code" in result) receipt = result.code ?? "";
      } else if (proposal.targetId) {
        if (proposal.action === "approve_payment" || proposal.action === "reject_payment") await review({ data: { requestId: proposal.targetId, approve: proposal.action === "approve_payment", note: proposal.note?.slice(0, 200) ?? undefined } });
        else if (proposal.action === "grant_credits" && proposal.amount !== null) await grant({ data: { userId: proposal.targetId, amount: proposal.amount, note: proposal.note?.slice(0, 200) ?? undefined } });
        else await manage({ data: { action: "status", id: proposal.targetId, status: proposal.action === "disable_key" ? "disabled" : "active" } });
      }
      setMessages(s => [...s, { role: "assistant", text: `${lang === "bn" ? "কাজ সম্পন্ন হয়েছে" : "Action completed"}${receipt ? `: ${receipt}` : "."}` }]);
      setProposal(null); await refetch();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Action failed"); }
    finally { setBusy(false); }
  }
  return <div className="space-y-4">
    <div className="flex items-center gap-2"><ShieldCheck className="size-5 text-success" /><h2 className="text-xl font-semibold">{lang === "bn" ? "অ্যাডমিন AI" : "Chat AI"}</h2></div>
    <div className="min-h-64 space-y-4 border-y border-border py-4" aria-live="polite">
      {messages.length === 0 && <p className="text-muted-foreground">{lang === "bn" ? "পেমেন্ট, অ্যাকাউন্ট বা লাইসেন্স সম্পর্কে আপনার অনুরোধ লিখুন।" : "What would you like to review today?"}</p>}
      {messages.map((m, i) => <div key={i} className={`max-w-full whitespace-pre-wrap break-words border-l-2 pl-3 ${m.role === "user" ? "border-primary" : "border-success"}`}><small className="font-semibold text-muted-foreground">{m.role === "user" ? "Admin" : "AI"}</small><p>{m.text}</p></div>)}
      {busy && <p role="status">{lang === "bn" ? "অপেক্ষা করুন…" : "Working…"}</p>}
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </div>
    {proposal && <div className="space-y-3 rounded-lg border border-border bg-card p-4"><strong>{proposal.action.replaceAll("_", " ")}</strong><p className="break-all text-sm">{proposal.targetId}{proposal.amount !== null ? ` · ${proposal.amount} credits` : ""}</p>{proposal.action === "approve_payment" && <p className="text-sm text-destructive">{lang === "bn" ? "bKash/Nagad অ্যাকাউন্টে টাকা পাওয়া ন���শ্চিত হলেই অনুমোদন দিন।" : "Confirm only after verifying money arrived in your bKash/Nagad account."}</p>}<div className="flex gap-2"><Button disabled={busy} onClick={confirm}><Check className="size-4" />{lang === "bn" ? "নিশ্চিত করুন" : "Confirm action"}</Button><Button disabled={busy} variant="outline" onClick={() => setProposal(null)}><X className="size-4" />{lang === "bn" ? "বাতিল" : "Cancel"}</Button></div></div>}
    <form className="flex items-end gap-2" onSubmit={e => { e.preventDefault(); send(); }}><textarea aria-label="Admin message" rows={3} maxLength={4000} value={message} onChange={e => setMessage(e.target.value)} className="min-w-0 flex-1 resize-y rounded-lg border border-input bg-background p-3 text-sm" /><Button aria-label="Send admin message" title="Send" size="icon" disabled={busy || !!proposal || !message.trim()}><Send className="size-5" /></Button></form>
  </div>;
}

export function AdminProfile({ lang, setLang }: ReturnType<typeof useLang>) {
  const { user } = useAuth();
  const account = useServerFn(getAccount);
  const update = useServerFn(updateProfileName);
  const q = useQuery({ queryKey: ["account"], queryFn: () => account() });
  const [name, setName] = useState("");
  const [dark, setDark] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setDark(document.documentElement.classList.contains("dark")); }, []);
  useEffect(() => { if (q.data) setName(q.data.profile?.full_name ?? displayName(user)); }, [q.data, user]);
  async function save() { setBusy(true); try { await update({ data: { fullName: name.trim() } }); await q.refetch(); toast.success(lang === "bn" ? "নাম সেভ হয়েছে" : "Name saved"); } catch (e) { toast.error(e instanceof Error ? e.message : "Save failed"); } finally { setBusy(false); } }
  return <div className="space-y-6">
    <div className="flex items-center gap-3 border-b border-border pb-5"><UserAvatar className="size-14" /><div className="min-w-0"><h2 className="truncate text-xl font-bold">{q.data?.profile?.full_name || displayName(user)}</h2><p className="break-all text-sm text-muted-foreground">{user?.email}</p><span className="inline-flex items-center gap-1 text-sm text-success"><ShieldCheck className="size-4" />Administrator</span></div></div>
    <div className="space-y-2"><label htmlFor="admin-name">{lang === "bn" ? "নেম প্লেট" : "Name plate"}</label><div className="flex gap-2"><Input id="admin-name" value={name} maxLength={80} onChange={e => setName(e.target.value)} /><Button disabled={busy || !name.trim()} onClick={save}>{lang === "bn" ? "সেভ" : "Save"}</Button></div></div>
    <div className="flex items-center justify-between border-y border-border py-4"><label htmlFor="admin-dark" className="flex items-center gap-2"><Moon className="size-5" />{lang === "bn" ? "ডার্ক মোড" : "Dark mode"}</label><Switch id="admin-dark" checked={dark} onCheckedChange={v => { setDark(v); document.documentElement.classList.toggle("dark", v); localStorage.setItem("shekh_theme", v ? "dark" : "light"); }} /></div>
    <div className="flex flex-wrap items-center justify-between gap-3"><span className="flex items-center gap-2"><Languages className="size-5" />{lang === "bn" ? "ভাষা" : "Language"}</span><div className="flex gap-2"><Button variant={lang === "en" ? "default" : "outline"} onClick={() => setLang("en")}>English</Button><Button variant={lang === "bn" ? "default" : "outline"} onClick={() => setLang("bn")}>বাংলা</Button></div></div>
    <div className="space-y-2 border-t border-border pt-4"><p className="text-sm text-muted-foreground">{lang === "bn" ? "অ্যাকাউন্ট আইডি" : "Account ID"}</p><div className="flex items-center gap-2"><code className="min-w-0 flex-1 break-all text-xs">{user?.id}</code><Button variant="ghost" size="icon" aria-label="Copy account ID" onClick={() => { if (user) navigator.clipboard.writeText(user.id).then(() => toast.success("Copied"), () => toast.error("Copy failed")); }}><Copy className="size-4" /></Button></div><p className="text-sm text-muted-foreground">{lang === "bn" ? "সদস্য হয়েছেন" : "Member since"}: {user?.created_at ? new Date(user.created_at).toLocaleDateString() : "—"}</p></div>
  </div>;
}
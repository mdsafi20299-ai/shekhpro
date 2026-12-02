import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { adminOverview, manageLicense, grantUserCredits, reviewPayment, recordPayment } from "@/lib/licenses.functions";
import { releaseDevice } from "@/lib/account.functions";
import { formatBdt, CREDIT_PACKS } from "@/lib/plans";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Home, MessageSquareText, CreditCard, KeyRound, UserRound, RefreshCw, Users, ArrowRight } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";
import { useLang } from "@/lib/i18n";
import { AdminChat, AdminProfile } from "./AdminExtras";

type AdminUser = { user_id: string; email: string; full_name: string | null; balance: number; created_at: string };
type Payment = {
  id: string; user_id: string; pack_label: string; amount_bdt: number; credits: number;
  method: string; sender_number: string; trx_id: string; status: string; admin_note: string | null; created_at: string;
};

export function AdminPanel() {
  const overview = useServerFn(adminOverview);
  const manage = useServerFn(manageLicense);
  const release = useServerFn(releaseDevice);
  const query = useQuery({ queryKey: ["shekh-admin"], queryFn: () => overview(), retry: false });
  const language = useLang();
  const { lang } = language;
  const tr = (en: string, bn: string) => lang === "bn" ? bn : en;
  const [tab, setTab] = useState("home");
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [tab]);
  const navigation = [
    { id: "home", label: tr("Home", "হোম"), icon: Home },
    { id: "chat", label: tr("Chat AI", "চ্যাট AI"), icon: MessageSquareText },
    { id: "payments", label: tr("Payment", "পেমেন্ট"), icon: CreditCard },
    { id: "licenses", label: tr("Licence Key", "লাইসেন���স"), icon: KeyRound },
    { id: "profile", label: tr("Profile", "প্রোফাইল"), icon: UserRound },
  ];
  const [code, setCode] = useState("");
  const [keyCredits, setKeyCredits] = useState("50");
  const [newKey, setNewKey] = useState<{ code: string; credits: number } | null>(null);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  async function create(random: boolean) {
    if (busy) return;
    const credits = parseInt(keyCredits || "0", 10) || 0;
    setBusy(true);
    try {
      const r = await manage({ data: { action: "create", credits, ...(random ? {} : { code: code.trim() }) } });
      if ("code" in r && r.code) setNewKey({ code: r.code, credits });
      setCode(""); await query.refetch();
      toast.success(credits >= 2 ? `Key created with ${credits} credits` : "Key created with 0 credits — it won't work until it has credits");
    }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not create license"); }
    finally { setBusy(false); }
  }
  if (query.isPending) return <p role="status">Loading administration…</p>;
  if (query.error) return <p role="alert" className="text-destructive">{query.error.message}</p>;
  const data = query.data;
  if (!data) return null;
  const licenses = data.licenses.filter(l => l.code_label.toLowerCase().includes(search.toLowerCase()));
  const pendingPayments = data.payments.filter(p => p.status === "pending");
  return <section className="space-y-5">
    <div className="flex items-center justify-between gap-3"><h1 className="font-display text-2xl font-bold text-navy">{tr("Admin workspace", "অ্যাডমিন ওয়ার্কস্পেস")}</h1><Button size="icon" variant="outline" aria-label="Refresh administration" title="Refresh" disabled={query.isFetching} onClick={() => query.refetch()}><RefreshCw className={`size-4 ${query.isFetching ? "animate-spin" : ""}`} /></Button></div>
    <nav aria-label="Admin navigation" className="fixed inset-x-3 bottom-3 z-30 mx-auto grid max-w-3xl grid-cols-5 rounded-lg border border-border bg-background p-1 shadow-glass sm:static sm:max-w-none">{navigation.map(n => <Button key={n.id} variant={tab === n.id ? "default" : "ghost"} onClick={() => setTab(n.id)} className="h-14 min-w-0 flex-col gap-1 px-1 text-[10px] sm:text-xs"><n.icon className="size-5 shrink-0" /><span>{n.label}</span></Button>)}</nav>
    {tab === "home" && <>
    <div className="grid grid-cols-2 gap-3 border-y border-border py-4 text-center sm:grid-cols-4">
      <div><strong className="block text-xl">{data.users.length}</strong>{tr("Accounts", "অ্যাকাউন্ট")}</div>
      <div><strong className="block text-xl">{data.licenses.length}</strong>{tr("Recent keys", "সাম্প্রতিক কী")}</div>
      <div><strong className="block text-xl">{pendingPayments.length}</strong>{tr("Pending in view", "তালিকায় অপেক্ষমাণ")}</div>
      <div><strong className="block text-xl">{formatBdt(data.payments.filter(p => p.status === "approved").reduce((n,p) => n+p.amount_bdt,0))}</strong>{tr("Approved in view", "তালিকায় অনুমোদিত")}</div>
    </div>
    <div className="border-b border-border pb-4"><h2 className="mb-3 text-lg font-semibold">{tr("Payment overview", "পেমেন্ট চার্ট")}</h2><div className="h-56 w-full overflow-hidden" aria-label="Payment status chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={["pending", "approved", "rejected"].map(status => ({ status, count: data.payments.filter(p => p.status === status).length }))}><XAxis dataKey="status" tick={{ fill: "var(--muted-foreground)" }} /><YAxis allowDecimals={false} tick={{ fill: "var(--muted-foreground)" }} /><Tooltip contentStyle={{ background: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }} /><Bar dataKey="count" fill="var(--brand-blue)" radius={[4,4,0,0]} /></BarChart></ResponsiveContainer></div><p className="text-xs text-muted-foreground">{tr("Latest 100 payment requests and keys; latest 30 releases.", "সর্বশেষ ১০০ পেমেন্ট ও কী; সর্বশেষ ৩০ রিলিজ।")}</p></div>
    <div className="grid grid-cols-2 gap-3">{[{ id: "users", label: tr("All users", "সব ইউজার"), icon: Users }, { id: "payments", label: tr("Payment", "পেমেন্ট"), icon: CreditCard }, { id: "licenses", label: tr("Create key", "কী তৈরি"), icon: KeyRound }, { id: "transactions", label: tr("Credit activity", "ক্রেডিট কার্যক্রম"), icon: RefreshCw }, { id: "versions", label: tr("Extension releases", "এক্সটেনশন রিলিজ"), icon: ArrowRight }].map(item => <Button key={item.id} variant="outline" className="h-16 justify-start whitespace-normal" onClick={() => setTab(item.id)}><item.icon className="size-5 shrink-0" />{item.label}</Button>)}</div>
    <h2 className="text-xl font-semibold">{tr("All users", "সব ইউজার")}</h2><UsersTab users={data.users} refetch={query.refetch} />
    </>}
    {tab === "chat" && <AdminChat lang={lang} refetch={query.refetch} />}
    {tab === "profile" && <AdminProfile {...language} />}
    {tab==="users" && <UsersTab users={data.users} refetch={query.refetch} />}
    {tab==="payments" && <><RecordPayment users={data.users} refetch={query.refetch} /><PaymentsTab payments={data.payments} refetch={query.refetch} /></>}
    {tab==="licenses" && <>
      <div className="space-y-3 border-y border-border py-4">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-sm font-semibold text-navy" htmlFor="key-credits">Credits</label>
          <Input id="key-credits" className="w-28" inputMode="numeric" value={keyCredits} onChange={e => setKeyCredits(e.target.value.replace(/[^0-9]/g, ""))} />
          <Button disabled={busy} onClick={() => create(true)}>Create Key</Button>
        </div>
        <div className="flex gap-2"><Input aria-label="Custom license code" value={code} onChange={e => setCode(e.target.value)} placeholder="Or type your own key"/><Button variant="outline" disabled={busy || code.trim().length<6} onClick={() => create(false)}>Create</Button></div>
        <p className="text-xs text-muted-foreground">A key works only while it has at least 2 credits (one prompt).</p>
        {newKey && <div className="flex flex-wrap items-center gap-2 rounded-xl bg-primary/10 p-3">
          <code className="min-w-0 flex-1 break-all font-bold text-primary">{newKey.code}</code>
          <span className="text-xs text-navy">{newKey.credits} credits</span>
          <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(newKey.code).then(() => toast.success("Key copied"), () => toast.error("Copy failed — select the key"))}>Copy</Button>
        </div>}
      </div>
      <Input aria-label="Search licenses" placeholder="Search licenses" value={search} onChange={e=>setSearch(e.target.value)}/>
      <div className="divide-y divide-border">{licenses.map(l=><div key={l.id} className="flex flex-wrap items-center gap-2 py-3"><span className="min-w-0 basis-full break-words font-semibold sm:flex-1 sm:basis-auto">{l.code_label}<small className="block font-normal text-muted-foreground">{l.status} · {l.credits}/{l.initial_credits} credits{l.credits < 2 && !["disabled","revoked"].includes(l.status) ? " · no credits, won't work" : ""}{l.status === "active" ? ` · device: ${l.device_name ?? "unknown"}${l.last_active_at ? ` · last active ${new Date(l.last_active_at).toLocaleDateString()}` : ""}` : ""}</small></span>{l.status === "active" && <Button variant="outline" size="sm" onClick={async()=>{try{await release({data:{licenseId:l.id}}); toast.success("Device released"); await query.refetch();}catch(e){toast.error(e instanceof Error?e.message:"Release failed");}}}>Release device</Button>}<Button variant="outline" size="sm" onClick={async()=>{try{await manage({data:{action:"status",id:l.id,status:["active","unused"].includes(l.status)?"disabled":"active"}}); await query.refetch();}catch(e){toast.error(e instanceof Error?e.message:"Update failed");}}}>{["active","unused"].includes(l.status)?"Disable":"Enable"}</Button></div>)}</div>
    </>}
    {tab==="transactions" && <div className="divide-y divide-border">{data.transactions.length===0 && <p>No transactions yet.</p>}{data.transactions.map(t=><div className="py-3" key={t.id}><strong>{t.amount} credits · Balance {t.balance}</strong><p className="text-sm">Manual prompt prepared · {new Date(t.created_at).toLocaleString()}</p></div>)}</div>}
    {tab==="versions" && data.versions.map(v=><div key={v.id} className="border-y border-border py-4"><strong>Version {v.version}</strong><p>{v.published?"Published package":"Draft"}</p><p className="break-all text-sm text-muted-foreground">{v.download_path}</p></div>)}
  </section>;
}

function UsersTab({ users, refetch }: { users: AdminUser[]; refetch: () => Promise<unknown> }) {
  const grant = useServerFn(grantUserCredits);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const filtered = users.filter(u =>
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    (u.full_name ?? "").toLowerCase().includes(search.toLowerCase()) ||
    u.user_id.startsWith(search)
  );
  async function submit(sign: 1 | -1) {
    if (!selected) return;
    const n = Math.abs(parseInt(amount, 10));
    if (!n) { toast.error("Enter a credit amount."); return; }
    setBusy(true);
    try {
      const r = await grant({ data: { userId: selected.user_id, amount: sign * n, note: note.trim() || undefined } });
      toast.success(`${selected.email} now has ${r.balance} credits`);
      setAmount(""); setNote("");
      await refetch();
      setSelected((s) => (s ? { ...s, balance: r.balance } : s));
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not update credits"); }
    finally { setBusy(false); }
  }
  return <div className="space-y-4">
    <Input aria-label="Search users" placeholder="Search by email, name or ID" value={search} onChange={e => setSearch(e.target.value)} />
    {filtered.length === 0 && <p className="text-sm text-muted-foreground">No registered accounts yet.</p>}
    <div className="divide-y divide-border">
      {filtered.map(u => <div key={u.user_id} className="flex flex-wrap items-center gap-2 py-3">
        <span className="min-w-0 flex-1">
          <strong className="block truncate">{u.full_name || u.email}</strong>
          <small className="block truncate text-muted-foreground">{u.email} · {u.balance} credits · joined {new Date(u.created_at).toLocaleDateString()}</small>
        </span>
        <Button variant="outline" size="sm" onClick={() => setSelected(u)}>Give credits</Button>
      </div>)}
    </div>
    {selected && <div className="glass space-y-3 rounded-2xl p-4">
      <p className="font-semibold text-navy">{selected.email} <span className="font-normal text-muted-foreground">· balance {selected.balance}</span></p>
      <div className="flex flex-wrap gap-2">
        {[50, 100, 500, 1000].map(n => <Button key={n} variant="outline" size="sm" onClick={() => setAmount(String(n))}>+{n}</Button>)}
        <Input aria-label="Credit amount" className="w-28" inputMode="numeric" placeholder="Amount" value={amount} onChange={e => setAmount(e.target.value.replace(/[^0-9]/g, ""))} />
      </div>
      <Input aria-label="Note" placeholder="Note (e.g. bKash TrxID, bonus reason)" value={note} onChange={e => setNote(e.target.value)} />
      <div className="flex gap-2">
        <Button disabled={busy} onClick={() => submit(1)}>Add credits</Button>
        <Button disabled={busy} variant="destructive" onClick={() => submit(-1)}>Deduct</Button>
        <Button variant="ghost" onClick={() => setSelected(null)}>Close</Button>
      </div>
    </div>}
  </div>;
}

function PaymentsTab({ payments, refetch }: { payments: Payment[]; refetch: () => Promise<unknown> }) {
  const review = useServerFn(reviewPayment);
  const [note, setNote] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  async function act(p: Payment, approve: boolean) {
    setBusy(p.id);
    try {
      await review({ data: { requestId: p.id, approve, note: (note[p.id] ?? "").trim() || undefined } });
      toast.success(approve ? `Approved — ${p.credits} credits added` : "Request rejected");
      await refetch();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not review payment"); }
    finally { setBusy(""); }
  }
  if (payments.length === 0) return <p className="text-sm text-muted-foreground">No payment requests yet.</p>;
  return <div className="divide-y divide-border">
    {payments.map(p => <div key={p.id} className="space-y-2 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1">
          <strong>{p.pack_label} · {p.credits} credits · {formatBdt(p.amount_bdt)}</strong>
          <small className="block text-muted-foreground">
            {p.method === "bkash" ? "bKash" : "Nagad"} · from {p.sender_number} · TrxID {p.trx_id} · {new Date(p.created_at).toLocaleString()}
          </small>
          {p.admin_note && <small className="block text-muted-foreground">Note: {p.admin_note}</small>}
        </span>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${p.status === "pending" ? "bg-primary/10 text-primary" : p.status === "approved" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>{p.status}</span>
      </div>
      {p.status === "pending" && <div className="flex flex-wrap gap-2">
        <Input aria-label="Review note" className="min-w-40 flex-1" placeholder="Note (optional)" value={note[p.id] ?? ""} onChange={e => setNote(s => ({ ...s, [p.id]: e.target.value }))} />
        <Button size="sm" disabled={busy === p.id} onClick={() => act(p, true)}>Approve</Button>
        <Button size="sm" variant="destructive" disabled={busy === p.id} onClick={() => act(p, false)}>Reject</Button>
      </div>}
    </div>)}
  </div>;
}

function RecordPayment({ users, refetch }: { users: AdminUser[]; refetch: () => Promise<unknown> }) {
  const record = useServerFn(recordPayment);
  const [email, setEmail] = useState("");
  const [amount, setAmount] = useState("");
  const [credits, setCredits] = useState("");
  const [method, setMethod] = useState<"bkash" | "nagad">("bkash");
  const [sender, setSender] = useState("");
  const [trx, setTrx] = useState("");
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<{ email: string; balance: number } | null>(null);
  const user = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
  async function submit() {
    if (!user) { toast.error("Choose a registered user's email."); return; }
    const a = parseInt(amount, 10), c = parseInt(credits, 10);
    if (!a || !c) { toast.error("Enter the amount and credits."); return; }
    if (trx.trim().length < 4) { toast.error("Enter the transaction ID."); return; }
    setBusy(true);
    try {
      const r = await record({ data: { userId: user.user_id, amountBdt: a, credits: c, method, sender: sender.trim(), trxId: trx.trim() } });
      setLast({ email: user.email, balance: r.balance });
      toast.success(`${user.email} now has ${r.balance} credits`);
      setAmount(""); setCredits(""); setSender(""); setTrx("");
      await refetch();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not record payment"); }
    finally { setBusy(false); }
  }
  return <div className="mb-6 space-y-3 rounded-2xl border border-border p-4">
    <h3 className="font-semibold">Record a received payment</h3>
    <p className="text-xs text-muted-foreground">Only record money you have confirmed in your bKash/Nagad account. Credits are added to the user immediately.</p>
    <Input aria-label="User email" list="admin-user-emails" placeholder="User email" value={email} onChange={e => setEmail(e.target.value)} />
    <datalist id="admin-user-emails">{users.map(u => <option key={u.user_id} value={u.email} />)}</datalist>
    {email && <p className="text-xs text-muted-foreground">{user ? `Current balance: ${user.balance} credits` : "No registered user with this email."}</p>}
    <div className="flex flex-wrap gap-2">{CREDIT_PACKS.map(p => <Button key={p.id} type="button" variant="outline" size="sm" onClick={() => { setAmount(String(p.bdt)); setCredits(String(p.credits)); }}>{formatBdt(p.bdt)} · {p.credits}</Button>)}</div>
    <div className="grid grid-cols-2 gap-2">
      <div className="col-span-2"><Select value="BDT"><SelectTrigger aria-label="Payment currency"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="BDT">BDT · Bangladeshi taka (৳)</SelectItem></SelectContent></Select></div>
      <Input aria-label="Amount in taka" inputMode="numeric" placeholder="Amount ৳" value={amount} onChange={e => setAmount(e.target.value.replace(/[^0-9]/g, ""))} />
      <Input aria-label="Credits to add" inputMode="numeric" placeholder="Credits" value={credits} onChange={e => setCredits(e.target.value.replace(/[^0-9]/g, ""))} />
      <div className="col-span-2 flex gap-2">{(["bkash", "nagad"] as const).map(m => <Button key={m} type="button" size="sm" variant={method === m ? "default" : "outline"} aria-pressed={method === m} onClick={() => setMethod(m)}>{m === "bkash" ? "bKash" : "Nagad"}</Button>)}</div>
      <Input aria-label="Sender number" placeholder="Sender number" value={sender} onChange={e => setSender(e.target.value)} />
      <Input aria-label="Transaction ID" placeholder="TrxID" value={trx} onChange={e => setTrx(e.target.value)} />
    </div>
    <Button disabled={busy} onClick={submit}>{busy ? "Saving…" : "Record payment & add credits"}</Button>
    {last && <p role="status" className="text-sm text-success">{last.email} balance: {last.balance} credits</p>}
  </div>;
}

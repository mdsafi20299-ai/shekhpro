import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent, type ReactNode } from "react";
import {
  BadgeCheck, Copy, Eye, EyeOff, Gift, KeyRound, Loader2, LogOut, Wallet, History, Puzzle, UserRound,
  ShieldCheck, LifeBuoy, Crown, Infinity as InfinityIcon, CalendarClock, Bug,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getAccount, startTrial, claimLicense, updateProfileName, submitRecharge } from "@/lib/account.functions";
import { trialStatus, maskKey, DAILY_REWARD } from "@/lib/account-rules";
import { CREDIT_PACKS, SUPPORT_WHATSAPP, formatBdt } from "@/lib/plans";
import { useAuth, displayName } from "@/lib/auth-context";
import { UserAvatar } from "@/components/site/AppShell";
import { DownloadButton } from "@/components/site/DownloadButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Your Shekh Pro profile" },
      { name: "description", content: "Your Shekh Pro account, credit wallet, free trial and license keys." },
      { property: "og:title", content: "Your Shekh Pro profile" },
      { property: "og:description", content: "See your Shekh Pro credits, trial and license keys." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

const fmtDate = (d: string | Date | null | undefined) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" }) : "—";
const fmtDateTime = (d: string) =>
  new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });
const KIND_LABEL: Record<string, string> = {
  daily_reward: "Daily reward",
  recharge: "Credit recharge",
  admin_grant: "Admin adjustment",
  extension_prompt: "Extension prompt",
};

function copy(text: string, what: string) {
  navigator.clipboard.writeText(text).then(() => toast.success(`${what} copied`), () => toast.error("Could not copy. Please copy it manually."));
}

function ProfilePage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const fetchAccount = useServerFn(getAccount);
  const q = useQuery({ queryKey: ["account"], queryFn: () => fetchAccount() });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (q.isLoading) return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="size-8 animate-spin text-primary" /></div>;
  if (q.error || !q.data) {
    return (
      <div className="glass rounded-[1.75rem] p-6 text-center">
        <p className="text-navy">We couldn't load your account. {q.error instanceof Error ? q.error.message : ""}</p>
        <Button className="mt-4" onClick={() => q.refetch()}>Try again</Button>
      </div>
    );
  }
  const a = q.data;
  const name = a.profile?.full_name || displayName(user);
  const trial = trialStatus(a.trial);

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="glass flex flex-col items-center rounded-[1.75rem] p-6 text-center">
        <span className="logo-ring size-28 p-1"><UserAvatar className="size-full text-4xl" /></span>
        <h1 className="mt-4 flex items-center gap-1.5 font-display text-2xl font-extrabold text-navy">
          {name} {a.account.verified && <BadgeCheck className="size-6 text-primary" aria-label="Verified account" />}
        </h1>
        <p className="break-all text-sm text-muted-foreground">{a.account.email}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-primary/10 px-3 py-1 text-primary">
            {trial.state === "unlimited" ? "Unlimited trial" : trial.state === "active" ? "Free trial active" : trial.state === "expired" ? "Trial expired" : "Standard account"}
          </span>
          <span className="rounded-full bg-card px-3 py-1 text-navy ring-1 ring-border">Member since {fmtDate(a.account.createdAt)}</span>
          <button onClick={() => copy(a.userId, "User ID")} className="inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 text-navy ring-1 ring-border">
            ID {a.userId.slice(0, 8)}… <Copy className="size-3" />
          </button>
        </div>
        <div className="mt-5 grid w-full grid-cols-3 gap-2">
          <Stat label="Credits" value={a.wallet.balance} />
          <Stat label="Licenses" value={a.licenses.length} />
          <Stat label="Trial days" value={trial.state === "unlimited" ? "∞" : trial.state === "active" ? trial.daysLeft : 0} />
        </div>
      </section>

      <Card icon={Wallet} title="Credit Wallet">
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Available" value={a.wallet.balance} />
          <Stat label="Received" value={a.wallet.total_received} />
          <Stat label="Used" value={a.wallet.total_used} />
        </div>
        {a.account.special ? (
          <p className="mt-3 text-sm text-muted-foreground">
            You get {DAILY_REWARD} credits once every day after 12:00 AM Bangladesh time. Unused credits carry over.
            {a.account.rewardedToday && <span className="font-semibold text-success"> Today's {DAILY_REWARD} credits were just added.</span>}
          </p>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">Need more credits? <Link to="/plan" className="font-semibold text-primary">See plans</Link></p>
        )}
      </Card>

      <TrialCard trial={trial} />

      <RechargeCard payments={a.payments} />

      <LicenseCard licenses={a.licenses} />

      <Card icon={History} title="Credit History">
        {a.transactions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No credit activity yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {a.transactions.map((t) => (
              <li key={t.id} className="flex items-center justify-between py-2 text-sm">
                <span className="text-navy">{KIND_LABEL[t.kind] ?? t.kind}<span className="block text-xs text-muted-foreground">{fmtDateTime(t.created_at)}</span></span>
                <span className="text-right">
                  <span className={t.amount >= 0 ? "font-bold text-success" : "font-bold text-destructive"}>{t.amount >= 0 ? "+" : ""}{t.amount}</span>
                  <span className="block text-xs text-muted-foreground">Balance {t.balance}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card icon={Puzzle} title="Extension">
        <p className="text-sm text-navy">Latest version: <span className="font-bold">{a.latestVersion?.version ?? "1.1.0"}</span> · Chrome, Edge and other Chromium browsers</p>
        <p className="mt-1 text-sm text-muted-foreground">Install status and last connection aren't tracked yet — the extension isn't linked to your account.</p>
        <div className="mt-3"><DownloadButton size="md" /></div>
      </Card>

      <NameCard current={a.profile?.full_name ?? ""} />

      <PasswordCard hasEmailLogin={!!user?.identities?.some((i) => i.provider === "email")} />

      <Card icon={LifeBuoy} title="Help & Support">
        <div className="grid gap-2 sm:grid-cols-3">
          <Button asChild variant="outline"><Link to="/extension"><Puzzle className="size-4" /> Install guide</Link></Button>
          <Button asChild variant="outline"><Link to="/error-fix"><Bug className="size-4" /> Fix an error</Link></Button>
          <Button asChild variant="outline"><Link to="/plan"><Crown className="size-4" /> Plans</Link></Button>
        </div>
      </Card>

      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild variant="outline"><Link to="/admin">Administration</Link></Button>
        <Button variant="destructive" onClick={signOut}><LogOut className="size-4" /> Logout</Button>
      </div>
    </div>
  );
}

function Card({ icon: Icon, title, children, id }: { icon: typeof Wallet; title: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="glass scroll-mt-24 rounded-[1.75rem] p-5">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-navy">
        <span className="grid size-9 place-items-center rounded-xl bg-gradient-brand text-primary-foreground"><Icon className="size-5" /></span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-2xl bg-card p-3 text-center ring-1 ring-border">
      <div className="font-display text-2xl font-extrabold text-navy">{value}</div>
      <div className="text-xs font-semibold text-muted-foreground">{label}</div>
    </div>
  );
}

function TrialCard({ trial }: { trial: ReturnType<typeof trialStatus> }) {
  const qc = useQueryClient();
  const start = useServerFn(startTrial);
  const m = useMutation({
    mutationFn: () => start(),
    onSuccess: () => { toast.success("Your 10-day free trial has started"); qc.invalidateQueries({ queryKey: ["account"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not start the trial"),
  });
  return (
    <Card icon={Gift} title="Free Trial" id="trial">
      {trial.state === "unlimited" && <p className="flex items-center gap-2 text-navy"><InfinityIcon className="size-5 text-primary" /> Unlimited free trial — it never expires.</p>}
      {trial.state === "active" && (
        <p className="flex items-center gap-2 text-navy"><CalendarClock className="size-5 text-primary" /> {trial.daysLeft} {trial.daysLeft === 1 ? "day" : "days"} left · ends {fmtDateTime(trial.expiresAt.toISOString())}</p>
      )}
      {trial.state === "expired" && (
        <div className="space-y-3"><p className="text-navy">Your free trial ended on {fmtDate(trial.expiresAt)}.</p><Button asChild className="bg-gradient-brand"><Link to="/plan">Buy a plan</Link></Button></div>
      )}
      {trial.state === "none" && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Get 10 days of free access. The timer starts the moment you activate it, and each account can claim it once.</p>
          <Button className="bg-gradient-brand" disabled={m.isPending} onClick={() => m.mutate()}>{m.isPending && <Loader2 className="size-4 animate-spin" />} Start 10-day free trial</Button>
        </div>
      )}
    </Card>
  );
}

type License = { id: string; code_label: string; credits: number; initial_credits: number; status: string; activated_at: string | null; claimed_at: string | null };

type Payment = {
  id: string; pack_label: string; amount_bdt: number; credits: number; method: string;
  sender_number: string; trx_id: string; status: string; admin_note: string | null; created_at: string;
};

function RechargeCard({ payments }: { payments: Payment[] }) {
  const qc = useQueryClient();
  const submit = useServerFn(submitRecharge);
  const [packId, setPackId] = useState(CREDIT_PACKS[0]!.id);
  const [method, setMethod] = useState<"bkash" | "nagad">("bkash");
  const [sender, setSender] = useState("");
  const [trx, setTrx] = useState("");
  const pack = CREDIT_PACKS.find((p) => p.id === packId) ?? CREDIT_PACKS[0]!;
  const m = useMutation({
    mutationFn: () =>
      submit({
        data: {
          packId: pack.id,
          packLabel: `${pack.credits} credits`,
          amountBdt: pack.bdt,
          credits: pack.credits,
          method,
          senderNumber: sender.trim(),
          trxId: trx.trim(),
        },
      }),
    onSuccess: () => {
      toast.success("Recharge request submitted. We will verify your payment and add the credits.");
      setSender(""); setTrx("");
      qc.invalidateQueries({ queryKey: ["account"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not submit the request"),
  });
  const waText = encodeURIComponent(`Shekh Pro recharge: ${pack.credits} credits (${formatBdt(pack.bdt)}) via ${method === "bkash" ? "bKash" : "Nagad"}, TrxID ${trx || "…"}`);
  return (
    <Card icon={Wallet} title="Recharge Credits">
      <p className="text-sm text-muted-foreground">
        Send money with bKash or Nagad (Send Money), then submit your transaction ID below. Credits are added after verification.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {CREDIT_PACKS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPackId(p.id)}
            className={`rounded-2xl p-3 text-center ring-1 transition ${p.id === packId ? "bg-primary/10 ring-primary" : "bg-card ring-border"}`}
          >
            <span className="block font-display text-lg font-extrabold text-navy">{p.credits}</span>
            <span className="text-xs font-semibold text-muted-foreground">credits · {formatBdt(p.bdt)}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        {(["bkash", "nagad"] as const).map((mth) => (
          <Button key={mth} type="button" variant={method === mth ? "default" : "outline"} onClick={() => setMethod(mth)}>
            {mth === "bkash" ? "bKash" : "Nagad"}
          </Button>
        ))}
      </div>
      <form
        className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
        onSubmit={(e: FormEvent) => { e.preventDefault(); m.mutate(); }}
      >
        <Input aria-label="Sender number" inputMode="numeric" placeholder="Your bKash/Nagad number (01…)" value={sender} onChange={(e) => setSender(e.target.value)} required />
        <Input aria-label="Transaction ID" placeholder="Transaction ID (TrxID)" value={trx} onChange={(e) => setTrx(e.target.value)} required />
        <Button type="submit" disabled={m.isPending} className="bg-gradient-brand">
          {m.isPending ? <Loader2 className="size-4 animate-spin" /> : "Submit"}
        </Button>
      </form>
      <Button asChild variant="outline" className="mt-3">
        <a href={`https://wa.me/${SUPPORT_WHATSAPP}?text=${waText}`} target="_blank" rel="noreferrer">
          Send payment proof on WhatsApp
        </a>
      </Button>
      {payments.length > 0 && (
        <ul className="mt-4 divide-y divide-border">
          {payments.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 py-2 text-sm">
              <span className="min-w-0 text-navy">
                {p.credits} credits · {formatBdt(p.amount_bdt)} · {p.method === "bkash" ? "bKash" : "Nagad"}
                <span className="block truncate text-xs text-muted-foreground">TrxID {p.trx_id} · {fmtDateTime(p.created_at)}</span>
                {p.admin_note && <span className="block text-xs text-muted-foreground">Note: {p.admin_note}</span>}
              </span>
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${p.status === "pending" ? "bg-primary/10 text-primary" : p.status === "approved" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>
                {p.status === "pending" ? "Pending" : p.status === "approved" ? "Approved" : "Rejected"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function LicenseCard({ licenses }: { licenses: License[] }) {
  const qc = useQueryClient();
  const claim = useServerFn(claimLicense);
  const [code, setCode] = useState("");
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const m = useMutation({
    mutationFn: (c: string) => claim({ data: { code: c } }),
    onSuccess: (r) => { toast.success(r.already ? "This key is already on your account" : "License key added to your account"); setCode(""); qc.invalidateQueries({ queryKey: ["account"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not add that key"),
  });
  return (
    <Card icon={KeyRound} title="License Keys">
      <form className="flex gap-2" onSubmit={(e: FormEvent) => { e.preventDefault(); if (code.trim()) m.mutate(code.trim()); }}>
        <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Enter license key" aria-label="License key" autoComplete="off" />
        <Button type="submit" disabled={m.isPending || !code.trim()} className="bg-gradient-brand">{m.isPending ? <Loader2 className="size-4 animate-spin" /> : "Activate"}</Button>
      </form>
      {licenses.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">No license keys on your account yet.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {licenses.map((l) => (
            <li key={l.id} className="rounded-2xl bg-card p-3 ring-1 ring-border">
              <div className="flex items-center gap-2">
                <code className="flex-1 truncate font-mono text-sm font-bold text-navy">{shown[l.id] ? l.code_label : maskKey(l.code_label)}</code>
                <Button size="icon" variant="ghost" aria-label={shown[l.id] ? "Hide key" : "Show key"} onClick={() => setShown((s) => ({ ...s, [l.id]: !s[l.id] }))}>
                  {shown[l.id] ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </Button>
                <Button size="icon" variant="ghost" aria-label="Copy license key" onClick={() => copy(l.code_label, "License key")}><Copy className="size-4" /></Button>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {l.status === "active" ? "Used in the extension" : l.status === "unused" ? "Ready to use in the extension" : `Status: ${l.status}`}
                {" · "}{l.credits}/{l.initial_credits} credits · added {fmtDate(l.claimed_at)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function NameCard({ current }: { current: string }) {
  const qc = useQueryClient();
  const save = useServerFn(updateProfileName);
  const [name, setName] = useState(current);
  const m = useMutation({
    mutationFn: () => save({ data: { fullName: name } }),
    onSuccess: () => { toast.success("Name updated"); qc.invalidateQueries({ queryKey: ["account"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save"),
  });
  return (
    <Card icon={UserRound} title="Personal Information">
      <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
        <div className="flex-1 space-y-1.5"><Label htmlFor="fullname">Full name</Label><Input id="fullname" maxLength={80} required value={name} onChange={(e) => setName(e.target.value)} /></div>
        <Button type="submit" disabled={m.isPending || !name.trim() || name.trim() === current}>Save</Button>
      </form>
    </Card>
  );
}

function PasswordCard({ hasEmailLogin }: { hasEmailLogin: boolean }) {
  const [cur, setCur] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (pw.length < 8) { toast.error("New password must be at least 8 characters."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw, current_password: cur });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Password changed");
    setCur(""); setPw("");
  }
  return (
    <Card icon={ShieldCheck} title="Security">
      {hasEmailLogin ? (
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div className="space-y-1.5"><Label htmlFor="curpw">Current password</Label><Input id="curpw" type="password" autoComplete="current-password" required value={cur} onChange={(e) => setCur(e.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor="newpw">New password</Label><Input id="newpw" type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          <Button type="submit" disabled={busy}>{busy && <Loader2 className="size-4 animate-spin" />} Change</Button>
        </form>
      ) : (
        <p className="text-sm text-muted-foreground">You sign in with Google or Lovable, so there's no Shekh Pro password to change.</p>
      )}
    </Card>
  );
}

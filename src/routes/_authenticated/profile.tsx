import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  BadgeCheck, Copy, Eye, EyeOff, Gift, KeyRound, Loader2, LogOut, Wallet, History, Puzzle, UserRound,
  ShieldCheck, LifeBuoy, Crown, Infinity as InfinityIcon, CalendarClock, Bug, Clock, MessageSquareText, Users, Languages,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getAccount, startTrial, createMyKey, releaseDevice, updateProfileName, submitRecharge, applyReferral } from "@/lib/account.functions";
import { useLang, type TKey } from "@/lib/i18n";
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
  login_gift: "Welcome gift",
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
  const { lang, setLang, t } = useLang();
  const applyRef = useServerFn(applyReferral);
  const refTried = useRef(false);
  useEffect(() => {
    if (!q.data || refTried.current) return;
    const code = localStorage.getItem("shekh_pending_ref");
    if (!code) return;
    refTried.current = true;
    localStorage.removeItem("shekh_pending_ref");
    applyRef({ data: { code } })
      .then((r) => { if (r.applied) { toast.success("Referral applied — 5 bonus credits added"); qc.invalidateQueries({ queryKey: ["account"] }); } })
      .catch((e) => toast.error(e instanceof Error ? e.message : "Referral code could not be applied"));
  }, [q.data, applyRef, qc]);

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
  const activeExtensionLicenses = a.licenses.filter((license) => license.status === "active");
  const lastCheckedLicense = activeExtensionLicenses
    .filter((license) => license.last_active_at)
    .sort((left, right) => Date.parse(right.last_active_at ?? "") - Date.parse(left.last_active_at ?? ""))[0];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex justify-end">
        <button onClick={() => setLang(lang === "en" ? "bn" : "en")} className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-sm font-semibold text-navy ring-1 ring-border" aria-label="Switch language">
          <Languages className="size-4 text-primary" /> {lang === "en" ? "বাংলা" : "English"}
        </button>
      </div>
      <section className="glass flex flex-col items-center rounded-[1.5rem] p-4 text-center">
        <span className="logo-ring size-16 p-1"><UserAvatar className="size-full text-2xl" /></span>
        <h1 className="mt-2 flex items-center gap-1.5 font-display text-lg font-extrabold text-navy">
          {name} {a.account.verified && <BadgeCheck className="size-5 text-primary" aria-label="Verified account" />}
        </h1>
        <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-gradient-brand px-3 py-1 text-xs font-bold text-primary-foreground shadow">
          <Crown className="size-4" /> {name} · {trial.state === "unlimited" ? "Pro ∞" : a.wallet.balance + " " + t("credits")}
        </div>
        <p className="mt-2 break-all text-sm text-muted-foreground">{a.account.email}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-primary/10 px-3 py-1 text-primary">
            {trial.state === "unlimited" ? "Unlimited trial" : trial.state === "active" ? "Free trial active" : trial.state === "expired" ? "Trial expired" : "Standard account"}
          </span>
          <span className="rounded-full bg-card px-3 py-1 text-navy ring-1 ring-border">{t("member")} {fmtDate(a.account.createdAt)}</span>
          <button onClick={() => copy(a.userId, "User ID")} className="inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 text-navy ring-1 ring-border">
            ID {a.userId.slice(0, 8)}… <Copy className="size-3" />
          </button>
        </div>
        <div className="mt-3 grid w-full grid-cols-3 gap-2">
          <Stat label={t("credits")} value={a.wallet.balance} />
          <Stat label={t("licenses")} value={a.licenses.length} />
          <Stat label={t("trialDays")} value={trial.state === "unlimited" ? "∞" : trial.state === "active" ? trial.daysLeft : 0} />
        </div>
      </section>

      <Card icon={Wallet} title={t("wallet")}>
        <div className="grid grid-cols-3 gap-2">
          <Stat label={t("available")} value={a.wallet.balance} />
          <Stat label={t("received")} value={a.wallet.total_received} />
          <Stat label={t("used")} value={a.wallet.total_used} />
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

      <TimeCard t={t} lang={lang} />

      <ReferralCard t={t} code={a.account.referralCode} count={a.account.referralCount ?? 0} />

      <TrialCard trial={trial} />

      <RechargeCard payments={a.payments} />
      <Button asChild variant="outline" className="w-full"><Link to="/purchases"><Wallet className="size-4" /> কেনাকাটা ও লাইসেন্স ডেলিভারি</Link></Button>
      <Button asChild variant="outline" className="w-full"><Link to="/portal"><MessageSquareText className="size-4" /> Portal · ০ Shekh Pro ক্রেডিট</Link></Button>

      <LicenseCard licenses={a.licenses} balance={a.wallet.balance} />

      <Card icon={MessageSquareText} title={t("promptHistory")}>
        <p className="mb-3 text-xs text-muted-foreground">AI summaries use the project AI Gateway and may use workspace AI credits. Older entries remain unchanged.</p>
        {a.prompts.length === 0 ? <p className="text-sm text-muted-foreground">{t("noPrompts")}</p> : (
          <ul className="max-h-80 space-y-2 overflow-y-auto">
            {a.prompts.map((p) => (
              <li key={p.id} className="rounded-2xl bg-card p-3 ring-1 ring-border">
                <p className="line-clamp-3 whitespace-pre-wrap text-sm text-navy">{p.text}</p>
                {p.summary && <p className="mt-2 rounded-xl bg-primary/5 p-2 text-xs text-primary"><strong>AI সারাংশ: </strong>{p.summary}</p>}
                <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{p.source} · {fmtDateTime(p.created_at)}</span>
                  <button className="inline-flex items-center gap-1 font-semibold text-primary" onClick={() => copy(p.text, "Prompt")}><Copy className="size-3" /> {t("copy")}</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card icon={History} title={t("history")}>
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
        <p className="mt-1 text-sm text-muted-foreground">
          {activeExtensionLicenses.length > 0
            ? lang === "bn"
              ? `${activeExtensionLicenses.length}টি সক্রিয় Extension লাইসেন্স${lastCheckedLicense?.last_active_at ? ` · সর্বশেষ সার্ভার যাচাই ${fmtDateTime(lastCheckedLicense.last_active_at)}` : " · এখনো কোনো সার্ভার যাচাই রেকর্ড নেই"}`
              : `${activeExtensionLicenses.length} active extension license${activeExtensionLicenses.length === 1 ? "" : "s"}${lastCheckedLicense?.last_active_at ? ` · Last server check ${fmtDateTime(lastCheckedLicense.last_active_at)}` : " · No server check recorded yet"}`
            : a.licenses.length > 0
              ? lang === "bn"
                ? "লাইসেন্স কী তৈরি আছে, তবে এখনো কোনো ডিভাইসে সক্রিয় করা হয়নি।"
                : "A license key exists, but no device has activated it yet."
              : lang === "bn"
                ? "এখনো কোনো Extension key তৈরি হয়নি। নিচে Create Key দিয়ে শুরু করুন।"
                : "No extension key has been created yet. Use Create Key below to get started."}
        </p>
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
        <Button variant="destructive" onClick={signOut}><LogOut className="size-4" /> {t("logout")}</Button>
      </div>
    </div>
  );
}

function Card({ icon: Icon, title, children, id }: { icon: typeof Wallet; title: ReactNode; children: ReactNode; id?: string }) {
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

type License = { id: string; code_label: string; credits: number; initial_credits: number; status: string; activated_at: string | null; claimed_at: string | null; device_name: string | null; device_browser: string | null; device_platform: string | null; last_active_at: string | null };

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

function LicenseCard({ licenses, balance }: { licenses: License[]; balance: number }) {
  const qc = useQueryClient();
  const create = useServerFn(createMyKey);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const m = useMutation({
    mutationFn: () => create(),
    onSuccess: (r) => { toast.success(r.created ? "Your key is ready — paste it in the extension" : "You already have a key"); qc.invalidateQueries({ queryKey: ["account"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create a key"),
  });
  const release = useServerFn(releaseDevice);
  const rd = useMutation({
    mutationFn: (licenseId: string) => release({ data: { licenseId } }),
    onSuccess: () => { toast.success("Device deactivated — you can activate the key on another device"); qc.invalidateQueries({ queryKey: ["account"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not deactivate the device"),
  });
  const hasCredit = balance >= 2;
  return (
    <Card icon={KeyRound} title="Create Key">
        <Button className="w-full bg-gradient-brand" disabled={m.isPending} onClick={() => m.mutate()}>
          {m.isPending ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />} Create Key
        </Button>
      <p className="mt-3 text-sm text-muted-foreground">Create as many keys as you need. Keys never expire; all share your account credits. Activation needs at least 2 credits.</p>
      {!hasCredit && (
        <p className="mt-3 text-sm text-muted-foreground">Your key needs credits to work. <Link to="/plan" className="font-semibold text-primary">Buy a plan</Link></p>
      )}
      {licenses.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Press Create Key to get your extension key. It uses your account credits.</p>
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
                {" · "}uses account credits · added {fmtDate(l.claimed_at)}
              </p>
              {l.status === "active" && (
                <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-muted/50 p-2 text-xs text-navy">
                  <span className="min-w-0 flex-1">
                    <strong className="block">{l.device_name ?? "Connected device"}</strong>
                    <span className="text-muted-foreground">Activated {fmtDate(l.activated_at)} · last server check {fmtDate(l.last_active_at)}</span>
                  </span>
                  <Button size="sm" variant="outline" disabled={rd.isPending} onClick={() => rd.mutate(l.id)}>Deactivate device</Button>
                </div>
              )}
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

type T = (k: TKey) => string;

function TimeCard({ t, lang }: { t: T; lang: string }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id); }, []);
  const loc = lang === "bn" ? "bn-BD" : "en-GB";
  let left = "";
  if (now) {
    const dhaka = new Date(now.getTime() + 6 * 3600_000);
    const secs = 86400 - (dhaka.getUTCHours() * 3600 + dhaka.getUTCMinutes() * 60 + dhaka.getUTCSeconds());
    left = `${Math.floor(secs / 3600)}h ${Math.floor((secs % 3600) / 60)}m`;
  }
  return (
    <Card icon={Clock} title={t("time")}>
      <div className="text-center">
        <div className="font-display text-4xl font-extrabold text-navy tabular-nums">
          {now ? now.toLocaleTimeString(loc, { timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "--:--:--"}
        </div>
        <p className="text-sm text-muted-foreground">{now ? now.toLocaleDateString(loc, { timeZone: "Asia/Dhaka", weekday: "long", day: "numeric", month: "long", year: "numeric" }) : ""} · {t("dhakaTime")}</p>
        <p className="mt-2 text-sm font-semibold text-primary">{t("resetIn")}: {left}</p>
      </div>
    </Card>
  );
}

function ReferralCard({ t, code, count }: { t: T; code: string | undefined; count: number }) {
  if (!code) return null;
  return (
    <Card icon={Users} title={t("referral")}>
      <p className="text-sm text-muted-foreground">{t("referralRule")}</p>
      <div className="mt-3 flex items-center justify-between rounded-2xl bg-card p-3 ring-1 ring-border">
        <span className="text-sm text-muted-foreground">{t("yourCode")}</span>
        <span className="font-mono text-lg font-bold text-navy">{code}</span>
      </div>
      <p className="mt-2 text-sm text-navy"><span className="font-bold">{count}</span> {t("friends")}</p>
      <Button variant="outline" className="mt-3 w-full" onClick={() => copy(`${window.location.origin}/auth?mode=signup&ref=${code}`, "Invite link")}>
        <Copy className="size-4" /> {t("copyLink")}
      </Button>
    </Card>
  );
}

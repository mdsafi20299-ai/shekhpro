import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownToLine,
  ArrowRight,
  BookOpen,
  CreditCard,
  HelpCircle,
  KeyRound,
  Monitor,
  Puzzle,
  ShieldCheck,
  Smartphone,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DownloadButton } from "@/components/site/DownloadButton";
import { CREDIT_PACKS, formatBdt, PLANS } from "@/lib/plans";
import { EXTENSION_VERSION } from "@/lib/extension-release";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Shekh Pro — Lovable Prompt.txt Extension" },
      {
        name: "description",
        content:
          "Download the Shekh Pro extension, choose a BDT plan, manage credits and follow the supported-device installation guide.",
      },
      { property: "og:title", content: "Shekh Pro — Lovable Prompt.txt Extension" },
      {
        property: "og:description",
        content: "Extension downloads, BDT plans, account credits and setup help for Shekh Pro.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <div className="space-y-12 pb-8">
      <section className="grid min-h-[22rem] items-center gap-8 border-b border-border py-5 sm:min-h-[26rem] sm:grid-cols-[1.1fr_0.9fr] sm:py-10">
        <div>
          <span className="hidden items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground sm:inline-flex">
            <Puzzle className="size-4 text-primary" />
            Independent browser extension · v{EXTENSION_VERSION}
          </span>
          <h1 className="mt-2 font-display text-5xl font-extrabold tracking-normal text-navy sm:mt-4 sm:text-6xl">
            SHEKH <span className="text-gradient-brand">PRO</span>
          </h1>
          <p className="mt-3 max-w-xl text-lg text-muted-foreground sm:mt-4">
            Prompt.txt for Lovable, with Shekh Pro credits and clear setup steps for your device.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <DownloadButton size="md" className="sm:w-auto" />
            <Button asChild size="lg" variant="outline">
              <Link to="/extension">
                <BookOpen /> Installation guide
              </Link>
            </Button>
          </div>
          <p className="mt-4 hidden max-w-xl text-sm text-muted-foreground sm:block">
            Lovable uses its own AI credits for Lovable work. Shekh Pro cannot view or change that
            balance; 2 Shekh Pro credits are charged only after completion is detected.
          </p>
        </div>

        <div className="hidden items-start border-l border-border pl-8 sm:flex">
          <ol className="w-full space-y-5">
            <li className="flex items-start gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary">1</span>
              <span><strong className="block text-navy">Install</strong><span className="text-sm text-muted-foreground">Choose the guide for your browser.</span></span>
            </li>
            <li className="flex items-start gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary">2</span>
              <span><strong className="block text-navy">Activate</strong><span className="text-sm text-muted-foreground">Use your Shekh Pro account key.</span></span>
            </li>
            <li className="flex items-start gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary">3</span>
              <span><strong className="block text-navy">Send Prompt.txt</strong><span className="text-sm text-muted-foreground">Lovable and Shekh Pro balances remain separate.</span></span>
            </li>
          </ol>
        </div>
      </section>

      <section aria-labelledby="quick-links" className="space-y-4">
        <div>
          <h2 id="quick-links" className="font-display text-2xl font-bold tracking-normal text-navy">Where would you like to go?</h2>
          <p className="mt-1 text-sm text-muted-foreground">Downloads, plans, payments and your account are all here.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link to="/extension" className="group flex items-center gap-4 rounded-lg border border-border bg-card p-4 transition hover:border-primary">
            <Monitor className="size-7 shrink-0 text-primary" />
            <span className="min-w-0 flex-1"><strong className="block text-navy">Extension & device guide</strong><span className="text-sm text-muted-foreground">Desktop, supported Android browsers and iPhone options</span></span>
            <ArrowRight className="size-5 shrink-0 text-muted-foreground transition group-hover:translate-x-1" />
          </Link>
          <Link to="/plan" className="group flex items-center gap-4 rounded-lg border border-border bg-card p-4 transition hover:border-primary">
            <CreditCard className="size-7 shrink-0 text-primary" />
            <span className="min-w-0 flex-1"><strong className="block text-navy">Plans</strong><span className="text-sm text-muted-foreground">See Shekh Pro prices in Bangladeshi taka</span></span>
            <ArrowRight className="size-5 shrink-0 text-muted-foreground transition group-hover:translate-x-1" />
          </Link>
          <Link to="/purchases" className="group flex items-center gap-4 rounded-lg border border-border bg-card p-4 transition hover:border-primary">
            <Wallet className="size-7 shrink-0 text-primary" />
            <span className="min-w-0 flex-1"><strong className="block text-navy">Buy credits</strong><span className="text-sm text-muted-foreground">Submit a bKash or Nagad payment for review</span></span>
            <ArrowRight className="size-5 shrink-0 text-muted-foreground transition group-hover:translate-x-1" />
          </Link>
          <Link to="/profile" className="group flex items-center gap-4 rounded-lg border border-border bg-card p-4 transition hover:border-primary">
            <KeyRound className="size-7 shrink-0 text-primary" />
            <span className="min-w-0 flex-1"><strong className="block text-navy">License & keys</strong><span className="text-sm text-muted-foreground">Check your balance, activate keys and manage devices</span></span>
            <ArrowRight className="size-5 shrink-0 text-muted-foreground transition group-hover:translate-x-1" />
          </Link>
        </div>
      </section>

      <section aria-labelledby="plans" className="space-y-4 border-y border-border py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="plans" className="font-display text-2xl font-bold tracking-normal text-navy">Shekh Pro plans</h2>
            <p className="mt-1 text-sm text-muted-foreground">All listed amounts are in Bangladeshi taka (৳).</p>
          </div>
          <Button asChild variant="outline" size="sm"><Link to="/plan">Plan details <ArrowRight /></Link></Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <Link key={plan.id} to="/plan" className="flex min-h-24 items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 transition hover:border-primary">
              <span className="min-w-0"><strong className="block text-navy">{plan.name}</strong><span className="text-sm text-muted-foreground">{plan.days === null ? "Lifetime access" : plan.days === 1 ? "1 day" : `${plan.days} days`}</span></span>
              <span className="shrink-0 font-display text-xl font-bold text-primary">{formatBdt(plan.bdt)}</span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="credit-packs" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="credit-packs" className="font-display text-2xl font-bold tracking-normal text-navy">Credit packs</h2>
            <p className="mt-1 text-sm text-muted-foreground">Account credits are separate from Lovable AI credits.</p>
          </div>
          <Button asChild variant="outline" size="sm"><Link to="/purchases">Purchase & payment status <ArrowRight /></Link></Button>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CREDIT_PACKS.map((pack) => (
            <Link key={pack.id} to="/purchases" className="rounded-lg border border-border bg-card p-4 transition hover:border-primary">
              <strong className="block font-display text-2xl text-navy">{pack.credits}</strong>
              <span className="text-sm text-muted-foreground">credits</span>
              <span className="mt-2 block font-semibold text-primary">{formatBdt(pack.bdt)}</span>
            </Link>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">bKash and Nagad submissions are reviewed before credits are added. No automatic payment approval is shown.</p>
      </section>

      <section aria-labelledby="credit-use" className="flex items-start gap-3 border-t border-border pt-8">
        <ShieldCheck className="mt-1 size-6 shrink-0 text-primary" />
        <div>
          <h2 id="credit-use" className="font-display text-xl font-bold tracking-normal text-navy">How credit use works</h2>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Lovable uses its own AI credits for work in its editor. Shekh Pro cannot read or replace that billing. The extension charges 2 Shekh Pro credits only after it detects completed work; Lovable does not expose a per-prompt credit amount to this site.
          </p>
        </div>
      </section>

      <section aria-labelledby="devices" className="space-y-4 border-t border-border pt-8">
        <div>
          <h2 id="devices" className="font-display text-2xl font-bold tracking-normal text-navy">Choose your device</h2>
          <p className="mt-1 text-sm text-muted-foreground">Check supported browsers and full installation steps before downloading.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex items-start gap-3 rounded-lg border border-border bg-card p-4"><Monitor className="mt-0.5 size-5 shrink-0 text-primary" /><span><strong className="block text-navy">Desktop</strong><span className="text-sm text-muted-foreground">Chromium browsers on Windows, macOS and Linux.</span></span></div>
          <div className="flex items-start gap-3 rounded-lg border border-border bg-card p-4"><Smartphone className="mt-0.5 size-5 shrink-0 text-primary" /><span><strong className="block text-navy">Android</strong><span className="text-sm text-muted-foreground">Selected browsers that support Chrome extensions.</span></span></div>
          <div className="flex items-start gap-3 rounded-lg border border-border bg-card p-4"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" /><span><strong className="block text-navy">iPhone</strong><span className="text-sm text-muted-foreground">Use the Shekh Pro website; the extension is not available for iOS.</span></span></div>
        </div>
        <Button asChild variant="outline"><Link to="/extension" hash="platforms"><ArrowDownToLine /> View installation options</Link></Button>
      </section>

      <section className="flex flex-col gap-4 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <HelpCircle className="mt-1 size-6 shrink-0 text-primary" />
          <div><h2 className="font-display text-xl font-bold tracking-normal text-navy">Need help?</h2><p className="text-sm text-muted-foreground">Read installation answers or manage your account and payment history.</p></div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild variant="outline"><Link to="/extension">Help & troubleshooting</Link></Button>
          <Button asChild><Link to="/profile">Open profile <ArrowRight /></Link></Button>
        </div>
      </section>
    </div>
  );
}

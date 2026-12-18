import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Check,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Code2,
  CreditCard,
  Download,
  FileText,
  History,
  KeyRound,
  Laptop,
  LifeBuoy,
  Monitor,
  Paperclip,
  Puzzle,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet,
  WandSparkles,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DownloadButton } from "@/components/site/DownloadButton";
import { Logo } from "@/components/site/Logo";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CREDIT_PACKS, formatBdt, PLANS } from "@/lib/plans";
import { EXTENSION_VERSION } from "@/lib/extension-release";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Shekh Pro — Prompt.txt Extension, Credits & License Keys" },
      {
        name: "description",
        content:
          "Download Shekh Pro, explore BDT credit packs, activate your license and follow device setup guides for the Lovable Prompt.txt workflow.",
      },
      { property: "og:title", content: "Shekh Pro — A smarter Prompt.txt workflow" },
      {
        property: "og:description",
        content: "Extension download, license activation, BDT packages, prompt history and setup help in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const QUICK_LINKS = [
  { to: "/extension", icon: Puzzle, title: "Extension & setup", text: "Download and install on your supported device" },
  { to: "/plan", icon: CreditCard, title: "Plans & pricing", text: "Compare access plans in Bangladeshi taka" },
  { to: "/purchases", icon: Wallet, title: "Buy credits", text: "Choose a pack and submit bKash or Nagad payment" },
  { to: "/profile", icon: KeyRound, title: "My Key & devices", text: "Create a key, copy it and manage your device" },
  { to: "/portal", icon: History, title: "Prompt Portal", text: "Ask questions and revisit your saved answers" },
  { to: "/error-fix", icon: Code2, title: "Error Fix", text: "Get help understanding a project error" },
] as const;

const FEATURES = [
  { icon: Paperclip, title: "Real Prompt.txt attachment", text: "Turn your written request into a prompt.txt file without replacing your existing draft." },
  { icon: Send, title: "Verified auto-send once", text: "The extension checks the prepared draft before invoking Lovable Send a single time." },
  { icon: Zap, title: "Build when available", text: "When a recognized Chat selector is visible, the extension can choose Build before sending." },
  { icon: ShieldCheck, title: "Completion-based charging", text: "Two Shekh Pro credits are charged only after work, a new reply and completion are detected." },
  { icon: WandSparkles, title: "Prompt & code tools", text: "Improve or generate prompts, plan a project and use the available bug-fixing utilities." },
  { icon: History, title: "History that stays with you", text: "Review detected replies and concise summaries from your extension history and account." },
] as const;

const FAQS = [
  {
    q: "What does Shekh Pro do?",
    a: "Shekh Pro adds a Prompt.txt button and a blue glow to supported Lovable Ask Bar layouts. It prepares your request, attaches prompt.txt and sends once after verifying the draft. It also provides account keys, credits, history and setup guidance.",
  },
  {
    q: "Does Shekh Pro make Lovable editor credits free?",
    a: "No. Lovable controls and charges its own editor usage. Shekh Pro cannot read, replace or disable that billing. The extension's separate 2-credit charge applies only after it detects completed work and a new reply.",
  },
  {
    q: "How do I get and activate my key?",
    a: "Sign in, open My Key / Profile and press Create Key. Copy the key into the extension's License activation box or the on-screen activation form. Activation is verified by the server before a prompt can be sent.",
  },
  {
    q: "How do bKash and Nagad payments work?",
    a: "Choose a credit pack, submit the payment details and wait for review. Credits are added only after an administrator verifies the received payment. The site does not claim automatic payment verification or instant delivery.",
  },
  {
    q: "Which devices and browsers are supported?",
    a: "Desktop Chromium browsers such as Chrome, Edge, Brave, Opera and Vivaldi are supported. Android requires a browser that can install Chrome extensions. The extension ZIP is not currently available for iPhone or Safari; the website remains available there.",
  },
  {
    q: "Will the extension update itself?",
    a: "No. ZIP installs do not update automatically. Download the latest release, extract it over the old folder and reload the extension from your browser's extensions page.",
  },
] as const;

function Home() {
  return (
    <div className="relative space-y-20 overflow-hidden pb-10 sm:space-y-28">
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-16 -z-10 size-96 rounded-full bg-brand-blue/15 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 top-40 -z-10 size-96 rounded-full bg-brand-magenta/15 blur-3xl" />

      <section aria-labelledby="home-title" className="grid min-h-[34rem] items-center gap-12 py-4 lg:grid-cols-[1.15fr_0.85fr] lg:py-12">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-purple/30 bg-brand-purple/10 px-3 py-1.5 text-xs font-semibold text-foreground">
            <Sparkles className="size-3.5 text-brand-magenta" />
            Browser extension · Prompt tools · License & credits
          </div>
          <p className="mt-7 text-xs font-bold uppercase tracking-[0.24em] text-muted-foreground">
            A smarter Lovable workflow · Desktop & supported mobile browsers
          </p>
          <h1 id="home-title" className="mt-4 max-w-3xl font-display text-[2.65rem] font-extrabold leading-[1.04] tracking-[-0.04em] text-navy sm:text-6xl lg:text-7xl">
            Build smarter with <span className="text-gradient-brand">Shekh Pro</span> Prompt.txt
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg">
            Prepare your request, attach a real prompt.txt file and send it through Lovable's Ask Bar. Manage your key, Shekh Pro credits, payment history and prompt replies from one account.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-13 rounded-full bg-gradient-brand px-6 text-base shadow-glow">
              <Link to="/plan">
                <Zap /> See plans & packages <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-13 rounded-full border-brand-purple/30 bg-card px-6 text-base">
              <Link to="/extension">
                <Download /> Download & install
              </Link>
            </Button>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><CircleDollarSign className="size-4 text-brand-cyan" /> bKash · Nagad · BDT only</span>
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-4 text-success" /> Payment reviewed before credit</span>
          </div>
        </div>
        <ExtensionPreview />
      </section>

      <section aria-label="Supported payments and extension release" className="grid gap-3 rounded-3xl border border-border bg-card/70 p-3 shadow-glass sm:grid-cols-3 sm:p-4">
        <div className="flex items-center gap-3 rounded-2xl bg-background/50 p-4">
          <Wallet className="size-6 shrink-0 text-brand-magenta" />
          <div><strong className="block text-sm text-navy">Manual bKash / Nagad</strong><span className="text-xs text-muted-foreground">Verified by an administrator</span></div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl bg-background/50 p-4">
          <Puzzle className="size-6 shrink-0 text-brand-cyan" />
          <div><strong className="block text-sm text-navy">Extension v{EXTENSION_VERSION}</strong><span className="text-xs text-muted-foreground">Manifest V3 · ZIP download</span></div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl bg-background/50 p-4">
          <KeyRound className="size-6 shrink-0 text-brand-purple" />
          <div><strong className="block text-sm text-navy">One shared account</strong><span className="text-xs text-muted-foreground">Keys, wallet, devices & history</span></div>
        </div>
      </section>

      <section aria-labelledby="quick-links" className="space-y-7">
        <SectionHeading id="quick-links" eyebrow="Everything in one place" title="What would you like to do?" description="Move from installation to activation, payment and prompt history without searching through separate menus." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_LINKS.map((item) => (
            <Link key={item.to} to={item.to} className="group relative overflow-hidden rounded-3xl border border-border bg-card p-5 transition duration-300 hover:-translate-y-1 hover:border-brand-purple/60 hover:shadow-glow">
              <div className="flex items-start justify-between gap-4">
                <span className="grid size-12 place-items-center rounded-2xl bg-gradient-brand text-primary-foreground shadow-glow"><item.icon className="size-5" /></span>
                <ChevronRight className="size-5 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-brand-magenta" />
              </div>
              <h3 className="mt-5 font-display text-lg font-bold text-navy">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.text}</p>
            </Link>
          ))}
        </div>
      </section>

      <section id="packages" aria-labelledby="packages-title" className="scroll-mt-28 space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading id="packages-title" eyebrow="Shekh Pro wallet" title="Choose your credit package" description="Pay in Bangladeshi taka. Credits are added after your bKash or Nagad payment is reviewed." />
          <Button asChild variant="outline" className="shrink-0 rounded-full"><Link to="/purchases">Purchase dashboard <ArrowRight /></Link></Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CREDIT_PACKS.map((pack) => (
            <article key={pack.id} className="group flex flex-col rounded-3xl border border-border bg-card p-6 transition hover:-translate-y-1 hover:border-brand-purple/60">
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-brand-cyan">Credit pack</span>
              <p className="mt-5 font-display text-4xl font-extrabold text-navy">{pack.credits}<span className="ml-2 text-base font-semibold text-muted-foreground">credits</span></p>
              <p className="mt-2 text-sm text-muted-foreground">For your Shekh Pro account wallet</p>
              <p className="mt-6 font-display text-3xl font-bold text-gradient-brand">{formatBdt(pack.bdt)}</p>
              <Button asChild className="mt-6 w-full rounded-full bg-gradient-brand"><Link to="/purchases">Choose {pack.credits} credits <ArrowRight /></Link></Button>
            </article>
          ))}
        </div>
        <div className="rounded-3xl border border-border bg-card/60 p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div><h3 className="font-display text-xl font-bold text-navy">Need an access plan instead?</h3><p className="mt-1 text-sm text-muted-foreground">Daily, weekly, monthly and lifetime options remain available on the Plan page.</p></div>
            <Button asChild variant="outline" className="rounded-full"><Link to="/plan">View all access plans <ArrowRight /></Link></Button>
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {PLANS.map((plan) => (
              <Link key={plan.id} to="/plan" className="rounded-2xl border border-border bg-background/40 p-3 transition hover:border-primary">
                <span className="block truncate text-sm font-semibold text-navy">{plan.name}</span>
                <span className="mt-1 block font-display text-lg font-bold text-primary">{formatBdt(plan.bdt)}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="features-title" className="space-y-8">
        <SectionHeading id="features-title" eyebrow="Built into the extension" title="From draft to detected completion" description="The controls work together, while Lovable and Shekh Pro billing remain separate and visible in their own accounts." />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <article key={feature.title} className="rounded-3xl border border-border bg-card/70 p-6">
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-2xl bg-brand-blue/10 text-brand-cyan ring-1 ring-brand-cyan/20"><feature.icon className="size-5" /></span>
                <span className="font-display text-xs font-bold text-muted-foreground">0{index + 1}</span>
              </div>
              <h3 className="mt-5 font-display text-lg font-bold text-navy">{feature.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{feature.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="get-started" aria-labelledby="get-started-title" className="scroll-mt-28 rounded-[2rem] border border-brand-purple/20 bg-linear-to-br from-brand-purple/10 via-card to-brand-blue/10 p-5 sm:p-8">
        <SectionHeading id="get-started-title" eyebrow="Three clear steps" title="Get started with Shekh Pro" description="No hidden setup: install the current ZIP, activate your own key and prepare your first request." />
        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          {[
            { icon: Download, step: "Step 1", title: "Download & load", text: "Sign in, download the ZIP, extract it and choose Load unpacked in a supported Chromium browser." },
            { icon: KeyRound, step: "Step 2", title: "Create & activate", text: "Create a personal key in Profile, then activate it in the extension popup or the on-screen license form." },
            { icon: Send, step: "Step 3", title: "Write & send", text: "Write in Lovable's Ask Bar and press Prompt.txt. The verified draft is attached and sent once." },
          ].map((step) => (
            <article key={step.step} className="relative rounded-3xl border border-border bg-background/60 p-6">
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-brand-magenta">{step.step}</span>
              <step.icon className="mt-5 size-8 text-brand-cyan" />
              <h3 className="mt-4 font-display text-xl font-bold text-navy">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.text}</p>
            </article>
          ))}
        </div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <DownloadButton size="md" className="sm:w-auto" />
          <Button asChild variant="outline" size="lg" className="rounded-full"><Link to="/extension"><BookOpen /> Read the full guide</Link></Button>
        </div>
      </section>

      <section id="devices" aria-labelledby="devices-title" className="scroll-mt-28 space-y-8">
        <SectionHeading id="devices-title" eyebrow="Choose your device" title="Installation guidance that matches your browser" description="Check support before installing. Mobile Chrome and Safari cannot load this desktop extension ZIP directly." />
        <div className="grid gap-4 lg:grid-cols-3">
          <DeviceCard icon={Monitor} title="Windows · macOS · Linux" badge="Full desktop support" text="Chrome, Edge, Brave, Opera, Vivaldi and other Chromium browsers with Manifest V3 support." />
          <DeviceCard icon={Smartphone} title="Android phone & tablet" badge="Selected browsers" text="Use a browser such as Quetta or Lemur that supports loading Chrome extensions. Support varies by browser." />
          <DeviceCard icon={Laptop} title="iPhone & iPad" badge="Website access" text="Use Shekh Pro in Safari for your account, key, wallet and history. The extension ZIP is not available for iOS yet." />
        </div>
        <Button asChild variant="outline" className="rounded-full"><Link to="/extension" hash="platforms">Open device installation options <ArrowRight /></Link></Button>
      </section>

      <section aria-labelledby="billing-title" className="grid gap-5 rounded-[2rem] border border-brand-cyan/20 bg-brand-cyan/5 p-6 sm:grid-cols-[auto_1fr] sm:p-8">
        <span className="grid size-12 place-items-center rounded-2xl bg-brand-cyan/10 text-brand-cyan"><ShieldCheck className="size-6" /></span>
        <div>
          <h2 id="billing-title" className="font-display text-2xl font-bold text-navy">Two balances, clearly separated</h2>
          <p className="mt-3 max-w-4xl text-sm leading-7 text-muted-foreground">Lovable may use its own editor credits when it works on your project. Shekh Pro cannot read or change that balance. Separately, Shekh Pro charges 2 of its own credits only after the extension detects work starting, returning idle and producing a new assistant reply. Portal answers are stored with a database-enforced zero Shekh Pro charge; AI usage may still consume workspace AI credits.</p>
        </div>
      </section>

      <section id="faq" aria-labelledby="faq-title" className="scroll-mt-28 grid gap-8 lg:grid-cols-[0.75fr_1.25fr]">
        <div>
          <SectionHeading id="faq-title" eyebrow="Questions & answers" title="Everything before you begin" description="Understand activation, payment review, supported devices and credit use before you install." />
          <Button asChild className="mt-6 rounded-full bg-gradient-brand"><Link to="/profile"><LifeBuoy /> Open account & support</Link></Button>
        </div>
        <Accordion type="single" collapsible className="rounded-3xl border border-border bg-card px-5">
          {FAQS.map((item, index) => (
            <AccordionItem key={item.q} value={`faq-${index}`}>
              <AccordionTrigger className="py-5 text-left font-display font-semibold text-navy">{item.q}</AccordionTrigger>
              <AccordionContent className="pb-5 text-sm leading-7 text-muted-foreground">{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <section className="relative overflow-hidden rounded-[2rem] border border-brand-purple/30 bg-gradient-brand p-7 text-primary-foreground shadow-glow sm:p-10">
        <div className="relative z-10 max-w-2xl">
          <Bot className="size-9" />
          <h2 className="mt-5 font-display text-3xl font-extrabold sm:text-4xl">Ready for your next Prompt.txt?</h2>
          <p className="mt-3 text-sm leading-7 text-primary-foreground/85 sm:text-base">Install the extension, activate your personal key and keep every package, payment and detected reply connected to your Shekh Pro account.</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" variant="secondary" className="rounded-full"><Link to="/extension">Get the extension <ArrowRight /></Link></Button>
            <Button asChild size="lg" variant="outline" className="rounded-full border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><Link to="/profile"><KeyRound /> Open My Key</Link></Button>
          </div>
        </div>
        <Logo className="absolute -bottom-10 -right-8 hidden size-56 opacity-20 sm:block" />
      </section>
    </div>
  );
}

function SectionHeading({ id, eyebrow, title, description }: { id: string; eyebrow: string; title: string; description: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-magenta">{eyebrow}</p>
      <h2 id={id} className="mt-3 font-display text-3xl font-extrabold tracking-[-0.03em] text-navy sm:text-4xl">{title}</h2>
      <p className="mt-3 text-sm leading-7 text-muted-foreground sm:text-base">{description}</p>
    </div>
  );
}

function DeviceCard({ icon: Icon, title, badge, text }: { icon: typeof Monitor; title: string; badge: string; text: string }) {
  return (
    <article className="rounded-3xl border border-border bg-card p-6">
      <div className="flex items-center justify-between gap-3"><Icon className="size-8 text-brand-cyan" /><span className="rounded-full bg-success/10 px-2.5 py-1 text-[0.7rem] font-bold text-success">{badge}</span></div>
      <h3 className="mt-5 font-display text-lg font-bold text-navy">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
    </article>
  );
}

function ExtensionPreview() {
  return (
    <div className="relative mx-auto w-full max-w-md lg:mx-0 lg:justify-self-end">
      <div aria-hidden="true" className="absolute inset-8 -z-10 rounded-full bg-brand-purple/30 blur-3xl" />
      <div className="rounded-[2rem] border border-brand-purple/30 bg-popover/90 p-3 shadow-glow backdrop-blur-xl sm:p-4">
        <div className="flex items-center gap-3 border-b border-border px-2 pb-4 pt-1">
          <Logo className="size-10" />
          <div className="min-w-0 flex-1"><p className="truncate font-display text-sm font-bold text-navy">SHEKH PRO</p><p className="text-xs text-muted-foreground">Extension preview</p></div>
          <span className="rounded-full border border-brand-purple/30 bg-brand-purple/10 px-2 py-1 text-[0.65rem] font-bold text-brand-magenta">v{EXTENSION_VERSION}</span>
        </div>
        <div className="mt-3 rounded-2xl border border-border bg-background/50 p-4">
          <div className="flex items-center justify-between gap-3"><span className="text-xs font-semibold text-muted-foreground">LICENSE & WALLET</span><KeyRound className="size-4 text-brand-cyan" /></div>
          <p className="mt-2 font-display text-lg font-bold text-navy">Activate your personal key</p>
          <p className="mt-1 text-xs text-muted-foreground">Server-verified before sending</p>
        </div>
        <div className="mt-3 rounded-2xl border border-brand-blue/40 bg-brand-blue/5 p-4 shadow-glow">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><FileText className="size-4 text-brand-cyan" /> Lovable Ask Bar</div>
          <div className="mt-3 h-2 w-4/5 rounded-full bg-muted" /><div className="mt-2 h-2 w-3/5 rounded-full bg-muted" />
          <div className="mt-5 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-brand px-3 py-2 text-xs font-bold text-primary-foreground"><Paperclip className="size-3.5" /> Prompt.txt</span>
            <span className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground"><Send className="size-4" /></span>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-border bg-background/50 p-4"><Clock3 className="size-4 text-brand-magenta" /><p className="mt-2 text-xs font-semibold text-navy">Auto-send once</p><p className="mt-1 text-[0.7rem] text-muted-foreground">Only after draft checks</p></div>
          <div className="rounded-2xl border border-border bg-background/50 p-4"><Check className="size-4 text-success" /><p className="mt-2 text-xs font-semibold text-navy">2 Shekh Pro credits</p><p className="mt-1 text-[0.7rem] text-muted-foreground">After verified completion</p></div>
        </div>
        <p className="px-2 pb-1 pt-4 text-center text-[0.65rem] leading-5 text-muted-foreground">Lovable editor credits are separate and remain controlled by Lovable.</p>
      </div>
    </div>
  );
}

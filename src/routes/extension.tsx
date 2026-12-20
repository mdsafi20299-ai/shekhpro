import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { downloadExtension } from "@/lib/download";
import { useAuth } from "@/lib/auth-context";
import { Zap, Paperclip, ShieldCheck, Puzzle, Star, Wand2, Bug, Mic, Monitor, Smartphone, Apple, Sparkles, CheckCircle2, Cpu, KeyRound, LifeBuoy, BookOpen } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { EXTENSION_VERSION, RELEASE_NOTES } from "@/lib/extension-release";
import { Logo } from "@/components/site/Logo";
import { DownloadButton } from "@/components/site/DownloadButton";

export const Route = createFileRoute("/extension")({
  head: () => ({
    meta: [
      { title: "Shekh Pro Extension – Prompt.txt for Lovable" },
      { name: "description", content: `Download Shekh Pro ${EXTENSION_VERSION}: prepare a Prompt.txt file from Lovable's Ask Bar, with a blue glow and button beside Send.` },
      { property: "og:title", content: `Shekh Pro Extension ${EXTENSION_VERSION}` },
      { property: "og:description", content: "A blue glow highlights Lovable's Ask Bar and the Prompt.txt button prepares your request for Send." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { download?: 1 } => (s["download"] === 1 || s["download"] === "1" ? { download: 1 } : {}),
  component: ExtensionPage,
});

/** Continues a download the visitor started before logging in. */
function ResumeDownload() {
  const { download } = Route.useSearch();
  const { user } = useAuth();
  const navigate = useNavigate();
  const done = useRef(false);
  useEffect(() => {
    if (!download || !user || done.current) return;
    done.current = true;
    downloadExtension()
      .then(() => toast.success("Shekh Pro downloaded", { description: "Unzip it, then follow the install steps below." }))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Download failed. Please try again."))
      .finally(() => navigate({ to: "/extension", search: {}, replace: true }));
  }, [download, user, navigate]);
  return null;
}

const FEATURES = [
  { icon: Zap, text: "Blue-glowing Lovable Ask Bar with a one-click Prompt.txt Send button" },
  { icon: Wand2, text: "Prompt templates · Improve & Generate requests" },
  { icon: Bug, text: "Code Assistant, Bug Fix & Project Planner" },
  { icon: Mic, text: "Voice input where the browser allows it" },
  { icon: Paperclip, text: "Local Prompt.txt preparation & download" },
  { icon: ShieldCheck, text: "Secure keys · completion-based Shekh Pro charging" },
];

type Platform = "desktop" | "android" | "ios";
const PLATFORMS: { id: Platform; icon: typeof Monitor; title: string; badge: string; summary: string; steps: string[]; note: string }[] = [
  {
    id: "desktop", icon: Monitor, title: "Desktop / Laptop", badge: "Full support",
    summary: "Chrome, Edge, Brave, Opera, Vivaldi and other Chromium browsers on Windows, macOS and Linux.",
    steps: [
      "Press Download Extension and unzip shekh-pro-extension.zip.",
      "Open chrome://extensions (edge://extensions in Edge, brave://extensions in Brave).",
      "Turn on Developer mode (top-right corner).",
      "Click Load unpacked and choose the unzipped folder.",
      "Open lovable.dev and reload any Lovable tab that was already open.",
    ],
    note: "The Ask Bar glows blue. Prompt.txt attaches and sends once; completion tracking controls the Shekh Pro charge.",
  },
  {
    id: "android", icon: Smartphone, title: "Android", badge: "Selected browsers",
    summary: "Only Android browsers that can load Chrome extensions (for example Lemur or Quetta). Google Chrome for Android cannot install extensions.",
    steps: [
      "Install an Android browser that supports Chrome extensions.",
      "Download the ZIP from this page inside that browser.",
      "Open the browser's extensions page and add the ZIP (steps differ per browser).",
      "Open lovable.dev, reload the tab, then use the blue Prompt.txt button beside Send.",
      "No extension support? Use the Shekh Pro website: browser menu → Add to Home screen.",
    ],
    note: "Ask Bar controls and voice input depend on the browser. We haven't tested every Android browser.",
  },
  {
    id: "ios", icon: Apple, title: "iPhone / iOS", badge: "Website only for now",
    summary: "Safari can't load this ZIP. A Safari Web Extension needs an Apple app build and isn't available yet.",
    steps: [
      "Open shekhpromt.lovable.app in Safari.",
      "Tap Share → Add to Home Screen.",
      "Open Shekh Pro from your home screen to manage your key, credits, plans and history.",
    ],
    note: "The Lovable Ask Bar button isn't available on iPhone yet because Safari can't load this extension ZIP.",
  },
];

const REQUIREMENTS = [
  "A Chromium browser with Manifest V3 support (Chrome 116 or newer recommended).",
  "Windows 10+, macOS 12+ or a recent Linux desktop.",
  "Internet connection and a Lovable.dev account.",
  "A Shekh Pro key with at least 2 credits.",
];

const ACTIVATION = [
  "Sign in on this website and open Profile.",
  "Press Create Key and copy your key.",
  "Click the Shekh Pro toolbar icon and paste the key into License activation.",
  "Press Activate key. Your account credits then show in the extension popup.",
  "Changing computers? On Profile press Deactivate device, then activate on the new one.",
];

const TROUBLESHOOTING = [
  { q: "I don't see the blue glow or Prompt.txt button", a: `Install v${EXTENSION_VERSION} or newer, then reload the Lovable tab. The glow marks the Ask Bar; Prompt.txt appears beside Send. If Lovable is generating, wait until Stop changes back to Send.` },
  { q: "License activation shows 404 or Project not found", a: `Versions before 2.11.5 used a retired website address. Install v${EXTENSION_VERSION}, reload the extension and the Lovable tab, then activate again.` },
  { q: "“Manifest file is missing or unreadable”", a: "You selected the ZIP or the wrong folder. Unzip first, then choose the folder that contains manifest.json." },
  { q: "My key says it has no credits", a: "Each completed Prompt.txt job needs 2 Shekh Pro credits. Buy a plan or recharge from the Plan page. Lovable editor credits are separate and cannot be changed by this extension." },
  { q: "The key is used on another device", a: "Open Profile and press Deactivate device on that key, then activate it again here." },
  { q: "Voice input doesn't work", a: "Allow microphone access for lovable.dev. Some browsers don't offer voice recognition at all." },
  { q: "How do I update?", a: "When the popup shows Update available, download the new ZIP, unzip it over the old folder and press reload on chrome://extensions. ZIP installs don't update automatically." },
];

function ExtensionPage() {
  const [platform, setPlatform] = useState<Platform>("desktop");
  const current = PLATFORMS.find((p) => p.id === platform) ?? PLATFORMS[0];
  if (!current) return null;
  const CurrentIcon = current.icon;
  return (
    <div className="space-y-8">
      <ResumeDownload />
      <section className="grid items-center gap-6 sm:grid-cols-[1.1fr_1fr]">
        <div>
          <span className="glass inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold text-navy">
            <Puzzle className="size-4 text-primary" /> v{EXTENSION_VERSION} · Manifest V3
          </span>
          <h1 className="mt-3 font-display text-4xl font-extrabold leading-tight text-navy sm:text-5xl">
            SHEKH <span className="text-gradient-brand">PRO</span> EXTENSION
          </h1>
          <p className="mt-3 text-lg text-navy">The blue glow marks Lovable's Ask Bar. Press Prompt.txt to attach and send your request once; when Chat mode is visible, the extension selects Build if the control is available. Shekh Pro charges 2 credits only after it sees Lovable work, a new reply, and the completed state. Lovable still controls its own editor credits, and an extension cannot make that usage zero. AI summaries use workspace AI credits through the Gateway.</p>
          <div className="mt-5"><DownloadButton /></div>
        </div>
        <MockEditor />
      </section>

      <section aria-labelledby="platforms">
        <h2 id="platforms" className="mb-4 text-center text-2xl font-bold text-navy">Choose your device</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {PLATFORMS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPlatform(p.id)}
              aria-pressed={platform === p.id}
              className={`rounded-2xl bg-card p-4 text-left ring-1 transition ${platform === p.id ? "ring-2 ring-primary shadow-glow" : "ring-border hover:ring-primary/50"}`}
            >
              <p.icon className="size-7 text-primary" />
              <span className="mt-2 block font-bold text-navy">{p.title}</span>
              <span className="mt-1 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{p.badge}</span>
              <span className="mt-2 block text-sm text-muted-foreground">{p.summary}</span>
            </button>
          ))}
        </div>
        <div className="glass mt-4 rounded-[2rem] p-5">
          <h3 className="mb-3 flex items-center gap-2 text-lg font-bold text-navy"><CurrentIcon className="size-5 text-primary" /> Install on {current.title}</h3>
          <ol className="space-y-2">
            {current.steps.map((step, i) => (
              <li key={step} className="flex gap-3 rounded-xl bg-card p-3 text-navy ring-1 ring-border">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-gradient-brand text-xs font-bold text-primary-foreground">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-muted-foreground">{current.note}</p>
          {platform !== "ios" && <div className="mt-4"><DownloadButton size="md" /></div>}
        </div>
      </section>

      <section className="glass rounded-[2rem] p-4 sm:p-6">
        <h2 className="mb-4 flex items-center justify-center gap-2 text-2xl font-bold text-navy">
          <Star className="size-6 fill-gold text-gold" /> Key Features
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.text} className="flex items-center gap-3 rounded-2xl bg-card p-3.5 shadow-sm ring-1 ring-border">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gradient-brand text-primary-foreground">
                <f.icon className="size-5" />
              </span>
              <span className="font-medium text-navy">{f.text}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="glass rounded-[2rem] p-5">
          <h2 className="mb-1 flex items-center gap-2 text-xl font-bold text-navy"><Sparkles className="size-5 text-brand-magenta" /> What's New</h2>
          <p className="mb-3 text-sm text-muted-foreground">Latest version v{EXTENSION_VERSION}</p>
          <ul className="space-y-2 text-sm text-navy">
            {RELEASE_NOTES.map((n) => <li key={n} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />{n}</li>)}
          </ul>
        </div>
        <div className="glass rounded-[2rem] p-5">
          <h2 className="mb-3 flex items-center gap-2 text-xl font-bold text-navy"><Cpu className="size-5 text-primary" /> System Requirements</h2>
          <ul className="space-y-2 text-sm text-navy">
            {REQUIREMENTS.map((n) => <li key={n} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />{n}</li>)}
          </ul>
          <h3 className="mb-2 mt-5 font-bold text-navy">Browser compatibility</h3>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            {["Chrome", "Edge", "Brave", "Opera", "Vivaldi", "Arc"].map((b) => <span key={b} className="rounded-full bg-primary/10 px-3 py-1 text-primary">{b} ✓</span>)}
            <span className="rounded-full bg-muted px-3 py-1 text-muted-foreground">Firefox ✕</span>
            <span className="rounded-full bg-muted px-3 py-1 text-muted-foreground">Safari ✕</span>
          </div>
        </div>
      </section>

      <section className="glass rounded-[2rem] p-5 sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-navy"><KeyRound className="size-5 text-primary" /> License Activation Guide</h2>
        <ol className="space-y-2">
          {ACTIVATION.map((step, i) => (
            <li key={step} className="flex gap-3 rounded-xl bg-card p-3 text-navy ring-1 ring-border">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-gradient-brand text-xs font-bold text-primary-foreground">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-sm text-muted-foreground">
          The Prompt.txt button attaches your full request as a real prompt.txt file and sends the verified draft once with the screenshot-style italic “Shekh Pro ...” branded line and file instruction. If Lovable shows Chat mode, the extension selects Build when it can identify that menu. The extension's History stores the reply when it can detect it and requests a short AI Gateway summary. Each verified completion charges 2 Shekh Pro credits once; unsent or unverified work is not charged. Lovable editor credits remain separate and may still be required. Gateway summaries may use workspace AI credits. Existing drafts are never overwritten. If the button is missing, install v{EXTENSION_VERSION} or newer and reload lovable.dev. If the button cannot attach automatically, use Download TXT and attach the file manually.
        </p>
      </section>

      <section className="glass rounded-[2rem] p-5 sm:p-6">
        <h2 className="mb-2 flex items-center gap-2 text-xl font-bold text-navy"><LifeBuoy className="size-5 text-primary" /> Installation Troubleshooting</h2>
        <Accordion type="single" collapsible>
          {TROUBLESHOOTING.map((t) => (
            <AccordionItem key={t.q} value={t.q}>
              <AccordionTrigger className="text-left text-navy">{t.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{t.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <p className="mt-4 text-sm text-muted-foreground">
          <BookOpen className="mr-1 inline size-4" /> Documentation: the README inside the ZIP explains every button. Still stuck? Message us on WhatsApp from your Profile.
        </p>
      </section>
    </div>
  );
}

function MockEditor() {
  return (
    <div className="relative mx-auto w-full max-w-sm">
      <div className="rounded-2xl bg-navy p-2 shadow-glow">
        <div className="aspect-[16/10] rounded-xl bg-gradient-to-br from-navy via-brand-blue/40 to-brand-purple/50 p-4">
          <div className="mb-3 h-2 w-1/2 rounded bg-primary-foreground/30" />
          <div className="mb-2 h-2 w-3/4 rounded bg-primary-foreground/20" />
          <div className="h-2 w-2/3 rounded bg-primary-foreground/20" />
          <div className="mt-6 font-display text-2xl font-bold text-primary-foreground">Lovable</div>
        </div>
      </div>
      <div className="mx-auto h-3 w-full rounded-b-xl bg-gradient-to-b from-muted-foreground/40 to-muted-foreground/20" />
      <Logo className="absolute -bottom-6 -right-3 size-24 animate-float" />
    </div>
  );
}

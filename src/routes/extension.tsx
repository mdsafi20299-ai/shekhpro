import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { downloadExtension } from "@/lib/download";
import { useAuth } from "@/lib/auth-context";
import { Zap, MessageSquareText, Paperclip, Crown, Palette, ShieldCheck, Download, Puzzle, MessagesSquare, Star, Rocket, Chrome } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { DownloadButton } from "@/components/site/DownloadButton";

export const Route = createFileRoute("/extension")({
  head: () => ({
    meta: [
      { title: "Download Shekh Pro for Chrome – Lovable.dev assistant" },
      { name: "description", content: "Download the Shekh Pro Chrome extension and install it in a minute. Works in Chrome, Edge, Brave, Arc and Opera." },
      { property: "og:title", content: "Download Shekh Pro for Chrome" },
      { property: "og:description", content: "Install Shekh Pro Internal AI with completion-only credits, job recovery and Prompt.txt export." },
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
  { icon: Zap, text: "Floating AI assistant on Lovable.dev" },
  { icon: MessageSquareText, text: "Internal AI · code, bug fixes and plans" },
  { icon: Paperclip, text: "Prompt.txt export · text/code attachments" },
  { icon: Crown, text: "Works with new & existing projects" },
  { icon: Palette, text: "Light & dark themes" },
  { icon: ShieldCheck, text: "Secure licenses · 50 trial credits" },
];

const INSTALL = [
  "Unzip shekh-pro-extension.zip.",
  "Open chrome://extensions in Chrome (or Edge, Brave, Arc, Opera).",
  "Turn on Developer mode (top-right corner).",
  "Click Load unpacked and choose the unzipped folder.",
  "Open lovable.dev. Reload any Lovable tab that was already open.",
];

function ExtensionPage() {
  return (
    <div className="space-y-8">
      <ResumeDownload />
      <section className="grid items-center gap-6 sm:grid-cols-[1.1fr_1fr]">
        <div>
          <h1 className="font-display text-5xl font-extrabold text-navy">
            Shekh <span className="text-gradient-brand">Pro</span>
          </h1>
          <span className="glass mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 font-semibold text-navy">
            <Puzzle className="size-5 text-primary" /> Browser Extension
          </span>
          <p className="mt-4 text-lg text-navy">
            Your smart AI assistant for <span className="font-bold text-brand-purple">Lovable.dev</span>
          </p>
        </div>
        <MockEditor />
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

      <section className="space-y-3">
        <DownloadButton />
        <div className="glass mx-auto flex w-fit items-center gap-3 rounded-full px-4 py-2 text-sm text-navy">
          <Chrome className="size-5 text-primary" /> Available for Google Chrome
          <span className="h-4 w-px bg-border" /> Manifest V3 · v1.6.0
        </div>
      </section>

      <section className="glass rounded-[2rem] p-5 sm:p-6">
        <h2 className="mb-5 flex items-center justify-center gap-2 text-2xl font-bold text-navy">
          <Rocket className="size-6 text-brand-magenta" /> How it works
        </h2>
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {[
            { icon: Download, t: "Download the extension" },
            { icon: Puzzle, t: "Install & open Lovable.dev" },
            { icon: MessagesSquare, t: "Chat with Shekh Pro" },
          ].map((s, i) => (
            <div key={s.t} className="relative flex flex-col items-center rounded-2xl bg-card p-3 pt-6 text-center ring-1 ring-border">
              <span className="absolute -top-3 grid size-7 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{i + 1}</span>
              <s.icon className="mb-2 size-8 text-primary" />
              <span className="text-sm font-semibold text-navy">{s.t}</span>
            </div>
          ))}
        </div>

        <h3 className="mb-3 mt-8 text-lg font-bold text-navy">Install in Chrome</h3>
        <ol className="space-y-2">
          {INSTALL.map((step, i) => (
            <li key={step} className="flex gap-3 rounded-xl bg-card p-3 text-navy ring-1 ring-border">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-gradient-brand text-xs font-bold text-primary-foreground">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-muted-foreground">
          Activate your key, write a prompt, press Prompt.txt, then Send in Shekh Pro AI. A complete AI answer costs 2 credits; failed or cancelled work costs nothing. Copy the result and apply it manually. Lovable Build uses Lovable's own Send and may use Lovable credits; Shekh Pro does not charge for unverified Lovable work. Quttea requires compatible Manifest V3 support.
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
      <div className="mx-auto h-3 w-[110%] -translate-x-[4.5%] rounded-b-xl bg-gradient-to-b from-muted-foreground/40 to-muted-foreground/20" />
      <Logo className="absolute -bottom-6 -right-3 size-24 animate-float" />
    </div>
  );
}

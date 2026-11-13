import { createFileRoute, Link } from "@tanstack/react-router";
import { Gift, ArrowRight, Sparkles, Bug } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { DownloadButton } from "@/components/site/DownloadButton";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Shekh Pro – AI assistant extension for Lovable.dev" },
      { name: "description", content: "Shekh Pro adds a floating AI assistant to Lovable.dev. Send instructions and files straight into your project's chat." },
      { property: "og:title", content: "Shekh Pro – AI assistant extension for Lovable.dev" },
      { property: "og:description", content: "A floating assistant for Lovable.dev that sends your instructions and files straight into your project's chat." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <section className="flex min-h-[70vh] flex-col items-center justify-center text-center">
      <div className="relative mb-8 grid place-items-center">
        <div className="absolute h-24 w-72 -rotate-12 rounded-[50%] border-[6px] border-brand-blue/50 border-r-brand-purple/60 border-l-brand-cyan/60" />
        <Sparkles className="absolute -right-10 -top-6 size-6 text-brand-purple" />
        <Sparkles className="absolute -left-12 top-2 size-5 text-brand-cyan" />
        <Logo className="relative size-40 animate-float sm:size-48" />
      </div>
      <h1 className="font-display text-5xl font-extrabold tracking-tight text-navy sm:text-6xl">
        SHEKH <span className="text-gradient-brand">PRO</span>
      </h1>
      <p className="mt-3 max-w-md text-lg text-muted-foreground">
        Your AI assistant inside Lovable.dev. Type once, and it lands in your project's chat.
      </p>
      <div className="mt-8 flex w-full max-w-md flex-col gap-4">
        <DownloadButton />
        <Link
          to="/profile"
          hash="trial"
          className="glass group flex items-center gap-4 rounded-full px-6 py-3.5 font-display text-lg font-semibold text-navy transition hover:-translate-y-0.5"
        >
          <Gift className="size-7 text-brand-magenta" />
          <span className="flex-1 text-left">Try it free</span>
          <span className="grid size-9 place-items-center rounded-full bg-gradient-brand text-primary-foreground">
            <ArrowRight className="size-5" />
          </span>
        </Link>
        <Link
          to="/error-fix"
          className="glass group flex items-center gap-4 rounded-full px-6 py-3.5 font-display text-lg font-semibold text-navy transition hover:-translate-y-0.5"
        >
          <Bug className="size-7 text-brand-blue" />
          <span className="flex-1 text-left">Fix a build error</span>
          <span className="grid size-9 place-items-center rounded-full bg-gradient-brand text-primary-foreground">
            <ArrowRight className="size-5" />
          </span>
        </Link>
      </div>
    </section>
  );
}

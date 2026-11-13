import { createFileRoute, Link } from "@tanstack/react-router";
import { UserRound, Crown, Puzzle, ShieldCheck, Info, ChevronRight } from "lucide-react";
import { Logo } from "@/components/site/Logo";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Your Shekh Pro profile" },
      { name: "description", content: "Your Shekh Pro profile, plan and extension details." },
      { property: "og:title", content: "Your Shekh Pro profile" },
      { property: "og:description", content: "See your Shekh Pro plan, extension details and privacy information." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  return (
    <div className="space-y-5">
      <section className="flex flex-col items-center text-center">
        <span className="logo-ring size-32">
          <span className="grid h-full w-full place-items-center rounded-full bg-card">
            <UserRound className="size-16 text-primary" />
          </span>
        </span>
        <h1 className="mt-4 font-display text-3xl font-extrabold text-navy">Guest</h1>
        <p className="glass mt-2 rounded-full px-4 py-1.5 text-sm font-semibold text-primary">Accounts are coming soon</p>
      </section>

      <div className="glass divide-y divide-border overflow-hidden rounded-[1.75rem]">
        <Row to="/plan" icon={Crown} title="Premium plans" sub="See plans and prices" />
        <Row to="/extension" icon={Puzzle} title="Extension" sub="Download & install guide" />
      </div>

      <section className="glass rounded-[1.75rem] p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy"><ShieldCheck className="size-5 text-primary" /> Privacy</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Shekh Pro only runs on lovable.dev. Your messages and files go straight into Lovable's own chat box in your browser. Nothing is sent to
          any other server. Chat history and settings stay on your computer. Shekh Pro never reads your password.
        </p>
      </section>

      <section className="glass flex items-center gap-4 rounded-[1.75rem] p-4">
        <Logo className="size-14" />
        <div className="flex-1">
          <h2 className="flex items-center gap-1.5 font-bold text-navy"><Info className="size-4 text-brand-magenta" /> About Shekh Pro</h2>
          <p className="text-sm text-muted-foreground">Chrome extension · Version 1.0.0</p>
        </div>
      </section>
    </div>
  );
}

function Row({ to, icon: Icon, title, sub }: { to: "/plan" | "/extension"; icon: typeof Crown; title: string; sub: string }) {
  return (
    <Link to={to} className="flex items-center gap-4 p-4 transition hover:bg-primary/5">
      <span className="grid size-11 place-items-center rounded-2xl bg-gradient-brand text-primary-foreground"><Icon className="size-5" /></span>
      <span className="flex-1">
        <span className="block font-bold text-navy">{title}</span>
        <span className="block text-sm text-muted-foreground">{sub}</span>
      </span>
      <ChevronRight className="size-5 text-primary" />
    </Link>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { UserRound, Crown, Puzzle, ShieldCheck, Info, ChevronRight } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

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
  const [name, setName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setName(data.user?.email ?? null));
  }, []);
  async function signIn(provider: "google" | "lovable") {
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin + "/profile" });
      if (result.error) throw result.error;
      const { data } = await supabase.auth.getUser(); setName(data.user?.email ?? null);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Sign-in failed"); }
    finally { setBusy(false); }
  }
  return (
    <div className="space-y-5">
      <section className="flex flex-col items-center text-center">
        <span className="logo-ring size-32">
          <span className="grid h-full w-full place-items-center rounded-full bg-card">
            <UserRound className="size-16 text-primary" />
          </span>
        </span>
        <h1 className="mt-4 break-all font-display text-2xl font-extrabold text-navy">{name ?? "Guest"}</h1>
        {name ? <div className="mt-4 flex gap-2"><Button asChild variant="outline"><Link to="/admin">Administration</Link></Button><Button variant="ghost" onClick={async () => { await supabase.auth.signOut(); setName(null); }}>Sign out</Button></div> : <div className="mt-4 grid w-full max-w-xs gap-3"><Button variant="outline" disabled={busy} onClick={() => signIn("google")}><svg aria-hidden="true" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>Continue with Google</Button><Button disabled={busy} onClick={() => signIn("lovable")}>Continue with Lovable</Button></div>}
      </section>

      <div className="glass divide-y divide-border overflow-hidden rounded-[1.75rem]">
        <Row to="/plan" icon={Crown} title="Premium plans" sub="See plans and prices" />
        <Row to="/extension" icon={Puzzle} title="Extension" sub="Download & install guide" />
      </div>

      <section className="glass rounded-[1.75rem] p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy"><ShieldCheck className="size-5 text-primary" /> Privacy</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          License activation and credit accounting use Shekh Pro's service. Prompt text is validated but not stored there. Files and history stay on your computer; paste prompts and attach files in Lovable yourself. Shekh Pro never reads your Lovable password.
        </p>
      </section>

      <section className="glass flex items-center gap-4 rounded-[1.75rem] p-4">
        <Logo className="size-14" />
        <div className="flex-1">
          <h2 className="flex items-center gap-1.5 font-bold text-navy"><Info className="size-4 text-brand-magenta" /> About Shekh Pro</h2>
          <p className="text-sm text-muted-foreground">Chrome extension · Version 1.1.0</p>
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

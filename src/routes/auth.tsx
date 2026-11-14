import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { Eye, EyeOff, Loader2, Mail, LogIn, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/lib/auth-context";
import { safeRedirect } from "@/lib/account-rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Logo } from "@/components/site/Logo";
import { GoogleIcon } from "@/components/site/GoogleIcon";

type Mode = "login" | "signup" | "forgot";
type Search = { redirect?: string; mode?: Mode; ref?: string };

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const out: Search = {};
    if (typeof s["redirect"] === "string") out.redirect = s["redirect"];
    if (s["mode"] === "signup" || s["mode"] === "forgot") out.mode = s["mode"];
    if (typeof s["ref"] === "string" && /^[A-Za-z0-9-]{3,20}$/.test(s["ref"])) { out.ref = s["ref"].toUpperCase(); out.mode = out.mode ?? "signup"; }
    return out;
  },
  head: () => ({
    meta: [
      { title: "Log in to Shekh Pro" },
      { name: "description", content: "Log in or create your Shekh Pro account to download the extension, start your free trial and manage credits." },
      { property: "og:title", content: "Log in to Shekh Pro" },
      { property: "og:description", content: "Log in or create a Shekh Pro account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const target = safeRedirect(search.redirect);
  const [mode, setMode] = useState<Mode>(search.mode ?? "login");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", terms: false, ref: search.ref ?? "" });

  // Once a session exists (password, OAuth return or email link), continue where the visitor was going.
  useEffect(() => {
    if (user) navigate({ href: target, replace: true });
  }, [user, target, navigate]);

  const set = (k: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const backUrl = () => `${window.location.origin}/auth?redirect=${encodeURIComponent(target)}`;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email: form.email.trim(), password: form.password });
        if (error) throw new Error(error.message === "Invalid login credentials" ? "Wrong email or password." : error.message);
        toast.success("Welcome back!");
      } else if (mode === "signup") {
        if (form.password.length < 8) throw new Error("Password must be at least 8 characters.");
        if (form.password !== form.confirm) throw new Error("Passwords do not match.");
        if (!form.terms) throw new Error("Please accept the Terms & Conditions.");
        // Referral is applied on the profile page once the session exists (server checks validity).
        if (form.ref.trim()) localStorage.setItem("shekh_pending_ref", form.ref.trim().toUpperCase());
        const { data, error } = await supabase.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: { emailRedirectTo: backUrl(), data: { full_name: form.name.trim() } },
        });
        if (error) throw error;
        if (data.user && data.user.identities?.length === 0) throw new Error("An account with this email already exists. Please log in.");
        if (!data.session) setSent(`We sent a confirmation link to ${form.email.trim()}. Open it to activate your account.`);
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(form.email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setSent(`If an account exists for ${form.email.trim()}, a password reset link is on its way.`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function social(provider: "google" | "lovable") {
    setBusy(true);
    if (mode === "signup" && form.ref.trim()) localStorage.setItem("shekh_pending_ref", form.ref.trim().toUpperCase());
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: backUrl() });
      if (result.error) throw result.error;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      toast.error(/cancel|closed/i.test(msg) ? "Sign-in was cancelled." : msg || "Sign-in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const title = mode === "login" ? "Welcome back" : mode === "signup" ? "Create your account" : "Reset your password";

  return (
    <section className="mx-auto w-full max-w-md">
      <div className="mb-6 flex flex-col items-center text-center">
        <Logo className="size-20" />
        <h1 className="mt-4 font-display text-3xl font-extrabold text-navy">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {mode === "forgot" ? "We'll email you a secure reset link." : "Log in to download the extension, start your free trial and manage credits."}
        </p>
      </div>

      <div className="glass rounded-[1.75rem] p-5 sm:p-6">
        {sent ? (
          <div className="space-y-4 text-center">
            <Mail className="mx-auto size-10 text-primary" />
            <p className="text-navy">{sent}</p>
            <Button variant="outline" onClick={() => { setSent(null); setMode("login"); }}>Back to login</Button>
          </div>
        ) : (
          <>
            {mode !== "forgot" && (
              <div className="mb-5 grid gap-3">
                <Button type="button" variant="outline" className="btn-google h-auto w-full rounded-full" disabled={busy} onClick={() => social("google")}>
                  <GoogleIcon /> Continue with Google
                </Button>
                <Button type="button" variant="outline" className="h-auto w-full rounded-full py-2.5" disabled={busy} onClick={() => social("lovable")}>
                  Continue with Lovable
                </Button>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="h-px flex-1 bg-border" /> or use email <span className="h-px flex-1 bg-border" />
                </div>
              </div>
            )}
            <form onSubmit={submit} className="space-y-4">
              {mode === "signup" && (
                <Field id="name" label="Full name"><Input id="name" required maxLength={80} autoComplete="name" value={form.name} onChange={set("name")} /></Field>
              )}
              {mode === "signup" && (
                <Field id="ref" label="Referral code (optional)"><Input id="ref" maxLength={20} placeholder="SP-XXXXXX" value={form.ref} onChange={set("ref")} /></Field>
              )}
              <Field id="email" label="Email address"><Input id="email" type="email" required autoComplete="email" value={form.email} onChange={set("email")} /></Field>
              {mode !== "forgot" && (
                <Field id="password" label="Password">
                  <div className="relative">
                    <Input id="password" type={show ? "text" : "password"} required minLength={mode === "signup" ? 8 : undefined} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={form.password} onChange={set("password")} className="pr-10" />
                    <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} className="absolute inset-y-0 right-2 grid place-items-center text-muted-foreground">
                      {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </Field>
              )}
              {mode === "signup" && (
                <>
                  <Field id="confirm" label="Confirm password"><Input id="confirm" type={show ? "text" : "password"} required autoComplete="new-password" value={form.confirm} onChange={set("confirm")} /></Field>
                  <label className="flex items-start gap-2 text-sm text-navy">
                    <Checkbox checked={form.terms} onCheckedChange={(v) => setForm((f) => ({ ...f, terms: v === true }))} className="mt-0.5" />
                    I accept the Shekh Pro Terms & Conditions and Privacy Policy.
                  </label>
                </>
              )}
              {mode === "login" && (
                <div className="text-right">
                  <button type="button" className="text-sm font-semibold text-primary" onClick={() => setMode("forgot")}>Forgot password?</button>
                </div>
              )}
              <Button type="submit" disabled={busy} className="w-full rounded-full bg-gradient-brand py-5 font-display text-base">
                {busy ? <Loader2 className="size-5 animate-spin" /> : mode === "signup" ? <UserPlus className="size-5" /> : <LogIn className="size-5" />}
                {mode === "login" ? "Login" : mode === "signup" ? "Create account" : "Send reset link"}
              </Button>
            </form>
            <p className="mt-5 text-center text-sm text-muted-foreground">
              {mode === "login" ? (
                <>New to Shekh Pro? <button className="font-semibold text-primary" onClick={() => setMode("signup")}>Create new account</button></>
              ) : (
                <>Already have an account? <button className="font-semibold text-primary" onClick={() => setMode("login")}>Log in</button></>
              )}
            </p>
          </>
        )}
      </div>
      <p className="mt-4 text-center text-sm"><Link to="/" className="text-muted-foreground hover:text-navy">← Back to home</Link></p>
    </section>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-navy">{label}</Label>
      {children}
    </div>
  );
}

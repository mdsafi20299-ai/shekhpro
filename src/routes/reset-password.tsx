import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password – Shekh Pro" },
      { name: "description", content: "Choose a new password for your Shekh Pro account." },
      { property: "og:title", content: "Set a new password – Shekh Pro" },
      { property: "og:description", content: "Choose a new password for your Shekh Pro account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (pw.length < 8) { toast.error("Password must be at least 8 characters."); return; }
    if (pw !== confirm) { toast.error("Passwords do not match."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Password updated");
    navigate({ to: "/profile", replace: true });
  }

  return (
    <section className="glass mx-auto w-full max-w-md rounded-[1.75rem] p-6">
      <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold text-navy"><KeyRound className="size-6 text-primary" /> Set a new password</h1>
      {!ready ? (
        <Loader2 className="mx-auto mt-6 size-6 animate-spin text-primary" />
      ) : !user ? (
        <p className="mt-4 text-muted-foreground">
          This reset link is invalid or has expired. <Link to="/auth" search={{ mode: "forgot" }} className="font-semibold text-primary">Request a new one</Link>.
        </p>
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="space-y-1.5"><Label htmlFor="pw">New password</Label><Input id="pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required /></div>
          <div className="space-y-1.5"><Label htmlFor="pw2">Confirm new password</Label><Input id="pw2" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required /></div>
          <Button type="submit" disabled={busy} className="w-full rounded-full bg-gradient-brand">{busy && <Loader2 className="size-4 animate-spin" />} Update password</Button>
        </form>
      )}
    </section>
  );
}

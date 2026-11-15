import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Home, Puzzle, Crown, UserRound, LogIn, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "./Logo";
import { useAuth, displayName, avatarUrl } from "@/lib/auth-context";

const NAV = [
  { to: "/", label: "Home", icon: Home },
  { to: "/extension", label: "Extension", icon: Puzzle },
  { to: "/plan", label: "Pricing", icon: Crown },
  { to: "/profile", label: "Profile", icon: UserRound },
] as const;

export function UserAvatar({ className = "size-10" }: { className?: string }) {
  const { user } = useAuth();
  const url = avatarUrl(user);
  const name = displayName(user);
  return url ? (
    <img src={url} alt={name} referrerPolicy="no-referrer" className={`${className} rounded-full object-cover ring-2 ring-primary/40`} />
  ) : (
    <span className={`${className} grid place-items-center rounded-full bg-gradient-brand font-display font-bold text-primary-foreground`}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

function AccountButton() {
  const { user, ready } = useAuth();
  if (!ready) return <span className="size-10" aria-hidden="true" />;
  if (user) {
    return (
      <Link to="/profile" aria-label="Your profile" className="flex items-center gap-2 rounded-full p-0.5 pr-0.5 transition hover:bg-primary/10 sm:pr-3">
        <UserAvatar />
        <span className="hidden max-w-28 truncate text-sm font-semibold text-navy sm:block">{displayName(user)}</span>
      </Link>
    );
  }
  return (
    <Link
      to="/auth"
      className="inline-flex items-center gap-2 rounded-full bg-gradient-brand px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow transition hover:-translate-y-0.5"
    >
      <LogIn className="size-4" /> Login
    </Link>
  );
}

// Admin accounts skip the main app and land straight on the admin panel (the panel itself re-checks the role on the server).
function useIsAdmin() {
  const { user } = useAuth();
  const [admin, setAdmin] = useState<boolean | null>(null);
  useEffect(() => {
    if (!user) { setAdmin(false); return; }
    let live = true;
    setAdmin(null);
    supabase.rpc("shekh_is_admin").then(({ data }) => { if (live) setAdmin(!!data); });
    return () => { live = false; };
  }, [user]);
  return admin;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const isAdmin = useIsAdmin();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  useEffect(() => {
    if (isAdmin && pathname !== "/admin") navigate({ to: "/admin", replace: true });
  }, [isAdmin, pathname, navigate]);
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  if (isAdmin) {
    return (
      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 pb-10 pt-4">
        <header className="glass sticky top-3 z-30 flex items-center justify-between gap-2 rounded-full px-3 py-2">
          <span className="flex items-center gap-2 pl-1">
            <Logo className="size-11" />
            <span className="font-display text-lg font-bold text-navy">Shekh <span className="text-gradient-brand">Pro</span> Admin</span>
          </span>
          <button onClick={signOut} className="inline-flex items-center gap-1.5 rounded-full bg-destructive px-3 py-2 text-sm font-semibold text-destructive-foreground">
            <LogOut className="size-4" /> Logout
          </button>
        </header>
        <main className="flex-1 pt-6">{pathname === "/admin" ? children : null}</main>
      </div>
    );
  }
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 pb-32 pt-4">
      <header className="glass sticky top-3 z-30 flex items-center justify-between gap-2 rounded-full px-3 py-2">
        <Link to="/" className="flex items-center gap-2 pl-1" aria-label="Shekh Pro home">
          <Logo className="size-11" />
          <span className="font-display text-lg font-bold text-navy">
            Shekh <span className="text-gradient-brand">Pro</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-1 sm:flex">
          {NAV.filter((n) => n.to !== "/profile").map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: true }}
              className="rounded-full px-3 py-2 text-sm font-semibold text-navy/70 transition hover:text-navy"
              activeProps={{ className: "bg-primary/10 !text-primary" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <AccountButton />
      </header>

      <main className="flex-1 pt-6">{children}</main>

      <nav
        aria-label="Main"
        className="glass !bg-background/90 fixed inset-x-3 bottom-3 z-30 mx-auto grid max-w-xl grid-cols-4 rounded-[2rem] p-1.5 sm:hidden"
      >
        {NAV.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            activeOptions={{ exact: true }}
            className="flex flex-col items-center gap-1 rounded-[1.6rem] py-2 text-xs font-semibold text-navy transition"
            activeProps={{ className: "bg-brand-cyan/20 !text-primary shadow-[inset_0_0_0_1px_var(--color-border)]" }}
          >
            {n.to === "/profile" && user ? <UserAvatar className="size-6 text-xs" /> : <n.icon className="size-6" />}
            {n.to === "/profile" && !user ? "Login" : n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

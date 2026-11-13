import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Home, Puzzle, Crown, UserRound } from "lucide-react";
import { Logo } from "./Logo";

const NAV = [
  { to: "/", label: "Home", icon: Home },
  { to: "/extension", label: "Extension", icon: Puzzle },
  { to: "/plan", label: "Plan", icon: Crown },
  { to: "/profile", label: "Profile", icon: UserRound },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 pb-32 pt-4">
      <header className="glass sticky top-3 z-30 flex items-center justify-between rounded-full px-3 py-2">
        <Link to="/" className="flex items-center gap-2 pl-1" aria-label="Shekh Pro home">
          <Logo className="size-11" />
          <span className="font-display text-lg font-bold text-navy">
            Shekh <span className="text-gradient-brand">Pro</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-1 sm:flex">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: true }}
              className="rounded-full px-4 py-2 text-sm font-semibold text-navy/70 transition hover:text-navy"
              activeProps={{ className: "bg-primary/10 !text-primary" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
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
            <n.icon className="size-6" />
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

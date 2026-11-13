import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Zap, Crown, CheckCircle2, CalendarDays, Rocket, ShieldCheck, Headphones, Gem, Info } from "lucide-react";
import { PLANS, formatBdt } from "@/lib/plans";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/plan")({
  head: () => ({
    meta: [
      { title: "Shekh Pro Premium plans – from ৳125" },
      { name: "description", content: "Shekh Pro Premium: 1 day ৳125, 2 days ৳250, 7 days ৳875, 1 month ৳3,750 or lifetime ৳8,000." },
      { property: "og:title", content: "Shekh Pro Premium plans" },
      { property: "og:description", content: "Pick a Shekh Pro Premium plan: daily, weekly, monthly or lifetime." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlanPage,
});

function buy(name: string) {
  toast.info(`${name}: payments are coming soon`, {
    description: "bKash, Nagad and card payments aren't switched on yet. The extension is free to use meanwhile.",
  });
}

function PlanPage() {
  return (
    <div className="space-y-5">
      <section className="text-center">
        <Crown className="mx-auto size-14 fill-gold text-gold drop-shadow" />
        <h1 className="mt-2 font-display text-5xl font-extrabold text-navy">
          Shekh <span className="text-gradient-brand">Pro</span>
        </h1>
        <p className="font-display text-2xl font-bold text-navy">Upgrade to Premium</p>
        <p className="mt-1 italic text-muted-foreground">Unlock more features, boost your productivity!</p>
        <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-brand px-6 py-2.5 font-display font-semibold text-primary-foreground shadow-glow">
          <Gem className="size-5" /> Choose your plan
        </span>
      </section>

      <div className="space-y-3">
        {PLANS.map((p) =>
          p.days === null ? (
            <div key={p.id} className="flex flex-col gap-4 rounded-[1.75rem] bg-gradient-brand p-5 text-primary-foreground shadow-glow sm:flex-row sm:items-center">
              <Crown className="size-14 shrink-0 fill-gold text-gold" />
              <div className="flex-1">
                <h2 className="text-2xl font-bold">{p.name}</h2>
                <ul className="mt-1 space-y-0.5">
                  {p.perks.map((k) => (
                    <li key={k} className="flex items-center gap-2 text-sm"><CheckCircle2 className="size-4" />{k}</li>
                  ))}
                </ul>
              </div>
              <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                <span className="font-display text-4xl font-extrabold">{formatBdt(p.bdt)}</span>
                <button onClick={() => buy(p.name)} className="inline-flex items-center gap-2 rounded-full bg-primary-foreground px-5 py-2.5 font-semibold text-brand-purple">
                  <Crown className="size-5 fill-gold text-gold" /> Buy Now
                </button>
              </div>
            </div>
          ) : (
            <div
              key={p.id}
              className={cn("glass relative flex items-center gap-3 rounded-[1.75rem] p-4", p.popular && "ring-2 ring-brand-purple")}
            >
              {p.popular && (
                <span className="absolute -top-3 left-4 rounded-full bg-brand-magenta px-3 py-0.5 text-xs font-bold text-primary-foreground">★ Most popular</span>
              )}
              <div className="relative grid size-14 shrink-0 place-items-center rounded-2xl bg-card ring-1 ring-border">
                <CalendarDays className="absolute size-14 text-primary/15" />
                <span className="font-display text-2xl font-extrabold text-primary">{p.days}</span>
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold text-navy">{p.name}</h2>
                <ul>
                  {p.perks.map((k) => (
                    <li key={k} className="flex items-center gap-1.5 text-xs text-navy/80"><CheckCircle2 className="size-3.5 text-primary" />{k}</li>
                  ))}
                </ul>
              </div>
              <div className="text-right">
                <div className="font-display text-xl font-extrabold text-navy">${p.usd}</div>
                <div className="font-display font-bold text-primary">{formatBdt(p.bdt)}</div>
              </div>
              <button onClick={() => buy(p.name)} className="inline-flex items-center gap-1 rounded-full bg-gradient-brand px-3.5 py-2 text-sm font-semibold text-primary-foreground shadow-glow">
                <Zap className="size-4" /> Buy
              </button>
            </div>
          ),
        )}
      </div>

      <div className="glass grid grid-cols-4 rounded-[1.5rem] p-3 text-center text-xs font-semibold text-navy">
        {[
          { i: Rocket, t: "Super fast access" },
          { i: ShieldCheck, t: "Secure payment" },
          { i: Zap, t: "Instant activation" },
          { i: Headphones, t: "Support" },
        ].map((x) => (
          <div key={x.t} className="flex flex-col items-center gap-1"><x.i className="size-6 text-primary" />{x.t}</div>
        ))}
      </div>
      <p className="glass flex items-center gap-2 rounded-full px-4 py-2.5 text-sm text-navy">
        <Info className="size-5 shrink-0 text-primary" /> Payments: bKash · Nagad · Visa · MasterCard (coming soon)
      </p>
    </div>
  );
}

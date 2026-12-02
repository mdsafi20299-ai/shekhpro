import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Wallet, KeyRound, Copy, RefreshCw, Loader2, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { getAccount, submitRecharge, createPurchasedKey } from "@/lib/account.functions";
import { CREDIT_PACKS, formatBdt, SUPPORT_WHATSAPP } from "@/lib/plans";
import { canCreatePurchasedKey, purchasePack } from "@/lib/purchase-rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DownloadButton } from "@/components/site/DownloadButton";

export const Route = createFileRoute("/_authenticated/purchases")({
  head: () => ({ meta: [
    { title: "Shekh Pro — Purchases & license delivery" },
    { name: "description", content: "Buy Shekh Pro credit packs, track payment approval and receive your extension key." },
    { property: "og:title", content: "Shekh Pro purchases" },
    { property: "og:description", content: "Credit packs, verified payments and extension license delivery." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: PurchasesPage,
});

function PurchasesPage() {
  const qc = useQueryClient();
  const fetchAccount = useServerFn(getAccount);
  const submit = useServerFn(submitRecharge);
  const create = useServerFn(createPurchasedKey);
  const q = useQuery({ queryKey: ["account"], queryFn: () => fetchAccount(), refetchInterval: 30000 });
  const [packId, setPackId] = useState("pack-50");
  const [method, setMethod] = useState<"bkash" | "nagad">("bkash");
  const [sender, setSender] = useState("");
  const [trx, setTrx] = useState("");
  const [key, setKey] = useState("");
  const pack = purchasePack(packId);
  const request = useMutation({
    mutationFn: () => submit({ data: { packId, packLabel: `${pack.credits} credits`, amountBdt: pack.bdt, credits: pack.credits, method, senderNumber: sender, trxId: trx } }),
    onSuccess: () => { setTrx(""); toast.success("পেমেন্ট যাচাইয়ের জন্য জমা হয়েছে"); qc.invalidateQueries({ queryKey: ["account"] }); },
    onError: (e) => toast.error(e.message),
  });
  const delivery = useMutation({
    mutationFn: () => create(),
    onSuccess: (result) => { setKey(result.label); qc.invalidateQueries({ queryKey: ["account"] }); },
    onError: (e) => toast.error(e.message),
  });
  if (q.isLoading) return <Loader2 className="mx-auto my-12 size-8 animate-spin text-primary" aria-label="Loading purchases" />;
  if (!q.data) return <div className="space-y-3"><p className="text-destructive">{q.error?.message ?? "Purchases could not be loaded."}</p><Button onClick={() => q.refetch()}>Try again</Button></div>;
  const account = q.data;
  const approved = canCreatePurchasedKey(account.payments);
  const proof = encodeURIComponent(`Shekh Pro: ${pack.credits} credits / ${formatBdt(pack.bdt)} via ${method}. Please provide payment instructions.`);
  return (
    <div className="space-y-8">
      <section className="border-b border-border pb-5">
        <h1 className="flex items-center gap-2 font-display text-3xl font-bold text-navy"><ShoppingBag className="size-7 text-primary" /> Shekh Pro কেনাকাটা</h1>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-navy"><Wallet className="size-5 text-primary" /> ব্যালেন্স <strong>{account.wallet.balance} credits</strong></p>
          <Button variant="outline" size="icon" aria-label="Refresh purchases" onClick={() => q.refetch()}><RefreshCw className="size-4" /></Button>
        </div>
      </section>
      <section>
        <h2 className="mb-4 text-xl font-bold text-navy">ক্রেডিট প্যাক</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CREDIT_PACKS.map((item) => <Button key={item.id} variant="outline" aria-pressed={packId === item.id} onClick={() => setPackId(item.id)} className={`h-24 flex-col gap-1 ${packId === item.id ? "border-primary bg-primary/10" : "bg-card"}`}><span className="text-2xl font-bold text-navy">{item.credits}</span><span className="text-muted-foreground">credits · {formatBdt(item.bdt)}</span></Button>)}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">ক্রেডিট প্যাকের মেয়াদ নেই। এটি Lovable-এর AI ক্রেডিট বা সময়ভিত্তিক Premium প্ল্যান নয়।</p>
      </section>
      <section className="border-y border-border py-5">
        <h2 className="text-xl font-bold text-navy">পেমেন্ট জমা দিন</h2>
        <p className="mt-2 text-sm text-muted-foreground">পেমেন্ট নির্দেশনা WhatsApp-এ নিন। bKash / Nagad পেমেন্টের পর TrxID জমা দিন; অ্যাডমিন যাচাই করলে ক্রেডিট যোগ হবে���</p>
        <Button asChild variant="outline" className="mt-3"><a href={`https://wa.me/${SUPPORT_WHATSAPP}?text=${proof}`} target="_blank" rel="noreferrer">পেমেন্ট নির্দেশনা নিন</a></Button>
        <div className="my-4 flex gap-2">{(["bkash", "nagad"] as const).map((value) => <Button key={value} variant={method === value ? "default" : "outline"} aria-pressed={method === value} onClick={() => setMethod(value)}>{value === "bkash" ? "bKash" : "Nagad"}</Button>)}</div>
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); request.mutate(); }}>
          <div className="space-y-1"><Label htmlFor="purchase-sender">প্রেরকের মোবাইল নম্বর</Label><Input id="purchase-sender" inputMode="numeric" pattern="01[0-9]{9}" maxLength={11} value={sender} onChange={(e) => setSender(e.target.value)} required /></div>
          <div className="space-y-1"><Label htmlFor="purchase-trx">Transaction ID</Label><Input id="purchase-trx" minLength={4} maxLength={40} value={trx} onChange={(e) => setTrx(e.target.value)} required /></div>
          <Button type="submit" disabled={request.isPending}>{request.isPending && <Loader2 className="animate-spin" />} {formatBdt(pack.bdt)} · যাচাইয়ের জন্য জমা দি���</Button>
        </form>
      </section>
      <section>
        <h2 className="mb-3 text-xl font-bold text-navy">পেমেন্ট ইতিহাস</h2>
        {!account.payments.length ? <p className="text-sm text-muted-foreground">কোনো পেমেন্ট জমা হয়নি।</p> : <ul className="divide-y divide-border">{account.payments.map((payment) => <li key={payment.id} className="flex items-start justify-between gap-3 py-3"><div className="min-w-0"><strong className="text-navy">{payment.credits} credits · {formatBdt(payment.amount_bdt)}</strong><p className="break-all text-xs text-muted-foreground">TrxID {payment.trx_id} · {payment.method}</p>{payment.admin_note && <p className="text-sm text-muted-foreground">{payment.admin_note}</p>}</div><span className={`shrink-0 text-sm font-semibold ${payment.status === "approved" ? "text-success" : payment.status === "rejected" ? "text-destructive" : "text-primary"}`}>{payment.status === "approved" ? "অনুমোদিত" : payment.status === "rejected" ? "বাতিল" : "যাচাই চলছে"}</span></li>)}</ul>}
      </section>
      <section className="space-y-3 border-t border-border pt-5">
        <h2 className="flex items-center gap-2 text-xl font-bold text-navy"><KeyRound className="size-5 text-primary" /> লাইসেন্স ডেলিভারি</h2>
        <Button disabled={!approved || delivery.isPending} onClick={() => delivery.mutate()}>{delivery.isPending && <Loader2 className="animate-spin" />} পেমেন্টের কী নিন</Button>
        {!approved && <p className="text-sm text-muted-foreground">পেমেন্ট অনুমোদন হলে কী নেওয়া যাবে।</p>}
        {key && <div className="flex items-center gap-2 rounded-lg border border-border bg-card p-3"><code className="min-w-0 flex-1 break-all text-sm text-navy">{key}</code><Button size="icon" variant="outline" aria-label="Copy delivered key" onClick={() => navigator.clipboard.writeText(key).then(() => toast.success("Key copied"), () => toast.error("Could not copy key"))}><Copy /></Button></div>}
        <p className="text-sm text-muted-foreground">সব কী একই ব্যালেন্স ব্যবহার করে; নতুন কীতে অতিরিক্ত ক্রেডিট যোগ হয় না। চালু করতে কমপক্ষে ২ ক্রেডিট লাগবে।</p>
        <div className="flex flex-wrap gap-3"><DownloadButton size="md" /><Button asChild variant="outline"><Link to="/profile">সব কী ও প্রোফাইল</Link></Button></div>
      </section>
    </div>
  );
}
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { adminOverview, manageLicense } from "@/lib/licenses.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export function AdminPanel() {
  const overview = useServerFn(adminOverview);
  const manage = useServerFn(manageLicense);
  const query = useQuery({ queryKey: ["shekh-admin"], queryFn: () => overview(), retry: false });
  const [tab, setTab] = useState("licenses");
  const [code, setCode] = useState("");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  async function create() {
    if (busy) return;
    setBusy(true);
    try { await manage({ data: { action: "create", code } }); setCode(""); await query.refetch(); toast.success("License created with 50 credits"); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not create license"); }
    finally { setBusy(false); }
  }
  if (query.isPending) return <p role="status">Loading administration…</p>;
  if (query.error) return <p role="alert" className="text-destructive">{query.error.message}</p>;
  const data = query.data;
  if (!data) return null;
  const licenses = data.licenses.filter(l => l.code_label.toLowerCase().includes(search.toLowerCase()));
  return <section className="space-y-5">
    <h1 className="font-display text-3xl font-bold text-navy">Administration</h1>
    <div className="grid grid-cols-3 gap-3 border-y border-border py-4 text-center">
      <div><strong className="block text-xl">{data.licenses.length}</strong>Licenses</div>
      <div><strong className="block text-xl">{data.licenses.filter(l => l.activated_at).length}</strong>Activations</div>
      <div><strong className="block text-xl">{data.licenses.reduce((n,l) => n+l.initial_credits-l.credits,0)}</strong>Credits used</div>
    </div>
    <div className="flex flex-wrap gap-2">{["licenses","users","transactions","versions"].map(t => <Button key={t} variant={tab===t ? "default" : "outline"} onClick={() => setTab(t)} className="capitalize">{t}</Button>)}</div>
    {tab==="licenses" && <>
      <div className="flex gap-2"><Input aria-label="New license code" value={code} onChange={e => setCode(e.target.value)} placeholder="New license code"/><Button disabled={busy || code.trim().length<6} onClick={create}>Create</Button></div>
      <Input aria-label="Search licenses" placeholder="Search licenses" value={search} onChange={e=>setSearch(e.target.value)}/>
      <div className="divide-y divide-border">{licenses.map(l=><div key={l.id} className="flex flex-wrap items-center gap-2 py-3"><span className="min-w-0 flex-1 break-all font-semibold">{l.code_label}<small className="block font-normal text-muted-foreground">{l.status} · {l.credits}/{l.initial_credits} credits</small></span><Button variant="outline" size="sm" onClick={async()=>{try{await manage({data:{action:"status",id:l.id,status:["active","unused"].includes(l.status)?"disabled":"active"}}); await query.refetch();}catch(e){toast.error(e instanceof Error?e.message:"Update failed");}}}>{["active","unused"].includes(l.status)?"Disable":"Enable"}</Button></div>)}</div>
    </>}
    {tab==="users" && <div className="divide-y divide-border">{data.licenses.filter(l=>l.activated_at).map(l=><div className="py-3" key={l.id}><strong>{l.code_label}</strong><p>{l.credits} remaining · {(l.initial_credits-l.credits)/2} prompts prepared</p><small className="text-muted-foreground">Activated {new Date(l.activated_at ?? "").toLocaleString()}</small></div>)}<p className="text-sm text-muted-foreground">Extension activations are bound to a browser installation, not Lovable accounts.</p></div>}
    {tab==="transactions" && <div className="divide-y divide-border">{data.transactions.length===0 && <p>No transactions yet.</p>}{data.transactions.map(t=><div className="py-3" key={t.id}><strong>{t.amount} credits · Balance {t.balance}</strong><p className="text-sm">Manual prompt prepared · {new Date(t.created_at).toLocaleString()}</p></div>)}</div>}
    {tab==="versions" && data.versions.map(v=><div key={v.id} className="border-y border-border py-4"><strong>Version {v.version}</strong><p>{v.published?"Published package":"Draft"}</p><p className="break-all text-sm text-muted-foreground">{v.download_path}</p></div>)}
  </section>;
}
import { useState } from "react";
import { Download, Loader2, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { downloadExtension } from "@/lib/download";
import { cn } from "@/lib/utils";

export function DownloadButton({ size = "lg", className }: { size?: "md" | "lg"; className?: string }) {
  const [busy, setBusy] = useState(false);
  const onClick = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await downloadExtension();
      toast.success("Shekh Pro downloaded", { description: "Unzip it, then follow the install steps below." });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Download failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={cn(
        "group inline-flex w-full items-center gap-4 rounded-full bg-gradient-brand font-display font-semibold text-primary-foreground shadow-glow transition hover:-translate-y-0.5 disabled:opacity-80",
        size === "lg" ? "px-6 py-4 text-lg sm:text-xl" : "px-5 py-3 text-base",
        className,
      )}
    >
      {busy ? <Loader2 className="size-6 animate-spin" /> : <Download className="size-6" />}
      <span className="flex-1 text-left">{busy ? "Preparing download…" : "Download Extension"}</span>
      <span className="grid size-9 place-items-center rounded-full bg-primary-foreground text-brand-purple transition group-hover:translate-x-0.5">
        <ArrowRight className="size-5" />
      </span>
    </button>
  );
}

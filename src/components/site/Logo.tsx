import logo from "@/assets/shekh-pro-logo.png.asset.json";
import { cn } from "@/lib/utils";

export function Logo({ className, imgClassName }: { className?: string; imgClassName?: string }) {
  return (
    <span className={cn("logo-ring inline-block", className)}>
      <img src={logo.url} alt="Shekh Pro" className={cn("block h-full w-full rounded-full", imgClassName)} />
    </span>
  );
}

export const logoUrl = logo.url;

import { createFileRoute } from "@tanstack/react-router";
import { AdminPanel } from "@/components/site/AdminPanel";
export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [
    { title: "Shekh Pro administration" }, { name: "description", content: "Secure Shekh Pro license, activation, credit and extension administration." },
    { property: "og:title", content: "Shekh Pro administration" }, { property: "og:description", content: "Manage Shekh Pro trial licenses and extension usage." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: AdminPanel,
});
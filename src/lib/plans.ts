export type Plan = {
  id: string;
  name: string;
  days: number | null; // null = lifetime
  usd: number | null;
  bdt: number;
  perks: string[];
  popular?: boolean;
};

export const PLANS: Plan[] = [
  { id: "day-1", name: "1 Day Plan", days: 1, usd: 1, bdt: 125, perks: ["Full access for 1 day", "All premium features"] },
  { id: "day-2", name: "2 Days Plan", days: 2, usd: 2, bdt: 250, perks: ["Full access for 2 days", "All premium features"] },
  { id: "day-7", name: "7 Days Plan", days: 7, usd: 7, bdt: 875, perks: ["Full access for 7 days", "All premium features"] },
  { id: "month-1", name: "1 Month Plan", days: 30, usd: 30, bdt: 3750, perks: ["Full access for 1 month", "All premium features"], popular: true },
  { id: "unlimited", name: "Unlimited Plan", days: null, usd: null, bdt: 8000, perks: ["Lifetime access", "All premium features", "No expiry"] },
];

export const formatBdt = (n: number) => "৳" + n.toLocaleString("en-US");

export type CreditPack = { id: string; credits: number; bdt: number };

/** Manual bKash/Nagad recharge packs shown on the profile. */
export const CREDIT_PACKS: CreditPack[] = [
  { id: "pack-50", credits: 50, bdt: 125 },
  { id: "pack-120", credits: 120, bdt: 300 },
  { id: "pack-220", credits: 220, bdt: 500 },
  { id: "pack-500", credits: 500, bdt: 1000 },
];

/** WhatsApp number that receives payment proofs. */
export const SUPPORT_WHATSAPP = "8801867143323";

import { CREDIT_PACKS } from "./plans";

export function purchasePack(id: string) {
  const pack = CREDIT_PACKS.find((item) => item.id === id);
  if (!pack) throw new Error("Choose a valid credit pack.");
  return pack;
}

export function canCreatePurchasedKey(payments: { status: string }[]) {
  return payments.some((payment) => payment.status === "approved");
}
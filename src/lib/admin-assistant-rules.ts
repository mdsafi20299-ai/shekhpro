import { z } from "zod";

export const adminProposalSchema = z.object({
  reply: z.string().min(1),
  action: z.enum(["none", "create_key", "approve_payment", "reject_payment", "grant_credits", "disable_key", "enable_key"]),
  targetId: z.string().nullable(),
  amount: z.number().int().nullable(),
  note: z.string().nullable(),
}).strict();
export type AdminProposal = z.infer<typeof adminProposalSchema>;

export function validateAdminProposal(value: unknown, records: { payments: { id: string; status: string }[]; users: { user_id: string }[]; licenses: { id: string }[] }): AdminProposal {
  const proposal = adminProposalSchema.parse(value);
  if (proposal.action === "none") return proposal;
  if (proposal.action === "create_key" && (proposal.amount === null || proposal.amount < 0 || proposal.amount > 100000)) throw new Error("Invalid key credit amount.");
  if (proposal.action === "grant_credits" && (!records.users.some(u => u.user_id === proposal.targetId) || proposal.amount === null || proposal.amount === 0 || Math.abs(proposal.amount) > 100000)) throw new Error("Invalid account or credit adjustment.");
  if (["approve_payment", "reject_payment"].includes(proposal.action) && !records.payments.some(p => p.id === proposal.targetId && p.status === "pending")) throw new Error("Select an existing pending payment.");
  if (["disable_key", "enable_key"].includes(proposal.action) && !records.licenses.some(l => l.id === proposal.targetId)) throw new Error("Select an existing license.");
  return proposal;
}
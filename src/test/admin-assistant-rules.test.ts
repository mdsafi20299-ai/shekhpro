import { describe, expect, it } from "vitest";
import { validateAdminProposal } from "@/lib/admin-assistant-rules";

const records = { payments: [{ id: "pending", status: "pending" }, { id: "approved", status: "approved" }], users: [{ user_id: "user" }], licenses: [{ id: "key" }] };
const base = { reply: "Review", action: "none", targetId: null, amount: null, note: null };
describe("Admin AI operation validation", () => {
  it("accepts an existing pending payment only", () => {
    expect(validateAdminProposal({ ...base, action: "approve_payment", targetId: "pending" }, records).targetId).toBe("pending");
    expect(() => validateAdminProposal({ ...base, action: "approve_payment", targetId: "approved" }, records)).toThrow();
    expect(() => validateAdminProposal({ ...base, action: "approve_payment", targetId: "invented" }, records)).toThrow();
  });
  it("rejects fabricated user and license IDs", () => {
    expect(() => validateAdminProposal({ ...base, action: "grant_credits", targetId: "invented", amount: 50 }, records)).toThrow();
    expect(() => validateAdminProposal({ ...base, action: "disable_key", targetId: "invented" }, records)).toThrow();
  });
  it("retains the existing 100000 credit operation limit", () => {
    expect(validateAdminProposal({ ...base, action: "create_key", amount: 100000 }, records).amount).toBe(100000);
    expect(() => validateAdminProposal({ ...base, action: "create_key", amount: 100001 }, records)).toThrow();
    expect(() => validateAdminProposal({ ...base, action: "create_key", amount: -1 }, records)).toThrow();
  });
});
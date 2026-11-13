// Display-side mirrors of the account rules. The database functions are the authority.
export const TRIAL_DAYS = 10;
export const DAILY_REWARD = 100;
const DAY_MS = 24 * 60 * 60 * 1000;

export type TrialRow = { kind: string; started_at: string; expires_at: string | null } | null;
export type TrialState =
  | { state: "none" }
  | { state: "unlimited" }
  | { state: "active"; daysLeft: number; expiresAt: Date }
  | { state: "expired"; expiresAt: Date };

export function trialStatus(trial: TrialRow, now: Date = new Date()): TrialState {
  if (!trial) return { state: "none" };
  if (trial.kind === "unlimited") return { state: "unlimited" };
  const expiresAt = new Date(trial.expires_at ?? new Date(trial.started_at).getTime() + TRIAL_DAYS * DAY_MS);
  const left = expiresAt.getTime() - now.getTime();
  if (left <= 0) return { state: "expired", expiresAt };
  return { state: "active", daysLeft: Math.ceil(left / DAY_MS), expiresAt };
}

/** Calendar day (YYYY-MM-DD) in Bangladesh time, used for the daily reward. */
export function dhakaDay(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Masks a license key, keeping the first segment: SHEKH-PRO-999 → SHEKH-•••-•••. */
export function maskKey(key: string): string {
  const [first, ...rest] = key.split("-");
  if (!rest.length) return key.slice(0, 3) + "•".repeat(Math.max(3, key.length - 3));
  return [first, ...rest.map((p) => "•".repeat(Math.max(3, p.length)))].join("-");
}

/** Only same-site paths are allowed as post-login destinations. */
export function safeRedirect(path: unknown): string {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return "/profile";
  if (path.startsWith("/auth")) return "/profile";
  return path;
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I to avoid typos

/** Random key like SHEKH-7KQ2-M9XA-P4TD, from the browser/worker crypto source. */
export function randomLicenseKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
  return `SHEKH-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

/** A key only works while it can pay for one prompt. */
export const PROMPT_COST = 2;
export const keyCanWork = (credits: number) => credits >= PROMPT_COST;

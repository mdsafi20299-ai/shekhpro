/** Current extension release shown on the website. Keep in sync with extension/manifest.json. */
export const EXTENSION_VERSION = "2.6.0";

export const RELEASE_NOTES = [
  "The Prompt.txt send button now attaches Prompt.txt in Lovable's Ask Bar and presses Lovable Send after you confirm.",
  "The message in Lovable reads “🔵 Shekh Pro ✓ Carry out what is required in the file.”",
  "Lovable's AI does the work, so this uses your Lovable credits; no Shekh Pro credits are charged.",
  "An active Shekh Pro key is required. Existing drafts are never overwritten; use Download TXT if your Lovable layout isn't supported.",
  "Voice input, text attachments, error capture, history, themes and device activation remain available.",
];

/** True when `latest` is a higher dotted version than `current` (e.g. 2.0.1 > 2.0.0). */
export function isNewerVersion(latest: string, current: string): boolean {
  const a = latest.split(".").map((n) => parseInt(n, 10) || 0);
  const b = current.split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d > 0;
  }
  return false;
}

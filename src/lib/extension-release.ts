/** Current extension release shown on the website. Keep in sync with extension/manifest.json. */
export const EXTENSION_VERSION = "2.11.1";

export const RELEASE_NOTES = [
  "Improved Ask Bar detection: the blue glow and Prompt.txt button work across common Lovable editor layouts; no floating bubble appears on Lovable.",
  "Prompt.txt turns everything in the Ask Bar into prompt.txt and leaves \"Shekhpro\" as the message; you press Lovable Send.",
  "After Send a 3-second 1–100% \"Script injected\" box appears; 2 Shekh Pro credits are charged only after Lovable finishes. Lovable also uses its own credits.",
]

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

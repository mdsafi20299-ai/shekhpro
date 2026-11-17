/** Current extension release shown on the website. Keep in sync with extension/manifest.json. */
export const EXTENSION_VERSION = "2.5.0";

export const RELEASE_NOTES = [
  "Prompt.txt now goes only to Shekh Pro's own AI; the answer appears inside the extension with Copy and Stop.",
  "The extension never types into Lovable's Ask Bar or clicks Lovable Send, so Lovable credits are not used.",
  "2 Shekh Pro credits are charged once, only after a complete answer; failed or cancelled requests cost nothing.",
  "Below 2 credits the request is blocked and the Plan page opens.",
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

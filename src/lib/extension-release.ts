/** Current extension release shown on the website. Keep in sync with extension/manifest.json. */
export const EXTENSION_VERSION = "2.4.0";

export const RELEASE_NOTES = [
  "Prompt.txt is prepared locally; no AI runs inside the extension.",
  "Send attaches Prompt.txt to a compatible empty Lovable composer and writes the file instruction after confirmation.",
  "Lovable processes the request and may use Lovable credits. No Shekh Pro AI call or Shekh Pro credit charge is made.",
  "Existing drafts are never overwritten; unsupported uploaders require manual attachment.",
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

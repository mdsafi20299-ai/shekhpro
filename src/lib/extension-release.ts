/** Current extension release shown on the website. Keep in sync with extension/manifest.json. */
export const EXTENSION_VERSION = "2.11.7";

export const RELEASE_NOTES = [
  "The branded message now opens with the screenshot-style italic Shekh Pro ... line; the file instruction and prompt preview remain.",
  "License activation now uses the live Shekh Pro website and a stable backup address, fixing the old-address 404. Prompt.txt keeps the rounded blue Ask Bar glow and blue pill styling.",
  "Prompt.txt now attaches and sends once after checking the draft; when Lovable shows Chat mode, the extension selects Build if that control is available.",
  "A rounded blue light ring and brighter Prompt.txt pill match the Ask Bar. Inactive keys open an on-screen activation box; activation keeps your draft unsent until you tap Prompt.txt again.",
  "A concise AI summary is added to new prompt history. The 2 Shekh Pro credit charge still follows the completion detector; Lovable editor credits cannot be disabled by an extension.",
  "History summaries use the project's AI Gateway and may use workspace AI credits; they do not change Lovable editor billing.",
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

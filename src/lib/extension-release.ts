/** Current extension release shown on the website. Keep in sync with extension/manifest.json. */
export const EXTENSION_VERSION = "2.11.3";

export const RELEASE_NOTES = [
  "Prompt.txt now attaches and sends once after checking the draft; when Lovable shows Chat mode, the extension selects Build if that control is available.",
  "The blue Ask Bar glow is now shadow-only, and the Prompt.txt button has a cleaner pill style. The extension popup includes License activation.",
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

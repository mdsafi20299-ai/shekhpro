/** Current extension release shown on the website. Keep in sync with extension/manifest.json. */
export const EXTENSION_VERSION = "2.10.1";

export const RELEASE_NOTES = [
  "Prompt.txt attaches the file and Shekh Pro message, then presses Lovable's Send once after verifying the draft.",
  "No chat inside the extension any more — replies appear in Lovable's own chat, and every send is listed on the History page (���).",
  "2 Shekh Pro credits are charged only after Lovable finishes the work. Lovable also uses its own credits for each send.",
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

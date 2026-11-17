/** Current extension release shown on the website. Keep in sync with extension/manifest.json. */
export const EXTENSION_VERSION = "2.9.0";

export const RELEASE_NOTES = [
  "New Credit-free mode: switch to “Shekh Pro AI” and your prompt is answered inside the extension. Nothing goes to Lovable, so 0 Lovable credits are used.",
  "Credit-free mode charges 2 Shekh Pro credits only after a complete answer; failures and Stop cost nothing.",
  "New History page (🕘): every prompt you sent, the reply, when it was sent and when it was answered, and the credits used.",
  "Lovable mode still works as before: Prompt.txt goes into Lovable's Ask Bar and you press Send. Lovable's own credit use is not shared with extensions, so it is shown as “see Usage on lovable.dev”.",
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

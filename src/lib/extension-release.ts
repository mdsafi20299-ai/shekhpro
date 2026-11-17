/** Current extension release shown on the website. Keep in sync with extension/manifest.json. */
export const EXTENSION_VERSION = "2.8.0";

export const RELEASE_NOTES = [
  "Prompt.txt puts a real prompt.txt file and “Carry out what is required in the file.” in Lovable's Ask Bar. You press Lovable's Send yourself.",
  "The sent Lovable message starts with “Shekh Pro ...”, with Show more for the rest.",
  "2 Shekh Pro credits are charged only after Lovable finishes the work — never before, and nothing if it isn't sent.",
  "Chat was removed from the extension: write your request, press Prompt.txt, then Send in Lovable.",
  "Lovable's AI does the work, so Lovable may also use its own credits.",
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

/** Current extension release shown on the website. Keep in sync with extension/manifest.json. */
export const EXTENSION_VERSION = "2.7.0";

export const RELEASE_NOTES = [
  "The Prompt.txt button (file + send arrow) attaches a real prompt.txt file (UTF-8 plain text) in Lovable's Ask Bar and presses Lovable Send after you confirm.",
  "The Lovable message starts with “SHEKH PRO ....” and “Powered by SHEKH PRO Extension”, then “Carry out what is required in the file.” and a short preview; Lovable shows Show more for the rest.",
  "Each send gets a Job ID and shows real steps: Preparing, Connecting, Detecting Ask Bar, Attaching, Verifying, Sending, Submitted or Failed.",
  "The same message can't be submitted twice. History stores prompt, file name, Job ID, time, attachment, submission and credit status.",
  "Lovable credits are used. The extension can't read Lovable's billing, so credit use is shown as “Credit Usage Unverified”.",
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

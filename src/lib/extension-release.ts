/** Current extension release shown on the website. Keep in sync with extension/manifest.json. */
export const EXTENSION_VERSION = "2.3.0";

export const RELEASE_NOTES = [
  "Credit-safe mode: all prompts go to Shekh Pro AI; the extension never writes to Lovable's Ask Bar or clicks Lovable Send.",
  "Prompt.txt prepares the complete request for Shekh Pro AI. Send returns the answer inside the extension; complete answers use 2 Shekh Pro credits, while failed or cancelled jobs use none.",
  "Primary and Secondary server buttons: if one server is down, Shekh Pro switches to the other automatically.",
  "One-click Copy and Download for every code file in an AI answer.",
  "Bug Fix: Capture errors button collects error messages from the Lovable page for you.",
  "New popup dashboard: license, available and used credits, expiry, connected device and AI status.",
  "AI Prompt Engine: Improve or Generate a master prompt from project type, platform, language and context.",
  "New tasks: Code Assistant and Bug Fix, plus voice input where the browser allows it.",
  "Download any answer as a TXT file.",
  "Device management: see which device uses your key and deactivate it from your profile.",
  "Update notice in the popup when a newer version is published.",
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

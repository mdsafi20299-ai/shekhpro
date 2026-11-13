export const EXTENSION_ZIP_URL = "/downloads/shekh-pro-extension.zip";
export const EXTENSION_ZIP_NAME = "shekh-pro-extension.zip";

/** Downloads the real extension ZIP. Uses fetch + blob so it also works inside the preview frame. */
export async function downloadExtension(): Promise<void> {
  const res = await fetch(EXTENSION_ZIP_URL);
  if (!res.ok) throw new Error(`Download failed (${res.status}). Please try again.`);
  const blob = await res.blob();
  if (blob.size === 0) throw new Error("The download was empty. Please try again.");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = EXTENSION_ZIP_NAME;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

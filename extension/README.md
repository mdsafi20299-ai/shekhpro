# Shekh Pro – AI Assistant for Lovable (Chrome extension, Manifest V3)

Shekh Pro 1.1.0 adds a compact floating assistant to https://lovable.dev. Activate a trial license,
prepare a prompt, then paste and send it yourself in Lovable. Each preparation costs 2 credits;
each initial license has 50 credits (25 preparations). Copying again costs nothing.

## Install (Developer mode)
1. Unzip `shekh-pro-extension.zip`.
2. Open `chrome://extensions` (also works in Edge, Brave, Arc, Opera).
3. Turn on **Developer mode** (top-right).
4. Click **Load unpacked** and pick the unzipped folder (the one containing `manifest.json`).
5. Open https://lovable.dev (reload any Lovable tab that was already open).

## How it works
- `content.js` runs only on lovable.dev. It draws the bubble and panel inside a Shadow DOM so
  Lovable's page is never restyled.
- A 42px bubble opens a 350px panel. Light/dark preferences and history survive browser restarts.
- The extension does not write into or submit Lovable's editor. Manual sending works independently of editor layout changes.
- License redemption and idempotent 2-credit charges are atomic server operations.
- Licenses are bound to the browser installation by a random capability. Keep browser storage: clearing it loses that activation.
- The service must be published before installed extensions can activate licenses.

## Attachments
- Images (PNG, JPG, JPEG, WEBP, GIF) and PDF (max 10 MB each) are previewed locally. Attach them yourself in Lovable; no automatic upload is claimed.
- Text / code files (TXT, MD, JSON, CSS, JS, TS, HTML, CSV, YAML, SVG, …, max 512 KB) are added to
  the message as code blocks, which always works.

## Fallback
Use **Copy prompt** to prepare a new prompt or re-copy the last prepared prompt, then paste (Ctrl/⌘+V) and send in Lovable.

## Permissions
- `storage` – settings and chat history, kept on your computer.
- Host access to Lovable and the Shekh Pro license service only.

## Known limitations
- Credits count prepared prompts, not successful Lovable delivery: the manual workflow cannot independently verify editor acceptance.
- Browser-installation activation is not an account-based license. Losing browser storage requires administrator assistance.
- Quttea is supported only where its installed version supports compatible Manifest V3 extensions.
- Lovable may limit which file types it accepts as attachments.

## Chrome Web Store
The folder is store-ready: Manifest V3, 16/32/48/128 icons, least-privilege permissions and a
privacy statement (see the popup's Privacy section). Zip the folder and upload it in the
Chrome Web Store Developer Dashboard.

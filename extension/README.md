# Shekh Pro – AI Assistant for Lovable (Chrome extension, Manifest V3)

Shekh Pro 2.2.0 adds Primary/Secondary server buttons with automatic switching, and Lovable Build mode now places the prompt in Lovable's ask bar and Send submits it through Lovable (Lovable credits apply, no Shekh Pro charge). 2.1.0 added one-click Copy/Download for each code file in an answer and a Bug Fix "Capture errors" button. 2.0.0 added a popup dashboard (license, credits, expiry, device, AI status), the AI Prompt Engine (Improve/Generate), Code Assistant and Bug Fix tasks, voice input, TXT download and an update notice. Updates install by downloading the new ZIP and reloading it in chrome://extensions.
Activate a license, write a prompt, press Prompt.txt, then Send. A validated complete AI answer
costs 2 credits once; failed/cancelled jobs cost nothing. Internal AI does not use Lovable Ask/Build.
The app owner's AI service has separate usage costs; Shekh Pro wallet credits do not pay Lovable editor credits.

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
- Licenses are bound to the browser installation by a random capability. Keep browser storage: clearing it loses that activation. Account-linked keys share the account wallet across keys/devices.
- The service must be published before installed extensions can activate licenses.

## Attachments
- Images (PNG, JPG, JPEG, WEBP, GIF) and PDF (max 10 MB each) are previewed locally. Attach them yourself in Lovable; no automatic upload is claimed.
- Text / code files (TXT, MD, JSON, CSS, JS, TS, HTML, CSV, YAML, SVG, …, max 512 KB) are added to
  the message as code blocks, which always works.

## Lovable Build and manual apply
- Lovable mode attaches Prompt.txt to Lovable's ask bar when possible (otherwise types the prompt there), tagged "🔵 Shekh Pro ✓".
- Send then clicks Lovable's own Send after a one-time warning. Lovable's credits are used; Shekh Pro credits are not.
- If Lovable's ask bar isn't found, Prompt.txt downloads instead and nothing is sent.
- The extension never intercepts Lovable Send or writes into its editor. Use Lovable's own Send;
  Lovable credits may apply. Shekh Pro does not charge for unverified Lovable work.
- Internal AI results can be inspected and copied; apply manually. No automatic edit or tested build is claimed.
- Recover (↻) reads durable server history; pending jobs are not submitted a second time. Orphaned
  jobs expire after 20 minutes without a charge. Stop cancels the job; partial answers remain inspectable.

## Permissions
- `storage` – settings and chat history, kept on your computer.
- Host access to Lovable and the Shekh Pro license service only.

## Known limitations
- Internal AI charges only after a nonempty output with a normal completed finish; this is not proof that generated code builds or was applied.
- Browser-installation activation is not an account-based license. Losing browser storage requires administrator assistance.
- Quttea is supported only where its installed version supports compatible Manifest V3 extensions.
- Lovable may limit which file types it accepts as attachments.

## Chrome Web Store
The folder is store-ready: Manifest V3, 16/32/48/128 icons, least-privilege permissions and a
privacy statement (see the popup's Privacy section). Zip the folder and upload it in the
Chrome Web Store Developer Dashboard.

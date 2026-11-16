# Shekh Pro – AI Assistant for Lovable (Chrome extension, Manifest V3)

Shekh Pro 2.3.0 sends prompts only to Shekh Pro AI. It never writes to Lovable's Ask Bar or clicks Lovable Send. Prompt.txt prepares the full request; Send runs it through Shekh Pro and shows the answer inside the extension. A validated complete response costs 2 Shekh Pro credits once; failed/cancelled jobs cost nothing. The AI service has separate operating costs; those are not Lovable editor credits. Previous releases added automatic Primary/Secondary failover, per-file copy/download, error capture, a dashboard, prompt generation, code and bug-fix modes, voice input, and device management. Updates install by downloading the ZIP and reloading it in chrome://extensions.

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
- The extension never reads, writes to, or submits Lovable's Ask Bar; its AI requests go directly to Shekh Pro's service.
- License redemption and idempotent 2-credit charges are atomic server operations.
- Licenses are bound to the browser installation by a random capability. Keep browser storage: clearing it loses that activation. Account-linked keys share the account wallet across keys/devices.
- The service must be published before installed extensions can activate licenses.

## Attachments
- Images (PNG, JPG, JPEG, WEBP, GIF) and PDF (max 10 MB each) are previewed locally. Attach them yourself in Lovable; no automatic upload is claimed.
- Text / code files (TXT, MD, JSON, CSS, JS, TS, HTML, CSV, YAML, SVG, …, max 512 KB) are added to
  the message as code blocks, which always works.

## Credit-safe workflow
- Write a request and press Prompt.txt to prepare the complete text, then press Send to run it with Shekh Pro AI.
- The extension does not manipulate Lovable's Ask Bar and does not trigger Lovable Send. Lovable AI is not used by this workflow.
- Inspect and copy/download the answer in the extension, then apply code manually. No automatic project edit or tested build is claimed.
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

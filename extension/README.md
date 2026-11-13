# Shekh Pro – AI Assistant for Lovable (Chrome extension, Manifest V3)

Shekh Pro adds a floating assistant to https://lovable.dev. Type an instruction, attach files,
press Send — Shekh Pro puts the exact text into the Lovable chat of the project you have open and
presses Lovable's own Send button.

## Install (Developer mode)
1. Unzip `shekh-pro-extension.zip`.
2. Open `chrome://extensions` (also works in Edge, Brave, Arc, Opera).
3. Turn on **Developer mode** (top-right).
4. Click **Load unpacked** and pick the unzipped folder (the one containing `manifest.json`).
5. Open https://lovable.dev (reload any Lovable tab that was already open).

## How it works
- `content.js` runs only on lovable.dev. It draws the bubble and panel inside a Shadow DOM so
  Lovable's page is never restyled.
- It finds Lovable's chat box by scoring visible text boxes (placeholder text, being inside a form,
  having a send button next to it) and re-checks with a MutationObserver as Lovable renders.
- Text is entered the way React expects (native value setter + input event, or `insertText` for
  rich editors), then Lovable's send button is clicked.
- Success is shown **only** after Lovable's chat box clears, which means Lovable took the message.
- The project is read from the page address (`/projects/<id>`) on every send; if you switch
  projects mid-send, the send is stopped.
- On the Lovable home page the message goes into the "start a new project" prompt.

## Attachments
- Images (PNG, JPG, JPEG, WEBP, GIF) and PDF (max 10 MB each) are handed to Lovable's own attach
  control. Shekh Pro waits to see the file appear in Lovable's chat box; if it doesn't, nothing is
  sent and you are told so.
- Text / code files (TXT, MD, JSON, CSS, JS, TS, HTML, CSV, YAML, SVG, …, max 512 KB) are added to
  the message as code blocks, which always works.

## Fallback
If Lovable changes its layout and the chat box can't be found, use **Copy & focus**: the message
is copied and Lovable's box is focused so you can paste (Ctrl/⌘+V) and send.

## Permissions
- `storage` – settings and chat history, kept on your computer.
- Host access to `https://lovable.dev/*` only.

## Known limitations
- Lovable has no public API for sending chat messages, so Shekh Pro drives Lovable's page like a
  user would. A Lovable redesign can break detection until the extension is updated (you'll see a
  clear error and can use Copy & focus).
- If Lovable's chat box already contains a draft, Shekh Pro won't overwrite it.
- Lovable may limit which file types it accepts as attachments.

## Chrome Web Store
The folder is store-ready: Manifest V3, 16/32/48/128 icons, least-privilege permissions and a
privacy statement (see the popup's Privacy section). Zip the folder and upload it in the
Chrome Web Store Developer Dashboard.

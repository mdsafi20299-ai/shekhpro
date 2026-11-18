# Shekh Pro 2.10.0 — Prompt.txt for Lovable

Write your request in the Shekh Pro panel on lovable.dev and press Prompt.txt. A real prompt.txt (UTF-8) is attached in Lovable's Ask Bar with the message "Shekh Pro ... / Powered by Shekh Pro Extension / Carry out what is required in the file." and Lovable's Send is pressed once, only while that draft is intact. If sending can't happen automatically, press Lovable Send yourself. There is no chat inside the extension; replies appear in Lovable and in the extension's History when detected.

## Credits
- 2 Shekh Pro credits are charged once per Job ID, only after Lovable was seen working and then finished.
- Not sent, file removed, or completion not detected → 0 Shekh Pro credits.
- Lovable also uses its own credits. Browser extensions cannot read your Lovable credit balance — check it on lovable.dev.

## Build it yourself (no compiler needed)
The extension is plain JavaScript (Manifest V3). There is no build or compile step.
1. Put these files in one folder: manifest.json, background.js, workflow.js, host-bridge.js, content.js, errors-main.js, popup.html, popup.js, popup.css, styles.css, assets/logo.png, icons/icon16.png, icons/icon32.png, icons/icon48.png, icons/icon128.png.
2. Optional ZIP: inside that folder run `zip -r shekh-pro-extension.zip .` (manifest.json must be at the top of the ZIP, not inside a sub-folder).

## Installation
1. Unzip shekh-pro-extension.zip (or use your folder from above).
2. Open chrome://extensions and enable Developer mode.
3. Click Load unpacked and choose the folder containing manifest.json.
4. Reload lovable.dev, open Shekh Pro and activate your key.

The adapter requires exactly one visible composer with one file uploader. It never overwrites an existing draft or file. If the layout is unsupported, use Download TXT and attach Prompt.txt manually. ZIP installs do not update automatically.

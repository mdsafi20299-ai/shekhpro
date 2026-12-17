# Shekh Pro 2.11.2 — Prompt.txt for Lovable

Write your request in Lovable's Ask Bar (it glows blue) and press the blue Prompt.txt button beside Send. All the text becomes a prompt.txt file and the message becomes "Shekhpro". Then press Lovable Send: a box loads 1–100% in 3 seconds and says "Script injected", then Shekh Pro tracks the job. There is no floating bubble on Lovable.

## Credits
- 2 Shekh Pro credits are charged once per Job ID, only after Lovable was seen working and then finished.
- Not sent, file removed, or completion not detected → 0 Shekh Pro credits.
- Lovable also uses its own credits. Browser extensions cannot read your Lovable credit balance — check it on lovable.dev.

## Build it yourself (no compiler needed)
The extension is plain JavaScript (Manifest V3). There is no build or compile step.
1. Put these files in one folder: manifest.json, background.js, workflow.js, host-bridge.js, content.js, inline.js, errors-main.js, popup.html, popup.js, popup.css, styles.css, assets/logo.png, icons/icon16.png, icons/icon32.png, icons/icon48.png, icons/icon128.png.
2. Optional ZIP: inside that folder run `zip -r shekh-pro-extension.zip .` (manifest.json must be at the top of the ZIP, not inside a sub-folder).

## Installation
1. Unzip shekh-pro-extension.zip (or use your folder from above).
2. Open chrome://extensions and enable Developer mode.
3. Click Load unpacked and choose the folder containing manifest.json.
4. Reload lovable.dev, open Shekh Pro and activate your key.

The adapter finds Lovable's visible Ask Bar across common form and non-form layouts, including recognizable icon-only Send buttons, and never overwrites an existing draft or file. If the editor is generating, the blue glow remains and Prompt.txt stays disabled beside the labeled Stop control until Send returns. If the layout is unsupported, attach Prompt.txt manually. ZIP installs do not update automatically: download, unpack, reload the extension and reload the Lovable tab.

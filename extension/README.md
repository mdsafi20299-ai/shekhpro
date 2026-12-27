# Shekh Pro 2.11.7 — Prompt.txt for Lovable

Write your request in Lovable's Ask Bar (it glows blue) and press the blue Prompt.txt button beside Send. The extension attaches the request as prompt.txt, sends the screenshot-style italic "Shekh Pro ..." branded line with the file instruction, and presses Lovable Send once after checking the draft. If Lovable shows Chat mode, it selects Build and verifies the visible mode control before sending. If the selector is missing, ambiguous, or the Build option cannot be verified, automatic sending stops; choose Build manually and retry. It never silently assumes that Chat mode is Build mode. The 3-second status box says "Sent to Lovable"; the extension tracks completion after that. There is no floating bubble on Lovable. Lovable controls the final message color; the extension requests italic Markdown formatting.

## Credits
- 2 Shekh Pro credits are charged once only after the extension sees Lovable start, return idle, and show a new assistant reply.
- If it is not sent or completion is not detected, no Shekh Pro credits are charged.
- Lovable still controls its own editor credits. This extension cannot make Lovable usage zero, bypass a balance check, or read the Lovable balance.
- New Prompt History summaries use the project's AI Gateway; this may use workspace AI credits. The summary includes the prompt and any reply the extension could read.

## Build it yourself (no compiler needed)
The extension is plain JavaScript (Manifest V3). There is no build or compile step.
1. Put these files in one folder: manifest.json, background.js, workflow.js, host-bridge.js, content.js, inline.js, errors-main.js, popup.html, popup.js, popup.css, styles.css, assets/logo.png, icons/icon16.png, icons/icon32.png, icons/icon48.png, icons/icon128.png.
2. Optional ZIP: inside that folder run `zip -r shekh-pro-extension.zip .` (manifest.json must be at the top of the ZIP, not inside a sub-folder).

## Installation
1. Unzip shekh-pro-extension.zip (or use your folder from above).
2. Open chrome://extensions and enable Developer mode.
3. Click Load unpacked and choose the folder containing manifest.json.
4. Reload lovable.dev. Write a draft and tap Prompt.txt. If your key is inactive, enter it in the on-screen Your Licence Key box and press Active. Activation preserves the draft and does not send it; tap Prompt.txt again to send. You can also activate from the toolbar popup. Version 2.11.5 fixes the old server address that caused activation to show 404 / Project not found.

The adapter finds Lovable's visible Ask Bar across common form and non-form layouts, including recognizable icon-only Send buttons, and never overwrites an existing draft or file. If the editor is generating, the blue glow remains and Prompt.txt stays disabled beside the labeled Stop control until Send returns. If the layout is unsupported, attach Prompt.txt manually. ZIP installs do not update automatically: download, unpack, reload the extension and reload the Lovable tab.

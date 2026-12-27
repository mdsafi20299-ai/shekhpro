# Shekh Pro 2.12.0 — Prompt.txt for Lovable

Choose the real Lovable editor mode before sending: **Build**, **Plan**, or **Chat**. The extension remembers this choice and verifies the visible Lovable mode before attaching Prompt.txt and sending once. Code, Bug Fix, and Prompt are task presets; they do not secretly change the Lovable editor mode. If the selected mode cannot be verified, automatic sending stops.

**Billing boundary:** Lovable's own Build credits are controlled by Lovable. Shekh Pro cannot read or bypass Lovable's balance. If Build is unavailable because the workspace has no Build credits, select Chat or Plan to receive a response/plan only; this does not execute a project build or apply code changes. To perform a real Build, use available Lovable credits or a separately authorized provider/workflow that supports project writes.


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

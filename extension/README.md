# Shekh Pro 2.4.0 — Prompt.txt for Lovable

Prompt.txt sends your request only to Shekh Pro's own AI after you confirm; the answer appears in the panel with Copy and Stop. The extension never types into Lovable's Ask Bar or clicks Lovable Send, so Lovable credits are not used. 2 Shekh Pro credits are charged once, only after a complete answer; failed or cancelled requests cost nothing. Copy the answer into Lovable yourself if you want — Lovable's normal rules apply then.

## Installation
1. Download and unzip shekh-pro-extension.zip.
2. Open chrome://extensions.
3. Enable Developer mode.
4. Click Load unpacked and choose the folder containing manifest.json.
5. Reload lovable.dev, open Shekh Pro and activate your key.

## Sending
1. Write your request and add optional text files.
2. Press Prompt.txt. The complete text is stored in a local plain-text file.
3. Press Send and confirm the Lovable credit warning.
4. Check the answer and project changes in Lovable. The extension only reports requesting Send, not AI completion.

The adapter requires exactly one visible composer with one file uploader and one Send button. It will not overwrite an existing draft or file, send before a visible Prompt.txt attachment is ready, or retry automatically after an upload failure. If the layout or file acceptance is unsupported, use Download TXT and attach Prompt.txt manually. Browser-generated file events may not work with every Lovable editor version.

Text files are included inside Prompt.txt. Image/PDF previews must be removed before preparation; attach them manually in Lovable if needed. Themes, voice input where supported, error capture, local history, device activation and service failover remain available. Server selection affects licensing only, not which AI processes a Lovable request.

## Updates and privacy
ZIP installs do not update automatically: download, unzip and reload the extension in chrome://extensions. Settings and history use chrome.storage.local. Requests are sent to Lovable; keys/device activation use Shekh Pro's service. No AI endpoint is called from the extension submission flow. Existing backend AI features on the website are unchanged.

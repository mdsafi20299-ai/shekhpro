# LAST ZONE PRO 9.9.7 MOBILE — Safe Integration Audit

## Scope
Source archive: `LAST_ZONE_PRO_v9.9.7_MOBILE.zip` (13 entries).
Target: Shekh Pro browser extension, currently version 2.11.7.
Working branch: `feature/last-zone-997-integration`.

## Findings from the supplied archive
- Manifest V3 extension.
- Requests `storage`, `cookies`, and `tabs` permissions.
- Uses broad Lovable host matches (`*://lovable.dev/*`, `*://*.lovable.dev/*`).
- Declares a Supabase host and a plain-HTTP backend at `http://16.171.141.198:3000/*`.
- `background.js`, `content.js`, `inject.js`, `popup.js`, `prompt_bridge.js`, and `prompt_file.js` are obfuscated.
- `popup.html` is readable, but its controller is obfuscated.

## Existing Shekh Pro capabilities to preserve
The current `extension/manifest.json` uses Manifest V3, requests only `storage`, and scopes host permissions to HTTPS origins.
The existing `extension/workflow.js` already provides Prompt.txt validation, duplicate-send protection, prompt-file creation, prompt engineering helpers, code-block extraction, server failover rules, and completion-based credit charging.

## Integration decision
Do not copy the obfuscated executable files into Shekh Pro as-is. Their runtime behavior cannot be reliably reviewed, and their permissions/network destinations exceed the current Shekh Pro trust boundary.

Specifically, do not add:
- the `cookies` permission without a demonstrated, user-facing requirement;
- the `tabs` permission without a demonstrated, user-facing requirement;
- the plain-HTTP backend host;
- wildcard subdomain access;
- opaque page-world scripts that replace or intercept page APIs.

## Safe migration path
1. Reimplement only verified user-facing features from readable specifications or a behavior checklist.
2. Keep the existing Shekh Pro manifest permissions and HTTPS-only host allowlist unless a reviewed feature requires a narrowly scoped addition.
3. Use the existing Prompt.txt workflow as the single submission path; avoid installing a second competing submit interceptor.
4. Keep credentials out of extension source and browser storage where possible; use the existing authenticated backend flow.
5. Add automated tests for prompt preparation, duplicate prevention, completion detection, and credit charging before enabling migrated behavior.

## Current status
- A dedicated integration branch was created successfully.
- This audit document is the first safe, reviewable change.
- No LAST ZONE obfuscated JavaScript was executed or copied into the extension.
- No existing Shekh Pro source file was overwritten.
- Feature parity is not yet claimed. The next implementation step requires a readable feature specification or a safe black-box behavior checklist for the LAST ZONE features that should be recreated.

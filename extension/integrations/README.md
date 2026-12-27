# LAST ZONE PRO 9.9.7 → Shekh Pro migration

This directory records the compatibility review and safe migration work for the supplied LAST ZONE PRO 9.9.7 MOBILE archive.

## Feature compatibility

| LAST ZONE visible capability | Shekh Pro status | Migration decision |
| --- | --- | --- |
| License key activation | Already present | Preserve existing Shekh Pro license API and activation UI. |
| Primary / Secondary server selector | Already present | Preserve existing HTTPS-only server selector and automatic failover. |
| Lovable Ask Bar integration | Already present | Keep the existing scoped host bridge and Prompt.txt workflow. |
| Prompt file attachment | Already present | Keep the existing validated Prompt.txt attachment path. |
| Lovable prompt submission | Already present | Keep the existing single-submit path; do not add a competing page-world interceptor. |
| Floating assistant and popup | Already present | Preserve Shekh Pro UI and settings. |
| Additional behavior hidden in obfuscated scripts | Not verified | Do not port until a readable behavior specification and security review are available. |

## Safety boundaries

The supplied archive requests cookie and tab permissions, wildcard HTTP/HTTPS Lovable hosts, a Supabase host, and a plain-HTTP server. Its executable JavaScript is obfuscated. Those items are not copied into Shekh Pro.

Shekh Pro remains on Manifest V3 with its narrower existing permissions and HTTPS host allowlist. Prompt text is treated as data, not executable code. Existing license, credit, and completion-verification behavior remains authoritative.

## Verification

Run the extension workflow tests with:

```sh
npm test
```

The tests cover exact Prompt.txt draft matching, duplicate-send prevention, completion-only credit charging, HTTPS backend configuration, server failover ordering, version comparison, safe filename generation, code-block extraction, and error-report normalization.

## Remaining work

A feature is not considered migrated merely because it exists in an obfuscated archive. For each additional LAST ZONE behavior, obtain either readable source or a written behavior checklist, then implement and test it in Shekh Pro's existing architecture.

# Shekh Pro storefront refresh

## Goal
Create an original Shekh Pro experience inspired by the public site's broad extension-store flow, without copying its identity, protected assets, or unsupported billing claims.

## Work
- Improve the existing home page so visitors can reach the current extension download, supported-device instructions, BDT plans, account purchases, and help content.
- Reuse existing Shekh Pro routes, account/payment flows, and plan data; keep existing payment and credit rules unchanged.
- Keep Lovable billing disclosures accurate: never invent Lovable credit use or balance, hide its credit display, or claim Shekh Pro can replace its billing.
- Repackage the current extension source into the downloadable ZIP and inspect the archive. Keep the release version unchanged if the extension files do not change.
- Leave `src/lib/utils.ts` unchanged: its current `cn` function already returns `string`; the reported line 8 is absent and the focused utility test passes.

## Technical notes
- Implement through the existing TanStack Start home route and shared design system.
- Preserve the Shekh Pro brand, BDT-only prices, truthful device support, and existing licensing/payment security.
- Verify the home page and download flow, run focused regression tests, inspect the ZIP contents, and check the preview's latest build diagnostics.
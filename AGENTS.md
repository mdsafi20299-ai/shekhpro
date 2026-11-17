# AGENTS.md

- Chrome extension source lives in `extension/`; after any change re-zip it into `public/downloads/shekh-pro-extension.zip` — the website's download button serves that file.
- The extension's floating UI renders inside a Shadow DOM and is styled only by `extension/styles.css` — keeps Lovable's page styles and ours isolated.
- The extension panel's Prompt.txt button attaches Prompt.txt in Lovable's Ask Bar via `extension/host-bridge.js` but never presses Send; it watches for the user's Send and Lovable's Stop control, then charges via the idempotent license `prepare` action once per job — the user chose post-completion Shekh Pro charging; browser-detected completion can only under-charge, never grant credit.
- Extension API calls go through `apiFetch` in `extension/background.js`, trying the user's chosen server then the other (hosts and failover rule in `extension/workflow.js`) — both hosts serve the same backend, so retries reuse the same job ID and can't double-charge.
- License keys work only while they can pay for one prompt (enforced in `shekh_activate`/`shekh_prepare`); random keys come from `src/lib/license-key.ts` — browser values never decide credit.
- Plan prices live in `src/lib/plans.ts` with tests in `src/test/plans.test.ts` — one source of truth for the Plan page.
- Shared header and bottom nav are in `src/components/site/AppShell.tsx`, wrapped around `<Outlet />` in `__root.tsx`.
- AI calls use server-only `src/lib/ai/*.server.ts` helpers behind server functions or capability-authenticated public extension routes — keeps the AI key off the browser.
- Extension licenses use hashed browser-installation capabilities; atomic job functions reserve availability without debit and charge once only after server-validated complete AI output — browser values cannot grant credits or report success.
- Administration uses authenticated server functions with database role checks; initial admins are assigned explicitly, never from signup metadata — prevents privilege escalation.
- Account credits, trials and daily rewards are granted only inside security-definer database functions (`shekh_account_sync`, `shekh_start_trial`, `shekh_claim_license`) that read the verified email from auth records — the browser never decides eligibility.
- Manual bKash/Nagad recharges are `payment_requests` rows users create pending; only `shekh_review_payment` (admin) approves/rejects and only `shekh_admin_grant_credit` adjusts balances — wallet writes never come from the browser.
- A license claimed to an account (`owner_user_id` set) makes `shekh_prepare` deduct from the account wallet instead of license credits — extension and website share one balance.
- Session state comes from the single `onAuthStateChange` listener in `__root.tsx`, exposed via `src/lib/auth-context.tsx`; signed-in pages live under `src/routes/_authenticated/`, which redirects to `/auth?redirect=…` — keeps one source of truth and lets login resume the original action.
- Extension release version and notes for the website live in `src/lib/extension-release.ts` (tested against `extension/manifest.json`); the popup's update notice reads the latest published `extension_versions` row — ZIP installs never claim automatic updates.
- One device per key: device labels are written only by the key's own device via the license route; `shekh_release_device` (owner or admin) frees a key for another device.
- Personal keys have no expiry or count cap, share their owner's wallet, and never mint credits; the login gift is an atomic once-per-account ledger grant to prevent repeated-login farming.
- The purchase dashboard uses existing manual credit-pack payments; server-side catalog resolution fixes amounts, and purchased-key delivery verifies an approved owner payment before using the shared-wallet key RPC.

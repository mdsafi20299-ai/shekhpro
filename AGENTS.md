# AGENTS.md

- Chrome extension source lives in `extension/`; after any change re-zip it into `public/downloads/shekh-pro-extension.zip` — the website's download button serves that file.
- The extension's floating UI renders inside a Shadow DOM and is styled only by `extension/styles.css` — keeps Lovable's page styles and ours isolated.
- The extension turns a prompt into a `Prompt.txt` file in Lovable's own composer (leaving a tagged "Prompt" label) — on Lovable's own Send the first press converts and charges, the second sends; it reports "sent" only when the box clears, else falls back to text/clipboard — the user asked for this two-step file flow.
- License keys work only while they can pay for one prompt (enforced in `shekh_activate`/`shekh_prepare`); random keys come from `src/lib/license-key.ts` — browser values never decide credit.
- Plan prices live in `src/lib/plans.ts` with tests in `src/test/plans.test.ts` — one source of truth for the Plan page.
- Shared header and bottom nav are in `src/components/site/AppShell.tsx`, wrapped around `<Outlet />` in `__root.tsx`.
- AI calls go through server-only `src/lib/ai/*.server.ts` helpers called from `*.functions.ts` server functions — keeps the AI key off the browser.
- Extension licenses use random browser-installation capabilities hashed at rest; atomic database functions own redemption and idempotent preparation charges — browser values cannot grant credits.
- Administration uses authenticated server functions with database role checks; initial admins are assigned explicitly, never from signup metadata — prevents privilege escalation.
- Account credits, trials and daily rewards are granted only inside security-definer database functions (`shekh_account_sync`, `shekh_start_trial`, `shekh_claim_license`) that read the verified email from auth records — the browser never decides eligibility.
- Manual bKash/Nagad recharges are `payment_requests` rows users create pending; only `shekh_review_payment` (admin) approves/rejects and only `shekh_admin_grant_credit` adjusts balances — wallet writes never come from the browser.
- A license claimed to an account (`owner_user_id` set) makes `shekh_prepare` deduct from the account wallet instead of license credits — extension and website share one balance.
- Session state comes from the single `onAuthStateChange` listener in `__root.tsx`, exposed via `src/lib/auth-context.tsx`; signed-in pages live under `src/routes/_authenticated/`, which redirects to `/auth?redirect=…` — keeps one source of truth and lets login resume the original action.

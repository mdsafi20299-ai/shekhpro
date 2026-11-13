# AGENTS.md

- Chrome extension source lives in `extension/`; after any change re-zip it into `public/downloads/shekh-pro-extension.zip` — the website's download button serves that file.
- The extension's floating UI renders inside a Shadow DOM and is styled only by `extension/styles.css` — keeps Lovable's page styles and ours isolated.
- The extension prepares prompts for manual sending and never reports Lovable delivery — copying cannot prove editor acceptance.
- Plan prices live in `src/lib/plans.ts` with tests in `src/test/plans.test.ts` — one source of truth for the Plan page.
- Shared header and bottom nav are in `src/components/site/AppShell.tsx`, wrapped around `<Outlet />` in `__root.tsx`.
- AI calls go through server-only `src/lib/ai/*.server.ts` helpers called from `*.functions.ts` server functions — keeps the AI key off the browser.
- Extension licenses use random browser-installation capabilities hashed at rest; atomic database functions own redemption and idempotent preparation charges — browser values cannot grant credits.
- Administration uses authenticated server functions with database role checks; initial admins are assigned explicitly, never from signup metadata — prevents privilege escalation.

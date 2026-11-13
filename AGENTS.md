# AGENTS.md

- Chrome extension source lives in `extension/`; after any change re-zip it into `public/downloads/shekh-pro-extension.zip` — the website's download button serves that file.
- The extension's floating UI renders inside a Shadow DOM and is styled only by `extension/styles.css` — keeps Lovable's page styles and ours isolated.
- The extension reports "delivered" only after Lovable's chat box clears — never claim success on a click alone.
- Plan prices live in `src/lib/plans.ts` with tests in `src/test/plans.test.ts` — one source of truth for the Plan page.
- Shared header and bottom nav are in `src/components/site/AppShell.tsx`, wrapped around `<Outlet />` in `__root.tsx`.
- AI calls go through server-only `src/lib/ai/*.server.ts` helpers called from `*.functions.ts` server functions — keeps the AI key off the browser.

# Shekh Pro work
## prompt-20 reliability upgrade
- [ ] Verify reported mobile-hook error against current tests and diagnostics.
- [ ] Add internal AI jobs with server-owned pending reservations, validated completion charges, cancellation and recovery.
- [ ] Separate Internal AI / Lovable workflows; require real Prompt.txt preparation and prevent unverified Lovable charging.
- [ ] Package next extension version and test success, failure, cancellation, duplicates, recovery and insufficient funds.
- [ ] Live Lovable editor apply verification (blocked without a supported editor integration).

- [x] Verify utility: no reported assignment present; string return contract and regression test added.
- [x] Add compact manual-send assistant with activation and persisted themes.
- [x] Store ten 50-credit licenses; live tests verify 2-credit preparation, one-time redemption and idempotency.
- [x] Add authorized admin license creation/status, installation usage, transactions and version display; signed-in test passed.
- [x] Package version 1.1.0 and test actual ZIP download, logo, mobile bubble and activation-first panel.
- [x] Phase 1 of prompt-9: header Login/avatar, email+Google+Lovable login, sign-up, reset password, login-required download/trial/profile with return to the original page.
- [x] Account wallet, 10-day trial, special verified account unlimited trial + 100 credits per Dhaka day, license keys on profile (masked, reveal, copy).
- [x] Extension sync: licenses claimed to an account spend the account wallet (shekh_prepare deducts 2 from account balance when owner_user_id is set).
- [x] Buy-credits flow: bKash/Nagad recharge form on profile, payment history tracker, WhatsApp proof button, admin one-click approve/reject.
- [x] Admin: registered-accounts list with search, direct credit grant/deduct with note, pending-payments review.
- [x] Auto-assign admin role to mdsafi20277@gmail.com on signup (shekh_grant_initial_admin trigger).
- [ ] Extension shows account balance after sync (extension UI label update) and install/last-connected status on profile.
- [ ] Remaining profile sections: notifications, login history/sessions, language (Bangla), connected services, usage analytics, project history.
- [ ] AI project workspace (old/new projects, file explorer, editor, preview, versions) — large separate phase.
- [ ] Admin: manage users, trials, wallets, rewards, purchases, audit logs.
- [ ] Make installed-extension licensing reachable: owner must publish; production endpoint currently returns 404.
- [ ] Assign permanent administrator: owner must identify their signed-in account; no auto-admin registration.

## prompt-10
- [x] Small draggable bubble, license key + Active, reference ask bar
- [ ] Assign admin mdsafi20277@gmail.com (waits for that account to sign up)
- [ ] Admin dashboard expansion (create/activate/deactivate/revoke, usage across accounts)
- [ ] Extension uses profile credits
- [ ] Buy credits page: bKash/Nagad manual + WhatsApp 01867143323
- [ ] Compact mobile layouts

## prompt-18
- [x] Lovable Ask Bar: 1st Send → Prompt.txt + "Prompt" label (2 credits, saved to account history), 2nd Send sends as Shekh Pro
- [x] Extension Ask Bar sends as Prompt.txt
- [x] Admin Create Key: random keys with chosen credits; 0-credit keys refused
- [ ] Live check on lovable.dev (needs the user to load v1.4.0 and publish)

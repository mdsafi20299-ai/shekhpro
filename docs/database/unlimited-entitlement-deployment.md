# Shekh Pro database migration: unlimited entitlements and device binding

## What this migration changes

Apply `supabase/migrations/20261227000000_unlimited_accounts_and_device_binding.sql` only to the existing Shekh Pro database after confirming that its base schema is already present.

- The three verified accounts `mdsafi20299@gmail.com`, `mdsafi20277@gmail.com`, and `agentbuild23@gmail.com` receive the non-expiring Shekh Pro unlimited entitlement.
- Unverified accounts do not receive the entitlement.
- Lovable Build usage and any upstream AI/provider billing remain subject to the provider's own account limits. This migration only changes Shekh Pro's own credit accounting.
- The extension's Lovable-completion charge and Shekh Pro Internal AI job charge are zero for those verified unlimited accounts. Normal users retain the existing two-credit behavior.
- A license key becomes permanently bound to the first device that activates it. Re-activation on that same device is idempotent; another device is rejected, even after the active session is released.
- Existing active licenses are backfilled to their current device hash before the new rule takes effect.

## Deployment is intentionally manual

GitHub Actions can test the repository and validate the migration source, but it cannot safely apply database changes without an authorized database deployment connection. No database credentials are stored in this repository or workflow.

1. Open the correct Supabase project and use its SQL Editor.
2. Confirm the existing database has the Shekh Pro base tables and RPCs named in the migration's preflight block.
3. Review the migration file in full and run it once in the intended project.
4. Confirm the SQL Editor reports success. If the preflight check fails, stop; do not remove the check or run fragments manually.
5. Test with the three verified allowlisted accounts, one ordinary verified account, one unverified account, and two different device identities.
6. Confirm the existing key can be reactivated on its original device after release, but cannot be activated on another device.

Do not paste service-role keys, database passwords, or access tokens into chat or commit them to GitHub.

## Rollback note

This is a forward migration. Do not drop `bound_device_hash` to roll it back: doing so would remove the permanent device restriction. If a legitimate device is lost, use a separately reviewed owner-support recovery procedure rather than weakening the binding rule globally.

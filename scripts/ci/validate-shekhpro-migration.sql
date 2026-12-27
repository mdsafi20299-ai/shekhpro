-- Disposable PostgreSQL fixture for CI. This is not production data.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $roles$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role; END IF;
END
$roles$;

CREATE SCHEMA auth;
CREATE TABLE auth.users (
  id uuid PRIMARY KEY,
  email text,
  email_confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE FUNCTION auth.uid() RETURNS uuid
LANGUAGE sql STABLE
AS $$
  SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role text NOT NULL
);
CREATE TABLE public.licenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash text UNIQUE NOT NULL,
  code_label text NOT NULL,
  credits integer NOT NULL DEFAULT 50,
  initial_credits integer NOT NULL DEFAULT 50,
  status text NOT NULL DEFAULT 'unused',
  device_hash text UNIQUE,
  activated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  owner_user_id uuid,
  claimed_at timestamptz,
  device_name text,
  device_browser text,
  device_platform text,
  last_active_at timestamptz
);
CREATE TABLE public.account_trials (
  user_id uuid PRIMARY KEY,
  kind text NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.account_wallets (
  user_id uuid PRIMARY KEY,
  balance integer NOT NULL DEFAULT 0,
  total_received integer NOT NULL DEFAULT 0,
  total_used integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  streak integer,
  last_claim_day date
);
CREATE TABLE public.account_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount integer NOT NULL,
  balance integer NOT NULL,
  kind text NOT NULL,
  reward_day date,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX account_transactions_daily_once
  ON public.account_transactions(user_id,reward_day)
  WHERE kind='daily_reward';
CREATE TABLE public.credit_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  license_id uuid NOT NULL,
  request_id uuid NOT NULL,
  amount integer NOT NULL,
  balance integer NOT NULL,
  kind text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(license_id,request_id)
);
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY,
  full_name text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  referral_code text,
  referred_by uuid
);
CREATE TABLE public.extension_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version text NOT NULL,
  download_path text NOT NULL DEFAULT '',
  published boolean NOT NULL DEFAULT false,
  release_notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.prompt_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  text text NOT NULL,
  source text NOT NULL
);
CREATE TABLE public.extension_ai_jobs (
  id uuid PRIMARY KEY,
  license_id uuid NOT NULL,
  user_id uuid,
  prompt text NOT NULL,
  task text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  response text,
  error text,
  charged integer NOT NULL DEFAULT 0,
  transaction_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  expires_at timestamptz NOT NULL DEFAULT (now()+interval '20 minutes')
);

-- Stub signatures satisfy the migration preflight; the migration replaces them.
CREATE FUNCTION public.shekh_account_sync() RETURNS jsonb LANGUAGE sql AS $$ SELECT '{}'::jsonb $$;
CREATE FUNCTION public.shekh_prepare(text,uuid) RETURNS jsonb LANGUAGE sql AS $$ SELECT '{}'::jsonb $$;
CREATE FUNCTION public.shekh_activate(text,text) RETURNS jsonb LANGUAGE sql AS $$ SELECT '{}'::jsonb $$;
CREATE FUNCTION public.shekh_ai_begin(text,uuid,text,text) RETURNS jsonb LANGUAGE sql AS $$ SELECT '{}'::jsonb $$;
CREATE FUNCTION public.shekh_ai_finish(text,uuid,text,text,text) RETURNS jsonb LANGUAGE sql AS $$ SELECT '{}'::jsonb $$;
CREATE FUNCTION public.shekh_release_device(uuid) RETURNS jsonb LANGUAGE sql AS $$ SELECT '{}'::jsonb $$;

-- Simulate an already-active legacy key that must be pinned to its current device.
INSERT INTO public.licenses(code_hash,code_label,status,device_hash)
VALUES(repeat('1',64),'legacy-key','active',repeat('c',64));

\i supabase/migrations/20261227000000_unlimited_accounts_and_device_binding.sql

DO $assertions$
DECLARE
  unlimited_user uuid := '10000000-0000-0000-0000-000000000001';
  ordinary_user uuid := '10000000-0000-0000-0000-000000000002';
  unverified_user uuid := '10000000-0000-0000-0000-000000000003';
  unlimited_license uuid;
  ordinary_license uuid;
  req uuid := '20000000-0000-0000-0000-000000000001';
  job uuid := '30000000-0000-0000-0000-000000000001';
  result jsonb;
  balance_before integer;
  bound text;
BEGIN
  INSERT INTO auth.users(id,email,email_confirmed_at) VALUES
    (unlimited_user,'agentbuild23@gmail.com',now()),
    (ordinary_user,'ordinary@example.com',now()),
    (unverified_user,'mdsafi20299@gmail.com',NULL);

  IF NOT public.shekh_user_has_unlimited_access(unlimited_user) THEN
    RAISE EXCEPTION 'Verified allowlisted user did not receive unlimited entitlement';
  END IF;
  IF public.shekh_user_has_unlimited_access(ordinary_user) THEN
    RAISE EXCEPTION 'Ordinary user incorrectly received unlimited entitlement';
  END IF;
  IF public.shekh_user_has_unlimited_access(unverified_user) THEN
    RAISE EXCEPTION 'Unverified allowlisted email incorrectly received unlimited entitlement';
  END IF;

  PERFORM set_config('request.jwt.claim.sub', unlimited_user::text, true);
  result := public.shekh_account_sync();
  IF result->>'special' <> 'true' THEN RAISE EXCEPTION 'Account sync did not mark allowlisted account special'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.account_trials WHERE user_id=unlimited_user AND kind='unlimited' AND expires_at IS NULL) THEN
    RAISE EXCEPTION 'Unlimited account trial is not non-expiring';
  END IF;

  SELECT id INTO unlimited_license FROM public.licenses
    WHERE code_hash=repeat('a',64);
  IF unlimited_license IS NULL THEN
    INSERT INTO public.licenses(code_hash,code_label,credits,initial_credits,owner_user_id,claimed_at)
    VALUES(repeat('a',64),'unlimited-key',0,0,unlimited_user,now())
    RETURNING id INTO unlimited_license;
  END IF;

  result := public.shekh_activate(repeat('a',64),repeat('a',64));
  IF result->>'unlimited' <> 'true' THEN RAISE EXCEPTION 'Unlimited user could not activate a zero-credit key'; END IF;
  result := public.shekh_activate(repeat('a',64),repeat('a',64));
  IF result->>'already' <> 'true' THEN RAISE EXCEPTION 'Same-device activation was not idempotent'; END IF;

  PERFORM public.shekh_release_device(unlimited_license);
  result := public.shekh_activate(repeat('a',64),repeat('a',64));
  IF result->>'already' <> 'false' THEN RAISE EXCEPTION 'Same device could not reactivate after release'; END IF;
  PERFORM public.shekh_release_device(unlimited_license);

  BEGIN
    PERFORM public.shekh_activate(repeat('a',64),repeat('b',64));
    RAISE EXCEPTION 'Different device was unexpectedly allowed';
  EXCEPTION WHEN OTHERS THEN
    IF position('permanently bound to another device' in SQLERRM)=0 THEN RAISE; END IF;
  END;

  result := public.shekh_activate(repeat('a',64),repeat('a',64));
  SELECT balance INTO balance_before FROM public.account_wallets WHERE user_id=unlimited_user;
  result := public.shekh_prepare(repeat('a',64),req);
  IF result->>'unlimited' <> 'true' THEN RAISE EXCEPTION 'Unlimited prompt response omitted entitlement'; END IF;
  IF (SELECT balance FROM public.account_wallets WHERE user_id=unlimited_user) <> balance_before THEN
    RAISE EXCEPTION 'Unlimited prompt incorrectly decremented account wallet';
  END IF;
  IF (SELECT amount FROM public.credit_transactions WHERE license_id=unlimited_license AND request_id=req) <> 0 THEN
    RAISE EXCEPTION 'Unlimited prompt was not recorded as a zero-charge idempotency entry';
  END IF;
  result := public.shekh_prepare(repeat('a',64),req);
  IF result->>'duplicate' <> 'true' THEN RAISE EXCEPTION 'Duplicate prompt request was not idempotent'; END IF;

  result := public.shekh_ai_begin(repeat('a',64),job,'Build a small test page','build');
  IF result->>'run' <> 'true' THEN RAISE EXCEPTION 'Unlimited internal AI job did not start'; END IF;
  result := public.shekh_ai_finish(repeat('a',64),job,'completed','Completed test result',NULL);
  IF (result->>'charged')::integer <> 0 THEN RAISE EXCEPTION 'Unlimited internal AI job was charged'; END IF;
  IF (SELECT balance FROM public.account_wallets WHERE user_id=unlimited_user) <> balance_before THEN
    RAISE EXCEPTION 'Unlimited internal AI job decremented account wallet';
  END IF;

  PERFORM set_config('request.jwt.claim.sub', ordinary_user::text, true);
  PERFORM public.shekh_account_sync();
  UPDATE public.account_wallets SET balance=10,total_received=10,total_used=0 WHERE user_id=ordinary_user;
  INSERT INTO public.licenses(code_hash,code_label,credits,initial_credits,owner_user_id,claimed_at)
  VALUES(repeat('d',64),'ordinary-key',0,0,ordinary_user,now())
  RETURNING id INTO ordinary_license;
  result := public.shekh_activate(repeat('d',64),repeat('d',64));
  result := public.shekh_prepare(repeat('d',64),'40000000-0000-0000-0000-000000000001');
  IF (SELECT balance FROM public.account_wallets WHERE user_id=ordinary_user) <> 8 THEN
    RAISE EXCEPTION 'Ordinary account did not retain the standard two-credit prompt charge';
  END IF;
  result := public.shekh_ai_begin(repeat('d',64),'50000000-0000-0000-0000-000000000001','Build another test page','build');
  result := public.shekh_ai_finish(repeat('d',64),'50000000-0000-0000-0000-000000000001','completed','Completed ordinary result',NULL);
  IF (SELECT balance FROM public.account_wallets WHERE user_id=ordinary_user) <> 6 THEN
    RAISE EXCEPTION 'Ordinary internal AI job did not retain its two-credit charge';
  END IF;

  SELECT bound_device_hash INTO bound FROM public.licenses WHERE code_hash=repeat('1',64);
  IF bound <> repeat('c',64) THEN RAISE EXCEPTION 'Existing active license was not backfilled to its original device'; END IF;
END
$assertions$;

SELECT 'Shekh Pro migration integration checks passed' AS result;

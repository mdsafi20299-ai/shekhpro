-- Shekh Pro: verified unlimited accounts and permanent per-key device binding.
-- Forward-only migration. Apply only after confirming the existing Shekh Pro
-- schema (licenses, account_wallets, account_trials, credit_transactions,
-- account_transactions, extension_ai_jobs, user_roles) is already deployed.

DO $preflight$
BEGIN
  IF to_regclass('public.licenses') IS NULL
     OR to_regclass('public.account_wallets') IS NULL
     OR to_regclass('public.account_trials') IS NULL
     OR to_regclass('public.credit_transactions') IS NULL
     OR to_regclass('public.account_transactions') IS NULL
     OR to_regclass('public.extension_ai_jobs') IS NULL
     OR to_regclass('public.user_roles') IS NULL THEN
    RAISE EXCEPTION 'Shekh Pro base schema is missing. Apply/verify the existing account and extension migrations before this migration.';
  END IF;
  IF to_regprocedure('public.shekh_account_sync()') IS NULL
     OR to_regprocedure('public.shekh_prepare(text,uuid)') IS NULL
     OR to_regprocedure('public.shekh_activate(text,text)') IS NULL
     OR to_regprocedure('public.shekh_ai_begin(text,uuid,text,text)') IS NULL
     OR to_regprocedure('public.shekh_ai_finish(text,uuid,text,text,text)') IS NULL
     OR to_regprocedure('public.shekh_release_device(uuid)') IS NULL THEN
    RAISE EXCEPTION 'Shekh Pro base RPC functions are missing. Do not apply this migration to an incomplete database.';
  END IF;
END
$preflight$;

ALTER TABLE public.licenses
  ADD COLUMN IF NOT EXISTS bound_device_hash text;

-- Existing active keys become bound to the device that currently holds them.
UPDATE public.licenses
SET bound_device_hash = device_hash
WHERE bound_device_hash IS NULL AND device_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS licenses_bound_device_idx
  ON public.licenses(bound_device_hash)
  WHERE bound_device_hash IS NOT NULL;

-- Only these verified accounts receive unlimited Shekh Pro entitlements.
CREATE OR REPLACE FUNCTION public.shekh_user_has_unlimited_access(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u
    WHERE u.id = p_user_id
      AND u.email_confirmed_at IS NOT NULL
      AND lower(u.email) = ANY (ARRAY[
        'mdsafi20299@gmail.com',
        'mdsafi20277@gmail.com',
        'agentbuild23@gmail.com'
      ]::text[])
  );
$function$;

REVOKE ALL ON FUNCTION public.shekh_user_has_unlimited_access(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.shekh_user_has_unlimited_access(uuid) TO service_role;

-- Keep the existing one-time verified login gift and Dhaka-day reward behavior.
CREATE UNIQUE INDEX IF NOT EXISTS account_transactions_login_once
  ON public.account_transactions(user_id)
  WHERE kind = 'login_gift';

CREATE OR REPLACE FUNCTION public.shekh_account_sync()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  uid uuid := auth.uid();
  u auth.users;
  w public.account_wallets;
  p public.profiles;
  special boolean;
  today date := (now() AT TIME ZONE 'Asia/Dhaka')::date;
  rewarded boolean := false;
  tx_id uuid;
  ref_count integer;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT * INTO u FROM auth.users WHERE id = uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'Account not found'; END IF;

  special := u.email_confirmed_at IS NOT NULL
    AND lower(u.email) = ANY (ARRAY[
      'mdsafi20299@gmail.com',
      'mdsafi20277@gmail.com',
      'agentbuild23@gmail.com'
    ]::text[]);

  INSERT INTO public.profiles(id) VALUES(uid) ON CONFLICT DO NOTHING;
  INSERT INTO public.account_wallets(user_id) VALUES(uid) ON CONFLICT DO NOTHING;
  UPDATE public.profiles
    SET referral_code = 'SP-' || upper(substr(md5(uid::text),1,6))
    WHERE id = uid AND referral_code IS NULL;
  SELECT * INTO p FROM public.profiles WHERE id = uid;
  SELECT * INTO w FROM public.account_wallets WHERE user_id = uid FOR UPDATE;

  IF u.email_confirmed_at IS NOT NULL THEN
    INSERT INTO public.account_transactions(user_id,amount,balance,kind,note)
    VALUES(uid,25,w.balance+25,'login_gift','One-time welcome credits')
    ON CONFLICT DO NOTHING
    RETURNING id INTO tx_id;
    IF tx_id IS NOT NULL THEN
      UPDATE public.account_wallets
        SET balance=balance+25,total_received=total_received+25,updated_at=now()
        WHERE user_id=uid RETURNING * INTO w;
    END IF;
  END IF;

  IF special THEN
    INSERT INTO public.account_trials(user_id,kind,expires_at)
      VALUES(uid,'unlimited',NULL)
      ON CONFLICT(user_id) DO UPDATE SET kind='unlimited',expires_at=NULL;
    tx_id := NULL;
    INSERT INTO public.account_transactions(user_id,amount,balance,kind,reward_day)
      VALUES(uid,100,w.balance+100,'daily_reward',today)
      ON CONFLICT DO NOTHING
      RETURNING id INTO tx_id;
    IF tx_id IS NOT NULL THEN
      UPDATE public.account_wallets
        SET balance=balance+100,total_received=total_received+100,updated_at=now()
        WHERE user_id=uid;
      rewarded := true;
    END IF;
  END IF;

  SELECT count(*) INTO ref_count FROM public.profiles WHERE referred_by=uid;
  RETURN jsonb_build_object(
    'email',u.email,
    'createdAt',u.created_at,
    'verified',u.email_confirmed_at IS NOT NULL,
    'special',special,
    'rewardedToday',rewarded,
    'rewardDay',today,
    'referralCode',p.referral_code,
    'referralCount',ref_count,
    'streak',w.streak,
    'claimedToday',w.last_claim_day=today
  );
END
$function$;

REVOKE ALL ON FUNCTION public.shekh_account_sync() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.shekh_account_sync() TO authenticated;

-- Activation is idempotent on the original device. A different device is rejected,
-- including after an owner/admin releases the active session.
CREATE OR REPLACE FUNCTION public.shekh_activate(p_code_hash text, p_device_hash text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  l public.licenses;
  bal integer;
  unlimited boolean := false;
BEGIN
  IF p_device_hash IS NULL OR p_device_hash !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION 'Invalid device identity';
  END IF;

  SELECT * INTO l FROM public.licenses WHERE code_hash = p_code_hash FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Invalid or already redeemed license'; END IF;

  IF l.status = 'active' AND l.device_hash = p_device_hash THEN
    RETURN jsonb_build_object(
      'credits', l.credits,
      'initialCredits', l.initial_credits,
      'label', l.code_label,
      'already', true
    );
  END IF;

  IF l.status <> 'unused' THEN
    RAISE EXCEPTION 'Invalid or already redeemed license';
  END IF;

  IF l.bound_device_hash IS NOT NULL AND l.bound_device_hash <> p_device_hash THEN
    RAISE EXCEPTION 'This license is permanently bound to another device';
  END IF;

  IF l.owner_user_id IS NOT NULL THEN
    unlimited := public.shekh_user_has_unlimited_access(l.owner_user_id);
    IF NOT unlimited THEN
      SELECT balance INTO bal
      FROM public.account_wallets
      WHERE user_id = l.owner_user_id
      FOR UPDATE;
      IF coalesce(bal, 0) < 2 THEN
        RAISE EXCEPTION 'This license key has no credits. Recharge credits first.';
      END IF;
    END IF;
  ELSIF l.credits < 2 THEN
    RAISE EXCEPTION 'This license key has no credits. Recharge credits first.';
  END IF;

  UPDATE public.licenses
  SET status = 'active',
      device_hash = p_device_hash,
      bound_device_hash = coalesce(bound_device_hash, p_device_hash),
      activated_at = coalesce(activated_at, now()),
      last_active_at = now()
  WHERE id = l.id;

  RETURN jsonb_build_object(
    'credits', l.credits,
    'initialCredits', l.initial_credits,
    'label', l.code_label,
    'already', false,
    'unlimited', unlimited
  );
END
$function$;

REVOKE ALL ON FUNCTION public.shekh_activate(text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.shekh_activate(text,text) TO service_role;

-- Unlimited accounts still get idempotency records, but never lose wallet credits.
CREATE OR REPLACE FUNCTION public.shekh_prepare(p_device_hash text, p_request_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  l public.licenses;
  tx public.credit_transactions;
  w public.account_wallets;
  bal integer;
  total_received integer;
  unlimited boolean := false;
BEGIN
  SELECT * INTO l
  FROM public.licenses
  WHERE device_hash = p_device_hash
  FOR UPDATE;

  IF NOT FOUND OR l.status <> 'active' THEN
    RAISE EXCEPTION 'License is not active';
  END IF;

  IF l.owner_user_id IS NOT NULL THEN
    unlimited := public.shekh_user_has_unlimited_access(l.owner_user_id);
    SELECT * INTO w
    FROM public.account_wallets
    WHERE user_id = l.owner_user_id
    FOR UPDATE;
    bal := coalesce(w.balance, 0);
    total_received := coalesce(w.total_received, 0);
  ELSE
    bal := l.credits;
    total_received := l.initial_credits;
  END IF;

  SELECT * INTO tx
  FROM public.credit_transactions
  WHERE license_id = l.id AND request_id = p_request_id;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'credits', coalesce(bal, 0),
      'initialCredits', coalesce(total_received, l.initial_credits),
      'duplicate', true,
      'account', l.owner_user_id IS NOT NULL,
      'unlimited', unlimited
    );
  END IF;

  IF unlimited THEN
    INSERT INTO public.credit_transactions(license_id,request_id,amount,balance,kind)
    VALUES(l.id,p_request_id,0,coalesce(bal,0),'unlimited_prompt');
    RETURN jsonb_build_object(
      'credits', coalesce(bal, 0),
      'initialCredits', coalesce(total_received, 0),
      'duplicate', false,
      'account', true,
      'unlimited', true
    );
  END IF;

  IF l.owner_user_id IS NOT NULL THEN
    IF NOT FOUND AND (w.user_id IS NULL OR w.balance < 2) THEN
      RAISE EXCEPTION 'Your account balance is too low. Recharge credits on your Shekh Pro profile.';
    END IF;
    UPDATE public.account_wallets
      SET balance = balance - 2,
          total_used = total_used + 2,
          updated_at = now()
      WHERE user_id = l.owner_user_id
      RETURNING * INTO w;
    INSERT INTO public.account_transactions(user_id,amount,balance,kind)
      VALUES(l.owner_user_id,-2,w.balance,'extension_prompt');
    INSERT INTO public.credit_transactions(license_id,request_id,amount,balance,kind)
      VALUES(l.id,p_request_id,-2,w.balance,'manual_prompt_prepared');
    RETURN jsonb_build_object(
      'credits', w.balance,
      'initialCredits', w.total_received,
      'duplicate', false,
      'account', true,
      'unlimited', false
    );
  END IF;

  IF l.credits < 2 THEN
    RAISE EXCEPTION 'Your free trial credits are finished. Activate another eligible license.';
  END IF;

  UPDATE public.licenses SET credits = credits - 2
    WHERE id = l.id RETURNING * INTO l;
  INSERT INTO public.credit_transactions(license_id,request_id,amount,balance,kind)
    VALUES(l.id,p_request_id,-2,l.credits,'manual_prompt_prepared');

  RETURN jsonb_build_object(
    'credits', l.credits,
    'initialCredits', l.initial_credits,
    'duplicate', false,
    'account', false,
    'unlimited', false
  );
END
$function$;

REVOKE ALL ON FUNCTION public.shekh_prepare(text,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.shekh_prepare(text,uuid) TO service_role;

-- Internal AI jobs retain rate limits and idempotency, but skip Shekh Pro wallet
-- reservations and charges for the same verified unlimited accounts.
CREATE OR REPLACE FUNCTION public.shekh_ai_begin(
  p_device_hash text,
  p_job_id uuid,
  p_prompt text,
  p_task text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  l public.licenses;
  j public.extension_ai_jobs;
  bal integer;
  reserved integer;
  unlimited boolean := false;
BEGIN
  SELECT * INTO l FROM public.licenses WHERE device_hash=p_device_hash FOR UPDATE;
  IF NOT FOUND OR l.status<>'active' THEN RAISE EXCEPTION 'License is not active'; END IF;

  IF l.owner_user_id IS NOT NULL THEN
    unlimited := public.shekh_user_has_unlimited_access(l.owner_user_id);
    SELECT balance INTO bal FROM public.account_wallets WHERE user_id=l.owner_user_id FOR UPDATE;
  ELSE
    bal := l.credits;
  END IF;

  UPDATE public.extension_ai_jobs
  SET status='failed',
      error='Job expired. Start a new request; no credits charged.',
      completed_at=now()
  WHERE status IN ('pending','processing')
    AND expires_at<now()
    AND (license_id=l.id OR (l.owner_user_id IS NOT NULL AND user_id=l.owner_user_id));

  SELECT * INTO j FROM public.extension_ai_jobs WHERE id=p_job_id;
  IF FOUND THEN
    IF j.license_id<>l.id OR j.prompt<>p_prompt OR j.task<>p_task THEN
      RAISE EXCEPTION 'Request ID conflict';
    END IF;
    RETURN jsonb_build_object('job',to_jsonb(j),'run',false);
  END IF;

  IF length(trim(p_prompt))<1 OR length(p_prompt)>100000
     OR p_task NOT IN ('build','chat','plan','prompt','code','bugfix') THEN
    RAISE EXCEPTION 'Invalid prompt';
  END IF;

  IF (SELECT count(*) FROM public.extension_ai_jobs
      WHERE (license_id=l.id OR (l.owner_user_id IS NOT NULL AND user_id=l.owner_user_id))
        AND created_at>now()-interval '1 minute')>=6 THEN
    RAISE EXCEPTION 'Too many requests. Wait one minute.';
  END IF;

  IF NOT unlimited THEN
    SELECT count(*)*2 INTO reserved
    FROM public.extension_ai_jobs
    WHERE status IN ('pending','processing')
      AND (license_id=l.id OR (l.owner_user_id IS NOT NULL AND user_id=l.owner_user_id));
    IF coalesce(bal,0)-coalesce(reserved,0)<2 THEN
      RAISE EXCEPTION 'Insufficient available credits. Buy a plan or wait for pending work.';
    END IF;
  END IF;

  INSERT INTO public.extension_ai_jobs(id,license_id,user_id,prompt,task)
  VALUES(p_job_id,l.id,l.owner_user_id,p_prompt,p_task)
  RETURNING * INTO j;

  RETURN jsonb_build_object('job',to_jsonb(j),'run',true,'unlimited',unlimited);
END
$function$;

CREATE OR REPLACE FUNCTION public.shekh_ai_finish(
  p_device_hash text,
  p_job_id uuid,
  p_status text,
  p_response text DEFAULT NULL,
  p_error text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  l public.licenses;
  j public.extension_ai_jobs;
  bal integer;
  tx uuid;
  unlimited boolean := false;
BEGIN
  SELECT * INTO l FROM public.licenses WHERE device_hash=p_device_hash FOR UPDATE;
  IF NOT FOUND OR l.status<>'active' THEN RAISE EXCEPTION 'License is not active'; END IF;

  IF l.owner_user_id IS NOT NULL THEN
    unlimited := public.shekh_user_has_unlimited_access(l.owner_user_id);
    SELECT balance INTO bal FROM public.account_wallets WHERE user_id=l.owner_user_id FOR UPDATE;
  ELSE
    bal := l.credits;
  END IF;

  SELECT * INTO j
  FROM public.extension_ai_jobs
  WHERE id=p_job_id AND license_id=l.id
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Job not found'; END IF;
  IF j.status IN ('completed','failed','cancelled') THEN RETURN to_jsonb(j); END IF;
  IF p_status NOT IN ('completed','failed','cancelled') THEN RAISE EXCEPTION 'Invalid completion state'; END IF;
  IF p_status='completed'
     AND (p_response IS NULL OR length(trim(p_response))<1 OR j.expires_at<now()) THEN
    RAISE EXCEPTION 'Result incomplete or expired';
  END IF;

  IF p_status='completed' AND NOT unlimited THEN
    IF coalesce(bal,0)<2 THEN RAISE EXCEPTION 'Insufficient credits at completion'; END IF;
    IF l.owner_user_id IS NOT NULL THEN
      UPDATE public.account_wallets
        SET balance=balance-2,total_used=total_used+2,updated_at=now()
        WHERE user_id=l.owner_user_id
        RETURNING balance INTO bal;
      INSERT INTO public.account_transactions(user_id,amount,balance,kind,note)
        VALUES(l.owner_user_id,-2,bal,'extension_ai_completed','AI job '||j.id);
      INSERT INTO public.prompt_history(user_id,text,source)
        VALUES(l.owner_user_id,left(j.prompt,20000),'extension');
    ELSE
      UPDATE public.licenses SET credits=credits-2
        WHERE id=l.id RETURNING credits INTO bal;
    END IF;
    INSERT INTO public.credit_transactions(license_id,request_id,amount,balance,kind)
      VALUES(l.id,j.id,-2,bal,'internal_ai_completed')
      RETURNING id INTO tx;
  END IF;

  UPDATE public.extension_ai_jobs
  SET status=p_status,
      response=p_response,
      error=left(p_error,500),
      charged=CASE WHEN p_status='completed' AND NOT unlimited THEN 2 ELSE 0 END,
      transaction_id=tx,
      completed_at=now()
  WHERE id=j.id
  RETURNING * INTO j;

  RETURN to_jsonb(j);
END
$function$;

REVOKE ALL ON FUNCTION public.shekh_ai_begin(text,uuid,text,text),
  public.shekh_ai_finish(text,uuid,text,text,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.shekh_ai_begin(text,uuid,text,text),
  public.shekh_ai_finish(text,uuid,text,text,text)
  TO service_role;

-- Device release clears the active session only. bound_device_hash is intentionally
-- preserved, so the key cannot migrate to a different device after release.
CREATE OR REPLACE FUNCTION public.shekh_release_device(p_license_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE l public.licenses;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT * INTO l FROM public.licenses WHERE id=p_license_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'License not found'; END IF;
  IF l.owner_user_id IS DISTINCT FROM auth.uid()
     AND NOT EXISTS (
       SELECT 1 FROM public.user_roles
       WHERE user_id=auth.uid() AND role='admin'
     ) THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF l.status<>'active' OR l.device_hash IS NULL THEN
    RAISE EXCEPTION 'No device is connected to this key';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.extension_ai_jobs
    WHERE license_id=l.id
      AND status IN ('pending','processing')
      AND expires_at>now()
  ) THEN
    RAISE EXCEPTION 'Wait for running AI work to finish first';
  END IF;

  UPDATE public.licenses
  SET status='unused',
      device_hash=NULL,
      device_name=NULL,
      device_browser=NULL,
      device_platform=NULL,
      last_active_at=NULL
  WHERE id=l.id;

  RETURN jsonb_build_object('ok',true,'deviceBound',true);
END
$function$;

REVOKE ALL ON FUNCTION public.shekh_release_device(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.shekh_release_device(uuid) TO authenticated;

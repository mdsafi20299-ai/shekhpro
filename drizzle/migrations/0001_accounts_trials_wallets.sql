CREATE TABLE public.profiles (id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, full_name text CHECK (char_length(full_name) <= 80), avatar_url text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, UPDATE ON public.profiles TO authenticated; GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_profile_select ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid() OR public.shekh_is_admin());
CREATE POLICY own_profile_update ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE TABLE public.account_trials (user_id uuid PRIMARY KEY, kind text NOT NULL CHECK (kind IN ('standard','unlimited')), started_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.account_trials TO authenticated; GRANT ALL ON public.account_trials TO service_role;
ALTER TABLE public.account_trials ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_trial ON public.account_trials FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.shekh_is_admin());

CREATE TABLE public.account_wallets (user_id uuid PRIMARY KEY, balance integer NOT NULL DEFAULT 0 CHECK (balance >= 0), total_received integer NOT NULL DEFAULT 0, total_used integer NOT NULL DEFAULT 0, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.account_wallets TO authenticated; GRANT ALL ON public.account_wallets TO service_role;
ALTER TABLE public.account_wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_wallet ON public.account_wallets FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.shekh_is_admin());

CREATE TABLE public.account_transactions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, amount integer NOT NULL, balance integer NOT NULL, kind text NOT NULL, reward_day date, created_at timestamptz NOT NULL DEFAULT now());
CREATE UNIQUE INDEX account_transactions_daily_once ON public.account_transactions (user_id, reward_day) WHERE kind = 'daily_reward';
CREATE INDEX account_transactions_user_idx ON public.account_transactions (user_id, created_at DESC);
GRANT SELECT ON public.account_transactions TO authenticated; GRANT ALL ON public.account_transactions TO service_role;
ALTER TABLE public.account_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_account_tx ON public.account_transactions FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.shekh_is_admin());

ALTER TABLE public.licenses ADD COLUMN owner_user_id uuid, ADD COLUMN claimed_at timestamptz;
CREATE INDEX licenses_owner_idx ON public.licenses (owner_user_id);
CREATE POLICY own_licenses ON public.licenses FOR SELECT TO authenticated USING (owner_user_id = auth.uid());
CREATE POLICY published_versions ON public.extension_versions FOR SELECT TO authenticated USING (published);

CREATE FUNCTION public.handle_new_user_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (NEW.id, left(coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'), 80), NEW.raw_user_meta_data->>'avatar_url')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created_profile AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_profile();
INSERT INTO public.profiles (id, full_name, avatar_url) SELECT id, left(coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name'), 80), raw_user_meta_data->>'avatar_url' FROM auth.users ON CONFLICT DO NOTHING;

-- Syncs the caller's account: wallet row, unlimited trial and the once-per-Dhaka-day reward for the verified special account.
CREATE FUNCTION public.shekh_account_sync() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); u auth.users; w public.account_wallets; special boolean; today date := (now() AT TIME ZONE 'Asia/Dhaka')::date; rewarded boolean := false; tx_id uuid;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT * INTO u FROM auth.users WHERE id = uid;
  special := lower(u.email) = 'mdsafi20299@gmail.com' AND u.email_confirmed_at IS NOT NULL;
  INSERT INTO public.profiles (id) VALUES (uid) ON CONFLICT DO NOTHING;
  INSERT INTO public.account_wallets (user_id) VALUES (uid) ON CONFLICT DO NOTHING;
  SELECT * INTO w FROM public.account_wallets WHERE user_id = uid FOR UPDATE;
  IF special THEN
    INSERT INTO public.account_trials (user_id, kind, expires_at) VALUES (uid, 'unlimited', NULL)
      ON CONFLICT (user_id) DO UPDATE SET kind = 'unlimited', expires_at = NULL;
    INSERT INTO public.account_transactions (user_id, amount, balance, kind, reward_day)
      VALUES (uid, 100, w.balance + 100, 'daily_reward', today) ON CONFLICT DO NOTHING RETURNING id INTO tx_id;
    IF tx_id IS NOT NULL THEN
      UPDATE public.account_wallets SET balance = balance + 100, total_received = total_received + 100, updated_at = now() WHERE user_id = uid;
      rewarded := true;
    END IF;
  END IF;
  RETURN jsonb_build_object('email', u.email, 'createdAt', u.created_at, 'verified', u.email_confirmed_at IS NOT NULL, 'special', special, 'rewardedToday', rewarded, 'rewardDay', today);
END $$;

CREATE FUNCTION public.shekh_start_trial() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); t public.account_trials;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT * INTO t FROM public.account_trials WHERE user_id = uid;
  IF FOUND THEN
    IF t.kind = 'unlimited' THEN RETURN jsonb_build_object('kind', 'unlimited'); END IF;
    RAISE EXCEPTION 'Your free trial was already claimed';
  END IF;
  INSERT INTO public.account_trials (user_id, kind, started_at, expires_at) VALUES (uid, 'standard', now(), now() + interval '10 days') RETURNING * INTO t;
  RETURN jsonb_build_object('kind', t.kind, 'startedAt', t.started_at, 'expiresAt', t.expires_at);
END $$;

CREATE FUNCTION public.shekh_claim_license(p_code_hash text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); l public.licenses;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT * INTO l FROM public.licenses WHERE code_hash = p_code_hash FOR UPDATE;
  IF NOT FOUND OR l.status NOT IN ('unused','active') THEN RAISE EXCEPTION 'Invalid or disabled license key'; END IF;
  IF l.owner_user_id = uid THEN RETURN jsonb_build_object('label', l.code_label, 'already', true); END IF;
  IF l.owner_user_id IS NOT NULL THEN RAISE EXCEPTION 'This license key belongs to another account'; END IF;
  UPDATE public.licenses SET owner_user_id = uid, claimed_at = now() WHERE id = l.id;
  RETURN jsonb_build_object('label', l.code_label, 'already', false);
END $$;

REVOKE ALL ON FUNCTION public.shekh_account_sync(), public.shekh_start_trial(), public.shekh_claim_license(text), public.handle_new_user_profile() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.shekh_account_sync(), public.shekh_start_trial(), public.shekh_claim_license(text) TO authenticated;
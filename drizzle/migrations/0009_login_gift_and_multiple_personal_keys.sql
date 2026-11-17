CREATE UNIQUE INDEX IF NOT EXISTS account_transactions_login_once ON public.account_transactions(user_id) WHERE kind = 'login_gift';
CREATE OR REPLACE FUNCTION public.shekh_account_sync()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
 uid uuid := auth.uid(); u auth.users; w public.account_wallets; p public.profiles;
 special boolean; today date := (now() at time zone 'Asia/Dhaka')::date;
 rewarded boolean := false; tx_id uuid; ref_count integer;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 SELECT * INTO u FROM auth.users WHERE id = uid;
 IF NOT FOUND THEN RAISE EXCEPTION 'Account not found'; END IF;
 special := lower(u.email) = 'mdsafi20299@gmail.com' AND u.email_confirmed_at IS NOT NULL;
 INSERT INTO public.profiles(id) VALUES(uid) ON CONFLICT DO NOTHING;
 INSERT INTO public.account_wallets(user_id) VALUES(uid) ON CONFLICT DO NOTHING;
 UPDATE public.profiles SET referral_code = 'SP-' || upper(substr(md5(uid::text),1,6)) WHERE id=uid AND referral_code IS NULL;
 SELECT * INTO p FROM public.profiles WHERE id=uid;
 SELECT * INTO w FROM public.account_wallets WHERE user_id=uid FOR UPDATE;
 IF u.email_confirmed_at IS NOT NULL THEN
  INSERT INTO public.account_transactions(user_id,amount,balance,kind,note)
  VALUES(uid,25,w.balance+25,'login_gift','One-time welcome credits') ON CONFLICT DO NOTHING RETURNING id INTO tx_id;
  IF tx_id IS NOT NULL THEN
   UPDATE public.account_wallets SET balance=balance+25,total_received=total_received+25,updated_at=now() WHERE user_id=uid RETURNING * INTO w;
  END IF;
 END IF;
 IF special THEN
  INSERT INTO public.account_trials(user_id,kind,expires_at) VALUES(uid,'unlimited',NULL) ON CONFLICT(user_id) DO UPDATE SET kind='unlimited',expires_at=NULL;
  tx_id := NULL;
  INSERT INTO public.account_transactions(user_id,amount,balance,kind,reward_day)
  VALUES(uid,100,w.balance+100,'daily_reward',today) ON CONFLICT DO NOTHING RETURNING id INTO tx_id;
  IF tx_id IS NOT NULL THEN
   UPDATE public.account_wallets SET balance=balance+100,total_received=total_received+100,updated_at=now() WHERE user_id=uid;
   rewarded := true;
  END IF;
 END IF;
 SELECT count(*) INTO ref_count FROM public.profiles WHERE referred_by=uid;
 RETURN jsonb_build_object('email',u.email,'createdAt',u.created_at,'verified',u.email_confirmed_at IS NOT NULL,'special',special,'rewardedToday',rewarded,'rewardDay',today,'referralCode',p.referral_code,'referralCount',ref_count,'streak',w.streak,'claimedToday',w.last_claim_day=today);
END $$;
REVOKE ALL ON FUNCTION public.shekh_account_sync() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.shekh_account_sync() TO authenticated;

CREATE OR REPLACE FUNCTION public.shekh_create_my_key(p_code_hash text,p_label text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 IF p_code_hash IS NULL OR p_code_hash !~ '^[a-f0-9]{64}$' OR p_label IS NULL OR length(p_label)<6 OR length(p_label)>100 THEN RAISE EXCEPTION 'Invalid key'; END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.users WHERE id=uid AND email_confirmed_at IS NOT NULL) THEN RAISE EXCEPTION 'Verify your email first'; END IF;
 PERFORM public.shekh_account_sync();
 INSERT INTO public.licenses(code_hash,code_label,credits,initial_credits,owner_user_id,claimed_at) VALUES(p_code_hash,p_label,0,0,uid,now());
 RETURN jsonb_build_object('label',p_label,'created',true);
END $$;
REVOKE ALL ON FUNCTION public.shekh_create_my_key(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.shekh_create_my_key(text,text) TO authenticated;
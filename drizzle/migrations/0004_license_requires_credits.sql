CREATE OR REPLACE FUNCTION public.shekh_activate(p_code_hash text, p_device_hash text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE l public.licenses; bal integer;
BEGIN
  SELECT * INTO l FROM public.licenses WHERE code_hash = p_code_hash FOR UPDATE;
  IF NOT FOUND OR l.status <> 'unused' THEN RAISE EXCEPTION 'Invalid or already redeemed license'; END IF;
  IF l.owner_user_id IS NOT NULL THEN
    SELECT balance INTO bal FROM public.account_wallets WHERE user_id = l.owner_user_id;
    IF coalesce(bal, 0) < 2 THEN RAISE EXCEPTION 'This license key has no credits. Recharge credits first.'; END IF;
  ELSIF l.credits < 2 THEN
    RAISE EXCEPTION 'This license key has no credits. Recharge credits first.';
  END IF;
  UPDATE public.licenses SET status = 'active', device_hash = p_device_hash, activated_at = now() WHERE id = l.id;
  RETURN jsonb_build_object('credits', l.credits, 'initialCredits', l.initial_credits, 'label', l.code_label);
END $function$;

ALTER TABLE public.licenses ADD CONSTRAINT licenses_credits_nonnegative CHECK (credits >= 0 AND initial_credits >= 0) NOT VALID;
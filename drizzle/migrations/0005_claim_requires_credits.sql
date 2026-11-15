CREATE OR REPLACE FUNCTION public.shekh_claim_license(p_code_hash text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid(); l public.licenses;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT * INTO l FROM public.licenses WHERE code_hash = p_code_hash FOR UPDATE;
  IF NOT FOUND OR l.status NOT IN ('unused','active') THEN RAISE EXCEPTION 'Invalid or disabled license key'; END IF;
  IF l.owner_user_id = uid THEN RETURN jsonb_build_object('label', l.code_label, 'already', true); END IF;
  IF l.owner_user_id IS NOT NULL THEN RAISE EXCEPTION 'This license key belongs to another account'; END IF;
  IF l.status = 'unused' AND l.credits < 2 THEN RAISE EXCEPTION 'This license key has no credits. Recharge credits first.'; END IF;
  UPDATE public.licenses SET owner_user_id = uid, claimed_at = now() WHERE id = l.id;
  RETURN jsonb_build_object('label', l.code_label, 'already', false);
END $function$;
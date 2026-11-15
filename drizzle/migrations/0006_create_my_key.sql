CREATE OR REPLACE FUNCTION public.shekh_create_my_key(p_code_hash text, p_label text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid(); existing public.licenses;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext(uid::text));
  SELECT * INTO existing FROM public.licenses WHERE owner_user_id = uid AND status IN ('unused','active') ORDER BY claimed_at LIMIT 1;
  IF FOUND THEN RETURN jsonb_build_object('label', existing.code_label, 'created', false); END IF;
  INSERT INTO public.licenses (code_hash, code_label, credits, initial_credits, owner_user_id, claimed_at)
  VALUES (p_code_hash, p_label, 0, 0, uid, now());
  RETURN jsonb_build_object('label', p_label, 'created', true);
END $function$;
REVOKE ALL ON FUNCTION public.shekh_create_my_key(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.shekh_create_my_key(text, text) TO authenticated;
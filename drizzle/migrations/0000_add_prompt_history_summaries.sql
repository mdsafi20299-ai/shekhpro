ALTER TABLE public.extension_ai_jobs ADD COLUMN summary text;
ALTER TABLE public.portal_prompt_jobs ADD COLUMN summary text;
ALTER TABLE public.prompt_history ADD COLUMN summary text;
ALTER TABLE public.prompt_history ADD COLUMN request_id uuid;
CREATE INDEX IF NOT EXISTS prompt_history_user_request_idx ON public.prompt_history (user_id, request_id) WHERE request_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.shekh_prepare(p_device_hash text, p_request_id uuid, p_text text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare l public.licenses; tx public.credit_transactions; w public.account_wallets; bal integer;
begin
  select * into l from public.licenses where device_hash = p_device_hash for update;
  if not found or l.status <> 'active' then raise exception 'License is not active'; end if;
  if l.owner_user_id is not null then
    select balance into bal from public.account_wallets where user_id = l.owner_user_id;
  else
    bal := l.credits;
  end if;
  select * into tx from public.credit_transactions where license_id = l.id and request_id = p_request_id;
  if found then
    return jsonb_build_object('credits', coalesce(bal, 0), 'initialCredits', l.initial_credits, 'duplicate', true);
  end if;
  if l.owner_user_id is not null then
    select * into w from public.account_wallets where user_id = l.owner_user_id for update;
    if not found or w.balance < 2 then
      raise exception 'Your account balance is too low. Recharge credits on your Shekh Pro profile.';
    end if;
    update public.account_wallets set balance = balance - 2, total_used = total_used + 2, updated_at = now()
    where user_id = l.owner_user_id returning * into w;
    insert into public.account_transactions(user_id, amount, balance, kind)
    values (l.owner_user_id, -2, w.balance, 'extension_prompt');
    insert into public.credit_transactions(license_id, request_id, amount, balance, kind)
    values (l.id, p_request_id, -2, w.balance, 'manual_prompt_prepared');
    if p_text is not null and length(trim(p_text)) > 0 then
      insert into public.prompt_history(user_id, text, source, request_id)
      values (l.owner_user_id, left(p_text, 20000), 'extension', p_request_id);
    end if;
    return jsonb_build_object('credits', w.balance, 'initialCredits', w.total_received, 'duplicate', false, 'account', true);
  end if;
  if l.credits < 2 then raise exception 'Your free trial credits are finished. Activate another eligible license.'; end if;
  update public.licenses set credits = credits - 2 where id = l.id returning * into l;
  insert into public.credit_transactions(license_id, request_id, amount, balance, kind)
  values (l.id, p_request_id, -2, l.credits, 'manual_prompt_prepared');
  return jsonb_build_object('credits', l.credits, 'initialCredits', l.initial_credits, 'duplicate', false);
end $function$;

CREATE OR REPLACE FUNCTION public.shekh_ai_finish(p_device_hash text, p_job_id uuid, p_status text, p_response text DEFAULT NULL::text, p_error text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE l public.licenses; j public.extension_ai_jobs; bal integer; tx uuid;
BEGIN
  SELECT * INTO l FROM public.licenses WHERE device_hash=p_device_hash FOR UPDATE;
  IF NOT FOUND OR l.status<>'active' THEN RAISE EXCEPTION 'License is not active'; END IF;
  IF l.owner_user_id IS NOT NULL THEN SELECT balance INTO bal FROM public.account_wallets WHERE user_id=l.owner_user_id FOR UPDATE; ELSE bal:=l.credits; END IF;
  SELECT * INTO j FROM public.extension_ai_jobs WHERE id=p_job_id AND license_id=l.id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Job not found'; END IF;
  IF j.status IN ('completed','failed','cancelled') THEN RETURN to_jsonb(j); END IF;
  IF p_status NOT IN ('completed','failed','cancelled') THEN RAISE EXCEPTION 'Invalid completion state'; END IF;
  IF p_status='completed' AND (p_response IS NULL OR length(trim(p_response))<1 OR j.expires_at<now()) THEN RAISE EXCEPTION 'Result incomplete or expired'; END IF;
  IF p_status='completed' THEN
   IF coalesce(bal,0)<2 THEN RAISE EXCEPTION 'Insufficient credits at completion'; END IF;
   IF l.owner_user_id IS NOT NULL THEN
    UPDATE public.account_wallets SET balance=balance-2,total_used=total_used+2,updated_at=now() WHERE user_id=l.owner_user_id RETURNING balance INTO bal;
    INSERT INTO public.account_transactions(user_id,amount,balance,kind,note) VALUES(l.owner_user_id,-2,bal,'extension_ai_completed','AI job '||j.id);
    INSERT INTO public.prompt_history(user_id,text,source,request_id) VALUES(l.owner_user_id,left(j.prompt,20000),'extension',p_job_id);
   ELSE UPDATE public.licenses SET credits=credits-2 WHERE id=l.id RETURNING credits INTO bal; END IF;
   INSERT INTO public.credit_transactions(license_id,request_id,amount,balance,kind) VALUES(l.id,j.id,-2,bal,'internal_ai_completed') RETURNING id INTO tx;
  END IF;
  UPDATE public.extension_ai_jobs SET status=p_status,response=p_response,error=left(p_error,500),charged=CASE WHEN p_status='completed' THEN 2 ELSE 0 END,transaction_id=tx,completed_at=now() WHERE id=j.id RETURNING * INTO j;
  RETURN to_jsonb(j);
END $function$;
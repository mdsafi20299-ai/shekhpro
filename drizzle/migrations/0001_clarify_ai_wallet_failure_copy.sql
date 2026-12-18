CREATE OR REPLACE FUNCTION public.shekh_ai_begin(p_device_hash text, p_job_id uuid, p_prompt text, p_task text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE l public.licenses; j public.extension_ai_jobs; bal integer; reserved integer;
BEGIN
 SELECT * INTO l FROM public.licenses WHERE device_hash=p_device_hash FOR UPDATE;
 IF NOT FOUND OR l.status<>'active' THEN RAISE EXCEPTION 'License is not active'; END IF;
 IF l.owner_user_id IS NOT NULL THEN SELECT balance INTO bal FROM public.account_wallets WHERE user_id=l.owner_user_id FOR UPDATE; ELSE bal:=l.credits; END IF;
 UPDATE public.extension_ai_jobs SET status='failed',error='Job expired. No Shekh Pro wallet credits were deducted; workspace AI usage may be separate.',completed_at=now() WHERE status IN ('pending','processing') AND expires_at<now() AND (license_id=l.id OR (l.owner_user_id IS NOT NULL AND user_id=l.owner_user_id));
 SELECT * INTO j FROM public.extension_ai_jobs WHERE id=p_job_id;
 IF FOUND THEN
  IF j.license_id<>l.id OR j.prompt<>p_prompt OR j.task<>p_task THEN RAISE EXCEPTION 'Request ID conflict'; END IF;
  RETURN jsonb_build_object('job',to_jsonb(j),'run',false);
 END IF;
 IF length(trim(p_prompt))<1 OR length(p_prompt)>100000 OR p_task NOT IN ('build','chat','plan','prompt','code','bugfix') THEN RAISE EXCEPTION 'Invalid prompt'; END IF;
 IF (SELECT count(*) FROM public.extension_ai_jobs WHERE (license_id=l.id OR (l.owner_user_id IS NOT NULL AND user_id=l.owner_user_id)) AND created_at>now()-interval '1 minute')>=6 THEN RAISE EXCEPTION 'Too many requests. Wait one minute.'; END IF;
 SELECT count(*)*2 INTO reserved FROM public.extension_ai_jobs WHERE status IN ('pending','processing') AND (license_id=l.id OR (l.owner_user_id IS NOT NULL AND user_id=l.owner_user_id));
 IF coalesce(bal,0)-reserved<2 THEN RAISE EXCEPTION 'Insufficient available credits. Buy a plan or wait for pending work.'; END IF;
 INSERT INTO public.extension_ai_jobs(id,license_id,user_id,prompt,task) VALUES(p_job_id,l.id,l.owner_user_id,p_prompt,p_task) RETURNING * INTO j;
 RETURN jsonb_build_object('job',to_jsonb(j),'run',true);
END $function$;
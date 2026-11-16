ALTER TABLE public.licenses ADD COLUMN IF NOT EXISTS device_name text, ADD COLUMN IF NOT EXISTS device_browser text, ADD COLUMN IF NOT EXISTS device_platform text, ADD COLUMN IF NOT EXISTS last_active_at timestamptz;
ALTER TABLE public.extension_versions ADD COLUMN IF NOT EXISTS release_notes text NOT NULL DEFAULT '';

ALTER TABLE public.extension_ai_jobs DROP CONSTRAINT extension_ai_jobs_task_check;
ALTER TABLE public.extension_ai_jobs ADD CONSTRAINT extension_ai_jobs_task_check CHECK (task = ANY (ARRAY['build','chat','plan','prompt','code','bugfix']));

CREATE OR REPLACE FUNCTION public.shekh_ai_begin(p_device_hash text, p_job_id uuid, p_prompt text, p_task text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE l public.licenses; j public.extension_ai_jobs; bal integer; reserved integer;
BEGIN
 SELECT * INTO l FROM public.licenses WHERE device_hash=p_device_hash FOR UPDATE;
 IF NOT FOUND OR l.status<>'active' THEN RAISE EXCEPTION 'License is not active'; END IF;
 IF l.owner_user_id IS NOT NULL THEN SELECT balance INTO bal FROM public.account_wallets WHERE user_id=l.owner_user_id FOR UPDATE; ELSE bal:=l.credits; END IF;
 UPDATE public.extension_ai_jobs SET status='failed',error='Job expired. Start a new request; no credits charged.',completed_at=now() WHERE status IN ('pending','processing') AND expires_at<now() AND (license_id=l.id OR (l.owner_user_id IS NOT NULL AND user_id=l.owner_user_id));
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

CREATE OR REPLACE FUNCTION public.shekh_release_device(p_license_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE l public.licenses;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 SELECT * INTO l FROM public.licenses WHERE id=p_license_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'License not found'; END IF;
 IF l.owner_user_id IS DISTINCT FROM auth.uid() AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role='admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
 IF l.status<>'active' OR l.device_hash IS NULL THEN RAISE EXCEPTION 'No device is connected to this key'; END IF;
 IF EXISTS (SELECT 1 FROM public.extension_ai_jobs WHERE license_id=l.id AND status IN ('pending','processing') AND expires_at>now()) THEN RAISE EXCEPTION 'Wait for running AI work to finish first'; END IF;
 UPDATE public.licenses SET status='unused', device_hash=NULL, device_name=NULL, device_browser=NULL, device_platform=NULL, last_active_at=NULL WHERE id=l.id;
 RETURN jsonb_build_object('ok', true);
END $function$;
REVOKE ALL ON FUNCTION public.shekh_release_device(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.shekh_release_device(uuid) TO authenticated;
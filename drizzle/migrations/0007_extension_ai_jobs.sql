CREATE TABLE public.extension_ai_jobs (
 id uuid PRIMARY KEY, license_id uuid NOT NULL REFERENCES public.licenses(id), user_id uuid,
 prompt text NOT NULL CHECK(length(prompt) BETWEEN 1 AND 100000), task text NOT NULL CHECK(task IN ('build','chat','plan')),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processing','completed','failed','cancelled')),
 response text, error text, charged integer NOT NULL DEFAULT 0 CHECK(charged IN (0,2)), transaction_id uuid,
 created_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz, expires_at timestamptz NOT NULL DEFAULT (now()+interval '20 minutes')
);
GRANT SELECT ON public.extension_ai_jobs TO authenticated;
GRANT ALL ON public.extension_ai_jobs TO service_role;
ALTER TABLE public.extension_ai_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_ai_jobs ON public.extension_ai_jobs FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE INDEX extension_ai_jobs_wallet ON public.extension_ai_jobs(user_id,status);
CREATE INDEX extension_ai_jobs_license ON public.extension_ai_jobs(license_id,created_at);
CREATE FUNCTION public.shekh_ai_begin(p_device_hash text,p_job_id uuid,p_prompt text,p_task text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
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
 IF length(trim(p_prompt))<1 OR length(p_prompt)>100000 OR p_task NOT IN ('build','chat','plan') THEN RAISE EXCEPTION 'Invalid prompt'; END IF;
 IF (SELECT count(*) FROM public.extension_ai_jobs WHERE (license_id=l.id OR (l.owner_user_id IS NOT NULL AND user_id=l.owner_user_id)) AND created_at>now()-interval '1 minute')>=6 THEN RAISE EXCEPTION 'Too many requests. Wait one minute.'; END IF;
 SELECT count(*)*2 INTO reserved FROM public.extension_ai_jobs WHERE status IN ('pending','processing') AND (license_id=l.id OR (l.owner_user_id IS NOT NULL AND user_id=l.owner_user_id));
 IF coalesce(bal,0)-reserved<2 THEN RAISE EXCEPTION 'Insufficient available credits. Buy a plan or wait for pending work.'; END IF;
 INSERT INTO public.extension_ai_jobs(id,license_id,user_id,prompt,task) VALUES(p_job_id,l.id,l.owner_user_id,p_prompt,p_task) RETURNING * INTO j;
 RETURN jsonb_build_object('job',to_jsonb(j),'run',true);
END $$;
CREATE FUNCTION public.shekh_ai_finish(p_device_hash text,p_job_id uuid,p_status text,p_response text DEFAULT NULL,p_error text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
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
   INSERT INTO public.prompt_history(user_id,text,source) VALUES(l.owner_user_id,left(j.prompt,20000),'extension');
  ELSE UPDATE public.licenses SET credits=credits-2 WHERE id=l.id RETURNING credits INTO bal; END IF;
  INSERT INTO public.credit_transactions(license_id,request_id,amount,balance,kind) VALUES(l.id,j.id,-2,bal,'internal_ai_completed') RETURNING id INTO tx;
 END IF;
 UPDATE public.extension_ai_jobs SET status=p_status,response=p_response,error=left(p_error,500),charged=CASE WHEN p_status='completed' THEN 2 ELSE 0 END,transaction_id=tx,completed_at=now() WHERE id=j.id RETURNING * INTO j;
 RETURN to_jsonb(j);
END $$;
REVOKE ALL ON FUNCTION public.shekh_ai_begin(text,uuid,text,text),public.shekh_ai_finish(text,uuid,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.shekh_ai_begin(text,uuid,text,text),public.shekh_ai_finish(text,uuid,text,text,text) TO service_role;
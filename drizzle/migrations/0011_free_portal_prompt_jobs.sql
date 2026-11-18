CREATE TABLE public.portal_prompt_jobs (
 id uuid PRIMARY KEY, user_id uuid NOT NULL, prompt text NOT NULL CHECK(length(prompt) BETWEEN 1 AND 12000), status text NOT NULL DEFAULT 'processing' CHECK(status IN ('processing','completed','failed')), response text, error text, charged integer NOT NULL DEFAULT 0 CHECK(charged=0), created_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz
);
GRANT SELECT ON public.portal_prompt_jobs TO authenticated;
GRANT ALL ON public.portal_prompt_jobs TO service_role;
ALTER TABLE public.portal_prompt_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_portal_jobs ON public.portal_prompt_jobs FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE INDEX portal_jobs_owner ON public.portal_prompt_jobs(user_id,created_at);
CREATE FUNCTION public.shekh_portal_begin(p_id uuid,p_prompt text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE j public.portal_prompt_jobs;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
 SELECT * INTO j FROM public.portal_prompt_jobs WHERE id=p_id;
 IF FOUND THEN
  IF j.user_id<>auth.uid() OR j.prompt<>p_prompt THEN RAISE EXCEPTION 'Request ID conflict'; END IF;
  RETURN jsonb_build_object('run',false,'job',to_jsonb(j));
 END IF;
 IF length(trim(p_prompt))<1 OR length(p_prompt)>12000 THEN RAISE EXCEPTION 'Invalid prompt'; END IF;
 UPDATE public.portal_prompt_jobs SET status='failed',error='Request expired. Please try again.',completed_at=now() WHERE user_id=auth.uid() AND status='processing' AND created_at<now()-interval '5 minutes';
 IF EXISTS(SELECT 1 FROM public.portal_prompt_jobs WHERE user_id=auth.uid() AND status='processing') THEN RAISE EXCEPTION 'Wait for your current reply'; END IF;
 IF (SELECT count(*) FROM public.portal_prompt_jobs WHERE user_id=auth.uid() AND created_at>now()-interval '1 minute')>=6 THEN RAISE EXCEPTION 'Please wait a minute'; END IF;
 INSERT INTO public.portal_prompt_jobs(id,user_id,prompt) VALUES(p_id,auth.uid(),p_prompt) RETURNING * INTO j;
 RETURN jsonb_build_object('run',true,'job',to_jsonb(j));
END $$;
REVOKE ALL ON FUNCTION public.shekh_portal_begin(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.shekh_portal_begin(uuid,text) TO authenticated;
CREATE FUNCTION public.shekh_portal_finish(p_id uuid,p_user uuid,p_response text,p_error text DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 UPDATE public.portal_prompt_jobs SET status=CASE WHEN nullif(trim(p_response),'') IS NOT NULL AND p_error IS NULL THEN 'completed' ELSE 'failed' END,response=CASE WHEN p_error IS NULL THEN p_response ELSE NULL END,error=left(p_error,500),completed_at=now() WHERE id=p_id AND user_id=p_user AND status='processing' AND created_at>now()-interval '5 minutes';
END $$;
REVOKE ALL ON FUNCTION public.shekh_portal_finish(uuid,uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.shekh_portal_finish(uuid,uuid,text,text) TO service_role;
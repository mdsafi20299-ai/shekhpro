CREATE TABLE public.extension_prompt_summaries (
  license_id uuid NOT NULL REFERENCES public.licenses(id) ON DELETE CASCADE,
  request_id uuid NOT NULL,
  prompt_hash text NOT NULL,
  summary text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT extension_prompt_summaries_pkey PRIMARY KEY (license_id, request_id),
  CONSTRAINT extension_prompt_summaries_status_check CHECK (status IN ('pending', 'completed', 'failed'))
);
GRANT ALL ON public.extension_prompt_summaries TO service_role;
ALTER TABLE public.extension_prompt_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_app_conversation
  ADD COLUMN external_ai_consent smallint NOT NULL DEFAULT 0 CHECK (external_ai_consent IN (0,1));

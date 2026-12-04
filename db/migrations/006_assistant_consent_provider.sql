ALTER TABLE public.platform_app_conversation
  ADD COLUMN external_ai_provider text
  CHECK (external_ai_provider IN ('gemini', 'zai'));

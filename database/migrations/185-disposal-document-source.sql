ALTER TABLE IF EXISTS public.account_documents
  ADD COLUMN IF NOT EXISTS disposal_reason text;

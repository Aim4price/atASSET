ALTER TABLE IF EXISTS public.account_documents ADD COLUMN IF NOT EXISTS disposal_event_id uuid;

CREATE TABLE IF NOT EXISTS public.disposal_document_saves (
  id text PRIMARY KEY,
  owner_user_id text NOT NULL,
  response text NOT NULL
);

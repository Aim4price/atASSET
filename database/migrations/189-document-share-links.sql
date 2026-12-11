CREATE TABLE IF NOT EXISTS public.document_share_links (
  document_id uuid PRIMARY KEY REFERENCES public.account_documents(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE
);

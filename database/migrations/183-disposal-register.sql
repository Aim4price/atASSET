ALTER TABLE public.asset_lifecycle_events DROP CONSTRAINT IF EXISTS asset_lifecycle_events_event_type_check;
ALTER TABLE public.asset_lifecycle_events ADD CONSTRAINT asset_lifecycle_events_event_type_check
  CHECK (event_type IN ('acquired','existing_added','disposed','deleted_duplicate','disposal_reversed'));

CREATE TABLE IF NOT EXISTS public.disposal_record_shares (
  token uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.asset_lifecycle_events(id) ON DELETE CASCADE,
  recipient_email text NOT NULL,
  document_id uuid,
  UNIQUE(event_id,recipient_email)
);

CREATE TABLE IF NOT EXISTS public.insurance_schedule_members (
  owner_id text NOT NULL,
  entry_id uuid NOT NULL,
  asset_id uuid PRIMARY KEY REFERENCES public.asset_register_items(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS insurance_schedule_entry ON public.insurance_schedule_members(owner_id, entry_id);

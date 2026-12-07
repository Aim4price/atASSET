CREATE TABLE IF NOT EXISTS public.asset_finance_repayment_history (
  id bigserial PRIMARY KEY,
  owner_id text NOT NULL,
  asset_id uuid REFERENCES public.asset_register_items(id) ON DELETE CASCADE,
  facility_id uuid REFERENCES public.asset_finance_agreements(id) ON DELETE CASCADE,
  details jsonb NOT NULL DEFAULT '{}',
  agreed jsonb,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(asset_id,facility_id)=1)
);
CREATE INDEX IF NOT EXISTS finance_repayment_asset_history
  ON public.asset_finance_repayment_history(owner_id,asset_id,id DESC) WHERE asset_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS finance_repayment_facility_history
  ON public.asset_finance_repayment_history(owner_id,facility_id,id DESC) WHERE facility_id IS NOT NULL;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.asset_finance_agreements'::regclass
      AND conname='asset_finance_repayment_frequency_check') THEN
    ALTER TABLE public.asset_finance_agreements DROP CONSTRAINT IF EXISTS asset_finance_agreements_frequency_check;
    ALTER TABLE public.asset_finance_agreements ADD CONSTRAINT asset_finance_repayment_frequency_check
      CHECK (instalment_frequency IN ('monthly','weekly','quarterly','six_monthly','annual','seasonal','other'));
  END IF;
END $$;

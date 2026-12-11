-- The policy premium belongs to the owner's policy, independently of its schedule entries.
CREATE TABLE IF NOT EXISTS public.insurance_policy_premium_history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner_id text NOT NULL,
  policy_key text NOT NULL,
  amount numeric(14,2) CHECK (amount >= 0),
  period text CHECK (period IN ('Monthly','Annual')),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((amount IS NULL) = (period IS NULL))
);
CREATE INDEX IF NOT EXISTS insurance_policy_premium_lookup
  ON public.insurance_policy_premium_history(owner_id, md5(policy_key), id DESC);

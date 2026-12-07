-- Older grouped schedules kept the asset's own share only in the paperwork revision.
-- Some registers store the net value exclusively in specs_json, others also have a column.
DO $$
DECLARE
  net_column text;
BEGIN
  SELECT candidate INTO net_column
  FROM unnest(ARRAY['insured_value_ex_vat','insurance_value_ex_vat','insured_value','insurance_value']) AS candidate
  WHERE EXISTS (SELECT FROM pg_attribute WHERE attrelid='public.asset_register_items'::regclass
                AND attname=candidate AND NOT attisdropped)
  LIMIT 1;

  EXECUTE format($backfill$
    WITH latest AS (
      SELECT DISTINCT ON (r.owner_id,r.asset_id) r.owner_id,r.asset_id,r.answers
      FROM public.asset_paperwork_revisions r
      WHERE r.section='insurance'
      ORDER BY r.owner_id,r.asset_id,r.id DESC
    ), entries AS (
      SELECT a.id, r.answers, COALESCE(NULLIF(CASE WHEN r.answers->>'listing'='Under a group'
        THEN r.answers->>'assetGroupAmount' END,''), r.answers->>'scheduledAmount') AS amount,
        COALESCE(NULLIF(r.answers->>'vatBasis',''),'Excluding VAT') AS basis,
        COALESCE(%s, NULLIF(a.specs_json->>'insuredValueExVat',''), NULLIF(a.specs_json->>'insured_value_ex_vat',''),
          NULLIF(a.specs_json->>'insuranceValueExVat',''), NULLIF(a.specs_json->>'insurance_value_ex_vat',''),
          NULLIF(a.specs_json->>'insuredValue',''), NULLIF(a.specs_json->>'insured_value',''),
          NULLIF(a.specs_json->>'insuranceValue',''), NULLIF(a.specs_json->>'insurance_value','')) AS live
      FROM latest r JOIN public.asset_register_items a ON (a.user_id,a.id)=(r.owner_id,r.asset_id)
      WHERE NOT (COALESCE(a.specs_json,'{}') ? 'insuredScheduleAmount')
        AND r.answers->>'insuranceStatus'='Insured'
        AND COALESCE(a.specs_json->>'insuranceStatus',a.specs_json->>'insurance_status','yes')='yes'
    ), values_to_save AS (
      SELECT id, amount, basis,
        CASE WHEN basis='Including VAT' THEN round(round(amount::numeric / 1.15,2))
             WHEN basis IN ('Excluding VAT','No VAT') THEN round(amount::numeric) END AS net
      FROM entries
      WHERE amount ~ '^[0-9]{1,12}([.][0-9]{1,2})?$'
        -- Preserve later edits or clears from the register when the two records disagree.
        AND (live IS NULL AND NULLIF(answers->>'insuredValueExVat','') IS NULL
          OR CASE WHEN live ~ '^[0-9]+([.][0-9]+)?$' AND answers->>'insuredValueExVat' ~ '^[0-9]+([.][0-9]+)?$'
                  THEN round(live::numeric)=round((answers->>'insuredValueExVat')::numeric) ELSE false END)
    )
    UPDATE public.asset_register_items a
    SET specs_json=COALESCE(a.specs_json,'{}') || jsonb_build_object(
      'insuredScheduleAmount',v.amount,'insuredScheduleVatBasis',v.basis,
      'insuredValueExVat',v.net,'insured_value_ex_vat',v.net,'insuranceValueExVat',v.net,'insurance_value_ex_vat',v.net,
      'insuredValue',v.net,'insured_value',v.net,'insuranceValue',v.net,'insurance_value',v.net)
      %s
    FROM values_to_save v WHERE a.id=v.id
  $backfill$, CASE WHEN net_column IS NULL THEN 'NULL::text' ELSE format('a.%I::text',net_column) END,
    CASE WHEN net_column IS NULL THEN '' ELSE format(', %I=v.net',net_column) END);
END $$;

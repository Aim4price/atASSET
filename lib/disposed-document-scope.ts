// Bind owner and register in the surrounding query. Claimed transfers use the seller's snapshot.
export function disposedAssetsSql(registerParameter: string) {
  return `
      SELECT a.id::text AS id, a.title FROM asset_register_items a
      WHERE a.user_id=$1 AND a.lifecycle_state IN ('disposed','transfer_pending')
        AND (${registerParameter}='' OR a.register_id::text=${registerParameter})
        AND EXISTS (SELECT 1 FROM asset_lifecycle_events e WHERE e.owner_user_id=$1
          AND e.asset_register_item_id=a.id AND e.event_type='disposed')
      UNION
      SELECT e.asset_register_item_id::text, e.asset_snapshot_json->>'title'
      FROM asset_lifecycle_events e WHERE e.owner_user_id=$1 AND e.event_type='disposed'
        AND e.transfer_status='claimed' AND (${registerParameter}='' OR e.register_id::text=${registerParameter})`;
}

export function disposedDocumentPredicate(registerParameter: string, exclusive = false) {
  const assets = disposedAssetsSql(registerParameter);
  const links = 'FROM public.account_document_asset_links l WHERE l.document_id = account_documents.id';
  const member = `l.asset_id IN (SELECT id FROM (${assets}) scoped_assets)`;
  return `EXISTS (SELECT 1 ${links} AND ${member})`
    + (exclusive ? ` AND NOT EXISTS (SELECT 1 ${links} AND NOT (${member}))` : '');
}

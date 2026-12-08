import {ensureAccountDocumentTables} from './account-documents';
import {ensureAssetLifecycleSchema} from './asset-lifecycle';
import {getDb} from './db';

export type DisposedDocument = {
  id: string;
  title: string;
  documentType: string | null;
  fileName: string;
  notes: string;
  assets: string[];
};

export async function listDisposedDocuments(owner: string, registerId = '', documentId = '') {
  await Promise.all([ensureAccountDocumentTables(),ensureAssetLifecycleSchema()]);
  const {rows} = await getDb().query<DisposedDocument>(`
    WITH disposed AS (
      SELECT a.id::text AS id, a.title FROM asset_register_items a
      WHERE a.user_id=$1 AND a.lifecycle_state IN ('disposed','transfer_pending')
        AND ($2='' OR a.register_id::text=$2)
        AND EXISTS (SELECT 1 FROM asset_lifecycle_events e WHERE e.owner_user_id=$1
          AND e.asset_register_item_id=a.id AND e.event_type='disposed')
      UNION
      SELECT e.asset_register_item_id::text, e.asset_snapshot_json->>'title'
      FROM asset_lifecycle_events e WHERE e.owner_user_id=$1 AND e.event_type='disposed'
        AND e.transfer_status='claimed' AND ($2='' OR e.register_id::text=$2)
    )
    SELECT d.id::text, d.title, d.document_type AS "documentType", d.file_name AS "fileName", d.notes,
      array_agg(DISTINCT coalesce(a.title,'Disposed asset')) AS assets
    FROM disposed a JOIN account_document_asset_links l ON l.asset_id=a.id
    JOIN account_documents d ON d.id=l.document_id AND d.user_id=$1
    WHERE d.deleted_at IS NULL AND ($3='' OR d.id::text=$3)
    GROUP BY d.id ORDER BY d.updated_at DESC,d.id
  `,[owner,registerId,documentId]);
  return rows;
}

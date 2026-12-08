import {disposedAssetsSql} from './disposed-document-scope';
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

export async function listDisposedDocuments(owner: string, registerId = '', documentId = '', includeRecoverable = false) {
  await Promise.all([ensureAccountDocumentTables(),ensureAssetLifecycleSchema()]);
  const {rows} = await getDb().query<DisposedDocument>(`
    WITH disposed AS (${disposedAssetsSql('$2')}
    )
    SELECT d.id::text, d.title, d.document_type AS "documentType", d.file_name AS "fileName", d.notes,
      array_agg(DISTINCT coalesce(a.title,'Disposed asset')) AS assets
    FROM disposed a JOIN account_document_asset_links l ON l.asset_id=a.id
    JOIN account_documents d ON d.id=l.document_id AND d.user_id=$1
    WHERE (d.deleted_at IS NULL OR ($4 AND d.deleted_at > now() - interval '90 days')) AND ($3='' OR d.id::text=$3)
    GROUP BY d.id ORDER BY d.updated_at DESC,d.id
  `,[owner,registerId,documentId,includeRecoverable]);
  return rows;
}

export async function listDisposedVaultAssets(owner: string, registerId: string) {
  await ensureAssetLifecycleSchema();
  const {rows} = await getDb().query<{id:string; title:string}>(`
    SELECT id, coalesce(max(title),'Disposed asset') AS title
    FROM (${disposedAssetsSql('$2')}) assets GROUP BY id ORDER BY lower(coalesce(max(title),'Disposed asset')), id
  `, [owner,registerId]);
  return rows.map(asset => ({...asset, meta: 'Disposed asset'}));
}

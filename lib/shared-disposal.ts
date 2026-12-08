import { getDb } from './db';
import { getServerSession } from './auth-session';

export async function sharedDisposal(token:string) {
  const session=await getServerSession({requireActive:true,allowBusinessWorkspace:true});
  if (!session?.user.emailVerified || !session.user.email || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(token)) return null;
  const rows=await getDb().query(`SELECT e.owner_user_id AS owner,e.asset_register_item_id AS "assetId",
    e.asset_snapshot_json->>'title' AS title,e.reason,e.effective_date::text AS day,e.amount_ex_vat::float8 AS amount,
    CASE WHEN e.source_document_reference=s.document_id::text THEN s.document_id END AS "documentId"
    FROM disposal_record_shares s JOIN asset_lifecycle_events e ON e.id=s.event_id
    WHERE s.token=$1 AND s.recipient_email=lower($2) AND e.event_type='disposed'`,[token,session.user.email]);
  return rows.rows[0] ?? null;
}

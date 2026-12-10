import { randomUUID } from 'node:crypto';
import { getDb } from './db';
import { ensureAssetLifecycleSchema } from './asset-lifecycle';
import type { disposalGroupChange } from './disposal-groups';

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
type Change = ReturnType<typeof disposalGroupChange>;

function validChange(body: Change | null): body is Change {
  if (!body || !(body.groupId === null || typeof body.groupId === 'string' && (uuid.test(body.groupId) || body.groupId.startsWith('legacy:')))
    || !(body.registerId === null || typeof body.registerId === 'string' && uuid.test(body.registerId))
    || typeof body.flagged !== 'boolean' || !Array.isArray(body.members) || !body.members.length) return false;
  if (!body.members.every(m => m && typeof m.id === 'string' && uuid.test(m.id) && typeof m.version === 'string' && /^\d+$/.test(m.version)
    && (m.position === null || Number.isSafeInteger(m.position) && m.position >= 0 && m.position < body.members.length)
    && typeof m.primary === 'boolean' && typeof m.counted === 'boolean' && (!m.primary || m.counted && m.position !== null))) return false;
  const kept = body.members.filter(m => m.position !== null);
  return new Set(body.members.map(m => m.id.toLowerCase())).size === body.members.length
    && new Set(kept.map(m => m.position)).size === kept.length
    && kept.filter(m => m.primary).length <= 1
    && (body.name === null ? !!body.groupId && kept.length === 0
      : typeof body.name === 'string' && !!body.name.trim() && body.name.trim().length <= 80 && kept.length > 0);
}

export async function writeDisposalGroup(owner: string, body: Change | null) {
  if (!validChange(body)) return { status: 400, body: { error: 'Invalid disposal group selection.' } };
  await ensureAssetLifecycleSchema();
  const groupId = body.groupId && uuid.test(body.groupId) ? body.groupId : randomUUID();
  // Lock the affected events in order. A missing, restored, newly added or stale member cancels the whole write.
  const result = await getDb().query(`
    WITH requested AS (
      SELECT * FROM jsonb_to_recordset($2::jsonb) r(id uuid, version text, position int, "primary" boolean, counted boolean)
    ), eligible AS MATERIALIZED (
      SELECT e.id, e.xmin::text AS version, coalesce(e.disposal_group_details->>'id', 'legacy:' || e.disposal_group_name) AS previous_group,
        coalesce(a.register_id, e.register_id) AS register_id
      FROM asset_lifecycle_events e
      LEFT JOIN asset_register_items a ON a.id=e.asset_register_item_id AND a.user_id=$1 AND e.transfer_status IS DISTINCT FROM 'claimed'
      WHERE e.owner_user_id=$1 AND e.event_type='disposed'
        AND (e.id IN (SELECT id FROM requested) OR coalesce(e.disposal_group_details->>'id', 'legacy:' || e.disposal_group_name)=$3)
        AND (e.transfer_status='claimed' OR (a.lifecycle_state IN ('disposed','transfer_pending')
          AND e.id=(SELECT latest.id FROM asset_lifecycle_events latest
            WHERE latest.owner_user_id=$1 AND latest.asset_register_item_id=a.id AND latest.event_type='disposed'
            ORDER BY latest.created_at DESC,latest.id DESC LIMIT 1)))
      ORDER BY e.id FOR UPDATE OF e
    ), checked AS (
      SELECT r.* FROM requested r JOIN eligible e ON e.id=r.id AND e.version=r.version
      WHERE (r.position IS NOT NULL OR e.previous_group=$3) AND ($6::uuid IS NULL OR e.register_id=$6)
    )
    UPDATE asset_lifecycle_events e SET
      disposal_group_name=CASE WHEN r.position IS NOT NULL THEN $4::text END,
      disposal_group_details=CASE WHEN r.position IS NOT NULL THEN jsonb_build_object(
        'id',$5::text,'registerId',$6::uuid,'flagged',$7::boolean,'primary',r."primary",'counted',r.counted,'position',r.position) END
    FROM checked r WHERE e.id=r.id AND (SELECT count(*) FROM checked)=(SELECT count(*) FROM requested)
      AND (SELECT count(*) FROM eligible)=(SELECT count(*) FROM requested)
      AND ($3::text IS NULL OR EXISTS (SELECT FROM eligible WHERE previous_group=$3))
  `, [owner, JSON.stringify(body.members), body.groupId, body.name?.trim() ?? null, groupId, body.registerId, body.flagged]);
  if (result.rowCount !== body.members.length) {
    return { status: 409, body: { error: 'The group or selection has changed. Refresh the register and try again.' } };
  }
  return { status: 200, body: { ok: true, group: { id: groupId } } };
}

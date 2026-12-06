import type {PoolClient} from 'pg';
import {randomUUID} from 'node:crypto';
import {PaperworkValidationError} from './register-paperwork';

export async function scheduleMembers(db:Pick<PoolClient,'query'>, owner:string, assetId:string) {
  const {rows}=await db.query<{entry_id:string;asset_id:string}>(`SELECT m.entry_id,m.asset_id
    FROM insurance_schedule_members anchor JOIN insurance_schedule_members m USING(owner_id,entry_id)
    JOIN asset_register_items a ON a.id=m.asset_id AND a.user_id=m.owner_id AND a.lifecycle_state='active'
    WHERE anchor.owner_id=$1 AND anchor.asset_id=$2 ORDER BY m.asset_id`,[owner,assetId]);
  return {entryId:rows[0]?.entry_id,ids:rows.map(row=>row.asset_id)};
}

// The caller holds the owner's schedule-membership lock throughout this transaction.
export async function updateScheduleMembers(db:PoolClient,owner:string,assetId:string,ids:string[],expected:string) {
  const current=await scheduleMembers(db,owner,assetId);
  if (current.ids.join(',')!==expected) throw Error('Another user updated the grouped assets. Reopen to review the selection.');
  if (!ids.includes(assetId)) throw new PaperworkValidationError('Include the asset you are editing.');
  const entryId=current.entryId ?? randomUUID();
  const valid=await db.query(`SELECT a.id FROM asset_register_items a LEFT JOIN insurance_schedule_members m ON m.asset_id=a.id
    WHERE a.user_id=$1 AND a.lifecycle_state='active' AND a.id=ANY($2::uuid[])
      AND (m.asset_id IS NULL OR (m.owner_id=$1 AND m.entry_id=$3)) FOR KEY SHARE OF a`,[owner,ids,entryId]);
  if (valid.rows.length!==ids.length) throw new PaperworkValidationError('Choose active assets from your register that are available for this group.');
  await db.query('DELETE FROM insurance_schedule_members WHERE owner_id=$1 AND entry_id=$2 AND NOT(asset_id=ANY($3::uuid[]))',[owner,entryId,ids]);
  await db.query(`INSERT INTO insurance_schedule_members(owner_id,entry_id,asset_id)
    SELECT $1,$2,unnest($3::uuid[]) ON CONFLICT(asset_id) DO NOTHING`,[owner,entryId,ids]);
  return {entryId,ids,removed:current.ids.filter(id=>!ids.includes(id))};
}

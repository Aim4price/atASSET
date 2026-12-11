import type {PoolClient} from 'pg';
import {insurancePolicyKey} from './insurance-policy-key';
import {PaperworkValidationError, type Answers} from './register-paperwork';

export async function readPolicyPremiums(db: Pick<PoolClient,'query'>, owner: string, keys: string[], asAt?: string) {
  const premiums = new Map<string, {policyPremium:string; policyPremiumPeriod:string}>();
  if (!keys.length) return premiums;
  const {rows} = await db.query(`SELECT requested.key, latest.amount::text, latest.period
    FROM unnest($2::text[]) requested(key)
    JOIN LATERAL (SELECT h.amount,h.period FROM insurance_policy_premium_history h
      WHERE h.owner_id=$1 AND md5(h.policy_key)=md5(requested.key) AND h.policy_key=requested.key
        AND ($3::date IS NULL OR h.recorded_at < (($3::date + 1)::timestamp AT TIME ZONE 'Africa/Johannesburg'))
      ORDER BY h.id DESC LIMIT 1) latest ON latest.amount IS NOT NULL`, [owner,keys,asAt || null]);
  for (const row of rows) premiums.set(row.key,{policyPremium:row.amount,policyPremiumPeriod:row.period});
  return premiums;
}

// Called inside the same owner-level insurance lock and transaction as the asset edit.
export async function writePolicyPremium(db: PoolClient, owner: string, current: Answers, patch: Answers, expected?: Answers) {
  const next = {...current,...patch};
  const key = insurancePolicyKey(next);
  if (next.insuranceStatus!=='Insured' || !key)
    throw new PaperworkValidationError('Enter the insurer and policy number for this insured asset before saving a policy premium.');
  const samePolicy = key===insurancePolicyKey(current);
  if (!expected || insurancePolicyKey(expected)!==insurancePolicyKey(current))
    throw Error('Another user updated the policy details. Reopen the section to review them.');
  const saved = (await readPolicyPremiums(db,owner,[key])).get(key);
  if (!samePolicy && saved)
    throw new PaperworkValidationError('This policy already has a premium. Clear the premium field and save the policy details to load it.');
  if (samePolicy && ((saved?.policyPremium || '')!==expected.policyPremium || (saved?.policyPremiumPeriod || '')!==expected.policyPremiumPeriod))
    throw Error('Another user updated the policy premium. Reopen the section to review it.');
  if (!patch.policyPremium && !saved) return;
  await db.query('INSERT INTO insurance_policy_premium_history(owner_id,policy_key,amount,period) VALUES($1,$2,$3,$4)',
    [owner,key,patch.policyPremium || null,patch.policyPremiumPeriod || null]);
}

import type {Answers} from './register-paperwork';

// Explicit schedule entries have a stable identity. Older unlinked records use policy identifiers.
export function insuranceGroupScope(assetId: string, answers: Answers) {
  if (answers.scheduleEntryId) return ['', '', '', 'schedule:'+answers.scheduleEntryId];
  const clean = (value: string | undefined) => (value || '').trim().toLowerCase();
  const insurer = clean(answers.insuranceInsurerName);
  const policy = clean(answers.insurancePolicyNumber);
  return [insurer, policy, clean(answers.group), insurer && policy ? '' : assetId];
}

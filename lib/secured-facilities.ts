import type {Answers} from './register-paperwork';
import {ownFinancePledge, pledgePurposes} from './asset-finance-status';

export const pledgeLabels: Record<string, string> = {
  [ownFinancePledge]: 'Finance for this asset',
  'An overdraft': 'A bank overdraft',
  'Another loan or facility': 'Another loan or credit facility',
  Unsure: 'I’m not sure',
};

type SecuredFacility = {purpose: string; description: string; holder: string; reference: string};

// The first facility uses the original paperwork fields so older records and clients round-trip.
export function additionalFacilities(raw = ''): SecuredFacility[] {
  if (!raw) return [];
  const rows: unknown = JSON.parse(raw);
  if (!Array.isArray(rows)) throw Error('Enter a valid list of additional facilities.');
  return rows.map((row: Partial<SecuredFacility> | null) => {
    if (!row || typeof row.purpose !== 'string' || !pledgePurposes.includes(row.purpose) || row.purpose === 'Unsure') {
      throw Error('Choose a facility type for each additional facility.');
    }
    const {purpose, description, holder, reference} = row;
    function detail(text: unknown) {
      if (typeof text !== 'string' || text.length > 2000) throw Error('Enter a valid facility detail.');
      return text.trim();
    }
    return {purpose, description: purpose === 'Another loan or facility' ? detail(description) : '',
      holder: detail(holder), reference: detail(reference)};
  });
}

export function pledgeOnDate(released: string, asAt = new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Johannesburg'})) {
  return released <= asAt ? 'No' : 'Yes';
}

// Project the former facility list once. Keep its references for reports and allow later holder edits.
export function readFinanceSecurity(saved: Answers, asAt?: string): Answers {
  const answers = {...saved};
  if (answers.released) answers.pledged = pledgeOnDate(answers.released, asAt);
  if (answers.securityFacilities) {
    const names = (answers.securityHolder || '').split(/\s*\+\s*/).filter(Boolean);
    for (const {holder} of additionalFacilities(answers.securityFacilities)) {
      if (holder && !names.some(name=>name.toLowerCase()===holder.toLowerCase())) names.push(holder);
    }
    answers.securityHolder = names.join(' + ');
    answers.legacySecuredFacilities = answers.securityFacilities;
  }
  delete answers.securityFacilities;
  return answers;
}

export function financeAnswerText(key: string, value = '') {
  if (key === 'securityFacilities' || key === 'legacySecuredFacilities') return additionalFacilities(value).map(facility =>
    [pledgeLabels[facility.purpose], facility.description, facility.holder, facility.reference].filter(Boolean).join(' · ')
  ).join('; ');
  return key === 'securityPurpose' ? pledgeLabels[value] || value : value;
}

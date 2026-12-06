import {ownFinancePledge, pledgePurposes} from './asset-finance-status';

export const pledgeLabels: Record<string, string> = {
  [ownFinancePledge]: 'Finance for this asset',
  'An overdraft': 'A bank overdraft',
  'Another loan or facility': 'Another loan or credit facility',
  Unsure: 'I’m not sure',
};

export type SecuredFacility = {purpose: string; description: string; holder: string; reference: string};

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

export function financeAnswerText(key: string, value = '') {
  if (key === 'securityFacilities') return additionalFacilities(value).map(facility =>
    [pledgeLabels[facility.purpose], facility.description, facility.holder, facility.reference].filter(Boolean).join(' · ')
  ).join('; ');
  return key === 'securityPurpose' ? pledgeLabels[value] || value : value;
}

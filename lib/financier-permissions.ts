// Saved links used one agreement action and implicitly shared the finance note with figures.
export type FinancierGrant = {
  roleActions?: readonly string[] | null;
  documentIds?: readonly string[] | null;
  includeFinanceFigures?: boolean | null;
  financeSharingVersion?: number | null;
};

export const collateralPermissions = ['showInsuranceStatus', 'showInsuredAmount', 'showLicenceStatus'] as const;

export function isFinanceReadPermission(key:string) {
  return key==='viewDocuments' || key==='viewNote' || collateralPermissions.some(permission=>permission===key);
}

export function financierActions(details: FinancierGrant): string[] {
  const actions = new Set(details.roleActions ?? []);
  actions.delete('history');
  if ((details.financeSharingVersion ?? 1) < 2) {
    if (actions.delete('agreement')) {
      for (const key of ['agreementDetails','agreementTerms','security']) actions.add(key);
      if (details.includeFinanceFigures !== false) actions.add('editNote');
    }
    if (actions.delete('settle')) {
      actions.add('settlement');
      actions.add('release');
    }
    if (actions.delete('balance')) actions.add('statement');
    if (actions.has('assetIdentity')) actions.add('serialNumber');
    if (details.includeFinanceFigures !== false) actions.add('viewNote');
  }
  if (Array.isArray(details.documentIds)) actions.delete('viewDocuments');
  if (actions.has('editNote')) actions.add('viewNote');
  return [...actions];
}

export function sharesFinanceNote(details: FinancierGrant) {
  return financierActions(details).includes('viewNote');
}

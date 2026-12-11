import {insuranceCoverProfile, insuranceStatusLabel, liabilityOnly} from './asset-insurance-cover';
import type {AssetRegisterItem} from './asset-register-db';
import {insuranceSchedule} from './insurance-schedule';
import {licenceLabels, reportedLicenceStatus} from './licence-share-readiness';
import type {ReportRow} from './register-audience-report';
import type {Answers} from './register-paperwork';

export function financierCollateral(asset:AssetRegisterItem, insurance:Answers, licence:Answers, actions:readonly string[], date:string, historical:boolean):ReportRow {
  const row:ReportRow={};
  if (actions.includes('showLicenceStatus')) {
    const source=historical ? {kind:asset.kind,specsJson:licence} : asset;
    const status=reportedLicenceStatus(source,date);
    if (status!=='not_applicable') row['Licence status']=licenceLabels[status];
  }
  if (!actions.includes('showInsuranceStatus') && !actions.includes('showInsuredAmount')) return row;
  const status=insuranceStatusLabel(historical ? {specsJson:insurance} : asset);
  const liability=liabilityOnly({...insurance,coverProfile:insurance.coverProfile || insuranceCoverProfile(asset)});
  const grouped=insurance.listing==='Under a group';
  if (actions.includes('showInsuranceStatus') && status!=='Not applicable') {
    row['Insurance status']=status==='Insured' && liability ? 'Liability only'
      : status==='Insured' && grouped ? 'Group cover' : status;
  }
  if (!actions.includes('showInsuredAmount') || status!=='Insured' || liability) return row;
  if (grouped && !insurance.assetGroupAmount?.trim() && !insurance.scheduledAmount?.trim()) return row;
  const schedule=historical ? insuranceSchedule(insurance,insurance.insuredValueExVat,insurance)
    : insuranceSchedule(insurance,asset.insuredValueExVat,asset.specsJson);
  // Only the amount assigned to this asset can be shared, including on a group schedule.
  const value=grouped ? schedule.assetGroupAmount : schedule.scheduledAmount;
  if (value==null || value.trim()==='' || !Number.isFinite(Number(value)) || Number(value)<0) return row;
  const basis=schedule.vatBasis;
  const key=basis==='Including VAT' ? 'Insured for incl. VAT' : basis==='Excluding VAT' ? 'Insured for excl. VAT'
    : basis==='No VAT' ? 'Insured for (no VAT)' : 'Insured for (VAT basis to confirm)';
  row[key]=Number(value);
  return row;
}

'use client';

import type {PaperworkSection} from '../lib/register-paperwork';
import {assetFinanceStatus, financeQuestionApplies, financeLabels} from '../lib/asset-finance-status';
import {canDepreciate, treatmentLabel} from '../lib/accounting-paperwork';
import {liabilityOnly} from '../lib/asset-insurance-cover';
import {licenceExpiryNotice} from '../lib/licence-summary';
import {licenceCanRenew} from '../lib/licence-share-readiness';
import {usePaperworkRecord} from './RegisterPaperworkRecord';
import type {AssetStatusDraft} from './AssetPaperworkFields';
import {financeSectionSummary, type FinanceOverviewContext, type FinanceSection} from './FinancePaperworkOverview';
import {insuranceTile, insuredAmountCaption, type InsuranceOverviewContext, type InsuranceSection} from './insurance-paperwork-overview';
import {accountingTile, type AccountingSection} from './accounting-paperwork-overview';
import type {SectionSummary} from './PaperworkSectionOverview';
import AssetUpdateSectionIcon from './asset-register/AssetUpdateSectionIcon';
import RegisterActionButton from './asset-register/RegisterActionButton';
import actions from './leads/ManageActionGrid.module.css';
import styles from '../app/asset-register/page.module.css';
import ui from './AssetPaperworkFields.module.css';

type Section = Exclude<PaperworkSection,'accounting'>;
const labels = {finance:'Finance', insurance:'Insurance', license:'Licence', accounting:'Accounting'};
const noDocuments = {documents:0,queuedDocuments:0};

function nextAction(tiles:SectionSummary[]) {
  return (tiles.find(tile=>tile.state==='partial') ?? tiles.find(tile=>tile.state==='deferred'))?.caption;
}

export default function PaperworkHub({assetId,draft,summaries,showLicence,busy,onOpen,financeContext,insuranceContext}: {
  assetId?:string; draft:AssetStatusDraft; summaries:Record<Section,string>; showLicence:boolean; busy:boolean;
  onOpen:(section:PaperworkSection)=>void; financeContext?:FinanceOverviewContext; insuranceContext?:InsuranceOverviewContext;
}) {
  const base = assetId && '/api/asset-register/'+encodeURIComponent(assetId)+'/paperwork?section=';
  const finance = usePaperworkRecord(base && base+'finance','finance');
  const insurance = usePaperworkRecord(base && base+'insurance','insurance');
  const accounting = usePaperworkRecord(base && base+'accounting','accounting');
  const hints:Partial<Record<PaperworkSection,string>> = {};
  const captions = {...summaries,accounting:accounting.error ? 'Open to review' : 'Loading…'};

  if (finance.loaded) {
    const status = assetFinanceStatus({specsJson:{financeStatus:draft.financeStatus}});
    const topics:FinanceSection[] = ['Finance status'];
    if (status==='yes' || status==='paid') topics.push('Agreement details');
    if (financeQuestionApplies('pledged',financeLabels[status],draft.financeType==='bulk_group')) topics.push('Security');
    if (status==='yes' && draft.financeType==='bulk_group') topics.push('Shared facility');
    if (status==='yes' && ['asset_specific','bulk_group'].includes(draft.financeType)) topics.push('Agreement terms','Repayments');
    hints.finance = nextAction(topics.map(topic=>financeSectionSummary(topic,draft,status,finance.saved,{
      ...noDocuments,savedDraft:draft,statusRecorded:status!=='unknown',...financeContext,repayments:finance.repayments,
    })));
  }
  if (insurance.loaded) {
    const a = insurance.saved;
    const topics:InsuranceSection[] = ['Insurance status'];
    if (a.insuranceStatus==='Insured') {
      const amount = a.listing==='Under a group' ? a.assetGroupAmount ?? a.scheduledAmount : a.scheduledAmount;
      if (amount) captions.insurance = insuredAmountCaption(amount,a.vatBasis);
      topics.push('Policy schedule','Policy details');
      if (a.listing==='Under a group') topics.push('Group cover');
      else if (a.listing==='Individually' && !liabilityOnly(a)) topics.push('Sum insured');
      topics.push('Policy terms & limits','Cover terms');
    }
    const recorded = Boolean(insuranceContext?.statusRecorded || a.insuranceStatus==='Insured');
    hints.insurance = nextAction(topics.map(topic=>insuranceTile(topic,a,recorded,{
      ...noDocuments,statusRecorded:recorded,...insuranceContext,
    })));
  }
  if (accounting.loaded) {
    const a = accounting.saved;
    captions.accounting = a.treatment==='Needs review' ? 'Ask my accountant' : treatmentLabel(a.treatment,a.customTreatment) || 'Choose treatment';
    const topics:AccountingSection[] = ['Accounting treatment'];
    if (a.treatment && a.treatment!=='Needs review') {
      topics.push('Acquisition details','Asset status');
      if (canDepreciate(a.treatment)) {
        topics.push('Depreciation setup');
        if (a.depreciates==='Yes' && a.method) topics.push('Depreciation terms');
      }
      if (a.disposition==='Disposed') topics.push('Disposal details');
      topics.push('Value in your accounts');
    }
    hints.accounting = nextAction(topics.map(topic=>accountingTile(topic,a,noDocuments)));
    if (!a.treatment) captions.accounting = '';
  }
  const expired = showLicence && (licenceExpiryNotice(draft.licenseStatus,draft.licenseRenewalDate) ||
    (draft.licenseStatus==='expired' ? 'Disc expired' : ''));
  if (assetId && showLicence) {
    if (expired) {
      hints.license = expired;
      captions.license = draft.licenseRegistrationNumber;
    } else if (!draft.licenseStatusConfirmed && draft.licenseStatus!=='yes') {
      hints.license = 'Confirm the licence status';
    } else if (licenceCanRenew(draft.licenseStatus)) {
      if (!draft.licenseRenewalDate) hints.license = 'Add the disc expiry date';
      else if (!draft.licenseRegistrationNumber) hints.license = 'Add the registration number';
    } else if (draft.licenseStatus==='unknown') hints.license = 'Confirm the licence status';
  }

  const sections:PaperworkSection[] = ['finance','insurance',...(showLicence ? ['license' as const] : []),...(assetId ? ['accounting' as const] : [])];
  const settled = [finance,insurance,accounting].every(record=>record.loaded || record.error);
  const priority = expired ? 'license' : settled ? sections.find(section=>hints[section]) : undefined;
  return <div className={`${styles.assetUpdateMenuBody} ${styles.ownerCommandModal} ${actions.paperworkHub}`}>
    <div className={`${styles.optionsGrid} ${styles.assetOptionsGrid} ${styles.ownerCommandGrid} ${actions.grid}`} data-manage-actions>
      {sections.map(section=><RegisterActionButton key={section} className={`${styles.optionActionButton} ${styles.ownerCommandAction}`}
        data-manage-action={section} disabled={busy} onClick={()=>onOpen(section)}>
        <AssetUpdateSectionIcon section={section} className={styles.buttonIcon}/>
        <span><strong>{labels[section]}</strong><small className={ui.hubCaption}>
          {captions[section]}{hints[section] && <>{captions[section] && ' · '}
            {priority===section && <i aria-hidden="true" className={ui.priorityDot}/>}
            {hints[section]}</>}
        </small></span>
      </RegisterActionButton>)}
    </div>
  </div>;
}

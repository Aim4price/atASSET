import type {Answers} from '../lib/register-paperwork';
import {agriculturalMotor, liabilityOnly} from '../lib/asset-insurance-cover';
import {formatInsuranceExcess} from '../lib/insurance-excess';
import {formatCurrencyInput} from '../lib/grouped-currency';
import {scheduleVatLabel} from '../lib/insurance-schedule';
import {coverTerms} from '../lib/insurance-cover-terms';
import type {SectionSummary, SectionTile} from './PaperworkSectionOverview';

const icons = {
  'Insurance status':'briefcase', 'Policy schedule':'receipt', 'Policy details':'briefcase',
  'Sum insured':'tag', 'Group cover':'box', 'Policy terms & limits':'receipt', 'Cover terms':'receipt', 'Usual location':'place', Notes:'receipt', Documents:'box',
} as const;
export type InsuranceSection = keyof typeof icons;
export type InsuranceOverviewContext = {statusRecorded:boolean; documents:number; queuedDocuments:number; draft?:boolean};

const ready = (caption:string):SectionSummary=>({state:'optional',caption});
const deferred = (caption:string):SectionSummary=>({state:'deferred',caption});
const partial = (caption:string):SectionSummary=>({state:'partial',caption});
const complete = (caption:string):SectionSummary=>({state:'complete',caption});
const rand = (value:string) => 'R '+formatCurrencyInput(value);

export function insuredAmountCaption(amount:string, basis:string) {
  return 'Insured for '+rand(amount)+' '+scheduleVatLabel(basis);
}

export function insuranceTile(title: InsuranceSection, a: Answers, recorded: boolean, context:InsuranceOverviewContext): SectionTile<InsuranceSection> {
  const covers = (a.cover || '').split('\n').filter(Boolean);
  function summary(): SectionSummary {
    switch (title) {
      case 'Insurance status':
        if (!recorded) return partial('Choose the current cover status');
        if (!a.insuranceStatus || a.insuranceStatus==='Unknown') return deferred('Insurance status to confirm');
        return complete([a.insuranceStatus, a.insuranceStatus==='Insured' && a.listing && a.listing!=='Unknown' && (a.listing==='Under a group' ? 'Listed together' : a.listing)].filter(Boolean).join(' · '));
      case 'Policy schedule':
        if (a.listing==='Unknown') return deferred('Policy listing to confirm');
        if ( (!a.listing && (a.section || covers.length))) return partial('Confirm how the asset is listed');
        if (!a.listing) return partial('Choose listing and cover');
        if (!covers.length) return partial('Add the cover shown on the schedule');
        if (covers.includes(agriculturalMotor)) {
          if (a.agriculturalMotorLevel==='To confirm') return deferred('Motor cover level to confirm');
          if (!a.agriculturalMotorLevel) return partial('Confirm the agricultural motor cover level');
          if (covers.length===1) return complete(agriculturalMotor+' · '+a.agriculturalMotorLevel);
        }
        return complete((a.listing==='Under a group' ? 'Listed together' : a.listing)+' · '+(covers.length===1 ? covers[0] : covers.length+' covers'));
      case 'Policy details':
        if (!a.insuranceInsurerName && !a.insurancePolicyNumber && !a.insuranceRenewalDate) return partial('Add insurer and policy number');
        if (!a.insuranceInsurerName) return partial('Add the insurer');
        if (!a.insurancePolicyNumber) return partial('Add the policy number');
        return complete(a.insuranceInsurerName+' · '+a.insurancePolicyNumber);
      case 'Sum insured':
        if (!a.scheduledAmount) return partial('Add this asset’s scheduled amount');
        if (a.vatBasis==='Unknown') return deferred('Sum insured VAT basis to confirm');
        if (!a.vatBasis) return partial('Confirm the VAT basis');
        return complete(rand(a.scheduledAmount)+' '+scheduleVatLabel(a.vatBasis));
      case 'Group cover':
        if (a.groupLimit && !a.group?.trim()) return partial('Add the reference for the group limit');
        if (a.group) return complete(a.group+(a.groupLimit ? ' · Group limit '+rand(a.groupLimit) : ''));
        if (a.groupAssetIds?.includes(',')) return complete(a.groupAssetIds.split(',').length+' assets listed together');
        return ready('Add an asset share or group limit');
      case 'Policy terms & limits':
        if (liabilityOnly(a) && !a.liabilityLimit) return partial('Add the liability limit from the schedule');
        if (a.basis==='Unsure') return deferred('Valuation basis to confirm');
        return a.basis || a.excess || a.liabilityLimit ? complete([a.basis,a.excess && 'Excess '+formatInsuranceExcess(a.excess),a.liabilityLimit && 'Liability limit '+rand(a.liabilityLimit)].filter(Boolean).join(' · ')) : ready('Add valuation basis, excess or liability limit');
      case 'Cover terms': {
        const terms=coverTerms(a.coverTerms).filter(term=>covers.includes(term.cover));
        const valueTerms=terms.filter(t=>!liabilityOnly({...a,cover:t.cover}));
        const missing=valueTerms.find(t=>t.basis==='First loss' && !t.limit && !t.percent);
        if (missing) return partial(covers.length===1 ? 'Add the first-loss amount or percentage' : missing.cover+' · Add first-loss limit');
        if (valueTerms.some(t=>t.basis==='To confirm')) return deferred('Cover limit basis to confirm');
        if (covers.length===1 && valueTerms[0]?.basis) {
          const term=valueTerms[0];
          return complete([term.cover===agriculturalMotor && a.agriculturalMotorLevel,term.basis,term.limit && rand(term.limit),term.percent && term.percent+'%'].filter(Boolean).join(' · '));
        }
        if (terms.length) return complete('Terms recorded for '+terms.length+(terms.length===1?' cover':' covers'));
        return ready('Add a cover limit or special terms');
      }
      case 'Usual location': return a.usualLocation ? complete(a.usualLocation) : ready('Confirm the insured location');
      case 'Notes': return a.insuranceNote?.trim() ? complete(a.insuranceNote.trim()) : ready('Add an insurance note');
      case 'Documents':
        if (context.queuedDocuments) return partial('Documents awaiting upload');
        return context.documents ? complete(context.documents+(context.documents===1?' document attached':' documents attached')) : ready('Attach policy documents');
    }
  }
  const detail = summary();
  if (context.draft && detail.state==='complete' && title!=='Documents') {
    return {title,icon:icons[title],...partial(detail.caption+' · Save with asset')};
  }
  return {title,icon:icons[title],...detail};
}

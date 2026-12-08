'use client';

import {estimateBalance,monthlyInstalmentProposal,monthlyInstalmentToReview,isDated,localFinanceDay,rand,type RepaymentData} from '../lib/finance-repayments';
import {financePaperworkLabel, financeLabels, ownFinancePledge, type AssetFinanceStatus} from '../lib/asset-finance-status';
import type {Answers} from '../lib/register-paperwork';
import type {AssetStatusDraft} from './AssetPaperworkFields';
import PaperworkSectionOverview, {type SectionSummary} from './PaperworkSectionOverview';

const sections = {
  'Finance status': 'receipt', 'Agreement details': 'briefcase', 'Agreement terms': 'receipt', 'Shared facility': 'box',
  Security: 'key', Repayments: 'clock', Notes: 'receipt', Documents: 'box',
} as const;
export type FinanceSection = keyof typeof sections;
export type FinanceOverviewContext = {
  repayments?: RepaymentData;
  savedDraft?: AssetStatusDraft;
  statusRecorded: boolean;
  documents: number;
  queuedDocuments: number;
  facility?: {members: number; changed: boolean};
};
const ready = (caption: string): SectionSummary => ({state:'ready', caption});
const optional = (caption:string):SectionSummary => ({state:'optional',caption});
const deferred = (caption:string):SectionSummary => ({state:'deferred',caption});
const partial = (caption: string): SectionSummary => ({state:'partial', caption});
const complete = (caption: string): SectionSummary => ({state:'complete', caption});

export function financeSectionSummary(section: FinanceSection, draft: AssetStatusDraft, status: AssetFinanceStatus, a: Answers, context: FinanceOverviewContext): SectionSummary {
  const group = draft.financeType === 'bulk_group';
  const saved = context.savedDraft;
  const lender = draft.financierName.trim();
  const coverage = group ? 'Several assets' : draft.financeType === 'asset_specific' ? 'This asset only' : '';
  const pending = (keys: (keyof AssetStatusDraft)[]) => !saved || keys.some(key => saved[key] !== draft[key]);
  switch (section) {
    case 'Finance status':
      if (status === 'unknown') return context.statusRecorded ? deferred('Finance status to confirm') : partial('Choose finance status');
      if (status==='not_applicable' && !draft.financeUseReason) return partial('Choose why this asset is on your register');
      if (pending(status === 'yes' ? ['financeStatus','financeType'] : status==='not_applicable' ? ['financeStatus','financeUseReason'] : ['financeStatus'])) return partial(financeLabels[status] + ' · Awaiting save');
      return complete([financePaperworkLabel(status,draft.financeUseReason), status === 'yes' && coverage].filter(Boolean).join(' · '));
    case 'Agreement details':
      if (status==='yes' && !coverage) return draft.financeType==='unknown' ? deferred('Agreement scope to confirm') : partial('Choose which assets the agreement covers');
      if (!lender) return partial('Add the financier name');
      if (pending(['financierName','financeReferenceNumber','financeType'])) return partial('Agreement details awaiting save');
      return complete([lender, draft.financeReferenceNumber].filter(Boolean).join(' · '));
    case 'Agreement terms': {
      if (context.repayments?.needsFacility) return deferred('Choose the assets on the shared facility');
      const plan = context.repayments?.plan;
      if (plan && !plan.revolving && !monthlyInstalmentProposal(plan)) {
        return partial('Enter agreement terms');
      }
      const original = group ? plan?.original : draft.financeOriginalAmountExVat;
      const rate = group ? plan?.rate : draft.financeInterestRatePercent;
      const caption = [original && rand(original.replace(/\s/g,'')), rate && Number(rate)+'% interest'].filter(Boolean).join(' · ');
      if (caption) return complete(caption);
      if (a.agreementStart || a.agreementEnd || (!group && draft.financeTermMonths)) return complete('Agreement terms recorded');
      return optional('Add the original loan amount, interest rate and dates');
    }
    case 'Shared facility': {
      const facility = context.facility;
      if (!facility && context.repayments?.shared && !context.repayments.needsFacility) return complete('Shared facility recorded');
      if (!facility) return ready('Open shared facility details');
      if (facility.members < 2) return partial('Choose at least two assets');
      if (facility.changed || pending(['financeType','financeStatus'])) return partial('Save the shared facility');
      return complete(facility.members + ' assets on this facility');
    }
    case 'Security': {
      if (a.pledged === 'No') return complete(a.released ? 'Released · ' + a.released : 'No current pledge');
      if (a.pledged === 'Yes' && a.released) return complete('Release scheduled · ' + a.released);
      if (a.pledged === 'Unknown') return deferred('Pledge to confirm with lender');
      if (a.pledged !== 'Yes') return partial('Confirm whether this asset is pledged');
      if (a.securityPurpose==='Unsure') return deferred('Security purpose to confirm');
      if (!a.securityPurpose) return partial('Confirm what the asset secures');
      if (a.securityPurpose === 'Another loan or facility' && !a.securityPurposeOther) return partial('Describe the secured facility');
      if (a.securityAmountBasis === 'Amount stated' && !a.securityAmount) return partial('Add the secured amount');
      if (a.securityAmountBasis === 'Unknown') return deferred('Secured amount to confirm');
      return complete(a.securityPurpose === 'An overdraft' ? 'Pledged against an overdraft' :
        a.securityPurpose === ownFinancePledge ? 'Secures this finance agreement' : a.securityPurposeOther || a.securityPurpose);
    }
    case 'Repayments': {
      const data=context.repayments;
      if (data?.needsFacility) return deferred('Save the shared facility');
      if (data && monthlyInstalmentToReview(data)) return ready('Review monthly instalment');
      if (data?.statement.amount && !data.statement.day) return partial('Add the statement date');
      if (data?.statement.day && !data.statement.amount) return partial('Add the outstanding balance');
      if (data?.plan.revolving) return data.statement.amount ? complete('Statement balance · '+rand(data.statement.amount)) : partial('Enter a lender statement');
      const frequency=data?.plan.frequency || a.paymentFrequency;
      const amount=data?.plan.instalment ?? (frequency==='Monthly' ? draft.financeMonthlyPaymentExVat : a.scheduledInstalment);
      const count=data?.plan.dated.length || 0;
      const schedule=frequency && isDated(frequency) ? [frequency,count && (count+' dated '+(count===1 ? 'payment' : 'payments'))].filter(Boolean).join(' · ') :
        [amount && rand(amount),frequency?.toLowerCase()].filter(Boolean).join(' ');
      const estimate=data && estimateBalance(data,localFinanceDay());
      if (estimate && 'amount' in estimate) {
        const agreed=data?.agreed?.day===localFinanceDay() && data.agreed.amount===estimate.amount;
        const caption=[schedule,(agreed ? 'Agreed estimate ' : 'Estimated balance ')+rand(estimate.amount)].filter(Boolean).join(' · ');
        return agreed ? complete(caption) : ready(caption);
      }
      if (data?.statement.amount) return ready('Statement balance · '+rand(data.statement.amount));
      if (frequency==='Monthly' && !amount) return optional('Enter repayment details');
      return schedule ? partial(schedule) : optional('Set up repayments');
    }
    case 'Notes':
      if (!draft.financeNote.trim()) return optional('Add a finance note');
      if (pending(['financeNote'])) return partial('Finance note awaiting save');
      return complete(draft.financeNote.trim());
    case 'Documents':
      if (context.queuedDocuments) return partial('Documents awaiting upload');
      return context.documents ? complete(context.documents + (context.documents === 1 ? ' document attached' : ' documents attached')) :
        optional('Attach finance documents');
  }
}

export default function FinancePaperworkOverview({topics, draft, status, answers, context, busy, onOpen, lastSection}: {
  topics: FinanceSection[]; draft: AssetStatusDraft; status: AssetFinanceStatus; answers: Answers; context: FinanceOverviewContext;
  busy: boolean; onOpen: (topic: FinanceSection) => void; lastSection?: string;
}) {
  const tiles = topics.map(title=>({title, icon:sections[title], ...financeSectionSummary(title,draft,status,answers,context)}));
  return <PaperworkSectionOverview kind="Finance" tiles={tiles} busy={busy} onOpen={onOpen} lastSection={lastSection}/>;
}

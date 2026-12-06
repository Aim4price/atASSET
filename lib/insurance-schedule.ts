import {purchaseExVat} from './accounting-paperwork';
import type {Answers} from './register-paperwork';

// The schedule keeps the amount as entered. Other register editors use the exclusive column.
export function insuranceSchedule(saved: Answers, liveAmount: string | number | null | undefined) {
  const live = liveAmount == null ? '' : String(liveAmount);
  const previous = saved.insuredValueExVat;
  // The register stores whole rand. Rounding the saved net amount is not an edit to the schedule.
  const matchesLive = Number(previous) === Number(live) || Math.round(Number(previous)) === Number(live);
  const changedElsewhere = previous !== undefined && (
    (previous === '') !== (live === '') || !matchesLive
  );
  const scheduledAmount = changedElsewhere ? live : saved.scheduledAmount ?? live;
  const vatBasis = changedElsewhere && saved.listing !== 'Under a group'
    ? (live ? 'Excluding VAT' : '')
    : saved.vatBasis || (scheduledAmount ? 'Excluding VAT' : '');
  return {scheduledAmount, vatBasis};
}

export function scheduledAmountExVat(amount: string, basis: string) {
  if (!amount || !['Including VAT', 'Excluding VAT', 'No VAT'].includes(basis)) return '';
  return basis === 'Including VAT' ? purchaseExVat(amount) : amount;
}

export function scheduleVatLabel(basis: string) {
  if (basis === 'Including VAT') return 'incl. VAT';
  if (basis === 'Excluding VAT') return 'excl. VAT';
  if (basis === 'No VAT') return 'no VAT';
  return 'VAT basis to confirm';
}

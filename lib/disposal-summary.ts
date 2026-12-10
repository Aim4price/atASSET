import type { DisposalGroupDetails } from './disposal-groups';

export type DisposalSummary = {
  eventId: string;
  groupDetails?: DisposalGroupDetails | null;
  groupName?: string | null;
  version?: string;
  influence?: 'yes'|'no'|'unsure'|null;
  transferStatus?: string|null;
  reason: string;
  day: string;
  amount: number | null;
  note: string;
  documentId: string;
  pendingTransfer: boolean;
};

export function outcomeLabel(reason: string) {
  const label = reason.replace(/_/g, ' ');
  return label[0]?.toUpperCase() + label.slice(1);
}

export function disposalValue(details: DisposalSummary) {
  if (details.amount === null) return details.reason === 'sold' ? 'Sale price not recorded' : outcomeLabel(details.reason);
  const label = details.reason === 'sold' ? 'Sold for' : details.reason === 'traded_in' ? 'Trade-in value' : 'Proceeds';
  return label + ' R ' + new Intl.NumberFormat('en-GB',{maximumFractionDigits:2}).format(details.amount).replace(/,/g,' ');
}

export function disposalDate(details: DisposalSummary, label = outcomeLabel(details.reason)) {
  return label + ' on ' + new Intl.DateTimeFormat('en-GB', {day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(details.day + 'T00:00:00Z'));
}

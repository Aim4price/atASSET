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

const disposalAmountPrefixes: Record<string, string> = {
  sold: 'Sold for',
  traded_in: 'Traded In for',
  scrapped: 'Scrapped for',
  written_off: 'Recovered',
};

export function disposalShowsAmount({ reason, amount }: DisposalSummary) {
  return amount !== null && !(reason === 'written_off' && amount === 0);
}

export function disposalValue({ reason, amount }: DisposalSummary) {
  if (amount === null) return reason === 'sold' ? 'Sale price not recorded' : outcomeLabel(reason);
  if (reason === 'written_off' && amount === 0) return 'No recovery';
  const label = disposalAmountPrefixes[reason] ?? 'Proceeds';
  return label + ' R ' + new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 }).format(amount).replace(/,/g, ' ');
}

export function disposalDate(details: DisposalSummary, label = outcomeLabel(details.reason)) {
  return label + ' on ' + new Intl.DateTimeFormat('en-GB', {day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(details.day + 'T00:00:00Z'));
}

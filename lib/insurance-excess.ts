// A schedule can state either a rand amount or wording such as "5% of the claim, minimum R 2 500".
export function fixedExcessAmount(value: string): string | undefined {
  const match = /^(?:R\s*)?(\d(?:[\d \u00a0\u202f]*\d)?)([.,]\d{0,2})?$/i.exec(value);
  if (!match) return undefined;
  const whole = match[1].replace(/\s/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return whole + (match[2] || '');
}

export function formatInsuranceExcess(value: string) {
  const amount = fixedExcessAmount(value);
  return amount === undefined ? value : 'R ' + amount;
}

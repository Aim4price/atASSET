'use client';

import type { InputHTMLAttributes } from 'react';
import {formatCurrencyInput, normalizeCurrencyInput} from '../lib/grouped-currency';
export {formatCurrencyInput, normalizeCurrencyInput, parseCurrencyInput} from '../lib/grouped-currency';

type GroupedCurrencyInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'type' | 'value'> & {
  value: string | number | null | undefined;
  onValueChange: (value: string) => void;
};

export default function GroupedCurrencyInput({ value, onValueChange, ...props }: GroupedCurrencyInputProps) {
  return (
    <input
      {...props}
      type="text"
      inputMode="decimal"
      value={formatCurrencyInput(value)}
      onChange={(event) => onValueChange(normalizeCurrencyInput(event.target.value))}
    />
  );
}

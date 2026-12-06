import {fixedExcessAmount, formatInsuranceExcess} from '../lib/insurance-excess';
import editor from './InsuranceCoverTermsField.module.css';

export default function InsuranceExcessInput({value, onChange, maxLength, disabled}: {
  value: string; onChange: (value: string) => void; maxLength: number; disabled?: boolean;
}) {
  const amount = fixedExcessAmount(value);
  return <span className={editor.excessControl}>
    {(amount !== undefined || !value) && <span aria-hidden="true">R</span>}
    <input type="text" name="excess" value={amount ?? value} maxLength={maxLength} disabled={disabled}
      placeholder="e.g. 10 000 or 5% of the claim"
      onChange={event => onChange(formatInsuranceExcess(event.target.value))}/>
  </span>;
}

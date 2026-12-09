'use client';

import {useId, useState} from 'react';
import {pricingInputExVat, pricingVatAmount} from '../../lib/pricing-vat';
import {purchaseExVat, purchaseInclVat} from '../../lib/accounting-paperwork';
import GroupedCurrencyInput from '../GroupedCurrencyInput';
import AssetVatPicker, {VatSwitch, type AssetVatBasis} from './AssetVatPicker';
import layout from '../../app/asset-register/asset-update-refinements.module.css';

import ui from '../AssetPaperworkFields.module.css';

type CurrencyProps = {
  value:string; onChange:(net:string)=>void; basis:AssetVatBasis; wholeRand?:boolean;
  id?:string; disabled?:boolean; placeholder?:string; 'aria-label'?:string;
  recordedGross?:string; onGrossEntry?:(gross:string)=>void;
};

export function NetCurrencyInput({value,onChange,basis,wholeRand=false,recordedGross,onGrossEntry,...input}:CurrencyProps) {
  const [entry,setEntry] = useState<{net:string; text:string}>();
  const net = value.replace(/\s/g,'');
  const included = basis === 'Including VAT';
  const formatted = included && net ? (wholeRand ? String(pricingVatAmount(Number(net),true)) : purchaseInclVat(net,recordedGross)) : net;
  return <GroupedCurrencyInput {...input} value={entry?.net===net ? entry.text : formatted} maxLength={22}
    onValueChange={text=>{
      const number = text.replace(/\.$/,'');
      const next = wholeRand && number
        ? String(Math.round(pricingInputExVat(Number(number),included)))
        : included ? purchaseExVat(number) : number;
      setEntry({net:next,text});
      onGrossEntry?.(included ? number : '');
      onChange(next);
    }}/>;
}

// Finance amounts are stored excluding VAT. The picker controls the entry basis.
export default function AssetNetAmountField({label,value,onChange,className,disabled,explainBasis=false,inlineVat=false,placeholder='Optional',wholeRand=false,basis:controlledBasis,onBasisChange,onGrossEntry}: {
  label: string; value: string; onChange: (net: string) => void; className: string; disabled?: boolean; wholeRand?: boolean; explainBasis?: boolean; inlineVat?:boolean; placeholder?:string;
  basis?:AssetVatBasis; onBasisChange?:(basis:AssetVatBasis)=>void; onGrossEntry?:(gross:string)=>void;
}) {
  const id = useId();
  const [localBasis,setLocalBasis] = useState<AssetVatBasis>('Excluding VAT');
  const basis=controlledBasis ?? localBasis;
  return <div className={`${className} ${layout.vatValueField}`}>
    <label htmlFor={id}>{label}</label>
    <div className={inlineVat ? ui.loanRow : layout.vatValueRow}>
      {!inlineVat && <AssetVatPicker explainBasis={explainBasis} label={label+' VAT'} value={basis} disabled={disabled} onChange={onBasisChange ?? setLocalBasis}/>}
      <div className={inlineVat ? ui.loanAmount : layout.currencyControl}><span aria-hidden="true">R</span>
        <NetCurrencyInput key={basis} id={id} value={value} basis={basis} wholeRand={wholeRand} disabled={disabled}
          placeholder={placeholder} onChange={onChange} onGrossEntry={onGrossEntry}/>
      </div>
      {inlineVat && <VatSwitch label={label+' VAT'} value={basis} disabled={disabled} onChange={onBasisChange ?? setLocalBasis}/>}
    </div>
  </div>;
}

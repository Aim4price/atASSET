'use client';

import {useId, useState} from 'react';
import GroupedCurrencyInput from './GroupedCurrencyInput';
import {TermsSwitch} from './asset-register/AssetVatPicker';
import ui from './AssetPaperworkFields.module.css';

export default function InsurancePremiumField({name,label,value,period,disabled,onChange}:{
  name:'assetPremium'|'groupPremium'|'policyPremium'; label:string; value:string; period?:string; disabled?:boolean;
  onChange:(amount:string, period:string)=>void;
}) {
  const id = useId();
  const [emptyPeriod,setEmptyPeriod] = useState('Monthly');
  const frequency = value ? (period || 'Monthly') : emptyPeriod;
  const [editing,setEditing] = useState(false);
  const [whole,cents=''] = value.split('.');
  const displayAmount = value && !editing ? whole+'.'+cents.padEnd(2,'0') : value;
  const scope = name==='policyPremium' ? 'the whole policy' : 'this asset';
  const hint = name==='groupPremium' ? undefined : `Enter the ${frequency.toLowerCase()} amount for ${scope}.`;
  return <div data-premium={name} className={ui.field+' '+ui.inlineMoneyField}>
    <label htmlFor={id}>{label}</label>
    {hint && <small id={id+'-hint'}>{hint}</small>}
    <div className={ui.loanRow}>
      <div className={ui.loanAmount}><span aria-hidden="true">R</span>
        <GroupedCurrencyInput id={id} value={displayAmount} onFocus={()=>setEditing(true)} onBlur={()=>setEditing(false)} disabled={disabled} placeholder={name==='groupPremium' ? 'Enter amount' : 'Optional'} maxLength={20}
          aria-describedby={hint ? id+'-hint' : undefined}
          onValueChange={amount=>{
            setEmptyPeriod(frequency);
            onChange(amount,amount ? frequency : '');
          }}/>
      </div>
      <TermsSwitch label={label+' billed annually'} checked={frequency==='Annual'} caption={frequency} disabled={disabled}
        onChange={annual=>{
          const selected = annual ? 'Annual' : 'Monthly';
          setEmptyPeriod(selected);
          if (value) onChange(value,selected);
        }}/>
    </div>
  </div>;
}

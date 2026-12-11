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
  return <div data-premium={name} className={ui.field+' '+ui.inlineMoneyField}>
    <label htmlFor={id}>{label}</label>
    {name==='policyPremium' && <small id={id+'-hint'}>The amount your insurer charges for all cover on this policy.</small>}
    <div className={ui.loanRow}>
      <div className={ui.loanAmount}><span aria-hidden="true">R</span>
        <GroupedCurrencyInput id={id} value={value} disabled={disabled} placeholder={name==='groupPremium' ? 'Enter amount' : 'Optional'} maxLength={20}
          aria-describedby={name==='policyPremium' ? id+'-hint' : undefined}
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

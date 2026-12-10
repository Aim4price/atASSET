'use client';
import {VatSwitch} from './asset-register/AssetVatPicker';

export default function PricingVatToggle({included,onChange,label='Include VAT in prices',disabled,large}: {
  included:boolean; onChange:(included:boolean)=>void; label?:string; disabled?:boolean; large?:boolean;
}) {
  return <VatSwitch label={label} value={included ? 'Including VAT' : 'Excluding VAT'}
    large={large} disabled={disabled} onChange={basis=>onChange(basis === 'Including VAT')}/>;
}

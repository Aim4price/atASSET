'use client';
import PricingVatToggle from './PricingVatToggle';

export default function CardVatToggle({included,onToggle,label='Include VAT in card value'}: {
  included:boolean; onToggle:()=>void; label?:string;
}) {
  return <PricingVatToggle label={label} included={included} onChange={onToggle}/>;
}

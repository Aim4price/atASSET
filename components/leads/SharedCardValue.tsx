'use client';
import {useState} from 'react';
import PricingVatToggle from '../PricingVatToggle';
import CardVatToggle from '../CardVatToggle';
import {formatAssetCardPrice} from '../../lib/pricing-vat';
import asset from '../../app/asset-register/page.module.css';
import leads from '../../app/leads/page.module.css';
import styles from './SharedCardValue.module.css';
export default function SharedCardValue({value,included,onToggle,onOpen,finance=false,register=false}:{register?:boolean;finance?:boolean;value:number|null;included:boolean;onToggle:()=>void;onOpen?:()=>void}) {
 return <div role={finance ? "group" : undefined} aria-label={finance ? "Asset value" : undefined} className={`${asset.valueBlock} ${leads.leadValueBlock} ${styles.value} ${finance ? styles.financePrice : ''}`}>
  <div className={asset.assetValueVatDisplay}><div className={`${asset.assetValueVatText} ${finance ? styles.financeColumns : ''}`}>
   <div className={`${asset.assetValueVatAmountRow} ${finance ? styles.financeAmount : ''}`}>
    <strong role={onOpen?'button':undefined} tabIndex={onOpen?0:undefined} aria-label={onOpen?'Change current value':undefined} onClick={onOpen} onKeyDown={e=>{if(onOpen&&(e.key==='Enter'||e.key===' ')){e.preventDefault();onOpen();}}}>{value==null?'Not saved':formatAssetCardPrice(value,included)}</strong>
    {value!=null && (register ? <CardVatToggle included={included} onToggle={onToggle}/> :
      <PricingVatToggle label="Include VAT in card value" included={included} onChange={onToggle}/>)}
   </div>
   {value!=null && register && <span>{finance && 'Asset value · '}{included ? 'Incl. VAT' : 'Excl. VAT'}</span>}
   {value!=null && finance && !register && <span>Asset value</span>}
  </div></div>
 </div>;
}

export function FinanceCardValue({value,register}:{value:number|null;register?:boolean}) {
  const [included,setIncluded]=useState(false);
  return <SharedCardValue finance register={register} value={value} included={included} onToggle={()=>setIncluded(current=>!current)}/>;
}

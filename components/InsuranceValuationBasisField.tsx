'use client';
import {useState} from 'react';
import AssetChoiceCards from './asset-register/AssetChoiceCards';
import ui from './AssetPaperworkFields.module.css';

const descriptions:Record<string,string>={
  'Retail value':'What a dealer would sell a similar vehicle for',
  'Market value':'The market value as defined by your insurer',
  'Trade value':'What a dealer would offer as a trade-in',
  'Agreed value':'A value agreed with the insurer',
  'Replacement value':'The cost to replace the asset as described in the policy',
  'Reinstatement value':'The cost to reinstate the asset as described in the policy',
  Other:'Enter the wording on your schedule',
  Unsure:'Confirm the basis later',
};
export default function InsuranceValuationBasisField({value,profile,onChange}:{value:string;profile?:string;onChange:(value:string)=>void}) {
  const choices=profile==='vehicle' ? ['Retail value','Market value','Trade value','Agreed value'] :
    ['Market value','Agreed value','Replacement value','Reinstatement value'];
  const [editingOther,setEditingOther]=useState(false);
  const other=editingOther || Boolean(value && ![...choices,'Unsure'].includes(value));
  return <>
    <AssetChoiceCards className={ui.field} singleLine wrapDescriptions fieldLabel="Valuation basis" label="How does your policy value this asset?"
      subtitle="Choose the wording on your policy schedule." placeholder="Choose valuation basis"
      value={other ? 'Other' : value} confirmLabel="Use choice"
      options={[...choices,'Other','Unsure'].map(name=>({value:name,label:name,description:descriptions[name]}))}
      onChange={name=>{setEditingOther(name==='Other');if (name!=='Other') onChange(name);else if (!other) onChange('');}}/>
    {other && <label className={ui.field}><span>Valuation basis as worded on the schedule</span>
      <input maxLength={2000} value={value} placeholder="Enter the insurer’s wording" onChange={event=>onChange(event.target.value)}/></label>}
  </>;
}

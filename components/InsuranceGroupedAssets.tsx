'use client';
import {useState} from 'react';
import type {RegisterAsset} from '../app/asset-register/asset-register-client';
import {createPortal} from './WebsitePortal';
import SavedAssetPicker from './SavedAssetPicker';
import controls from '../app/asset-register/page.module.css';
import picker from './AssetPicker.module.css';
import ui from './AssetPaperworkFields.module.css';

export default function InsuranceGroupedAssets({assets,assetId,value,onChange}:{
  assets:RegisterAsset[];assetId:string;value:string;onChange:(value:string)=>void
}) {
  const [selection,setSelection]=useState<string[]|null>(null);
  const [search,setSearch]=useState('');
  const ids=[...new Set([assetId,...value.split(',').filter(Boolean)])];
  const current=assets.find(asset=>asset.id===assetId);
  const query=search.trim().toLowerCase();
  const visible=selection ? assets.filter(asset=>[asset.title,asset.serialNumber,asset.equipmentFamilyLabel || asset.kind].join(' ').toLowerCase().includes(query)) : [];
  return <div className={ui.field}>
    <span>Assets on this schedule entry</span>
    <button type="button" className={controls.secondaryButton} onClick={()=>{setSearch('');setSelection(ids);}}>Choose assets</button>
    <small>{current?.title || 'This asset'}{ids.length>1 ? ' +'+(ids.length-1)+' more' : ' · Already included'}</small>
    {selection && createPortal(<div className={controls.modalOverlay+' '+controls.bulkFinancePickerOverlay} data-website-overlay>
      <div className={controls.modalBackdrop+' '+picker.overlay} onClick={()=>setSelection(null)}/>
      <SavedAssetPicker titleId="insurance-schedule-assets" title="Choose saved assets" className={controls.modalCard}
        description="Choose the assets listed together on this policy schedule entry. This asset is already included."
        searchLabel="Search assets" search={search} onSearch={setSearch} onCancel={()=>setSelection(null)}
        selectionActions={<span aria-live="polite">{selection.length} selected</span>}
        confirmAction={<button type="button" data-asset-choice-action="primary" onClick={()=>{onChange([...selection].sort().join(','));setSelection(null);}}>Use selection</button>}>
        {visible.map(asset=><label key={asset.id} data-asset-choice-row="true" data-asset-choice-selected={selection.includes(asset.id)}>
          <input className={picker.checkbox} type="checkbox" disabled={asset.id===assetId} checked={selection.includes(asset.id)}
            onChange={e=>setSelection(e.target.checked ? [...selection,asset.id] : selection.filter(id=>id!==asset.id))}/>
          <span data-asset-choice-copy="true"><strong>{asset.title}</strong><small>{[asset.equipmentFamilyLabel || asset.kind,asset.serialNumber].filter(Boolean).join(' · ')}</small></span>
          <span data-asset-choice-value="true">{asset.id===assetId ? 'Included' : selection.includes(asset.id) ? 'Selected' : 'Select'}</span>
        </label>)}
        {!visible.length && <p className={picker.empty}>No assets match your search.</p>}
      </SavedAssetPicker>
    </div>,document.body)}
  </div>;
}

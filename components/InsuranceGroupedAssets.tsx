'use client';

import {useState} from 'react';
import type {RegisterAsset} from '../app/asset-register/asset-register-client';
import {registerAssetDetailLine} from '../lib/asset-display-details';
import AssetPickerDetail from './AssetPickerDetail';
import AssetSerialNumber from './AssetSerialNumber';
import {createPortal} from './WebsitePortal';
import SavedAssetPicker, {SavedAssetSelectionRow} from './SavedAssetPicker';
import controls from '../app/asset-register/page.module.css';
import picker from './AssetPicker.module.css';
import ui from './AssetPaperworkFields.module.css';

export function insuranceSelectionIds(assetId: string, value = '') {
  return [...new Set([assetId, ...value.split(',').map(id => id.trim()).filter(Boolean)])];
}

export default function InsuranceGroupedAssets({assets, assetId, value, onChange}: {
  assets: RegisterAsset[]; assetId: string; value: string; onChange: (value: string) => void;
}) {
  const [selection, setSelection] = useState<string[] | null>(null);
  const [search, setSearch] = useState('');
  const ids = insuranceSelectionIds(assetId, value);
  const current = assets.find(asset => asset.id === assetId);
  const query = search.trim().toLowerCase();
  const visible = selection && assets.filter(asset =>
    [asset.title, asset.serialNumber, asset.equipmentFamilyLabel, asset.kind, registerAssetDetailLine(asset)]
      .join(' ').toLowerCase().includes(query));
  const close = () => setSelection(null);

  const grouped = ids.length > 1;
  return <div className={ui.facilityAssets + ' ' + ui.facilitySummary} data-insurance-schedule-assets
    data-state={grouped ? 'complete' : 'partial'}>
    <div>
      <strong>{ids.length} {grouped ? 'assets' : 'asset'} selected</strong>
      <ul aria-label="Included assets">
        <li>{current?.title || 'This asset'}</li>
        {grouped && <li>+{ids.length - 1} more</li>}
      </ul>
      {!grouped && <p>Choose at least one more asset.</p>}
    </div>
    <button type="button" className={controls.secondaryButton} onClick={() => { setSearch(''); setSelection(ids); }}>
      {grouped ? 'Edit selection' : 'Choose another asset'}
    </button>
    {selection && visible && createPortal(<div className={controls.modalOverlay + ' ' + controls.bulkFinancePickerOverlay} data-website-overlay>
      <div className={controls.modalBackdrop + ' ' + picker.overlay} onClick={close}/>
      <SavedAssetPicker titleId="insurance-schedule-assets" title="Choose Saved Assets" className={controls.modalCard}
        description="Select the assets listed together on this policy schedule entry. The current asset is already included."
        searchLabel="Search assets" search={search} onSearch={setSearch} onCancel={close}
        selectionActions={<>
          <span aria-live="polite">{selection.length} selected</span>
          {selection.length > 1 && <button type="button" onClick={() => setSelection([assetId])}>Clear selection</button>}
        </>}
        confirmAction={<button type="button" data-asset-choice-action="primary" onClick={() => { onChange([...selection].sort().join(',')); close(); }}>Done</button>}>
        {visible.map(asset => <SavedAssetSelectionRow key={asset.id} included={asset.id === assetId} selected={selection.includes(asset.id)}
          onToggle={() => setSelection(selection.includes(asset.id) ? selection.filter(id => id !== asset.id) : [...selection, asset.id])}>
          <strong>{asset.title}</strong>
          <small data-asset-choice-meta="true">{registerAssetDetailLine(asset)}</small>
          <AssetPickerDetail>{asset.equipmentFamilyLabel || asset.kind} · {asset.selectedMethod === 'manual' ? 'Manual' : 'atASSET'}</AssetPickerDetail>
          <AssetSerialNumber value={asset.serialNumber}/>
        </SavedAssetSelectionRow>)}
        {!visible.length && <p className={picker.empty}>No assets match your search.</p>}
      </SavedAssetPicker>
    </div>, document.body)}
  </div>;
}

'use client';

import {useState} from 'react';
import {ownFinancePledge, pledgePurposes} from '../lib/asset-finance-status';
import {additionalFacilities, pledgeLabels, type SecuredFacility} from '../lib/secured-facilities';
import {financeChoiceCopy} from './finance-paperwork-copy';
import {createPortal} from './WebsitePortal';
import AssetChoiceCards from './asset-register/AssetChoiceCards';
import LeadActionDialog from './leads/LeadActionDialog';
import trigger from './AssetDetailChoiceField.module.css';
import ui from './AssetPaperworkFields.module.css';
import styles from '../app/asset-register/page.module.css';

const emptyFacility: SecuredFacility = {purpose:'', description:'', holder:'', reference:''};

export default function AdditionalSecuredFacilities({value, primary, hasFinance, onChange}: {
  value: string; primary: string; hasFinance: boolean; onChange: (value: string) => void;
}) {
  const facilities = additionalFacilities(value);
  const [editing, setEditing] = useState<{index: number; draft: SecuredFacility}>();
  const ownAvailable = hasFinance && primary !== ownFinancePledge &&
    facilities.every((facility, index) => index === editing?.index || facility.purpose !== ownFinancePledge);
  function update(changes: Partial<SecuredFacility>) {
    setEditing(current => current && {...current, draft:{...current.draft, ...changes}});
  }
  function apply(next: SecuredFacility[]) {
    onChange(next.length ? JSON.stringify(next) : '');
    setEditing(undefined);
  }
  return <div className={ui.field}>
    <span>Additional facilities</span>
    {facilities.map((facility, index) => <button type="button" key={index} className={trigger.trigger}
      onClick={() => setEditing({index, draft:facility})}>
      <span>{[pledgeLabels[facility.purpose], facility.reference || facility.description || facility.holder].filter(Boolean).join(' · ')}</span>
      <span>Edit</span>
    </button>)}
    <button type="button" className={trigger.trigger} onClick={() => setEditing({index:facilities.length, draft:emptyFacility})}>
      <span>Add another facility</span>
    </button>
    {editing && createPortal(<LeadActionDialog title={editing.index === facilities.length ? 'Add another facility' : 'Edit facility'}
      assetTitle="Record another agreement that uses this asset as security." onClose={() => setEditing(undefined)}
      className={ui.securityDialog}
      footer={<>
        <button type="button" className={styles.secondaryButton} onClick={() => setEditing(undefined)}>Cancel</button>
        <button type="button" className={styles.primaryButton} disabled={!editing.draft.purpose ||
          (editing.draft.purpose === 'Another loan or facility' && !editing.draft.description.trim())}
          onClick={() => {const next = [...facilities]; next[editing.index] = editing.draft; apply(next);}}>Apply facility</button>
      </>}>
      <div className={ui.fields}>
        <AssetChoiceCards label="Facility type" className={ui.field} value={editing.draft.purpose}
          subtitle={financeChoiceCopy.securityPurpose.subtitle} wrapDescriptions onChange={purpose => update({purpose, description:''})}
          options={pledgePurposes.filter(p => p !== 'Unsure' && (p !== ownFinancePledge || ownAvailable))
            .map(p => ({value:p, label:pledgeLabels[p], description:financeChoiceCopy.securityPurpose.captions[p]}))}/>
        {editing.draft.purpose === 'Another loan or facility' && <label className={ui.field}><span>Describe the facility</span>
          <input maxLength={2000} value={editing.draft.description} onChange={e => update({description:e.target.value})}/></label>}
        <label className={ui.field}><span>Lender</span><input maxLength={2000} placeholder="Optional" value={editing.draft.holder}
          onChange={e => update({holder:e.target.value})}/></label>
        <label className={ui.field}><span>Facility reference</span><input maxLength={2000} placeholder="Optional" value={editing.draft.reference}
          onChange={e => update({reference:e.target.value})}/></label>
      </div>
      {editing.index < facilities.length && <button type="button" className={ui.textAction}
        onClick={() => apply(facilities.filter((_, index) => index !== editing.index))}>Remove this facility</button>}
    </LeadActionDialog>, document.body)}
  </div>;
}

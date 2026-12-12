'use client';

import AdminSelect from '../AdminSelect';
import type {FinanceView} from '../../lib/finance-summary';
import register from '../../app/asset-register/page.module.css';
import leads from '../../app/leads/page.module.css';
import styles from './FinanceViewButton.module.css';

export default function FinanceViewButton({title, panelId, expanded, licensing=false, view, onToggle, onChoose}: {
  licensing?:boolean; title:string; panelId:string; expanded:boolean; view:FinanceView;
  onToggle:()=>void; onChoose?:(view:FinanceView)=>void;
}) {
  const buttonClass = `${register.expandButton} ${register.cardViewDetailsButton} ${leads.leadQuickActionButton}`;
  const chevron = <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    className={`${register.buttonIcon} ${register.assetDetailsChevron}`}>
    <path d={expanded ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'}/>
  </svg>;

  if (!onChoose) {
    return <button type="button" className={buttonClass} aria-expanded={expanded}
      aria-controls={panelId} onClick={onToggle}>
      {chevron}<span>{expanded ? 'Hide details' : 'View details'}</span>
    </button>;
  }

  return <AdminSelect compact leadingIcon={chevron} triggerClassName={buttonClass} triggerLabel="View details" className={styles.viewPicker}
    aria-label={`View details for ${title}`} value={view} onChange={event => {
      const choice = event.target.value;
      if (choice === 'hide') onToggle();
      else if (choice === 'asset' || choice === 'finance') onChoose(choice);
    }}>
    <option value="finance">{licensing ? "Licensing view" : "Finance view"}</option>
    <option value="asset">Asset view</option>
    {expanded && <option value="hide">Hide details</option>}
  </AdminSelect>;
}

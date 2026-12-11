'use client';

import AdminSelect from '../AdminSelect';
import type {FinanceView} from '../../lib/finance-summary';
import styles from './FinanceViewButton.module.css';

export default function FinanceViewButton({title, panelId, expanded, view, onToggle, onChoose}: {
  title:string; panelId:string; expanded:boolean; view:FinanceView;
  onToggle:()=>void; onChoose?:(view:FinanceView)=>void;
}) {
  const eye = <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>
  </svg>;

  if (!onChoose) {
    return <button type="button" className={styles.detailsButton} aria-expanded={expanded}
      aria-controls={panelId} onClick={onToggle}>
      {eye}<span>{expanded ? 'Hide details' : 'View details'}</span>
    </button>;
  }

  return <AdminSelect compact leadingIcon={eye} triggerLabel="View details" className={styles.viewPicker}
    aria-label={`View details for ${title}`} value={view} onChange={event => {
      const choice = event.target.value;
      if (choice === 'hide') onToggle();
      else if (choice === 'asset' || choice === 'finance') onChoose(choice);
    }}>
    <option value="finance">Finance view</option>
    <option value="asset">Asset view</option>
    {expanded && <option value="hide">Hide details</option>}
  </AdminSelect>;
}

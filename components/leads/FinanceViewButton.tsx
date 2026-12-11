'use client';

import AdminSelect from '../AdminSelect';
import type {FinanceView} from '../../lib/finance-summary';
import styles from './FinanceViewButton.module.css';

export default function FinanceViewButton({title, panelId, expanded, view, onToggle, onChoose}: {
  title:string; panelId:string; expanded:boolean; view:FinanceView;
  onToggle:()=>void; onChoose?:(view:FinanceView)=>void;
}) {
  const action=<button type="button" className={styles.detailsButton} aria-expanded={expanded}
    aria-controls={panelId} onClick={onToggle}>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>
    </svg>
    <span>{expanded ? 'Hide details' : 'View details'}</span>
  </button>;
  if (!onChoose) return action;
  return <AdminSelect compact splitAction={action} className={styles.split} aria-label={`View for ${title}`}
    value={view} onChange={event=>onChoose(event.target.value==='asset' ? 'asset' : 'finance')}>
    <option value="finance">Finance view</option>
    <option value="asset">Asset view</option>
  </AdminSelect>;
}

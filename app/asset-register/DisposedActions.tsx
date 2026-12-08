'use client';
import { useId, useRef, useState } from 'react';
import LeadActionDialog from '../../components/leads/LeadActionDialog';
import { useLeadDialog } from '../../components/leads/useLeadDialog';
import frame from '../../components/DealerAssetCorrectionEditor.module.css';
import dialog from '../../components/AccountDialog.module.css';
import AssetActionIcon from '../../components/asset-register/AssetActionIcon';
import RegisterActionButton from '../../components/asset-register/RegisterActionButton';
import type { DisposalSummary } from '../../lib/disposal-summary';
import {disposalDate,disposalValue,outcomeLabel} from '../../lib/disposal-summary';
import styles from './disposed.module.css';
import register from './page.module.css';

export type DisposalAction = 'edit'|'restore'|'share';
const tiles = [
  ['edit','Disposal details','Review or change the saved outcome.','reports'],
  ['restore','Restore asset','Restore to register.','history'],
] as const;
export function DisposalTiles({onSelect}:{onSelect:(action:'edit'|'restore')=>void}) {
  return <>{tiles.map(([action,title,copy,icon])=><RegisterActionButton key={action} type="button" data-manage-action={action}
    className={register.optionActionButton+' '+register.ownerCommandAction+' '+(action==='edit'?styles.highlight:'')} onClick={()=>onSelect(action)}>
    <AssetActionIcon action={icon} className={register.buttonIcon}/><span><strong>{title}</strong><small>{copy}</small></span></RegisterActionButton>)}</>;
}

function RestoreAssetDialog({title, disposal, busy, message, onClose, onConfirm}: {
  title: string;
  disposal: DisposalSummary;
  busy: boolean;
  message: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const ref = useLeadDialog(onClose, busy);
  const cancel = useRef<HTMLButtonElement>(null);
  const heading = useId();
  const description = useId();

  function continueRestore() {
    if (confirming) {
      onConfirm();
    } else {
      setConfirming(true);
      cancel.current?.focus();
    }
  }

  return <div className={frame.overlay} data-website-overlay onMouseDown={event => {
    if (event.target === event.currentTarget && !busy) onClose();
  }}>
    <section ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={heading}
      aria-describedby={description} aria-busy={busy} className={dialog.surface + ' ' + styles.restoreDialog}>
      <header>
        <h2 id={heading}>{confirming ? 'Are you sure?' : 'Restore asset'}</h2>
        <p id={description}>{confirming ? `Restore the ${title} to its original asset register?` : 'Return this asset to its original register.'}</p>
      </header>
      {confirming ? <p className={styles.restoreWarning}>
        Any links shared from this disposal will stop working.{disposal.pendingTransfer && ' The outstanding transfer code will also be cancelled.'}
      </p> : <div className={styles.restoreSummary}>
        <strong>{title}</strong>
        <span>Disposed {new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'long', year:'numeric', timeZone:'UTC'}).format(new Date(disposal.day + 'T00:00:00Z'))} · {outcomeLabel(disposal.reason)}</span>
      </div>}
      {message && <p role="alert">{message}</p>}
      <footer className={styles.restoreActions}>
        <button ref={cancel} type="button" data-modal-close="text" aria-label="Cancel restore" className={register.secondaryButton} disabled={busy} onClick={onClose}>Cancel</button>
        <button type="button" className={register.primaryButton} disabled={busy} onClick={continueRestore}>
          {busy ? 'Restoring…' : confirming ? 'Yes, restore asset' : 'Restore to asset register'}
        </button>
      </footer>
    </section>
  </div>;
}

export function DisposalDialog({action,asset,onClose,onSaved}:{
  action:Exclude<DisposalAction,'edit'>; asset:{id:string;title:string;disposal:DisposalSummary};
  onClose:()=>void;onSaved:()=>void;
}) {
  const disposal=asset.disposal;
  const [email,setEmail]=useState('');
  const [invoice,setInvoice]=useState(false);
  const [link,setLink]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  async function submit(operation:string) {
    setBusy(true);setMessage('');
    try {
      const response=await fetch('/api/disposed-assets/'+disposal.eventId,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:operation,email,includeInvoice:invoice})});
      const result=await response.json();
      if (!response.ok) throw Error(result.error||'Could not save this change.');
      if (operation==='share') setLink(location.origin+'/shared-disposal/'+result.token);
      else if (operation==='revoke') {setLink('');setMessage('Access removed.');}
      else onSaved();
    } catch(error) {setMessage(error instanceof Error?error.message:'Please try again.');}
    finally {setBusy(false);}
  }
  if (action === 'restore') return <RestoreAssetDialog key={disposal.eventId} title={asset.title} disposal={disposal}
    busy={busy} message={message} onClose={onClose} onConfirm={() => void submit('restore')} />;
  return <LeadActionDialog title="Share disposal record" assetTitle={asset.title}
    assetSubtitle={disposalDate(disposal)+' · '+disposalValue(disposal)} busy={busy} onClose={onClose}>
    <div className={styles.form}>
    <form onSubmit={e=>{e.preventDefault();void submit('share');}}>
      <p>Share the asset name, disposal date and proceeds. The recipient opens the link using their atASSET account.</p>
      <label>Recipient’s account email<input required type="email" value={email} onChange={e=>{setEmail(e.target.value);setLink('');}}/></label>
      {disposal.documentId && <label><span><input type="checkbox" checked={invoice} onChange={e=>{setInvoice(e.target.checked);setLink('');}}/> Include supporting invoice</span></label>}
      <button disabled={busy} className={styles.primary}>Create share link</button>
      <button type="button" disabled={busy||!email} onClick={()=>void submit('revoke')}>Revoke access for this email</button>
      {link && <label>Share link<input readOnly value={link} onFocus={e=>e.target.select()}/><button type="button" onClick={()=>navigator.clipboard.writeText(link).then(()=>setMessage('Link copied.'),()=>setMessage('Select and copy the link above.'))}>Copy link</button></label>}
    </form>
    {message && <p role="status">{message}</p>}</div></LeadActionDialog>;
}

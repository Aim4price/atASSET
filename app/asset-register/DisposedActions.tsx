'use client';
import { useEffect, useId, useRef, useState } from 'react';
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

export type DisposalAction = 'edit'|'restore'|'delete'|'share';
export function DisposalTiles({onSelect}:{onSelect:(action:'edit'|'restore'|'delete')=>void}) {
  const actionClass = register.optionActionButton+' '+register.ownerCommandAction;
  return <>
    <RegisterActionButton type="button" data-manage-action="edit" className={actionClass+' '+styles.highlight} onClick={()=>onSelect('edit')}>
      <AssetActionIcon action="reports" className={register.buttonIcon}/><span><strong>Disposal details</strong><small>Review the outcome.</small></span>
    </RegisterActionButton>
    <div className={styles.finalActions}>
    <RegisterActionButton type="button" data-manage-action="restore" className={actionClass} onClick={()=>onSelect('restore')}>
      <AssetActionIcon action="history" className={register.buttonIcon}/><span><strong>Restore asset</strong><small>Restore to register.</small></span>
    </RegisterActionButton>
    <RegisterActionButton type="button" data-manage-action="delete" className={[register.optionActionButton,register.ownerCommandAction,register.ownerCommandDangerAction,register.optionDangerButton].join(' ')} onClick={()=>onSelect('delete')}>
      <svg className={register.buttonIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg>
      <span><strong>Permanently delete asset</strong><small>Delete this asset permanently.</small></span>
    </RegisterActionButton></div></>;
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
        <p id={description}>{confirming ? 'Confirm restoration.' : 'Return to the original register.'}</p>
      </header>
      {confirming ? <p className={styles.restoreWarning}>
        <strong>{title}</strong> will return to the register. Any links shared from this disposal will stop working.{disposal.pendingTransfer && ' The outstanding transfer code will also be cancelled.'}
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

type DeletePreview = {confirmation:string; expenses:number; maintenance:number; vault:number; files:string[]};

function PermanentDeleteDialog({title,disposal,onClose,onSaved}:{
  title:string; disposal:DisposalSummary; onClose:()=>void; onSaved:()=>void;
}) {
  const [preview,setPreview] = useState<DeletePreview | null>(null);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const heading = useId();
  const ref = useLeadDialog(onClose,busy);
  const url = '/api/disposed-assets/'+disposal.eventId;
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(url,{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},
          body:JSON.stringify({action:'delete-preview',version:disposal.version})});
        const result = await response.json();
        if (!response.ok || !result.preview) throw Error(result.error || 'Could not load deletion details.');
        if (!controller.signal.aborted) setPreview(result.preview);
      } catch (error) {
        if (!controller.signal.aborted) setMessage(error instanceof Error ? error.message : 'Could not load deletion details.');
      }
    }
    void load();
    return () => controller.abort();
  },[url,disposal.version]);

  async function remove() {
    if (!preview || busy) return;
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:'delete',version:disposal.version,confirmation:preview.confirmation})});
      if (!response.ok) throw Error((await response.json()).error || 'Could not delete this asset.');
      onSaved();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not delete this asset.');
      setBusy(false);
    }
  }
  return <div className={frame.overlay} data-website-overlay>
    <section ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={heading}
      aria-busy={busy} className={dialog.surface+' '+styles.restoreDialog}>
      <header><h2 id={heading}>Permanently delete asset?</h2><p>This action is final.</p></header>
      <p><strong>{title}</strong> will be permanently removed from your register.</p>
      {preview ? <>
        <p>This deletes its disposal record, asset history, paperwork, parts, budgets, scan records, {preview.expenses} expense {preview.expenses === 1 ? 'record' : 'records'} and {preview.maintenance} maintenance {preview.maintenance === 1 ? 'record' : 'records'}. Group membership, shared access and any pending transfer code are removed.</p>
        <p><strong>Files to delete</strong></p>
        {preview.files.length ? <ul>{preview.files.map((name,i)=><li key={i}>{name}</li>)}</ul> : <p>None.</p>}
        <p>{preview.vault > 0 && <>Your {preview.vault} linked {preview.vault === 1 ? 'vault file stays' : 'vault files stay'} in Documents. </>} Files used by another asset stay available. Account-level finance agreements, fuel transactions and audit records are retained.</p>
      </> : !message && <p role="status">Checking records and files…</p>}
      {message && <p role="alert">{message}</p>}
      <footer className={styles.restoreActions}>
        <button type="button" data-modal-close="text" aria-label="Cancel" className={register.secondaryButton} disabled={busy} onClick={onClose}>Cancel</button>
        <button type="button" className={register.deleteConfirmButton} disabled={!preview || busy} onClick={()=>void remove()}>{busy ? 'Deleting…' : 'Permanently delete'}</button>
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
  if (action === 'delete') return <PermanentDeleteDialog title={asset.title} disposal={disposal} onClose={onClose} onSaved={onSaved} />;
  if (action === 'restore') return <RestoreAssetDialog key={disposal.eventId} title={asset.title} disposal={disposal}
    busy={busy} message={message} onClose={onClose} onConfirm={() => void submit('restore')} />;
  return <LeadActionDialog title="Share disposal record" assetTitle={asset.title}
    assetSubtitle={disposalDate(disposal)} busy={busy} onClose={onClose}>
    <div className={styles.form}>
    <form onSubmit={e=>{e.preventDefault();void submit('share');}}>
      <strong>{disposalValue(disposal)}</strong>
      <p>Share the asset name, disposal date and proceeds. The recipient opens the link using their atASSET account.</p>
      <label>Recipient’s account email<input required type="email" value={email} onChange={e=>{setEmail(e.target.value);setLink('');}}/></label>
      {disposal.documentId && <label><span><input type="checkbox" checked={invoice} onChange={e=>{setInvoice(e.target.checked);setLink('');}}/> Include supporting invoice</span></label>}
      <button disabled={busy} className={styles.primary}>Create share link</button>
      <button type="button" disabled={busy||!email} onClick={()=>void submit('revoke')}>Revoke access for this email</button>
      {link && <label>Share link<input readOnly value={link} onFocus={e=>e.target.select()}/><button type="button" onClick={()=>navigator.clipboard.writeText(link).then(()=>setMessage('Link copied.'),()=>setMessage('Select and copy the link above.'))}>Copy link</button></label>}
    </form>
    {message && <p role="status">{message}</p>}</div></LeadActionDialog>;
}

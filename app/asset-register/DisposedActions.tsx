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

function DisposalAssetRow({title,disposal}:{title:string;disposal:DisposalSummary}) {
  return <div className={styles.restoreSummary}>
        <strong>{title}</strong>
        <span>Disposed {new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'long', year:'numeric', timeZone:'UTC'}).format(new Date(disposal.day + 'T00:00:00Z'))} · {outcomeLabel(disposal.reason)}</span>
      </div>;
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
      </p> : <DisposalAssetRow title={title} disposal={disposal} />}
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
  const [preview, setPreview] = useState<DeletePreview | null>(null);
  const [typedConfirmation, setTypedConfirmation] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  const heading = useId();
  const description = useId();
  const ref = useLeadDialog(onClose, deleting);
  const url = '/api/disposed-assets/' + disposal.eventId;
  const confirmation = typedConfirmation === 'DELETE' && !deleting ? preview?.confirmation : undefined;

  useEffect(() => {
    const controller = new AbortController();
    setPreview(null);
    setTypedConfirmation('');
    setMessage('');
    async function loadPreview() {
      const fallback = 'Couldn’t load the list of records and files.';
      try {
        const response = await fetch(url, {
          method: 'POST', signal: controller.signal, headers: {'Content-Type':'application/json'},
          body: JSON.stringify({action:'delete-preview', version:disposal.version}),
        });
        const result = await response.json().catch(() => null);
        if (controller.signal.aborted) return;
        if (response.ok && result?.ok && result.preview?.confirmation && Array.isArray(result.preview.files)) {
          setPreview(result.preview);
        } else {
          setMessage(result?.error || fallback);
        }
      } catch {
        if (!controller.signal.aborted) setMessage(fallback);
      }
    }
    void loadPreview();
    return () => controller.abort();
  }, [url, disposal.version, attempt]);

  async function remove() {
    if (!confirmation) return;
    setDeleting(true);
    const fallback = 'Couldn’t confirm deletion. Check the asset again.';
    try {
      const response = await fetch(url, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:'delete', version:disposal.version, confirmation, typedConfirmation}),
      });
      const result = await response.json().catch(() => null);
      if (response.ok && result?.ok === true) {
        onSaved();
        return;
      }
      setMessage(result?.error || fallback);
    } catch {
      setMessage(fallback);
    }
    setPreview(null);
    setDeleting(false);
  }

  return <div className={frame.overlay} data-website-overlay>
    <section ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={heading}
      aria-describedby={description} aria-busy={deleting} className={dialog.surface+' '+styles.restoreDialog}>
      <header><h2 id={heading}>Permanently delete asset?</h2><p id={description}>This action is final.</p></header>
      <DisposalAssetRow title={title} disposal={disposal} />
      {preview ? <details className={styles.deleteDetails}>
        <summary tabIndex={0}>View records and files to be deleted</summary>
        <div className={styles.deleteDetailsBody}>
          <p><strong>Records to delete</strong></p>
          <p>Disposal record, paperwork, parts, budgets and scans. This also removes {preview.expenses} expense {preview.expenses === 1 ? 'record' : 'records'} and {preview.maintenance} maintenance {preview.maintenance === 1 ? 'record' : 'records'}, group membership, shared access and any pending transfer code.</p>
          <p><strong>Files to delete</strong></p>
          {preview.files.length ? <ul>{preview.files.map((name,i)=><li key={i}>{name}</li>)}</ul> : <p>None.</p>}
          <p><strong>What you keep</strong></p>
          <p>{preview.vault > 0 && <>Your {preview.vault} linked {preview.vault === 1 ? 'vault file stays' : 'vault files stay'} in Documents. </>}Files used by other assets, account-level finance agreements and fuel transactions are retained. The audit trail keeps the asset’s history and records this deletion.</p>
        </div>
      </details> : message ? <div className={styles.previewStatus}>
        <span role="alert">{message}</span>
        <button type="button" className={styles.retryPreview} onClick={() => setAttempt(current => current + 1)}>Try again</button>
      </div> : <p role="status" className={styles.previewStatus}>Checking records and files…</p>}
      {preview && <div className={styles.form+' '+styles.deleteConsent}>
        <label>
          <span>Type <strong>DELETE</strong> to confirm</span>
          <input type="text" autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false}
            value={typedConfirmation} disabled={deleting} onChange={event => setTypedConfirmation(event.target.value)} />
        </label>
      </div>}
      <footer className={styles.restoreActions}>
        <button type="button" data-modal-close="text" aria-label="Cancel" className={register.secondaryButton} disabled={deleting} onClick={onClose}>Cancel</button>
        <button type="button" className={register.primaryButton+' '+register.deleteConfirmButton} disabled={!confirmation} onClick={()=>void remove()}>
          {deleting ? 'Deleting…' : 'Permanently delete'}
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
  if (action === 'delete') return <PermanentDeleteDialog key={disposal.eventId + ':' + disposal.version} title={asset.title} disposal={disposal} onClose={onClose} onSaved={onSaved} />;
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

'use client';
import { useState } from 'react';
import LeadActionDialog from '../../components/leads/LeadActionDialog';
import AssetActionIcon from '../../components/asset-register/AssetActionIcon';
import RegisterActionButton from '../../components/asset-register/RegisterActionButton';
import type { DisposalSummary } from '../../lib/disposal-summary';
import {disposalDate,disposalValue} from '../../lib/disposal-summary';
import styles from './disposed.module.css';
import register from './page.module.css';

export type DisposalAction = 'edit'|'restore'|'share';
const tiles = [
  ['edit','Disposal details','Review or change the saved outcome.','reports'],
  ['restore','Revive asset','Restore to register.','history'],
] as const;
export function DisposalTiles({onSelect}:{onSelect:(action:'edit'|'restore')=>void}) {
  return <>{tiles.map(([action,title,copy,icon])=><RegisterActionButton key={action} type="button" data-manage-action={action}
    className={register.optionActionButton+' '+register.ownerCommandAction+' '+(action==='edit'?styles.highlight:'')} onClick={()=>onSelect(action)}>
    <AssetActionIcon action={icon} className={register.buttonIcon}/><span><strong>{title}</strong><small>{copy}</small></span></RegisterActionButton>)}</>;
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
  return <LeadActionDialog title={action==='share'?'Share disposal record':tiles.find(t=>t[0]===action)![1]} assetTitle={asset.title}
    assetSubtitle={disposalDate(disposal)+' · '+disposalValue(disposal)} busy={busy} onClose={onClose}>
    <div className={styles.form}>
    {action==='restore' && <><p>Return this asset to its original register and close its disposal shares?{disposal.pendingTransfer?' Its outstanding transfer code will also be cancelled.':''}</p><button disabled={busy} className={styles.primary} onClick={()=>void submit('restore')}>Restore to active register</button></>}
    {action==='share' && <form onSubmit={e=>{e.preventDefault();void submit('share');}}>
      <p>Share the asset name, disposal date and proceeds. The recipient opens the link using their atASSET account.</p>
      <label>Recipient’s account email<input required type="email" value={email} onChange={e=>{setEmail(e.target.value);setLink('');}}/></label>
      {disposal.documentId && <label><span><input type="checkbox" checked={invoice} onChange={e=>{setInvoice(e.target.checked);setLink('');}}/> Include supporting invoice</span></label>}
      <button disabled={busy} className={styles.primary}>Create share link</button>
      <button type="button" disabled={busy||!email} onClick={()=>void submit('revoke')}>Revoke access for this email</button>
      {link && <label>Share link<input readOnly value={link} onFocus={e=>e.target.select()}/><button type="button" onClick={()=>navigator.clipboard.writeText(link).then(()=>setMessage('Link copied.'),()=>setMessage('Select and copy the link above.'))}>Copy link</button></label>}
    </form>}
    {message && <p role="status">{message}</p>}</div></LeadActionDialog>;
}

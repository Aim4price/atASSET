'use client';
import { useState } from 'react';
import type { ReactNode } from 'react';
import LeadActionDialog from '../../components/leads/LeadActionDialog';
import AssetActionIcon from '../../components/asset-register/AssetActionIcon';
import RegisterActionButton from '../../components/asset-register/RegisterActionButton';
import type { DisposalSummary } from '../../lib/disposal-summary';
import {disposalDate,disposalValue} from '../../lib/disposal-summary';
import styles from './disposed.module.css';
import register from './page.module.css';

export type DisposalAction = 'edit'|'costs'|'restore'|'share'|'reports';
const tiles = [
  ['edit','Disposal details','Edit the date, proceeds and invoice.','reports'],
  ['update','Update asset','Edit details, photos and paperwork.','details'],
  ['reports','Reports','Download the accounting report.','reports'],
  ['history','History','Review asset changes and corrections.','history'],
  ['costs','Costs & records','Add costs, fuel and maintenance records.','addCosts'],
  ['restore','Restore to active register','Return this asset to its original register.','history'],
] as const;
export function DisposalTiles({onSelect}:{onSelect:(action:DisposalAction|'update'|'history')=>void}) {
  return <>{tiles.map(([action,title,copy,icon])=><RegisterActionButton key={action} type="button" data-manage-action={action==='costs'?'addCosts':action}
    className={register.optionActionButton+' '+register.ownerCommandAction+' '+(action==='edit'?styles.highlight:'')} onClick={()=>onSelect(action)}>
    <AssetActionIcon action={icon} className={register.buttonIcon}/><span><strong>{title}</strong><small>{copy}</small></span></RegisterActionButton>)}</>;
}

export function DisposalDialog({action,asset,documents,onClose,onSaved,onUpload,costLinks}:{
  action:DisposalAction; asset:{id:string;title:string;disposal:DisposalSummary};
  documents:{id:string;title:string}[]; onClose:()=>void;onSaved:()=>void;onUpload?:()=>void;costLinks:ReactNode;
}) {
  const disposal=asset.disposal;
  const [day,setDay]=useState(disposal.day);
  const [amount,setAmount]=useState(disposal.amount?.toString()??'');
  const [inclusive,setInclusive]=useState(false);
  const [note,setNote]=useState(disposal.note);
  const [doc,setDoc]=useState(disposal.documentId);
  const [email,setEmail]=useState('');
  const [invoice,setInvoice]=useState(false);
  const [link,setLink]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  async function submit(operation:string) {
    setBusy(true);setMessage('');
    try {
      const response=await fetch('/api/disposed-assets/'+disposal.eventId,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:operation,day,amount:amount===''?null:Math.round(Number(amount)/(inclusive?1.15:1)*100)/100,note,documentId:doc,email,includeInvoice:invoice})});
      const result=await response.json();
      if (!response.ok) throw Error(result.error||'Could not save this change.');
      if (operation==='share') setLink(location.origin+'/shared-disposal/'+result.token);
      else if (operation==='revoke') {setLink('');setMessage('Access removed.');}
      else onSaved();
    } catch(error) {setMessage(error instanceof Error?error.message:'Please try again.');}
    finally {setBusy(false);}
  }
  async function download(format:'pdf'|'xlsx') {
    setBusy(true);setMessage('');
    try {
      const response=await fetch('/api/asset-register/audience-report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        audience:'Accountant',ids:[asset.id],date:new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Johannesburg'}),format,reportName:'Asset disposal'})});
      if (!response.ok) throw Error('The accounting report could not be downloaded.');
      const url=URL.createObjectURL(await response.blob());const a=document.createElement('a');a.href=url;a.download=asset.title+' - disposal.'+format;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    } catch(error){setMessage(error instanceof Error?error.message:'Please try again.');} finally {setBusy(false);}
  }
  return <LeadActionDialog title={action==='share'?'Share disposal record':tiles.find(t=>t[0]===action)![1]} assetTitle={asset.title}
    assetSubtitle={disposalDate(disposal)+' · '+disposalValue(disposal)} busy={busy} onClose={onClose}>
    <div className={styles.form}>
    {action==='edit' && <form onSubmit={e=>{e.preventDefault();void submit('edit');}}>
      <label>Disposal date<input required type="date" value={day} onChange={e=>setDay(e.target.value)}/></label>
      <label>Proceeds (R)<input type="number" min="0" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
      <label>Amount entered<select value={inclusive?'incl':'excl'} onChange={e=>{const incl=e.target.value==='incl'; if(amount!=='')setAmount((Number(amount)*(incl?1.15:1/1.15)).toFixed(2));setInclusive(incl);}}>
        <option value="excl">Excluding VAT</option><option value="incl">Including VAT</option></select></label>
      {onUpload && <><label>Supporting invoice<select value={doc} onChange={e=>setDoc(e.target.value)}><option value="">Choose a linked document</option>{documents.map(d=><option key={d.id} value={d.id}>{d.title}</option>)}</select></label>
      <button type="button" onClick={onUpload}>Upload a document</button></>}
      <label>Reference or note<textarea value={note} maxLength={4000} onChange={e=>setNote(e.target.value)}/></label>
      <button disabled={busy} className={styles.primary}>Save disposal details</button></form>}
    {action==='costs' && costLinks}
    {action==='reports' && <><button disabled={busy} onClick={()=>void download('pdf')}>Download PDF</button><button disabled={busy} onClick={()=>void download('xlsx')}>Download spreadsheet</button></>}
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

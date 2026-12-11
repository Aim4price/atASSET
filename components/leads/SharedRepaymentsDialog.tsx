'use client';
import {useEffect,useRef,useState} from 'react';
import {AgreementPayments,StatementEditor,TermsSummary} from '../AgreementPayments';
import {type RepaymentAction,type RepaymentData,type PaymentEdits,resolvePayments,repaymentTermsEstimate,localFinanceDay,sameDatedBalance,isDated,scheduleIssue,balloonSummary} from '../../lib/finance-repayments';
import {TermsSwitch,type AssetVatBasis} from '../asset-register/AssetVatPicker';
import DateInput from '../DateInput';
import LeadActionDialog from './LeadActionDialog';
import layout from './SharedIdentityDialog.module.css';
import ui from '../AssetPaperworkFields.module.css';
import styles from '../../app/asset-register/page.module.css';

export default function SharedRepaymentsDialog({endpoint,title,vatIncluded,canRecordBalance,onClose,onSaved}:{
  endpoint:string;title:string;vatIncluded:boolean;canRecordBalance:boolean;onClose:()=>void;onSaved:()=>void;
}) {
  const [data,setData]=useState<RepaymentData>();
  const [edits,setEdits]=useState<PaymentEdits>({});
  const [day,setDay]=useState(localFinanceDay);
  const [basis,setBasis]=useState<AssetVatBasis>(vatIncluded ? 'Including VAT' : 'Excluding VAT');
  const [statement,setStatement]=useState(false);
  const [confirmation,setConfirmation]=useState<Extract<RepaymentAction,{kind:'agree'|'clearAgreement'}>>();
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const saving=useRef(false);
  useEffect(()=>{
    const controller=new AbortController();
    async function load() {
      const response=await fetch(endpoint,{cache:'no-store',signal:controller.signal});
      const result=await response.json();
      if (!response.ok) throw Error(result.error || 'Could not load repayments.');
      if (!controller.signal.aborted) setData(result);
    }
    void load().catch(e=>{if(!controller.signal.aborted) setError(e.message);});
    return ()=>controller.abort();
  },[endpoint]);
  async function persist(action:RepaymentAction|{kind:'editSchedule';edits:PaymentEdits}) {
    if (!data || saving.current) return;
    saving.current=true;setBusy(true);setError('');
    try {
      const response=await fetch(endpoint,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:data.version,action})});
      if (!response.ok) throw Error((await response.json()).error || 'Could not save repayments.');
      onSaved();
    } finally {saving.current=false;setBusy(false);}
  }
  const submit=(action:Parameters<typeof persist>[0])=>void persist(action).catch(e=>setError(e.message));
  const resolved=data && resolvePayments(data,edits);
  const estimate=data && resolved && repaymentTermsEstimate({...data,plan:resolved.plan,automaticInstalment:resolved.automatic},day);
  const issue=resolved ? scheduleIssue(resolved.plan) : '';
  const amount=estimate && 'amount' in estimate.balance ? estimate.balance.amount : undefined;
  const confirmed=amount!==undefined && sameDatedBalance(data?.agreed,{amount,day});
  const dirty=Object.keys(edits).length>0 || Boolean(data && resolved?.proposal &&
    (!data.firstDueConfirmed || data.plan.frequency!==resolved.plan.frequency || Number(data.plan.instalment)!==Number(resolved.plan.instalment)));
  const pending=amount!==undefined && sameDatedBalance(confirmation,{day,amount}) ? confirmation : undefined;
  const change=(patch:PaymentEdits)=>{setConfirmation(undefined);setEdits(current=>({...current,...patch}));};
  function save() {
    if (dirty) submit({kind:'editSchedule',edits});
    else if (pending) submit(pending);
    else onClose();
  }
  if (statement && data) return <StatementEditor data={data} initialBasis={basis} assetTitle={title}
    onClose={()=>setStatement(false)} onSave={async (_,entry)=>persist({kind:'statement',statement:entry})}/>;
  return <LeadActionDialog className={layout.dialog} title="Repayments" assetTitle={title} busy={busy} onClose={onClose}
    footer={<button type="button" className={styles.primaryButton} disabled={busy || !!issue && dirty || !data}
      onClick={save}>{busy ? 'Saving…' : dirty || pending ? 'Save' : 'Done'}</button>}>
    {!data && !error && <p role="status">Loading repayments…</p>}
    {error && <p role="alert">{error}</p>}
    {data && estimate && resolved && <fieldset disabled={busy} className={ui.sharedRepayments}>
      <AgreementPayments initialBasis={vatIncluded ? 'Including VAT' : 'Excluding VAT'} data={data} edits={edits} change={change}/>
      {!resolved.plan.revolving && !isDated(resolved.plan.frequency) && <label className={ui.fieldBox}><span>First payment date</span>
        <DateInput value={resolved.plan.due} onValueChange={due=>change({due})}/></label>}
      <TermsSummary initialBasis={vatIncluded ? 'Including VAT' : 'Excluding VAT'} data={data} estimate={estimate} issue={issue} balloon={Number(resolved.plan.balloon)>0 ? balloonSummary(resolved.plan) : ''}
        balanceBasis={basis} onBalanceBasisChange={setBasis} asAt={day} onDateChange={day=>{setDay(day);setConfirmation(undefined);}} confirmed={pending ? pending.kind==='agree' : confirmed}
        confirmation={canRecordBalance && <div className={ui.agreementPayments}>
          <TermsSwitch label="Correct outstanding balance" caption="Correct outstanding balance"
            disabled={dirty || !!issue || amount===undefined || day>localFinanceDay()} checked={pending ? pending.kind==='agree' : confirmed}
            onChange={checked=>setConfirmation(checked!==confirmed && amount!==undefined ? {kind:checked ? 'agree' : 'clearAgreement',day,amount} : undefined)}/>
          <button type="button" className={ui.textAction} disabled={dirty} onClick={()=>setStatement(true)}>Record statement balance</button>
          {dirty && <small>Save the schedule before confirming a balance.</small>}
        </div>}/>
    </fieldset>}
  </LeadActionDialog>;
}

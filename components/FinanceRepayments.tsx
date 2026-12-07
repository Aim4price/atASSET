'use client';

import {forwardRef,useImperativeHandle,useRef,useState} from 'react';
import {estimateBalance, isDated, localFinanceDay, rand, repaymentFrequencies, scheduleIssue,
  type RepaymentAction, type RepaymentData, type RepaymentPlan} from '../lib/finance-repayments';
import DateInput from './DateInput';
import AssetNetAmountField from './asset-register/AssetNetAmountField';
import AssetChoiceCards from './asset-register/AssetChoiceCards';
import {createPortal} from './WebsitePortal';
import ui from './AssetPaperworkFields.module.css';
import styles from '../app/asset-register/page.module.css';

export type RepaymentEditor={hasEdits:()=>boolean};
type Props={data:RepaymentData; busy:boolean; footer?:HTMLElement|null; close:()=>void;
  onSave:(version:string,action:RepaymentAction)=>Promise<void>};
const frequencyHints=['Every month','Every week','Every three months','Every six months','Once a year','Payments on seasonal dates','Enter the dates from your agreement'];
const displayDay=(day:string)=>day.split('-').reverse().join('/');

export default forwardRef<RepaymentEditor,Props>(function FinanceRepayments({data,busy,footer,close,onSave},ref) {
  const [view,setView]=useState<'review'|'schedule'|'statement'>('review');
  const [asAt,setAsAt]=useState(localFinanceDay);
  const [plan,setPlan]=useState(data.plan);
  const [statement,setStatement]=useState(data.statement);
  const [error,setError]=useState('');
  const saving=useRef(false);
  const estimate=estimateBalance(data,asAt);
  const dirty=view==='schedule' ? JSON.stringify(plan)!==JSON.stringify(data.plan) :
    view==='statement' && JSON.stringify(statement)!==JSON.stringify(data.statement);
  useImperativeHandle(ref,()=>({hasEdits:()=>dirty}),[dirty]);
  function edit(key:keyof RepaymentPlan,value:string|boolean) {setPlan(current=>({...current,[key]:value}));setError('');}
  function open(next:typeof view) {
    setPlan(data.plan);setStatement(data.statement);setView(next);setError('');
  }
  async function save(action:RepaymentAction) {
    if (busy || saving.current) return;
    saving.current=true;
    setError('');
    try {
      if (action.kind==='schedule') { const issue=scheduleIssue(plan);if (issue) throw Error(issue); }
      await onSave(data.version,action);
      if (action.kind==='agree') close();
      else {setView('review');if (action.kind==='statement') setAsAt(localFinanceDay());}
    } catch (err) {setError(err instanceof Error ? err.message : 'Could not save repayments. Try again.');}
    finally {saving.current=false;}
  }
  function amount(label:string,value:string,onChange:(text:string)=>void) {
    return <AssetNetAmountField className={ui.field} label={label} explainBasis value={value} onChange={onChange}/>;
  }
  function date(label:string,value:string,onChange:(text:string)=>void) {
    return <label className={ui.field}><span>{label}</span><DateInput value={value} onValueChange={onChange}/></label>;
  }
  function payment(index:number,key:'day'|'amount',value:string) {
    setPlan(current=>({...current,dated:current.dated.map((row,i)=>i===index ? {...row,[key]:value} : row)}));
  }
  const actions=<div className={styles.assetUpdateFooterActions}>
    {view!=='review' && <button type="button" disabled={busy} className={styles.secondaryButton} onClick={()=>open('review')}>Cancel</button>}
    {view==='review' && <button type="button" disabled={busy} className={styles.secondaryButton} onClick={close}>Done</button>}
    {view==='review' && 'amount' in estimate && !data.needsFacility && !data.plan.revolving && <button type="button" disabled={busy || asAt>localFinanceDay()} className={styles.primaryButton}
      onClick={()=>void save({kind:'agree',day:asAt,amount:estimate.amount})}>Agree &amp; save</button>}
    {view!=='review' && <button type="button" disabled={busy} className={styles.primaryButton}
      onClick={()=>void save(view==='schedule' ? {kind:'schedule',plan} : {kind:'statement',statement})}>
      {busy ? 'Saving…' : view==='schedule' ? 'Save repayments' : 'Save statement balance'}</button>}
  </div>;
  return <>
    <fieldset className={ui.fields} disabled={busy} aria-label="Repayments">
      {data.needsFacility ? <p className={ui.sectionHelp}>Save the shared facility and choose its assets first.</p> : <>
        {data.shared && <p className={ui.sectionHelp+' '+ui.wide}>One repayment schedule and balance apply to all assets on this facility.</p>}
        {view==='review' && <>
          {date('Balance as at',asAt,setAsAt)}
          <div className={ui.estimate}><div className={ui.estimateCopy}>
            <strong>Estimated balance{asAt && ' · '+displayDay(asAt)}</strong>
            {'amount' in estimate ? <><strong>{rand(estimate.amount)} excl. VAT</strong><small>Based on {estimate.source.toLowerCase()}. Assumes scheduled payments were made, with daily simple interest and no extra fees.</small></> : <span>{estimate.issue}</span>}
          </div></div>
          {data.statement.amount && <p className={ui.fieldHelp+' '+ui.wide}>Lender statement · {rand(data.statement.amount)}{data.statement.day && ' · '+displayDay(data.statement.day)}</p>}
          {data.agreed && <p className={ui.fieldHelp+' '+ui.wide}>Last agreed estimate · {rand(data.agreed.amount)} · {displayDay(data.agreed.day)}</p>}
          <button type="button" className={styles.secondaryButton} onClick={()=>open('schedule')}>{data.plan.frequency || data.plan.revolving ? 'Edit repayment schedule' : 'Set up repayments'}</button>
          <button type="button" className={styles.secondaryButton} onClick={()=>open('statement')}>Enter statement balance</button>
        </>}
        {view==='statement' && <>
          {amount('Lender statement balance',statement.amount,value=>setStatement({...statement,amount:value}))}
          {date('Statement date',statement.day,value=>setStatement({...statement,day:value}))}
        </>}
        {view==='schedule' && <>
          <label className={ui.wide}><input type="checkbox" checked={plan.revolving} onChange={e=>edit('revolving',e.target.checked)}/> Revolving facility or overdraft</label>
          {!plan.revolving && <>
            <AssetChoiceCards className={ui.field} label="How often do you pay?" value={plan.frequency} singleLine confirmLabel="Save choice"
              options={repaymentFrequencies.map((f,i)=>({value:f,label:f,description:frequencyHints[i]}))} onChange={f=>edit('frequency',f)}/>
            {isDated(plan.frequency) ? <>
              {plan.frequency==='Other' && <label className={ui.field}><span>Payment schedule</span><input value={plan.description} onChange={e=>edit('description',e.target.value)}/></label>}
              {plan.dated.map((row,i)=><div key={i} className={ui.fields+' '+ui.wide}>
                {date('Payment date',row.day,value=>payment(i,'day',value))}
                {amount('Payment amount',row.amount,value=>payment(i,'amount',value))}
                <button type="button" className={ui.textAction} onClick={()=>setPlan({...plan,dated:plan.dated.filter((_,n)=>i!==n)})}>Remove payment</button>
              </div>)}
              <button type="button" className={styles.secondaryButton} onClick={()=>setPlan({...plan,dated:[...plan.dated,{day:'',amount:plan.instalment}]})}>Add dated payment</button>
            </> : <>
              {amount('Instalment',plan.instalment,value=>edit('instalment',value))}
              {date('First scheduled payment',plan.due,value=>edit('due',value))}
            </>}
            <details className={ui.wide} open={!plan.rate || (!data.statement.amount && !plan.original) || undefined}>
              <summary>Agreement figures</summary><div className={ui.fields}>
                {amount('Original loan amount',plan.original,value=>edit('original',value))}
                <label className={ui.field}><span>Annual interest rate (%)</span><input type="number" min="0" step="any" value={plan.rate} onChange={e=>edit('rate',e.target.value)}/></label>
                {date('Agreement start date',plan.start,value=>edit('start',value))}
                {date('Agreement end date',plan.end,value=>edit('end',value))}
                {amount('Additional final balloon',plan.balloon,value=>edit('balloon',value))}
                {Number(plan.balloon)>0 && date('Balloon due date',plan.balloonDate,value=>edit('balloonDate',value))}
              </div></details>
          </>}
        </>}
      </>}
      {error && <p className={ui.wide} role="alert">{error}</p>}
    </fieldset>
    {footer ? createPortal(actions,footer) : actions}
  </>;
});

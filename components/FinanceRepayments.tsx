'use client';

import {forwardRef,useImperativeHandle,useMemo,useRef,useState,type ReactNode} from 'react';
import {balloonDetails, formatFinanceDate, balloonSummary, calculatedInstalment, monthlyInstalmentProposal, suggestedFirstDue, estimateBalance, isDated, localFinanceDay, rand, repaymentFrequencies, scheduleIssue,
  type RepaymentAction, type RepaymentData, type RepaymentPlan} from '../lib/finance-repayments';
import DateInput, {CalendarIcon} from './DateInput';
import {DocumentIcon} from './asset-register/ShareRecipientIcons';
import AssetNetAmountField from './asset-register/AssetNetAmountField';
import AssetChoiceCards from './asset-register/AssetChoiceCards';
import {createPortal} from './WebsitePortal';
import ui from './AssetPaperworkFields.module.css';
import PaperworkTaskHeader from './PaperworkTaskHeader';
import styles from '../app/asset-register/page.module.css';

export type RepaymentEditor={hasEdits:()=>boolean};
type Props={data:RepaymentData; busy:boolean; footer?:HTMLElement|null; close:()=>void; openTerms:()=>void;
  onSave:(version:string,action:RepaymentAction)=>Promise<void>};
const frequencyHints=['Every month','Every week','Every three months','Every six months','Once a year','Payments on seasonal dates','Enter the dates from your agreement'];
const displayDay=(day:string)=>day.split('-').reverse().join('/');

function RepaymentCard({title,icon,children}:{title:string;icon:ReactNode;children:ReactNode}) {
  return <div className={ui.repaymentCard}><dt><span className={ui.repaymentIcon}>{icon}</span>{title}</dt>
    <dd>{children}</dd>
  </div>;
}

export default forwardRef<RepaymentEditor,Props>(function FinanceRepayments({data,busy,footer,close,openTerms,onSave},ref) {
  const [view,setView]=useState<'review'|'schedule'|'statement'>('review');
  const [asAt,setAsAt]=useState(localFinanceDay);
  const [plan,setPlan]=useState(data.plan);
  const [statement,setStatement]=useState(data.statement);
  const [error,setError]=useState('');
  const saving=useRef(false);
  const estimate=estimateBalance(data,asAt);
  const suggested=useMemo(()=>view==='schedule' ? calculatedInstalment(plan) : '',[plan,view]);
  const monthly=useMemo(()=>!data.plan.frequency || data.plan.frequency==='Monthly' ?
    monthlyInstalmentProposal(data.plan) : null,[data.plan]);
  const offerMonthly=monthly && (!data.firstDueConfirmed || !data.plan.instalment ||
    Number(monthly.instalment)!==Number(data.plan.instalment));
  const balloon=balloonDetails(data.plan);
  const instalment=offerMonthly && monthly ? monthly.instalment : data.plan.instalment;
  const frequency=data.plan.frequency;
  const instalmentLabel=frequency && frequency!=='Monthly' ? 'Scheduled instalment' : 'Monthly instalment';
  const scheduled=Boolean(data.plan.frequency || data.plan.revolving);
  const hasEstimate='amount' in estimate;
  function chooseFrequency(frequency:string) {
    setPlan(current=>{
      const useDefault=!current.due || current.due===suggestedFirstDue(current.start,current.frequency);
      return {...current,frequency,due:useDefault ? suggestedFirstDue(current.start,frequency) : current.due};
    });
    setError('');
  }
  const dirty=view==='schedule' ? JSON.stringify(plan)!==JSON.stringify(data.plan) :
    view==='statement' && JSON.stringify(statement)!==JSON.stringify(data.statement);
  useImperativeHandle(ref,()=>({hasEdits:()=>dirty}),[dirty]);
  function edit(key:keyof RepaymentPlan,value:string|boolean) {setPlan(current=>({...current,[key]:value}));setError('');}
  function open(next:typeof view) {
    setPlan(next==='schedule' && monthly && !data.plan.frequency ?
      {...data.plan,frequency:'Monthly',due:monthly.due} : data.plan);setStatement(data.statement);setView(next);setError('');
  }
  async function save(action:RepaymentAction) {
    if (busy || saving.current) return;
    saving.current=true;
    setError('');
    try {
      if (action.kind==='schedule') { const issue=scheduleIssue(action.plan);if (issue) throw Error(issue); }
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
      onClick={()=>void save({kind:'agree',day:asAt,amount:estimate.amount})}>Confirm balance</button>}
    {view!=='review' && <button type="button" disabled={busy} className={styles.primaryButton}
      onClick={()=>void save(view==='schedule' ? {kind:'schedule',plan:{...plan,instalment:plan.instalment || suggested}} : {kind:'statement',statement})}>
      {busy ? 'Saving…' : view==='schedule' ? 'Save repayments' : 'Save statement balance'}</button>}
  </div>;
  return <>
    <PaperworkTaskHeader title={view==='review' ? 'Repayments' : view==='schedule' ? 'What is the repayment schedule?' : 'What balance does the statement show?'}
      hint={data.shared && !data.needsFacility ? 'One repayment schedule and balance apply to all assets on this facility.' : undefined}/>
    <fieldset className={ui.fields} data-repayment-review={view==='review' || undefined} disabled={busy} aria-label="Repayments">
      {data.needsFacility ? <p className={ui.sectionHelp}>Save the shared facility and choose its assets first.</p> : <>
        {view==='review' && <>
          <div className={ui.repaymentSummary}>
            <div className={ui.estimateCopy}>
              <strong>Estimated balance</strong>
              <strong className={ui.repaymentFigure}>{hasEstimate ? <>{rand(estimate.amount)} <small>excl. VAT</small></> :
                scheduled ? 'Estimate unavailable' : 'Awaiting repayment schedule'}</strong>
              <small>{hasEstimate ? <>Based on the {estimate.source.toLowerCase().replace(/ · (\d{4}-\d{2}-\d{2})$/,(_,day:string)=>' dated '+formatFinanceDate(day))}.<br/>Assumes scheduled payments, daily simple interest and no extra fees.</> :
                !scheduled && estimate.issue==='Choose how often repayments are due.' ? 'Set up repayments to calculate your balance.' : estimate.issue}</small>
              {!hasEstimate && (!data.plan.rate || (!data.statement.amount && (!data.plan.original || !data.plan.start))) && !data.plan.revolving &&
                <button type="button" className={ui.textAction} onClick={openTerms}>Open agreement terms</button>}
            </div>
            {date('Estimate as at',asAt,setAsAt)}
          </div>
          <dl className={ui.repaymentCards} aria-label="Repayment details">
            {!data.plan.revolving && <>
              <RepaymentCard title={offerMonthly ? 'Estimated monthly instalment' : instalmentLabel} icon={<CalendarIcon/>}>
                {isDated(frequency) ? <strong>Dated payments</strong> : instalment ?
                  <strong>{rand(instalment)} <small>excl. VAT</small></strong> : <strong>Not recorded</strong>}
                {frequency && frequency!=='Monthly' && <span>{frequency}</span>}
                {offerMonthly && monthly && <>
                  <span>First monthly payment · {formatFinanceDate(monthly.due)}</span>
                  {data.plan.instalment && <span>Recorded instalment · {rand(data.plan.instalment)}</span>}
                  <button type="button" className={styles.secondaryButton} onClick={()=>void save({kind:'schedule',plan:monthly})}>Confirm monthly instalment</button>
                </>}
              </RepaymentCard>
              {Number(data.plan.balloon)>0 && <RepaymentCard title="Final balloon" icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <ellipse cx="9" cy="12" rx="6" ry="2.5"/><path d="M3 12v6c0 3.3 12 3.3 12 0v-6M3 15c0 3.3 12 3.3 12 0"/>
                <ellipse cx="15" cy="5" rx="6" ry="2.5"/><path d="M9 5v3m12-3v9c0 1.3-2.4 2.3-5 2.5M21 8c0 1.4-2.7 2.5-6 2.5"/>
              </svg>}>
                <strong>{balloon.value}</strong>{balloon.basis && <span>{balloon.basis}</span>}{balloon.due && <span>{balloon.due}</span>}
              </RepaymentCard>}
            </>}
            <RepaymentCard title="Last agreed estimate" icon={<DocumentIcon/>}>
              <strong>{data.agreed ? rand(data.agreed.amount) : 'Not yet confirmed'}</strong>
              {data.agreed && <span>{formatFinanceDate(data.agreed.day)}</span>}
            </RepaymentCard>
          </dl>
          {data.statement.amount && <p className={ui.fieldHelp+' '+ui.wide}>Lender statement · {rand(data.statement.amount)}{data.statement.day && ' · '+displayDay(data.statement.day)}</p>}
          <div className={ui.repaymentActions}><button type="button" className={styles.secondaryButton} onClick={()=>open('schedule')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="m4 15-1 6 6-1L21 8l-5-5zM13 6l5 5"/></svg>{data.plan.frequency || data.plan.revolving ? 'Edit repayment schedule' : 'Set up repayments'}</button>
          <button type="button" className={styles.secondaryButton} onClick={()=>open('statement')}><DocumentIcon/>Enter statement balance</button></div>
        </>}
        {view==='statement' && <>
          {amount('Outstanding balance',statement.amount,value=>setStatement({...statement,amount:value}))}
          {date('Balance as at',statement.day,value=>setStatement({...statement,day:value}))}
        </>}
        {view==='schedule' && <>
          <label className={ui.wide}><input type="checkbox" checked={plan.revolving} onChange={e=>edit('revolving',e.target.checked)}/> Revolving facility or overdraft</label>
          {!plan.revolving && <>
            <AssetChoiceCards className={ui.field} label="How often do you pay?" value={plan.frequency} singleLine confirmLabel="Save choice"
              options={repaymentFrequencies.map((f,i)=>({value:f,label:f,description:frequencyHints[i]}))} onChange={chooseFrequency}/>
            {isDated(plan.frequency) ? <>
              {plan.frequency==='Other' && <label className={ui.field}><span>Payment schedule</span><input value={plan.description} onChange={e=>edit('description',e.target.value)}/></label>}
              {plan.dated.map((row,i)=><div key={i} className={ui.fields+' '+ui.wide}>
                {date('Payment date',row.day,value=>payment(i,'day',value))}
                {amount('Payment amount',row.amount,value=>payment(i,'amount',value))}
                <button type="button" className={ui.textAction} onClick={()=>setPlan({...plan,dated:plan.dated.filter((_,n)=>i!==n)})}>Remove payment</button>
              </div>)}
              <button type="button" className={styles.secondaryButton} onClick={()=>setPlan({...plan,dated:[...plan.dated,{day:'',amount:plan.instalment}]})}>Add dated payment</button>
            </> : <>
              {amount('Instalment',plan.instalment || suggested,value=>edit('instalment',value))}
              {date('First scheduled payment',plan.due,value=>edit('due',value))}
              {suggested && <p className={ui.fieldHelp+' '+ui.wide}>Calculated instalment · {rand(suggested)} excl. VAT. {plan.instalment ?
                <button type="button" className={ui.textAction} onClick={()=>edit('instalment','')}>Use calculated instalment</button> :
                'You can enter the amount from your agreement.'}</p>}
              {!suggested && !plan.instalment && plan.frequency && <p className={ui.fieldHelp+' '+ui.wide}>To calculate the instalment, enter the original amount, annual rate, agreement dates and first payment date. <button type="button" className={ui.textAction} onClick={openTerms}>Open agreement terms</button></p>}
            </>}
            {amount('Additional final balloon',plan.balloon,value=>{
              setPlan(current=>({...current,balloon:value,balloonBasis:Number(value)===Number(current.balloon) ? current.balloonBasis : undefined}));
              setError('');
            })}
            {plan.balloonBasis && <p className={ui.fieldHelp}>{balloonSummary(plan)}</p>}
            {Number(plan.balloon)>0 && date('Balloon due date',plan.balloonDate,value=>edit('balloonDate',value))}
          </>}
        </>}
      </>}
      {error && <p className={ui.wide} role="alert">{error}</p>}
    </fieldset>
    {footer ? createPortal(actions,footer) : actions}
  </>;
});

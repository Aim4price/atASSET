'use client';
import {useState} from 'react';
import {estimateBalance,financeDay,formatFinanceDate,resolvePayments,type PaymentEdits,isDated,localFinanceDay,rand,repaymentFrequencies,suggestedFirstDue,type RepaymentData,type DatedPayment} from '../lib/finance-repayments';
import {purchaseInclVat} from '../lib/accounting-paperwork';
import AssetNetAmountField from './asset-register/AssetNetAmountField';
import {VatSwitch,type AssetVatBasis} from './asset-register/AssetVatPicker';
import AssetChoiceCards from './asset-register/AssetChoiceCards';
import DateInput,{CalendarIcon} from './DateInput';
import ui from './AssetPaperworkFields.module.css';

function frequencyLabel(value:string) {
  return ({Annually:'Annual','Twice yearly':'Half-yearly'} as Record<string,string>)[value] || value;
}
export function AgreementPayments({data,edits,change}:{data:RepaymentData;edits:PaymentEdits;change:(patch:PaymentEdits)=>void}) {
  const {plan,automatic,proposal}=resolvePayments(data,edits);
  const [basis,setBasis]=useState<AssetVatBasis>('Including VAT');
  function updateRow(index:number,patch:Partial<DatedPayment>) {
    change({dated:plan.dated.map((row,i)=>i===index ? {...row,...patch} : row)});
  }
  return <div className={ui.agreementPayments}>
    {!plan.revolving && <>
      <AssetChoiceCards label="How often do you pay?" className={`${ui.field} ${ui.fieldBox}`} singleLine subtitle="Choose the payment frequency in your agreement." confirmLabel="Save choice" value={plan.frequency}
        options={repaymentFrequencies.map((value,i)=>({value,label:value,description:['Every month','Every week','Every three months','Every six months','Once a year','Payments on seasonal dates','Enter your own dates'][i]}))} onChange={frequency=>change({frequency,due:suggestedFirstDue(plan.start,frequency)})}/>
      {isDated(plan.frequency) ? <>
        {plan.frequency==='Other' && <label className={`${ui.field} ${ui.fieldBox}`}>Payment schedule<input value={plan.description} onChange={e=>change({description:e.target.value})}/></label>}
        {plan.dated.map((row,i)=><div className={ui.agreementPayments} key={i}>
          <label className={`${ui.field} ${ui.fieldBox}`}>Payment date<DateInput value={row.day} onValueChange={day=>updateRow(i,{day})}/></label>
          <AssetNetAmountField label="Payment amount" className={`${ui.field} ${ui.fieldBox}`} value={row.amount} onChange={amount=>updateRow(i,{amount})}/>
          <button type="button" className={ui.textAction} onClick={()=>change({dated:plan.dated.filter((_,n)=>i!==n)})}>Remove payment</button>
        </div>)}
        <button type="button" className={ui.textAction} onClick={()=>change({dated:[...plan.dated,{day:'',amount:''}]})}>Add dated payment</button>
      </> : <div className={ui.fieldBox}>
        <AssetNetAmountField className={ui.field} inlineVat explainBasis label={frequencyLabel(plan.frequency)+' instalment'} value={plan.instalment}
          basis={basis} onBasisChange={setBasis} onChange={instalment=>change({instalment})}/>
        {!automatic && proposal && <button type="button" className={ui.textAction} onClick={()=>change({instalment:''})}>Use estimate</button>}
      </div>}
    </>}
    <details className={`${ui.fieldBox} ${ui.scheduleOptions}`}><summary>Schedule options</summary>
      <div className={ui.scheduleFields}>
        <label className={ui.revolvingChoice}><input type="checkbox" checked={plan.revolving} onChange={e=>change({revolving:e.target.checked})}/> Revolving facility or overdraft</label>
        {!plan.revolving && !isDated(plan.frequency) && <label className={ui.field}>First scheduled payment<DateInput value={edits.due ?? plan.due} onValueChange={due=>change({due})}/></label>}
        {Number(plan.balloon)>0 && <label className={ui.field}>Balloon due date<DateInput value={plan.balloonDate} onValueChange={balloonDate=>change({balloonDate})}/></label>}
      </div>
    </details>
  </div>;
}

export function TermsSummary({data,issue,balloon,statement,change}:{data:RepaymentData;issue:string;balloon:string;statement?:DatedPayment;change:(entry:DatedPayment)=>void}) {
  const [basis,setBasis]=useState<AssetVatBasis>('Including VAT');
  const [balanceBasis,setBalanceBasis]=useState<AssetVatBasis>('Including VAT');
  const [asAt,setAsAt]=useState(localFinanceDay);
  const {plan,proposal}=resolvePayments(data,{});
  const balance=estimateBalance({...data,plan,firstDueConfirmed:data.firstDueConfirmed || !!proposal},asAt);
  const show=(net:string,vat:AssetVatBasis)=>rand(vat==='Including VAT' ? purchaseInclVat(net) : net);
  const entry=statement || data.statement;
  return <aside className={ui.termsEstimate}>
    {!plan.revolving && !isDated(plan.frequency) && <>
      <strong>Estimated {frequencyLabel(plan.frequency).toLowerCase()} instalment</strong>
      <div className={ui.estimateRow}><output aria-live="polite">{proposal && !issue ? show(proposal.instalment,basis) : '—'}</output>
      <VatSwitch label="Estimated instalment VAT" value={basis} onChange={setBasis}/></div>
      {(issue || !proposal) && <small>{issue || 'Check the loan amount, annual rate and agreement dates.'}</small>}
      {!data.automaticInstalment && data.plan.instalment && proposal && Number(data.plan.instalment)!==Number(proposal.instalment) && <small>Recorded instalment · {show(data.plan.instalment,basis)}</small>}
      {proposal && <p><CalendarIcon/>First {frequencyLabel(plan.frequency).toLowerCase()} payment<b>{formatFinanceDate(proposal.due)}</b></p>}
    </>}
    {balloon && <p><CalendarIcon/>Final balloon<b>{balloon}</b></p>}
    <strong>Estimated outstanding balance</strong>
    <div className={ui.estimateRow}><output aria-live="polite">{!issue && 'amount' in balance ? show(balance.amount,balanceBasis) : '—'}</output>
    <VatSwitch label="Estimated outstanding balance VAT" value={balanceBasis} onChange={setBalanceBasis}/></div>
    {'issue' in balance && !issue && <small>{balance.issue}</small>}
    <label className={ui.field}>Balance as at<DateInput value={asAt} onValueChange={setAsAt}/></label>
    <details><summary>{entry.amount ? 'Update statement balance' : 'Enter statement balance'}</summary>
      <AssetNetAmountField className={ui.field} explainBasis label="Statement balance" value={entry.amount} onChange={amount=>change({...entry,amount,day:entry.day || localFinanceDay()})}/>
      <label className={ui.field}>Statement date<DateInput value={entry.day} onValueChange={day=>change({...entry,day})}/></label>
    </details>
    {data.statement.amount && financeDay(data.statement.day) && <small>Lender statement · {show(data.statement.amount,balanceBasis)} · {formatFinanceDate(data.statement.day)}</small>}
  </aside>;
}

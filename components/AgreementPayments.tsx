'use client';
import {useState} from 'react';
import {estimateBalance,financeDay,formatFinanceDate,resolvePayments,type PaymentEdits,isDated,localFinanceDay,rand,suggestedFirstDue,type RepaymentData,type DatedPayment} from '../lib/finance-repayments';
import {purchaseInclVat} from '../lib/accounting-paperwork';
import AssetNetAmountField from './asset-register/AssetNetAmountField';
import {VatSwitch,type AssetVatBasis} from './asset-register/AssetVatPicker';
import AssetChoiceCards from './asset-register/AssetChoiceCards';
import DateInput from './DateInput';
import ui from './AssetPaperworkFields.module.css';

function frequencyLabel(value:string) {
  return ({Annually:'Annual','Twice yearly':'Half-yearly'} as Record<string,string>)[value] || value;
}
const frequencyOptions = [
  {value:'Monthly',label:'Monthly',description:'Every month'},
  {value:'Weekly',label:'Weekly',description:'Every week'},
  {value:'Quarterly',label:'Quarterly',description:'Every three months'},
  {value:'Twice yearly',label:'Twice yearly',description:'Every six months'},
  {value:'Annually',label:'Annually',description:'Once a year'},
  {value:'Other',label:'Other',description:'Enter your own dates'},
];

export function AgreementPayments({data,edits,change}:{data:RepaymentData;edits:PaymentEdits;change:(patch:PaymentEdits)=>void}) {
  const {plan,automatic,proposal}=resolvePayments(data,edits);
  const [basis,setBasis]=useState<AssetVatBasis>('Including VAT');
  function updateRow(index:number,patch:Partial<DatedPayment>) {
    change({dated:plan.dated.map((row,i)=>i===index ? {...row,...patch} : row)});
  }
  if (plan.revolving) return null;
  return <div className={ui.agreementPayments}>
      <AssetChoiceCards label="How often do you pay?" className={`${ui.field} ${ui.fieldBox}`} singleLine subtitle="Choose the payment frequency in your agreement." confirmLabel="Save choice" value={plan.frequency}
        options={frequencyOptions} placeholder={plan.frequency==='Seasonal' ? 'Seasonal (saved)' : undefined}
        onChange={frequency=>change({frequency,due:suggestedFirstDue(plan.start,frequency)})}/>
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
  return <aside aria-label="Estimates" className={ui.termsEstimate}>
    {!plan.revolving && !isDated(plan.frequency) && <section aria-label="Instalment estimate" className={ui.estimateCard}>
      <h4>{frequencyLabel(plan.frequency)} instalment</h4>
      <div className={ui.estimateRow}>
        <output aria-live="polite">{proposal && !issue ? show(proposal.instalment,basis) : '—'}</output>
        <VatSwitch label="Estimated instalment VAT" value={basis} onChange={setBasis}/>
      </div>
      {(issue || !proposal) && <small>{issue || 'Check the loan amount, annual rate and agreement dates.'}</small>}
      {!data.automaticInstalment && data.plan.instalment && proposal && Number(data.plan.instalment)!==Number(proposal.instalment) && <small>Recorded instalment · {show(data.plan.instalment,basis)}</small>}
    </section>}
    <section aria-label="Outstanding balance" className={`${ui.estimateCard} ${ui.balanceCard}`}>
      <div>
        <h4>Outstanding balance</h4>
        <div className={ui.estimateRow}>
          <output aria-live="polite">{!issue && 'amount' in balance ? show(balance.amount,balanceBasis) : '—'}</output>
          <VatSwitch label="Estimated outstanding balance VAT" value={balanceBasis} onChange={setBalanceBasis}/>
        </div>
        {'issue' in balance && !issue && <small>{balance.issue}</small>}
      </div>
      {balloon && <div>Final balloon · <b>{balloon}</b></div>}
      <label className={`${ui.field} ${ui.balanceDate}`}><span>As at</span><DateInput value={asAt} onValueChange={setAsAt}/></label>
      <details>
        <summary>Enter correct balance</summary>
        <div className={ui.balanceCorrection}>
          <p>Use the amount and date on your lender’s statement.</p>
          <AssetNetAmountField className={ui.field} inlineVat label="Balance on statement" placeholder="Enter amount"
            value={entry.amount} onChange={amount=>change({...entry,amount,day:entry.day || localFinanceDay()})}/>
          <label className={ui.field}>Statement date<DateInput value={entry.day} onValueChange={day=>change({...entry,day})}/></label>
        </div>
      </details>
      {data.statement.amount && financeDay(data.statement.day) && <small>Lender statement · {show(data.statement.amount,balanceBasis)} · {formatFinanceDate(data.statement.day)}</small>}
    </section>
  </aside>;
}

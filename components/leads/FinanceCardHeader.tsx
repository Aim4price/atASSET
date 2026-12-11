import type {ReactNode} from 'react';
import AssetDetailIcon from '../asset-register/AssetDetailIcon';
import SharedCardValue from './SharedCardValue';
import type {FinanceView} from '../../lib/finance-summary';
import CardVatToggle from '../CardVatToggle';
import owner from '../../app/asset-register/page.module.css';
import styles from '../asset-register/SharedAssetCards.module.css';

export default function FinanceCardHeader({title,classification,status,position,value,followUp,actions,register,view,included,onToggle,amounts,headline}: {
  view:FinanceView; included:boolean; onToggle:()=>void; amounts:Record<string,number>; headline?:string;
  title:string; classification:string; status:string; position?:string; value:number|null; followUp?:ReactNode; actions:ReactNode; register?:boolean;
}) {
  const assetView=view==='asset';
  const label=assetView ? 'Asset value' : headline?.replace(/ excl\. VAT$/,'');
  const amount=assetView ? value : headline ? amounts[headline] ?? null : null;
  const canToggle=assetView ? Object.keys(amounts).some(key=>key.startsWith('Replacement price') || /^Insured for (incl|excl)/.test(key))
    : Object.keys(amounts).some(key=>!key.startsWith('Insured for') && !/^(Asset valuation|Replacement price)/.test(key) && /VAT$|^Shared facility balance/.test(key));
  return <header className={styles.accountingHeader}>
    <div className={styles.accountingOverview}>
      <div className={owner.assetTitleBlock}>
        <h2>{title}</h2>
        <div className={styles.accountingIdentity}>
          {classification && <span><AssetDetailIcon kind="finance"/>{classification}</span>}
          <strong className={status==='Financed' ? styles.financedPill : undefined}>{status}</strong>
        </div>
        {position?.startsWith('Paid off on ') && <p>{position}</p>}
        {followUp && <p>{followUp}</p>}
      </div>
      {label ? <SharedCardValue finance register={register} value={amount} included={included} onToggle={onToggle}
        label={label} emptyValue="To confirm" allowVat={canToggle}/>
        : canToggle && <CardVatToggle included={included} onToggle={onToggle} showBasis/>}
    </div>
    <div className={styles.accountingActions}>{actions}</div>
  </header>;
}

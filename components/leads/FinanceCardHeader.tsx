import type {ReactNode} from 'react';
import AssetDetailIcon from '../asset-register/AssetDetailIcon';
import {FinanceCardValue} from './SharedCardValue';
import owner from '../../app/asset-register/page.module.css';
import styles from '../asset-register/SharedAssetCards.module.css';

export default function FinanceCardHeader({title,classification,status,position,value,followUp,actions,register}: {
  title:string; classification:string; status:string; position?:string; value:number|null; followUp?:ReactNode; actions:ReactNode; register?:boolean;
}) {
  return <header className={styles.accountingHeader}>
    <div className={styles.accountingOverview}>
      <div className={owner.assetTitleBlock}>
        <h2>{title}</h2>
        <div className={styles.accountingIdentity}>
          {classification && <span><AssetDetailIcon kind="finance"/>{classification}</span>}
          <strong className={status==='Financed' ? styles.financedPill : undefined}>{status}</strong>
        </div>
        {position && position!=='Shared facility' && <p>{position}</p>}
        {followUp && <p>{followUp}</p>}
      </div>
      <FinanceCardValue value={value} register={register}/>
    </div>
    <div className={styles.accountingActions}>{actions}</div>
  </header>;
}

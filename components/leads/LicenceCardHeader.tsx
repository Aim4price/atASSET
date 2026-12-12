import type {ReactNode} from 'react';
import {licenceDisplayDate} from '../../lib/licence-summary';
import {licenceCanRenew, licenceLabels, licenceShowsRegistration, parseLicenceStatus} from '../../lib/licence-share-readiness';
import {savedDetail} from '../../lib/asset-display-details';
import AssetDetailIcon from '../asset-register/AssetDetailIcon';
import owner from '../../app/asset-register/page.module.css';
import card from '../asset-register/SharedAssetCards.module.css';
import styles from './LicenceCardHeader.module.css';

export default function LicenceCardHeader({title, facts, actions, assetPrice}: {
  title: string;
  facts: [string, string | number][];
  actions: ReactNode;
  assetPrice?: ReactNode;
}) {
  const {Status, Registration, Expiry} = Object.fromEntries(facts);
  const status = parseLicenceStatus(Status) ?? 'unknown';
  const registration = licenceShowsRegistration(status) && savedDetail(Registration);
  const expiry = licenceDisplayDate(Expiry);
  return <header className={card.accountingHeader}>
    <div className={card.accountingOverview}>
      <div className={owner.assetTitleBlock}>
        <h2>{title}</h2>
        <div className={card.accountingIdentity}>
          <span className={styles.status} data-status={status}>
            {status === 'unknown' ? 'Licence status not available' : licenceLabels[status]}
          </span>
          {registration && <span className={styles.registration}>Registration <b>{registration}</b></span>}
        </div>
      </div>
      {assetPrice ?? (licenceCanRenew(status) && <div className={styles.expiry}>
        <AssetDetailIcon kind="year"/>
        <div>
          {expiry === 'Not available' ? <strong>{expiry}</strong> : <time dateTime={String(Expiry)}>{expiry}</time>}
          <span>Licence disc expiry</span>
        </div>
      </div>)}
    </div>
    <div className={card.financeActions}>{actions}</div>
  </header>;
}

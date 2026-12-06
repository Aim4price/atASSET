import type {ReactNode} from 'react';
import {licenceDisplayDate} from '../../lib/licence-summary';
import {licenceCanRenew, licenceLabels, licenceShowsRegistration, parseLicenceStatus} from '../../lib/licence-share-readiness';
import {savedDetail} from '../../lib/asset-display-details';
import AssetDetailIcon from '../asset-register/AssetDetailIcon';
import styles from './LicenceCardHeader.module.css';

export default function LicenceCardHeader({title, facts, actions}: {
  title: string;
  facts: [string, string | number][];
  actions: ReactNode;
}) {
  const {Status, Registration, Expiry} = Object.fromEntries(facts);
  const status = parseLicenceStatus(Status) ?? 'unknown';
  const registration = licenceShowsRegistration(status) && savedDetail(Registration);
  const expiry = licenceDisplayDate(Expiry);
  return <div className={styles.header}>
    <div className={styles.overview}>
      <div className={styles.identity}>
        <h2>{title}</h2>
        <div className={styles.meta}>
          <span className={styles.status} data-status={status}>
            {status === 'unknown' ? 'Licence status not available' : licenceLabels[status]}
          </span>
          {registration && <span className={styles.registration}>Registration <strong>{registration}</strong></span>}
        </div>
      </div>
      {licenceCanRenew(status) && <div className={styles.expiry}>
        <AssetDetailIcon kind="year"/>
        <div><span>Licence disc expiry</span>
          {expiry === 'Not available' ? <strong>{expiry}</strong> : <time dateTime={String(Expiry)}>{expiry}</time>}
        </div>
      </div>}
    </div>
    <div className={styles.actions}>{actions}</div>
  </div>;
}

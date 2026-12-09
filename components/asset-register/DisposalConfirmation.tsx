import styles from './AssetDisposal.module.css';

type Props = {
  title: string;
  photo?: string | null;
  recipient?: 'buyer' | 'dealer';
  sharing: boolean;
  onShare: (enabled: boolean) => void;
  disabled?: boolean;
};

export default function DisposalConfirmation({ title, photo, recipient, sharing, onShare, disabled }: Props) {
  return <section className={styles.destination} aria-label="Confirm disposal">
    <div className={styles.recordCard}>
      {photo && <img src={photo} className={styles.recordPhoto} alt="" />}
      <div className={styles.recordCopy}>
        <strong id="asset-register-transfer-title" tabIndex={-1} data-disposal-heading>{title}</strong>
        <p>Move from Asset Register to <b>Disposed Assets</b></p>
        <small>Your asset history and documents will be available there.</small>
      </div>
    </div>
    {recipient && <button type="button" role="switch" aria-checked={sharing} disabled={disabled}
      aria-labelledby="disposal-share-label" aria-describedby="disposal-share-help"
      className={styles.shareRow} onClick={() => onShare(!sharing)}>
      <span className={styles.choiceIcon} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/></svg></span>
      <span className={styles.choiceCopy}>
        <strong id="disposal-share-label">{recipient === 'dealer' ? 'Share with dealer or supplier' : 'Share with buyer'}</strong>
        <small id="disposal-share-help">{recipient === 'dealer' ? 'Generate a one-time code so they can add the asset to their inventory.' : 'Generate a one-time code so the buyer can claim the asset.'}</small>
      </span>
      <span className={styles.shareSwitch} aria-hidden="true" />
    </button>}
  </section>;
}

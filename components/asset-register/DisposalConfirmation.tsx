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
        <p>Asset Register <span aria-hidden="true"> → </span><b>Disposed Assets</b></p>
        <small>Your asset history and documents will be available there.</small>
      </div>
    </div>
    {recipient && <button type="button" role="switch" aria-checked={sharing} disabled={disabled}
      aria-labelledby="disposal-share-label" aria-describedby="disposal-share-help"
      className={styles.shareRow} onClick={() => onShare(!sharing)}>
      <span className={styles.choiceIcon} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M14 4h6v6M20 4l-9 9M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/></svg></span>
      <span className={styles.choiceCopy}>
        <strong id="disposal-share-label">{recipient === 'dealer' ? 'Share with dealer or supplier' : 'Share with buyer'}</strong>
        <small id="disposal-share-help">{recipient === 'dealer' ? 'Generate a one-time code so they can add the asset to their inventory.' : 'Generate a one-time code so the buyer can claim the asset.'}</small>
      </span>
      <span className={styles.shareSwitch} aria-hidden="true" />
    </button>}
  </section>;
}

import styles from '../../app/documents/page.module.css';

export default function DocumentUploadButton({onClick, disabled, label = 'Upload document', hint}: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
  hint?: string;
}) {
  return <button type="button" className={`${styles.headerButton} ${styles.primaryHeaderButton}`}
    onClick={onClick} disabled={disabled} data-tooltip={hint} data-tooltip-style={hint ? 'description' : undefined}>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20.3V8.9M7.8 13.1 12 8.9l4.2 4.2M5 4h14" />
    </svg>
    {label}
  </button>;
}

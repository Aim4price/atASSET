import type { ButtonHTMLAttributes } from 'react';
import styles from './RegisterShareButton.module.css';

export function ShareIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.6 10.6 6.8-4.2" />
      <path d="m8.6 13.4 6.8 4.2" />
    </svg>
  );
}

export default function RegisterShareButton({ className = '', iconClassName, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { iconClassName?: string }) {
  return <button type="button" className={`${styles.share} ${className}`} {...props}>
    <ShareIcon className={iconClassName} /><span>Share</span>
  </button>;
}

'use client';

import registerStyles from '../app/asset-register/page.module.css';
import styles from './CardVatToggle.module.css';

export default function CardVatToggle({included, onToggle, label = 'Include VAT in card value', showBasis = false}: {
  included: boolean;
  onToggle: () => void;
  label?: string;
  showBasis?: boolean;
}) {
  const action = included ? 'Show excl. VAT' : 'Show incl. VAT';
  const arrow = <button type="button" className={`${styles.button} ${registerStyles.controlTooltip}`}
    aria-label={label} aria-pressed={included} data-tooltip={action}
    onKeyDown={event => {
      if (event.key === ' ' || event.key === 'Enter') event.stopPropagation();
    }}
    onClick={event => {
      event.stopPropagation();
      onToggle();
    }}>
    <span aria-hidden="true">{included ? '‹' : '›'}</span>
  </button>;

  return showBasis ? <span className={styles.inlineControl}>
    {included ? 'Incl. VAT' : 'Excl. VAT'}{arrow}
  </span> : arrow;
}

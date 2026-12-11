import type {ComponentPropsWithoutRef} from 'react';
import AssetDetailIcon from './AssetDetailIcon';
import {formatAssetCardPrice} from '../../lib/pricing-vat';
import styles from './AssetCardDetails.module.css';

type Props = ComponentPropsWithoutRef<'button'> & {
  label: string;
  icon: 'replacement' | 'market' | 'insurance' | 'alert' | 'trend' | 'finance';
};

export default function AssetPriceRow({label, icon, children, onClick, ...buttonProps}: Props) {
  const cells = <>
    <span className={styles.priceLabel}><AssetDetailIcon kind={icon}/><strong>{label}</strong></span>
    <span className={styles.priceValue}>{children}</span>
  </>;
  return onClick
    ? <button type="button" className={styles.priceRow} onClick={onClick} {...buttonProps}>{cells}</button>
    : <div className={styles.priceRow}>{cells}</div>;
}

export function SavedIdealValueRow({amount, included}: {amount: number | null | undefined; included: boolean}) {
  return <AssetPriceRow label="Last saved ideal value" icon="trend">
    {amount == null ? <strong>Not recorded</strong> : <>
      <strong>{formatAssetCardPrice(amount, included)}</strong>
      <small>{included ? 'Incl. VAT' : 'Excl. VAT'}</small>
    </>}
  </AssetPriceRow>;
}

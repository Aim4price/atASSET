import { useEffect, useRef, type ReactNode } from 'react';
import styles from './AssetPicker.module.css';

type Props = {
  titleId: string;
  title: string;
  description: string;
  searchLabel: string;
  search: string;
  onSearch: (search: string) => void;
  onCancel: () => void;
  className: string;
  children: ReactNode;
  selectionActions?: ReactNode;
  confirmAction?: ReactNode;
};

export default function SavedAssetPicker({
  titleId, title, description, searchLabel, search, onSearch, onCancel,
  className, children, selectionActions, confirmAction,
}: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const trigger = document.activeElement;
    heading.current?.focus({ preventScroll: true });
    return () => {
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div className={className + ' ' + styles.modal} data-asset-choice-surface="true" data-asset-choice-modal="true"
      role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={titleId + '-help'}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          event.preventDefault();
          onCancel();
          return;
        }
        if (event.key !== 'Tab') return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)');
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && (event.target === first || event.target === heading.current)) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && event.target === last) {
          event.preventDefault();
          first?.focus();
        }
      }}>
      <div data-asset-choice-header="true">
        <div>
          <h2 id={titleId} tabIndex={-1} ref={heading}>{title}</h2>
          <p id={titleId + '-help'}>{description}</p>
        </div>
        <button type="button" aria-label="Close" data-modal-close="true" onClick={onCancel}>×</button>
      </div>
      <div data-asset-choice-toolbar="true">
        <input value={search} onChange={event => onSearch(event.target.value)}
          aria-label={searchLabel} placeholder={searchLabel + '...'} />
        <button type="button" onClick={() => onSearch('')}>Clear</button>
      </div>
      <div data-asset-choice-list="true">{children}</div>
      <div data-asset-choice-footer="true">
        {selectionActions}
        <button type="button" onClick={onCancel}>Cancel</button>
        {confirmAction}
      </div>
    </div>
  );
}

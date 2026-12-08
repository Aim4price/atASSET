'use client';

import { useRef, useState } from 'react';
import type { DisposalSummary } from '../../lib/disposal-summary';
import styles from '../asset-register/page.module.css';
import layout from './disposal-group-controls.module.css';

type Item = DisposalSummary & { title: string };

export default function DisposalGroupControls({ items, group, onSelect, onSaved }: {
  items: Item[];
  group: string;
  onSelect: (name: string) => void;
  onSaved: () => Promise<unknown>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [remove, setRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const groups = Array.from(new Set(items.flatMap(item => item.groupName ? [item.groupName] : []))).sort();

  function open() {
    setName(group);
    setSelected([]);
    setRemove(false);
    setError('');
    dialog.current?.showModal();
  }

  async function save() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const destination = remove ? '' : name.trim();
      const members = items.filter(item => selected.includes(item.eventId)).map(item => ({ id: item.eventId, version: item.version }));
      const response = await fetch('/api/disposed-assets', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: destination, members }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || 'Could not save this group.');
      }
      await onSaved();
      onSelect(destination);
      dialog.current?.close();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this group.');
    } finally {
      setBusy(false);
    }
  }

  return <>
    {groups.length > 0 && <select className={styles.secondaryButton} aria-label="Filter by disposal group"
      value={group} onChange={event => onSelect(event.target.value)}>
      <option value="">All disposed assets</option>
      {groups.map(value => <option key={value}>{value}</option>)}
    </select>}
    <button type="button" className={styles.secondaryButton} onClick={open}>{groups.length ? 'Manage groups' : 'Create group'}</button>
    <dialog ref={dialog} className={layout.dialog} aria-labelledby="disposal-group-title" onCancel={event => { if (busy) event.preventDefault(); }}>
      <form onSubmit={event => { event.preventDefault(); void save(); }}>
        <header className={layout.heading}>
          <h2 id="disposal-group-title">Group disposed assets</h2>
          <button type="button" data-modal-close aria-label="Close group editor" disabled={busy} onClick={() => dialog.current?.close()} />
        </header>
        {groups.length > 0 && <label><input type="checkbox" checked={remove} onChange={event => setRemove(event.target.checked)} /> Remove selected assets from their groups</label>}
        {!remove && <label className={layout.field}>Group name
          <input value={name} required maxLength={80} list="disposal-group-names" placeholder="Choose or enter a group name"
            onChange={event => setName(event.target.value)} />
          <datalist id="disposal-group-names">{groups.map(value => <option key={value} value={value} />)}</datalist>
        </label>}
        <fieldset><legend>Choose assets</legend>
          {items.map(item => <label key={item.eventId}><input type="checkbox" checked={selected.includes(item.eventId)}
            onChange={event => setSelected(event.target.checked ? [...selected, item.eventId] : selected.filter(id => id !== item.eventId))} />
            <span>{item.title}{item.groupName && <small>{item.groupName}</small>}</span>
          </label>)}
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <footer>
          <button type="button" disabled={busy} className={styles.secondaryButton} onClick={() => dialog.current?.close()}>Cancel</button>
          <button disabled={busy || !selected.length || (!remove && !name.trim())} className={styles.primaryButton}>{busy ? 'Saving…' : 'Save changes'}</button>
        </footer>
      </form>
    </dialog>
  </>;
}

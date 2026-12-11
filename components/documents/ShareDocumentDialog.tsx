'use client';

import { useEffect, useId, useState } from 'react';
import { publicSiteUrl } from '../../lib/public-site-url';
import ShareDisclosureDialog from '../asset-register/ShareDisclosureDialog';
import styles from '../BusinessCreditControls.module.css';
import ShareLinkActions from '../ShareLinkActions';

export default function ShareDocumentDialog({ title, endpoint, onClose }: {
  title: string;
  endpoint: string;
  onClose: () => void;
}) {
  const titleId = useId();
  const descriptionId = useId();
  const messageId = useId();
  const [message, setMessage] = useState('');
  const [includeStandard, setIncludeStandard] = useState(true);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function prepare() {
      try {
        const response = await fetch(endpoint, { method: 'POST', cache: 'no-store', signal: controller.signal });
        const result = await response.json();
        if (!response.ok || !result.path) throw Error(result.error || 'Could not create the document link.');
        if (!controller.signal.aborted) setUrl(publicSiteUrl(result.path));
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Could not create the document link.');
      }
    }
    void prepare();
    return () => controller.abort();
  }, [endpoint, attempt]);

  const standardMessage = `I’ve shared “${title}” with you on atASSET. You can preview or download it using the link below.`;
  const body = [message.trim(), includeStandard ? standardMessage : title, url].filter(Boolean).join('\n\n');

  return <ShareDisclosureDialog title="Share document" titleId={titleId} descriptionId={descriptionId}
    className={styles.shareDialog} closeLabel="Close" onClose={onClose}
    subheader={<p className={styles.shareDescription} id={descriptionId}>{title}</p>}>
    <div className={styles.documentMessage}>
      <label htmlFor={messageId}>Personal message <span>(optional)</span></label>
      <textarea id={messageId} rows={2} value={message} onChange={event => setMessage(event.target.value)} />
      <label className={styles.standardMessageChoice}>
        <input type="checkbox" checked={includeStandard} onChange={event => setIncludeStandard(event.target.checked)} />
        Include standard message
      </label>
      {includeStandard && <p>{standardMessage}</p>}
    </div>
    {url ? <ShareLinkActions kind="document" url={url} copy={{ subject: title, body }} />
      : error ? <p role="alert">{error} <button type="button" onClick={() => { setError(''); setAttempt(value => value + 1); }}>Try again</button></p>
      : <p role="status">Preparing document link…</p>}
  </ShareDisclosureDialog>;
}

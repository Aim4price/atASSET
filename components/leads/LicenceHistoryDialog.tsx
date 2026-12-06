'use client';
import {useId, useState} from 'react';
import {licenceHistoryEntries, licenceHistoryFilters, type LicenceHistoryFilter, type PaperworkRevision} from '../../lib/licence-history';
import {downloadCanonicalReportPdf} from '../../lib/report-open';
import LeadActionDialog from './LeadActionDialog';
import styles from '../asset-register/AssetHistoryDialog.module.css';

export default function LicenceHistoryDialog({title, subtitle, endpoint, history, loading, error, canDownload, onClose}: {
  title:string; subtitle?:string; endpoint:string; history:PaperworkRevision[]; loading:boolean;
  error:string; canDownload:boolean; onClose:()=>void;
}) {
  const [search,setSearch] = useState('');
  const [category,setCategory] = useState<LicenceHistoryFilter>('All');
  const [downloading,setDownloading] = useState(false);
  const [downloadError,setDownloadError] = useState('');
  const groupId = useId();
  const entries = licenceHistoryEntries(history,category,search);
  async function download() {
    setDownloading(true);
    setDownloadError('');
    try {
      const query = new URLSearchParams({action:'history', format:'pdf', category, search});
      await downloadCanonicalReportPdf(endpoint+'/role-paperwork?'+query);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Could not download licence history.');
    } finally { setDownloading(false); }
  }
  return <LeadActionDialog title="Licence history" assetTitle={title} assetSubtitle={subtitle} onClose={onClose}
    className={styles.dialog} footer={<div className={styles.reportFooter}>
      <span className={styles.hint}>Newest first · Times in South Africa (SAST)</span>
      {canDownload && <button type="button" className={styles.downloadButton} disabled={loading || downloading || !entries.length} onClick={()=>void download()}>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6ZM14 3v5h4M9 12h6M9 16h6"/></svg>
        {downloading ? 'Preparing PDF…' : 'Download PDF'}
      </button>}
    </div>}>
    <div className={styles.toolbar}>
      <label className={styles.search}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg>
        <input type="search" aria-label="Search licence history" placeholder="Search history…" value={search} onChange={e=>setSearch(e.target.value)}/>
      </label>
      <div className={styles.filters} role="group" aria-label="Licence history category">
        {licenceHistoryFilters.map(filter=><button type="button" key={filter} aria-pressed={category===filter} onClick={()=>setCategory(filter)}>{filter}</button>)}
      </div>
    </div>
    {(error || downloadError) && <p role="alert">{error || downloadError}</p>}
    {loading ? <p role="status">Loading history…</p> : !error && <div className={styles.list} aria-label="History entries" role="region">
      {!entries.length && <p className={styles.empty}>{history.length ? 'No matching licence changes.' : 'No licence changes recorded yet.'}</p>}
      {entries.map(entry=><details key={entry.id} name={groupId} className={styles.event}>
        <summary className={styles.heading}>
          <span className={styles.eventIcon} aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></svg></span>
          <span className={styles.summaryCopy}><strong>{entry.title}</strong><span className={styles.meta}>
            {entry.groups.map(group=><span key={group} className={styles.category}>{group}</span>)}{entry.name}
          </span></span>
          <time dateTime={entry.iso}>{entry.time}</time>
        </summary>
        <div className={styles.expanded}><dl className={styles.changes}>
          {entry.changes.map(change=><div key={change.label}><dt>{change.label}</dt><dd>
            {change.before && <span className={styles.valueCell}><small>Before</small><span>{change.before}</span></span>}
            <span className={styles.valueCell}><small>{change.before ? 'After' : 'Saved value'}</small><strong>{change.value}</strong></span>
          </dd></div>)}
        </dl></div>
      </details>)}
    </div>}
  </LeadActionDialog>;
}

'use client';
import {useState} from 'react';
import type {DisposedDocument} from '../../../lib/disposed-documents';
import {getAccountDocumentTypeLabel} from '../../../lib/account-document-taxonomy';
import styles from '../../documents/page.module.css';

export default function DisposedDocumentList({documents,registerId}:{documents:DisposedDocument[];registerId:string}) {
  const [search,setSearch]=useState('');
  const query=search.trim().toLowerCase();
  const matches=documents.filter(doc=>[doc.title,doc.fileName,doc.notes,...doc.assets,getAccountDocumentTypeLabel(doc.documentType)]
    .some(value=>value?.toLowerCase().includes(query)));
  return <>
    <label className={styles.searchBox}><input type="search" value={search} onChange={e=>setSearch(e.target.value)}
      aria-label="Search disposed asset documents" placeholder="Search by asset, document or invoice number"/></label>
    <div className={styles.documentList}>
      {matches.map(doc=><article key={doc.id} className={styles.documentCard}><div className={styles.documentBody}>
        <div className={styles.documentHeadingCopy}><h3>{doc.title}</h3><p>{[getAccountDocumentTypeLabel(doc.documentType),...doc.assets].filter(Boolean).join(' · ')}</p></div>
        <a className={styles.downloadButton} href={'/api/documents/'+doc.id+'/download?download=1&scope=disposed&registerId='+encodeURIComponent(registerId)}>Download</a>
      </div></article>)}
      {!matches.length && <div className={styles.emptyCard}>{query ? 'No matching documents.' : 'No documents linked to disposed assets yet.'}</div>}
    </div>
  </>;
}

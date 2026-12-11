import { notFound } from 'next/navigation';
import { DownloadIcon } from '../../../components/asset-register/AssetActionIcon';
import SavedDocumentPreviewButton from '../../../components/documents/SavedDocumentPreviewButton';
import { getSharedDocument } from '../../../lib/account-documents';
import { brandShareImage } from '../../../lib/public-site-origin';
import styles from './page.module.css';

export const dynamic = 'force-dynamic';

const description = 'Open the shared document to preview or download it.';
export const metadata = {
  title: 'Shared document',
  description,
  robots: { index: false, follow: false },
  openGraph: { title: 'Shared document | atASSET', description, siteName: 'atASSET', images: [brandShareImage()] },
};

export default async function SharedDocumentPage({ params }: { params: { token: string } }) {
  const document = await getSharedDocument(params.token);
  if (!document) notFound();
  const href = `/document-share/${params.token}/file`;
  const extension = document.fileName.match(/\.([a-z0-9]{1,6})$/i)?.[1].toUpperCase() ?? 'FILE';
  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="document-title">
        <header className={styles.header}>
          <img src="/brand/atasset-wordmark.png" width={540} height={220} alt="atASSET" />
          <span>Shared document</span>
        </header>
        <div className={styles.document}>
          <div className={styles.fileTile} aria-hidden="true">
            <svg viewBox="0 0 48 56" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round">
              <path d="M7 2h23l12 12v38a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 1-2Z" />
              <path d="M29 2v13h13" />
            </svg>
            <span>{extension}</span>
          </div>
          <div className={styles.details}>
            <h1 id="document-title">{document.title}</h1>
            <p>{document.fileName}</p>
          </div>
        </div>
        <div className={styles.actions}>
          <SavedDocumentPreviewButton href={href} name={document.fileName} className={styles.preview}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />
            </svg>
            Preview
          </SavedDocumentPreviewButton>
          <a className={styles.download} href={href} download={document.fileName}><DownloadIcon /> Download</a>
        </div>
      </section>
    </main>
  );
}

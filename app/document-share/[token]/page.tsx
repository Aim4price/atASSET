import { notFound } from 'next/navigation';
import SavedDocumentPreviewButton from '../../../components/documents/SavedDocumentPreviewButton';
import { getSharedDocument } from '../../../lib/account-documents';
import styles from './page.module.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Shared document', robots: { index: false, follow: false } };

export default async function SharedDocumentPage({ params }: { params: { token: string } }) {
  const document = await getSharedDocument(params.token);
  if (!document) notFound();
  const href = `/document-share/${params.token}/file`;
  return (
    <main className={styles.card}>
      <p>Shared document</p>
      <h1>{document.title}</h1>
      <p>{document.fileName}</p>
      <div className={styles.actions}>
        <SavedDocumentPreviewButton href={href} name={document.fileName} />
        <a href={href} download={document.fileName}>Download</a>
      </div>
    </main>
  );
}

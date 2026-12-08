import {redirect} from 'next/navigation';
import AppHeader from '../../../components/AppHeader';
import {requireActivePageAccess} from '../../../lib/account-access';
import {getAssetRegisterAccountAccess} from '../../../lib/asset-register-account-access';
import {listDisposedDocuments} from '../../../lib/disposed-documents';
import DisposedDocumentList from './DisposedDocumentList';
import styles from '../../documents/page.module.css';

export const dynamic = 'force-dynamic';
export const metadata = {title:'Disposed asset documents | atASSET'};

export default async function DisposedDocumentsPage({searchParams}:{searchParams?:{registerId?:string}}) {
  const {session}=await requireActivePageAccess({allowBusinessWorkspace:true});
  if (!await getAssetRegisterAccountAccess(session)) redirect('/account');
  const registerId=String(searchParams?.registerId || '');
  const documents=await listDisposedDocuments(session.user.id,registerId);
  return <div className={styles.page}><AppHeader active="disposed-documents" brandAlignment="working-column"/>
    <main className={styles.shell}><div className={styles.vaultCanvas}>
      <header className={styles.hero}><h1>Disposed asset documents</h1></header>
      <DisposedDocumentList documents={documents} registerId={registerId}/>
    </div></main></div>;
}

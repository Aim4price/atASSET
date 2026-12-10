import { notFound, redirect } from 'next/navigation';
import { sharedDisposal } from '../../../lib/shared-disposal';
import { disposalDate,disposalShowsAmount,disposalValue } from '../../../lib/disposal-summary';
import { getAnyServerSession } from '../../../lib/auth-session';
import styles from '../../asset-register/disposed.module.css';

export default async function SharedDisposalPage({params}:{params:{token:string}}) {
  if (!(await getAnyServerSession())?.user) redirect('/auth?returnTo='+encodeURIComponent('/shared-disposal/'+params.token)+'#login');
  const record=await sharedDisposal(params.token);
  if (!record) notFound();
  return <main className={styles.record}><p>atASSET · Disposal record</p><h1>{record.title}</h1>
    <h2>{disposalValue(record)} {disposalShowsAmount(record) && <small>excl. VAT</small>}</h2><p>{disposalDate(record)}</p>
    {record.documentId && <a href={'/api/shared-disposal/'+params.token}>Download supporting invoice</a>}</main>;
}

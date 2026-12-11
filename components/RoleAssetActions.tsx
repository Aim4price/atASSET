'use client';
import {financeAnswerText} from '../lib/secured-facilities';
import {useEffect,useState,type ComponentProps} from 'react';
import {useRouter} from 'next/navigation';
import AssetActionIcon from './asset-register/AssetActionIcon';
import ManageActionGrid from './leads/ManageActionGrid';
import registerActions from './asset-register/RegisterActionButton.module.css';
import SharedAssetContributionDialog from './leads/SharedAssetContributionDialog';
import LicenceHistoryDialog from './leads/LicenceHistoryDialog';
import SharedStatementDialog from './leads/SharedStatementDialog';
import SharedIdentityDialog from './leads/SharedIdentityDialog';
import type {FactEditor} from '../lib/shared-fact-editor';
import SharedPaperworkDialog from './leads/SharedPaperworkDialog';
import SharedAssetDocuments from './leads/SharedAssetDocuments';
import LeadActionDialog from './leads/LeadActionDialog';
import {createPortal} from './WebsitePortal';
import SharedEnquiryAccess from './SharedEnquiryAccess';
import RegisterPaperworkDialog from './RegisterPaperworkDialog';
import type {AccountingSection} from './accounting-paperwork-overview';
import {accountingEditFields,specialistActions,paperworkFields,bookFields,type Audience} from '../lib/register-paperwork';
import {specialistSection} from '../lib/register-audience-report';
import styles from '../app/asset-register/page.module.css';

const licenceCards = {
  assetIdentity: {icon:'updateDetails', description:'Edit asset identity.'},
  yearModel: {icon:'yearModel', description:'Edit the model year.'},
  licence: {icon:'details', description:'Edit licence paperwork.'},
  history: {icon:'history', description:'See past changes.'},
  upload: {icon:'documents', description:'Attach licence files.'},
  serialNumber: {icon:'serialNumber', description:'Edit the identifier.'},
  addPhotos: {icon:'addPhotos', description:'Add asset photos.'},
} as const;

const financeCards = {
  assetIdentity:licenceCards.assetIdentity,serialNumber:licenceCards.serialNumber,addPhotos:licenceCards.addPhotos,
  confirmStatus:{icon:'status',description:'Confirm the finance status.'},
  agreementDetails:{icon:'details',description:'Edit the lender and reference.'},
  agreementTerms:{icon:'finance',description:'Edit dates and authorised repayment terms.'},
  security:{icon:'details',description:'Update the pledge and security holder.'},
  statement:{icon:'finance',description:'Enter the lender’s balance and statement date.'},
  settlement:{icon:'release',description:'Record the date the agreement was paid off.'},
  release:{icon:'release',description:'Record when the security is released.'},
  editNote:{icon:'details',description:'Update the finance note.'},
  history:{icon:'history',description:'See who updated the record.'},
  upload:{icon:'documents',description:'Attach finance files.'},
} as const;

const acquisitionCard = {label:'Update acquisition and classification', icon:'details', description:'Edit the purchase and classification.'} as const;
const bookCard = {label:'Update value in accounts', icon:'finance', description:'Record the date and net book value.'} as const;
const disposalCard = {label:'Record disposal details', icon:'release', description:'Record disposal proceeds and reference.'} as const;

const accountingFlows:Record<string,readonly AccountingSection[]> = {
  accountingDetails:['Acquisition details','Accounting treatment','Asset status','Notes'],
  classify:['Acquisition details','Accounting treatment','Asset status'],
  depreciation:['Depreciation setup','Depreciation terms'],
  bookFigures:['Value in your accounts'],
  books:['Value in your accounts','Depreciation setup','Depreciation terms','Asset status'],
  disposal:['Disposal details','Asset status'],
  dispose:['Disposal details','Asset status','Notes'],
};

const accountingCards = {
  addPhotos:licenceCards.addPhotos,
  accountingDetails:acquisitionCard, classify:acquisitionCard,
  depreciation:{icon:'calculator',description:'Edit the depreciation method and terms.'},
  bookFigures:bookCard, books:bookCard,
  disposal:disposalCard, dispose:disposalCard,
  upload:{icon:'documents',description:'Attach accounting files.'},
  history:licenceCards.history,
} as const;

function SpecialistActionCard({card,label,onClick}: {
  card:{icon:ComponentProps<typeof AssetActionIcon>['action'];description:string}; label:string; onClick:()=>void;
}) {
  const {icon,description} = card;
  return <button type="button" data-manage-action={icon} className={`${styles.optionActionButton} ${styles.ownerCommandAction}`} onClick={onClick}>
    <AssetActionIcon action={icon} className={styles.buttonIcon}/>
    <span><strong>{label}</strong><small className={registerActions.singleLineCaption}>{description}</small></span>
  </button>;
}

export default function RoleAssetActions({token,id,title,assetSubtitle,onDialogChange,direct,onDirectClose,audience,actions,contact,guestReturnTo,licenceDocumentCount,canUploadDocuments=false,canDownload=false}:{
  direct?:FactEditor;onDirectClose?:()=>void;token:string;id:string;title:string;assetSubtitle?:string;onDialogChange?:(open:boolean)=>void;audience:Audience;actions:string[];licenceDocumentCount?:number;canUploadDocuments?:boolean;canDownload?:boolean;contact?:string;guestReturnTo?:string;
}) {
  const initialView = direct?.action ?? '';
  const [view,setView]=useState(initialView && guestReturnTo ? 'sign-in' : initialView);
  const [history,setHistory]=useState<{id:string;recorded_at:string;name:string;answers:Record<string,string>}[]>([]);
  const [loadingHistory,setLoadingHistory]=useState(false);
  const [error,setError]=useState('');
  const router=useRouter();
  const section=specialistSection[audience];
  const options=specialistActions[audience] || {};
  const endpoint='/api/asset-share-links/'+token+'/assets/'+id;
  useEffect(()=>{
    if(view!=='history')return;
    const c=new AbortController();
    setError('');setHistory([]);setLoadingHistory(true);
    fetch(endpoint+'/role-paperwork?action=history',{signal:c.signal,cache:'no-store'})
      .then(async r=>{if(!r.ok)throw Error('Could not load history.');return r.json();})
      .then(data=>{if(!c.signal.aborted)setHistory(data.history);})
      .catch(e=>{if(!c.signal.aborted)setError(e.message);})
      .finally(()=>{if(!c.signal.aborted)setLoadingHistory(false);});
    return ()=>c.abort();
  },[view,endpoint]);
  const open = (action:string) => setView(guestReturnTo ? 'sign-in' : action);
  const close = () => {
    setView('');
    onDirectClose?.();
  };
  const fieldLabels=section ? [...paperworkFields[section].flat(),...bookFields] : [];
  const isLicence = audience==='Licence renewal partner';
  const isFinance = audience==='Financier';
  const isAccounting = audience==='Accountant';
  const cards = isAccounting ? accountingCards : isFinance ? financeCards : licenceCards;
  const accountingFlow = isAccounting && actions.includes(view) ? accountingFlows[view] : undefined;
  const hasAccountingEditor = isAccounting && (accountingFlow || (view==='accountingPaperwork' && accountingEditFields(actions).length>0));
  const menuActions=Object.entries(cards).filter(([key])=>actions.includes(key) && !(isAccounting && (
    (key==='classify' && actions.includes('accountingDetails')) ||
    (key==='bookFigures' && actions.includes('books')) ||
    (key==='disposal' && actions.includes('dispose'))
  )));
  useEffect(()=>{
    if (!(isFinance || isAccounting || (isLicence && view==='history')) || !view || !onDialogChange) return;
    onDialogChange(true);
    return ()=>onDialogChange(false);
  },[isFinance,isAccounting,isLicence,view,onDialogChange]);
  const identityScope = !isFinance && view==='serialNumber' && actions.includes('assetIdentity') ? 'assetIdentity' : view;
  const identityField = view==='serialNumber' || view==='yearModel' ? view : direct?.field;
  const contactOwner = contact && (guestReturnTo
    ? <button type="button" className={styles.optionActionButton} onClick={()=>open('sign-in')}>Contact owner</button>
    : <a className={styles.optionActionButton} href={'mailto:'+encodeURIComponent(contact)}>Contact owner</a>);
  return <>{!direct && (isLicence || isFinance || isAccounting ? <div className={styles.optionsContent}>
    <ManageActionGrid className={`${styles.optionsGrid} ${styles.assetOptionsGrid} ${styles.ownerCommandGrid} ${registerActions.menu}`}>
      {menuActions.map(([action,card])=>action==='upload'
        ? canUploadDocuments && <SharedAssetDocuments key={action} assetId={id} title={title}
          endpoint={endpoint+'/documents'} audience={audience} canAdd guestReturnTo={guestReturnTo}
          renderUploadAction={onClick=><SpecialistActionCard card={card} label={options.upload} onClick={onClick}/>}
          onSaved={()=>router.refresh()}/>
        : <SpecialistActionCard key={action} card={card} label={'label' in card ? card.label : isLicence && action==='assetIdentity' ? 'Update asset' : options[action]} onClick={()=>open(action)}/>)}
      {contactOwner}
    </ManageActionGrid>
  </div> : section && <div className={styles.optionsGrid}>
    {actions.filter(action=>action!=='upload').map(action=><button type="button" key={action} className={styles.optionActionButton} onClick={()=>open(action)}>{options[action]}</button>)}
    {contactOwner}
  </div>)}
  {view && createPortal(<>
    {view==='sign-in' && guestReturnTo && <LeadActionDialog title="Oops, we need you to sign in..." assetTitle={title} onClose={close}><SharedEnquiryAccess embedded access="sign-in" returnTo={guestReturnTo}/></LeadActionDialog>}
    {view==='history' && (isLicence || isAccounting || isFinance) && <LicenceHistoryDialog accounting={isFinance ? 'finance' : isAccounting} title={title} subtitle={assetSubtitle} history={history} loading={loadingHistory}
      endpoint={endpoint} error={error} canDownload={canDownload} onClose={close}/>}
    {view==='history' && !isLicence && !isAccounting && !isFinance && <LeadActionDialog title="Paperwork history" assetTitle={title} onClose={close}>
      {loadingHistory && <p role="status">Loading history…</p>}
      {!loadingHistory && !error && !history.length && <p>No changes recorded yet.</p>}
      {history.map(entry=><details key={entry.id}><summary>{new Date(entry.recorded_at).toLocaleString('en-ZA')} · {entry.name}</summary>
        {fieldLabels.filter(f=>Object.hasOwn(entry.answers,f.key)).map(f=><p key={f.key}>{f.label} · {financeAnswerText(f.key, entry.answers[f.key]) || 'Cleared'}</p>)}</details>)}
      {error && <p role="alert">{error}</p>}
    </LeadActionDialog>}
    {(isLicence || isFinance) && ['assetIdentity','yearModel','serialNumber'].includes(view) && actions.includes(view) && <SharedIdentityDialog title={title} compactActions
      endpoint={endpoint+'/identity'+(identityScope==='assetIdentity' && actions.includes('yearModel') ? '' : '?scope='+identityScope)}
      initialField={identityField} onDialogChange={onDialogChange} onClose={close} onSaved={()=>{close();router.refresh();}}/>}
    {(isLicence || isFinance || isAccounting) && view==='addPhotos' && actions.includes(view) && <SharedAssetContributionDialog
      kind="photos" manageUploads endpoint={endpoint+(!isLicence ? '/photos?specialist=1' : '/photos?licence=1')} assetTitle={title} onClose={close}/>}
    {section==='license' && view==='licence' && actions.includes(view) && <SharedPaperworkDialog title={title} subtitle={assetSubtitle}
      assetId={id} endpoint={endpoint} licenceDocumentCount={licenceDocumentCount} canUploadDocuments={canUploadDocuments} canDownload={canDownload} onDialogChange={onDialogChange}
      onClose={saved=>{close();if(saved)router.refresh();}}/>}
    {hasAccountingEditor && <SharedPaperworkDialog title={title} subtitle={assetSubtitle} assetId={id} endpoint={endpoint}
      accounting={{action:'accountingPaperwork',scope:accountingFlow ? view : undefined}} initialAccountingTopic={direct?.accountingTopic} accountingFlow={accountingFlow}
      licenceDocumentCount={licenceDocumentCount} canUploadDocuments={canUploadDocuments} canDownload={canDownload}
      onClose={saved=>{close();if(saved)router.refresh();}}/>}
    {isFinance && view==='statement' && actions.includes('statement') && <SharedStatementDialog title={title} endpoint={endpoint} onClose={close} onSaved={()=>router.refresh()}/>}
    {section && view!=='statement' && section!=='accounting' && section!=='license' && actions.includes(view) && !['files','history','upload','assetIdentity','yearModel','serialNumber','addPhotos','viewDocuments'].includes(view) && <RegisterPaperworkDialog asset={{id,title}} subtitle={assetSubtitle} section={section}
      share={{token,action:view,field:direct?.paperworkKey}} canUploadDocuments={canUploadDocuments} canDownload={canDownload} onClose={close} onSaved={()=>{close();router.refresh();}}/>}
  </>, document.body)}
  </>;
}

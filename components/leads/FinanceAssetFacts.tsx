import {savedDetail} from '../../lib/asset-display-details';
import type {AccountantIdentityFact} from '../../lib/accountant-card';
import {DisclosureHeading} from './AccountantAssetFacts';
import {pledgeQuestion} from '../../lib/asset-finance-status';
import {pledgeCaption} from '../../lib/finance-summary';
import type {FactEditor} from '../../lib/shared-fact-editor';
import AssetDetailIcon from '../asset-register/AssetDetailIcon';
import owner from '../asset-register/AssetCardDetails.module.css';
import styles from './FinanceDetails.module.css';

const assetFields = ['Make','Model','Year','Registration','Serial / VIN'];
const balanceField = 'Outstanding balance excl. VAT';
const securityField = 'Pledged as security?';
const primaryFields = new Set([...assetFields,'Status','Financier','Agreement',securityField,'Finance type',balanceField,
  'Valuation date','Asset valuation excl. VAT']);
const icons:Record<string,string> = {
  Make:'replacement', Model:'replacement', Year:'year', Registration:'registration',
  'Replacement price excl. VAT':'replacement', Financier:'sharedBy', Agreement:'registration',
  [securityField]:'insurance', 'Finance type':'finance', 'Serial / VIN':'serial',
};
function fieldIcon(label:string) {
  if (icons[label]) return icons[label];
  if (/date|expiry|due|as at/i.test(label)) return 'year';
  if (/instalment|amount|balance|quote|balloon|facility ·/i.test(label)) return 'finance';
  if (/payment|frequency|term/i.test(label)) return 'recurring';
  if (/security|secure/i.test(label)) return 'insurance';
  return 'info';
}

export type FinanceFactSection = 'asset' | 'finance';

export default function FinanceAssetFacts({facts,identity=[],section,editorFor,onEdit}: {
  identity?:AccountantIdentityFact[]; facts:[string,string|number][]; section:FinanceFactSection;
  editorFor?:(label:string,value:string|number)=>FactEditor|undefined;
  onEdit?:(editor:FactEditor,trigger:HTMLButtonElement)=>void;
}) {
  const values = Object.fromEntries(facts);
  const projectedIdentity=identity.map(fact=>{
    const key=fact.icon==='year' ? 'Year' : fact.icon==='serial' ? 'Serial / VIN' : fact.label;
    values[key]=fact.value || values[key] || '';
    return {key,label:fact.label,icon:fact.icon};
  });
  const agreement = values.Status==='Financed' || values.Status==='Paid off';

  function row(key:string, label=key.replace(/ excl\. VAT$/,''), display?:string, icon=fieldIcon(key),note?:string) {
    if (!Object.hasOwn(values,key)) return null;
    const raw = values[key];
    const value = savedDetail(display ?? raw);
    const editor = editorFor?.(key,raw);
    const missing = key === balanceField ? 'To confirm' : undefined;
    const action = value ? 'Edit' : key==='Agreement' ? 'Add reference' : 'Add '+label.toLowerCase();
    const content = <>
      <span className={owner.detailLabel}><AssetDetailIcon kind={icon}/>{label}</span>
      <strong>{value ? <span>{value}{note && <small className={styles.toConfirm}>{note}</small>}{key.endsWith(' excl. VAT') && <small className={styles.unit}> excl. VAT</small>}</span>
        : missing ?? (editor && onEdit ? <span className={styles.gapAction}>+ {action}</span> : 'Not recorded')}</strong>
    </>;
    return editor && onEdit
      ? <button key={key} type="button" className={styles.row} aria-label={value ? `Edit ${label}: ${value}` : action}
          onClick={e=>onEdit(editor,e.currentTarget)}>{content}</button>
      : <div key={key} className={styles.row}>{content}</div>;
  }

  if (section==='asset') {
    const rows = projectedIdentity.length
      ? [row('Make'),row('Model'),...projectedIdentity.map(f=>row(f.key,f.label,undefined,f.icon)),row('Registration')]
      : assetFields.map(key=>row(key));
    return <details className={styles.identityDisclosure} open>
      <DisclosureHeading label="Asset details" icon="cube"/>
      <div className={styles.compactFacts}>{rows}</div>
    </details>;
  }

  const pledged = pledgeCaption(values,true);
  const released = savedDetail(values['Security release date']);
  const security = released ? 'Released · '+released : pledged || (values[securityField]==='No' ? 'Not pledged' : '');
  const needsPurpose = !released && values[securityField]==='Yes' &&
    ![pledgeQuestion,'What is this asset pledged against?','What does it secure?'].some(key=>savedDetail(values[key])) &&
    !facts.some(([key,value])=>/^Secured facility \d+$/.test(key) && savedDetail(value));
  const more = facts.filter(([key])=>!primaryFields.has(key));
  return <div className={styles.facts}>
    <div className={styles.facts}>
      {agreement && row('Financier')}
      {agreement && row('Agreement','Agreement reference')}
      {agreement && row('Finance type')}
      {row(securityField,'Security',security,'insurance',needsPurpose ? 'What it secures: To confirm' : undefined)}
    </div>
    <details className={styles.disclosure}>
      <DisclosureHeading label="See more finance details" icon="finance" pulse/>
      <div className={styles.facts}>
        {values.Status==='Financed' && values['Finance type']!=='Shared facility' && row(balanceField)}
        {more.map(([key])=>row(key))}
        {!more.length && !Object.hasOwn(values,balanceField) && <p>No further finance details shared.</p>}
      </div>
    </details>
  </div>;
}

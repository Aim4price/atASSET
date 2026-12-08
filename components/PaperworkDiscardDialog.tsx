'use client';

import {createPortal} from './WebsitePortal';
import LeadActionDialog from './leads/LeadActionDialog';
import dialogStyles from './AccountDialog.module.css';
import styles from '../app/asset-register/page.module.css';

export default function PaperworkDiscardDialog({onKeep, onDiscard}: {onKeep:()=>void; onDiscard:()=>void}) {
  return createPortal(<LeadActionDialog title="Discard unsaved changes?" assetTitle="Leaving now will discard your latest edits."
    compactConfirmation closeLabel="Close and keep editing"
    onClose={onKeep} footer={<>
      <button type="button" className={dialogStyles.discard} onClick={onDiscard}>Discard changes</button>
      <button type="button" autoFocus className={styles.primaryButton} onClick={onKeep}>Keep editing</button>
    </>}>{null}</LeadActionDialog>, document.body);
}

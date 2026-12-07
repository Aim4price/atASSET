'use client';

import {createPortal} from './WebsitePortal';
import LeadActionDialog from './leads/LeadActionDialog';
import styles from '../app/asset-register/page.module.css';

export default function PaperworkDiscardDialog({onKeep, onDiscard}: {onKeep:()=>void; onDiscard:()=>void}) {
  return createPortal(<LeadActionDialog title="Discard unsaved changes?" assetTitle="Keep editing to review and save your changes."
    onClose={onKeep} footer={<>
      <button type="button" className={styles.secondaryButton} onClick={onDiscard}>Discard changes</button>
      <button type="button" autoFocus className={styles.primaryButton} onClick={onKeep}>Keep editing</button>
    </>}>{null}</LeadActionDialog>, document.body);
}

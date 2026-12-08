'use client';
import { useState } from 'react';
import { closeWebsiteSession } from '../../lib/close-website-session';
import styles from './disposed.module.css';
export default function DisposedHeader() {
  const [busy,setBusy]=useState(false);
  return <header className={styles.header}><img src="/brand/atasset-wordmark.png" alt="atASSET"/><h1>Disposed assets</h1>
    <nav aria-label="Account navigation"><details><summary>Manage</summary><div><a href="/asset-register">Asset register</a><a href="/workspace">Workspace</a></div></details>
    <a href="/account">Account</a><button disabled={busy} onClick={async()=>{setBusy(true);try{await closeWebsiteSession();location.replace('/auth#login');}catch{setBusy(false);alert('Could not sign out. Please try again.');}}}>Sign out</button></nav></header>;
}

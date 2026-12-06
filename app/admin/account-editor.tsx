"use client";

import { useRef, useState, type FormEvent } from "react";
import AdminSelect from "../../components/AdminSelect";
import { ACCOUNT_STATUS_VALUES, accountStatusLabel, type AccountStatus } from "../../lib/account-constants";
import { ADMIN_ACCOUNT_ROLES, adminAccountLabel, adminRoleFor, adminRoleLabel, adminRoleAssignment, type AdminAccountRole } from "../../lib/account-type-options";
import type { AdminUserRow } from "../../lib/admin-users";
import { isMiddlemanAccountSubtype } from "../../lib/middleman-account";
import { hasDesktopAccess } from "../../lib/account-entitlements";
import styles from "./page.module.css";

export default function AccountEditor({account, onSaved, onCancel, onExisting}: {
  account?: AdminUserRow;
  onSaved: (user: AdminUserRow) => void;
  onExisting?: (user: AdminUserRow) => void;
  onCancel?: () => void;
}) {
  const currentRole = account && adminRoleFor(account);
  const [role, setRole] = useState<AdminAccountRole | "">(account ? currentRole ?? "" : "owner");
  const [plan, setPlan] = useState<"free" | "paid">("free");
  const choosePlan = role && role !== "owner" && (!account || account.accountType === "owner" || isMiddlemanAccountSubtype(account.accountSubtype));
  const [status, setStatus] = useState<AccountStatus>("active");
  const [billingHold,setBillingHold]=useState(false);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [error, setError] = useState("");
  const [duplicate, setDuplicate] = useState<AdminUserRow | null>(null);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!role || saving.current) return;
    saving.current = true;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    setDuplicate(null);
    try {
      const body = account
        ? {action:"change_type",userId:account.userId,previousType:account.accountType,previousSubtype:account.accountSubtype}
        : {action:"create",name:form.get("name"),email:form.get("email"),status,billingHold};
      const response = await fetch("/api/admin/users/manage", {
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({...body,role,plan}),
      });
      const result = await response.json();
      if (response.status === 409 && result.existing && onExisting) { setDuplicate(result.existing); return; }
      if (!response.ok) throw new Error(result.error || "Unable to save the account.");
      onSaved(result.user);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save the account.");
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return <form onSubmit={save} className={styles.accountEditor} aria-label={account ? "Change account type" : "Add account"}>
    {!account && <><h2>Add account</h2>
      <label className={styles.notificationField}><span>Client or business name</span><input name="name" required maxLength={200} autoFocus disabled={busy}/></label>
      <label className={styles.notificationField}><span>Login email</span><input name="email" type="email" onChange={() => setDuplicate(null)} required maxLength={254} disabled={busy}/></label></>}
    <label className={styles.notificationField}><span>Account type</span>
      <AdminSelect value={role} disabled={busy} onChange={event => setRole(event.target.value as AdminAccountRole)}>
        {!role && <option value="" disabled hidden>Select account type</option>}
        {ADMIN_ACCOUNT_ROLES.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </AdminSelect></label>
    {choosePlan && <label className={styles.notificationField}><span>Business plan</span>
      <AdminSelect value={plan} disabled={busy} onChange={event => setPlan(event.target.value === "paid" ? "paid" : "free")}>
        <option value="free">Free Business</option><option value="paid">Paid Business</option>
      </AdminSelect></label>}
    {!account && <label className={styles.notificationField}><span>Account status</span>
      <AdminSelect value={status} disabled={busy} onChange={event => setStatus(event.target.value as AccountStatus)}>
        {ACCOUNT_STATUS_VALUES.map(value => <option key={value} value={value}>{accountStatusLabel(value)}</option>)}
      </AdminSelect></label>}
    {!account && <label className={styles.notificationField}><span><input type="checkbox" checked={billingHold} disabled={busy} onChange={e=>setBillingHold(e.target.checked)}/> Hold billing until enabled by Admin</span></label>}
    {account && role && <section className={styles.typePreview} aria-label="Account change preview">
      <a className={styles.nameSecondaryButton} href={'/admin/billing?account='+encodeURIComponent(account.userId)}>Manage billing and holds</a>
      <h3>Review the change for {account.name}</h3>
      <p>{account.email} · {account.accountStatusLabel}</p>
      <table><thead><tr><th scope="col">Account details</th><th scope="col">Current</th><th scope="col">After saving</th></tr></thead>
        <tbody>{previewRows(account,role,plan).map(([label,current,next]) => <tr key={label} data-changed={current !== next}><th scope="row">{label}</th><td>{current}</td><td>{next}</td></tr>)}</tbody>
      </table>
    </section>}
    {duplicate && <div role="alert"><p>This email already belongs to {duplicate.name} ({duplicate.email}).</p><button type="button" className={styles.nameSecondaryButton} onClick={() => onExisting?.(duplicate)}>Open existing account</button></div>}
    {error && <p role="alert">{error}</p>}
    <div className={styles.headerActions}>
      <button className={styles.notificationSendButton} disabled={busy || !role || currentRole === role}>
        {busy ? "Saving…" : account ? "Save account type" : "Create account"}
      </button>
      {onCancel && <button type="button" className={styles.nameSecondaryButton} disabled={busy} onClick={onCancel}>Cancel</button>}
    </div>
  </form>;
}

function previewRows(account: AdminUserRow, role: AdminAccountRole, plan: "free" | "paid") {
  const { type, subtype } = adminRoleAssignment(role, plan, account);
  const currentPlan = account.sharingPlan;
  const nextPlan = type === account.accountType ? currentPlan : type === "business" ? "free" : "desktop";
  function desktop(t: string, plan: string) {
    return plan === "desktop" && hasDesktopAccess({accountType:t,accountStatus:account.accountStatus}) ? "Available" : "Unavailable";
  }
  function directory(t: string, enabled: boolean) {
    if (t !== "dealer" || !enabled) return "Hidden";
    return account.directoryStatus === "approved" ? "Listed" : "Hidden";
  }
  return [
    ["Workspace", adminAccountLabel(account.accountType,account.accountSubtype,account.paidBusiness), adminAccountLabel(type,subtype,account?.accountType === type && account.paidBusiness)],
    ["Account type", adminRoleLabel(account), adminRoleLabel({accountType:type, accountSubtype:subtype})],
    ["Desktop access", desktop(account.accountType,currentPlan), desktop(type,nextPlan)],
    ["Sharing plan", currentPlan === "free" ? "Free" : "Desktop", nextPlan === "free" ? "Free" : "Desktop"],
    ["Partner directory", directory(account.accountType,account.directoryEnabled), directory(type,account.directoryEnabled)],
  ];
}

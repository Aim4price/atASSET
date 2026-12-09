import type { AccountDocumentCategory, AccountDocumentType } from './account-document-taxonomy';

export type StagedAssetDocument = {
  file: File;
  title: string;
  category: AccountDocumentCategory;
  documentType: AccountDocumentType;
  notes: string;
  expiryDate: string;
  requestId: string;
};

export function stagedDocumentFormData(document: StagedAssetDocument, assetId: string | string[]) {
  const form = new FormData();
  const {file, requestId, title, category, documentType, notes, expiryDate} = document;
  form.set('file', file);
  for (const [key,value] of Object.entries({requestId, title, category, documentType, notes, expiryDate})) {
    form.set(key, value);
  }
  const ids = typeof assetId === 'string' ? [assetId] : assetId;
  form.set('assetIds', JSON.stringify(ids));
  if (ids.length === 1) form.set('assetId', ids[0]);
  return form;
}

/** Files stay in the local draft until the final disposal request. */
export function disposalSaveBody(details: object, documents: StagedAssetDocument[]): Pick<RequestInit, 'headers' | 'body'> {
  if (!documents.length) return {headers: {'Content-Type':'application/json'}, body: JSON.stringify(details)};
  const form = new FormData();
  form.set('details', JSON.stringify(details));
  form.set('requestId', documents[0].requestId);
  form.set('documents', JSON.stringify(documents.map(({title, documentType, notes, expiryDate}) =>
    ({title, documentType, notes, expiryDate}))));
  for (const {file} of documents) form.append('file', file);
  return {body: form};
}

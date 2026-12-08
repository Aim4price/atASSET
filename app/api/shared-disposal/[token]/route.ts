import { sharedDisposal } from '../../../../lib/shared-disposal';
import { getAccountDocument,getAccountDocumentUploadReference } from '../../../../lib/account-documents';
import { resolveAssetRegisterUploadBytes } from '../../../../lib/asset-register-uploads';
export async function GET(_request:Request,{params}:{params:{token:string}}) {
  const row=await sharedDisposal(params.token);
  if (!row?.documentId) return new Response(null,{status:404});
  const doc=await getAccountDocument(row.owner,row.documentId);
  if (!doc?.assetLinks.some(asset=>asset.id===row.assetId)) return new Response(null,{status:404});
  const file=await getAccountDocumentUploadReference(row.owner,row.documentId);
  if (!file) return new Response(null,{status:404});
  const data=await resolveAssetRegisterUploadBytes(file.uploadId);
  if (data.status!=='ready') return new Response(null,{status:data.status==='unavailable'?503:404});
  return new Response(data.upload.data,{headers:{'Cache-Control':'private, no-store','Content-Type':'application/octet-stream','Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(file.fileName),'X-Content-Type-Options':'nosniff'}});
}

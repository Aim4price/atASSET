import { NextResponse } from 'next/server';
import { getSharedDocument } from '../../../../lib/account-documents';
import { resolveAssetRegisterUploadBytes } from '../../../../lib/asset-register-uploads';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: { token: string } }) {
  try {
    const document = await getSharedDocument(params.token);
    if (!document) return new NextResponse('Document unavailable.', { status: 404 });
    const resolved = await resolveAssetRegisterUploadBytes(document.uploadId);
    if (resolved.status === 'not-found') return new NextResponse('Document unavailable.', { status: 404 });
    if (resolved.status === 'unavailable') return new NextResponse('Please try again later.', { status: 503 });
    const name = encodeURIComponent(document.fileName).replace(/['()*]/g, char => '%' + char.charCodeAt(0).toString(16).toUpperCase());
    return new NextResponse(resolved.upload.data, {
      headers: {
        'Content-Type': resolved.upload.mimeType || 'application/octet-stream',
        'Content-Length': String(resolved.upload.sizeBytes),
        'Content-Disposition': `attachment; filename*=UTF-8''${name}`,
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "sandbox; default-src 'none'",
        'Cache-Control': 'private, no-store',
      },
    });
  } catch {
    return new NextResponse('Please try again later.', { status: 503 });
  }
}

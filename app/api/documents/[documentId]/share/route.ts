import { NextRequest, NextResponse } from 'next/server';
import { shareAccountDocument } from '../../../../../lib/account-documents';
import { getAssetRegisterAccountAccess } from '../../../../../lib/asset-register-account-access';
import { getServerSession } from '../../../../../lib/auth-session';
import { getDesktopScope } from '../../../../../lib/desktop-workspace';
import { isTrustedRequestOrigin } from '../../../../../lib/trusted-request-origin';

export async function POST(request: NextRequest, { params }: { params: { documentId: string } }) {
  const query = request.nextUrl.searchParams;
  if (!isTrustedRequestOrigin(request.headers.get('origin'), request.nextUrl.origin)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }
  const session = await getServerSession({ allowBusinessWorkspace: true });
  if (!session?.user?.id) return NextResponse.json({ error: 'Please sign in to share documents.' }, { status: 401 });
  if (query.has('desktopMembershipId') || await getDesktopScope() || !await getAssetRegisterAccountAccess(session)) {
    return NextResponse.json({ error: 'Sharing is managed by the account holder.' }, { status: 403 });
  }
  try {
    const register = query.get('scope') === 'disposed' ? query.get('registerId') || '' : undefined;
    const token = await shareAccountDocument(session.user.id, params.documentId, register);
    if (!token) return NextResponse.json({ error: 'Document unavailable.' }, { status: 404 });
    return NextResponse.json({ path: `/document-share/${token}` }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return NextResponse.json({ error: 'Could not create the document link. Please try again.' }, { status: 503 });
  }
}

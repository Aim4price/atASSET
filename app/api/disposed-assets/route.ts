import { attachOpenAssetAlerts } from '../../../lib/asset-register-alerts';
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '../../../lib/auth-session';
import { getAssetRegisterAccountAccess } from '../../../lib/asset-register-account-access';
import { listDisposedRegister, transferredDisposals } from '../../../lib/disposed-register';
import { listAssetRegisters } from '../../../lib/asset-registers';

export const dynamic = 'force-dynamic';
export async function GET(request:NextRequest) {
  const session = await getServerSession({allowBusinessWorkspace:true,requireActive:true});
  if (!session || !await getAssetRegisterAccountAccess(session)) return new Response(null,{status:403});
  const registers = await listAssetRegisters(session.user.id);
  const registerId = request.nextUrl.searchParams.get('registerId');
  const register = registerId ? registers.find(r=>r.id===registerId) : null;
  if (registerId && !register) return new Response(null,{status:404});
  const items = await attachOpenAssetAlerts(session.user.id, await listDisposedRegister(session.user.id,registerId));
  return NextResponse.json({ok:true,items,transferred:await transferredDisposals(session.user.id,registerId),groups:[],registers,register});
}

import type { NextRequest } from 'next/server';
import { businessJson, businessError, requireBusinessOrigin } from '../../../../../../../lib/business-network-api';
import { ExternalLeadAccessError } from '../../../../../../../lib/external-lead-access';
import { saveSharedContribution } from '../../../../../../../lib/shared-asset-contributions-api';
import { licencePhotoUploads } from '../../../../../../../lib/shared-licence-photos';

export const runtime='nodejs';
export const dynamic='force-dynamic';
type Context = {params:{token:string;assetId:string}};

export async function POST(request:NextRequest,{params}:Context) {
  return saveSharedContribution(request,{...params,specialistPhotos:request.nextUrl.searchParams.get('licence')==='1' || request.nextUrl.searchParams.get('specialist')==='1'},'photos');
}

function photoError(error:unknown) {
  return error instanceof ExternalLeadAccessError ? businessJson({error:error.message},error.status) : businessError(error);
}

export async function GET(_request:NextRequest,{params}:Context) {
  try {
    return businessJson({photos:await licencePhotoUploads(params.token,params.assetId)});
  } catch (error) { return photoError(error); }
}

export async function DELETE(request:NextRequest,{params}:Context) {
  try {
    requireBusinessOrigin(request);
    const id=request.nextUrl.searchParams.get('id');
    if (!id) return businessJson({error:'Choose a photo to delete.'},400);
    await licencePhotoUploads(params.token,params.assetId,id);
    return businessJson({ok:true});
  } catch (error) { return photoError(error); }
}

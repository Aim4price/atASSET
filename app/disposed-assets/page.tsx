import { redirect } from 'next/navigation';
import { requireActivePageAccess } from '../../lib/account-access';
import { getAssetRegisterAccountAccess } from '../../lib/asset-register-account-access';
import AssetRegisterOverview from '../asset-register/asset-register-overview';
import AssetRegisterClient from '../asset-register/asset-register-client';

export const metadata = { title: 'Disposed assets | atASSET' };

export default async function DisposedAssetsPage() {
  const {session} = await requireActivePageAccess({allowBusinessWorkspace:true});
  const access = await getAssetRegisterAccountAccess(session);
  if (!access) redirect('/account');
  return <><AssetRegisterClient disposedMode meterBusinessCredits={Boolean(access.profile.meteredBusiness)}/><AssetRegisterOverview/></>;
}

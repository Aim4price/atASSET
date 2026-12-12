import { assetCanReceiveFuel } from './asset-fuel-eligibility';
import { BASIC_FUEL_FAMILY_KEYS } from './basic-fuel-families';
import { BASIC_USAGE_FAMILIES } from './basic-usage-profiles';
import { equipmentFamilyKey, licenceApplies } from './licence-share-readiness';

const catalogueFamilies = new Set(BASIC_USAGE_FAMILIES.map(([, key]) => key));

// Legacy valuations and imports can have a family key without the propulsion flag.
const poweredFamilies = new Set([
  'tractor', 'tractors', 'combines', 'forage_harvesters', 'self_propelled_sprayers',
  'excavators', 'tlbs_backhoes', 'wheel_loaders', 'skid_steers', 'graders',
  'rollers_compactors', 'dumpers', 'telehandlers', 'forklifts', 'generators',
  'bakkies_ldvs', 'cars_suvs', 'light_commercial_vehicles', 'trucks', 'buses', 'motorcycles',
]);

/** Engine identity is independent of whether a licence has been issued. */
export function assetHasEngine(asset: Parameters<typeof equipmentFamilyKey>[0] & {
  kind: unknown;
  familyIsPropelled?: boolean | null;
}) {
  if (!licenceApplies(asset.kind)) return false;
  const family = equipmentFamilyKey(asset);
  const specs = asset.specsJson ?? {};
  // A trailer-mounted generator or concrete pump has its own engine.
  if (!BASIC_FUEL_FAMILY_KEYS.has(family) &&
      /(^|_)(trailers?|caravans?|dolly|dollies|implements?|mounted|towed|pto)($|_)/.test(family)) return false;
  // Use the reviewed family list even on older imports missing the release marker.
  if (catalogueFamilies.has(family) || BASIC_FUEL_FAMILY_KEYS.has(family)) {
    return assetCanReceiveFuel({...asset, specsJson:{...specs, basic_catalogue:{familyKey:family}}});
  }
  return assetCanReceiveFuel({...asset, equipmentFamilyKey:family,
    familyIsPropelled:asset.familyIsPropelled ?? poweredFamilies.has(family)});
}

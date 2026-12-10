import type { AssetGroup, AssetGroupSaveInput } from './asset-groups-shared';
import type { DisposalSummary } from './disposal-summary';

export type DisposalGroupDetails = {
  id: string;
  registerId: string | null;
  primary: boolean;
  counted: boolean;
  position: number;
  flagged: boolean;
};

export function disposalGroups(owner: string, records: { id: string; disposal: DisposalSummary }[]): AssetGroup[] {
  const groups = new Map<string, AssetGroup>();
  for (const { id, disposal } of records) {
    if (!disposal.groupName) continue;
    const details = disposal.groupDetails;
    const groupId = details?.id ?? 'legacy:' + disposal.groupName;
    const group: AssetGroup = groups.get(groupId) ?? {
      id: groupId, userId: owner, name: disposal.groupName, registerId: details?.registerId ?? null,
      valueMode: 'separate', members: [], isFlagged: details?.flagged ?? false,
      createdAtIso: disposal.day, updatedAtIso: disposal.day,
    };
    group.members.push({
      assetId: id, role: details?.primary ? 'primary' : 'member',
      relationship: details?.primary ? 'primary' : 'grouped',
      countsTowardTotal: details?.counted ?? true, sortOrder: details?.position ?? group.members.length,
    });
    groups.set(groupId, group);
  }
  for (const group of groups.values()) {
    if (group.members.some(member => member.role === 'primary')) {
      for (const member of group.members) {
        if (member.role === 'primary') continue;
        member.relationship = 'works_with';
        if (!member.countsTowardTotal) member.role = 'linked';
      }
      if (group.members.every(member => member.role === 'primary' || !member.countsTowardTotal)) {
        group.valueMode = 'included_in_primary';
      }
    }
    group.members.sort((a, b) => a.sortOrder - b.sortOrder || a.assetId.localeCompare(b.assetId));
  }
  return [...groups.values()];
}

/** Only disposal event IDs and their observed versions cross the write boundary. */
export function disposalGroupChange(records: ReadonlyMap<string, DisposalSummary>, group: AssetGroup | null,
  input: Pick<AssetGroupSaveInput, 'name' | 'memberIds' | 'primaryAssetId' | 'countsTowardTotalByAssetId'> | null,
  registerId: string | null, flagged = group?.isFlagged ?? false) {
  const positions = new Map(input?.memberIds.map((id, index) => [id, index]));
  const affected = new Set([...(group?.members.map(member => member.assetId) ?? []), ...positions.keys()]);
  return {
    groupId: group?.id ?? null, name: input?.name ?? null, registerId, flagged,
    members: Array.from(affected, assetId => {
      const record = records.get(assetId);
      if (!record?.version) throw new Error('The selection has changed. Refresh the register and try again.');
      return {
        id: record.eventId, version: record.version, position: positions.get(assetId) ?? null,
        primary: input?.primaryAssetId === assetId, counted: input?.countsTowardTotalByAssetId?.[assetId] !== false,
      };
    }),
  };
}

export function savedDisposalGroupInput(group: AssetGroup, addAssetId?: string) {
  return {
    name: group.name,
    memberIds: [...group.members.map(member => member.assetId), ...(addAssetId ? [addAssetId] : [])],
    primaryAssetId: group.members.find(member => member.role === 'primary')?.assetId ?? null,
    countsTowardTotalByAssetId: Object.fromEntries(group.members.map(member => [member.assetId, member.countsTowardTotal])),
  };
}

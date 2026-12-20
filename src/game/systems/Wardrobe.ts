import type { SaveData } from './SaveStore';

export type OutfitId = 'classic' | 'flower-crown' | 'red-scarf' | 'detective' | 'star-halo';

export interface OutfitDef {
  id: OutfitId;
  name: string;
  shortLabel: string;
  unlockHint: string;
  isUnlocked: (save: Pick<SaveData, 'diamondsFoundIds' | 'noDamageLevels' | 'speedClearLevels'>) => boolean;
}

export const OUTFITS: readonly OutfitDef[] = [
  {
    id: 'classic',
    name: 'Classic Sheltie',
    shortLabel: 'CLASSIC',
    unlockHint: 'Always unlocked',
    isUnlocked: () => true,
  },
  {
    id: 'flower-crown',
    name: 'Meadow Flower Crown',
    shortLabel: 'FLOWER',
    unlockHint: 'Find 5 Blue Diamonds',
    isUnlocked: (s) => s.diamondsFoundIds.length >= 5,
  },
  {
    id: 'red-scarf',
    name: 'Cozy Winter Scarf',
    shortLabel: 'SCARF',
    unlockHint: 'Find 12 Blue Diamonds',
    isUnlocked: (s) => s.diamondsFoundIds.length >= 12,
  },
  {
    id: 'detective',
    name: 'Detective Cap',
    shortLabel: 'DETECTIVE',
    unlockHint: 'Earn 1 No-Damage badge',
    isUnlocked: (s) => s.noDamageLevels.length >= 1,
  },
  {
    id: 'star-halo',
    name: 'Starlight Halo',
    shortLabel: 'HALO',
    unlockHint: '25 Diamonds or 3 Speed badges',
    isUnlocked: (s) => s.diamondsFoundIds.length >= 25 || s.speedClearLevels.length >= 3,
  },
];

export function getOutfitDef(id: OutfitId): OutfitDef {
  return OUTFITS.find((o) => o.id === id) ?? OUTFITS[0];
}

export function isOutfitUnlocked(
  id: OutfitId,
  save: Pick<SaveData, 'diamondsFoundIds' | 'noDamageLevels' | 'speedClearLevels'>,
): boolean {
  return getOutfitDef(id).isUnlocked(save);
}

export function getNextUnlockedOutfit(
  current: OutfitId,
  save: Pick<SaveData, 'diamondsFoundIds' | 'noDamageLevels' | 'speedClearLevels'>,
): OutfitId {
  const unlocked = OUTFITS.filter((o) => o.isUnlocked(save));
  if (unlocked.length === 0) return 'classic';
  const idx = unlocked.findIndex((o) => o.id === current);
  return unlocked[(idx + 1) % unlocked.length].id;
}

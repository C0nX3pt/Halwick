import type { TerritoryId } from './territories';

export type BonusStat = 'gatherPower' | 'woodSpeed' | 'mineSpeed' | 'yield' | 'respawnSpeed' | 'backpack' | 'storage';

export type BonusScope =
  | { kind: 'global' }
  | { kind: 'territory'; territory: TerritoryId }
  | { kind: 'area'; area: string };

export interface BonusEffect {
  stat: BonusStat;
  scope: BonusScope;
  value: number;
}

export interface BonusStatDef {
  label: string;
  /** How a value is shown: percentage, flat number, or capacity units. */
  format: 'percent' | 'flat';
}

/** Research and other future systems plug in by emitting more BonusEffects. */
export const BONUS_STATS: Record<BonusStat, BonusStatDef> = {
  gatherPower: { label: 'Gathering power', format: 'flat' },
  woodSpeed: { label: 'Woodcutting speed', format: 'percent' },
  mineSpeed: { label: 'Mining speed', format: 'percent' },
  yield: { label: 'Gathering yield', format: 'percent' },
  respawnSpeed: { label: 'Regrowth speed', format: 'percent' },
  backpack: { label: 'Backpack capacity', format: 'flat' },
  storage: { label: 'Storage capacity', format: 'flat' },
};

export const GLOBAL: BonusScope = { kind: 'global' };

export function formatBonus(stat: BonusStat, value: number) {
  const f = BONUS_STATS[stat].format;
  return f === 'percent' ? `+${Math.round(value * 100)}%` : `+${Math.round(value)}`;
}

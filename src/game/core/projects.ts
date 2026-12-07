import type { BuildingId } from '@/game/config/buildings';
import type { TerritoryId } from '@/game/config/territories';
import type { GameState } from './types';

/** Keys for partially funded work stored in `GameState.projects`. Level is part of the key so funds never leak between levels. */
export const projectKey = {
  build: (siteId: string, lots: number[], defId: BuildingId) => `build:${siteId}:${[...lots].sort().join('')}:${defId}`,
  upgrade: (uid: string, level: number) => `upgrade:${uid}:${level}`,
  ruinUpgrade: (id: string, level: number) => `ruin:${id}:${level}`,
  area: (id: string, level: number) => `area:${id}:${level}`,
  post: (t: TerritoryId) => `post:${t}`,
  connection: (id: string) => `conn:${id}`,
  /** Shared by every Blacksmith: one recipe, one pot of materials, wherever it is given. */
  craft: (equipment: string) => `craft:${equipment}`,
};

export const PROJECT_PREFIXES = ['build', 'upgrade', 'ruin', 'area', 'post', 'conn', 'craft'];

/** Pending construction projects on a site that would occupy `lot`. */
export function pendingBuildsOnLot(s: GameState, siteId: string, lot: number) {
  const out: { key: string; defId: BuildingId; lots: number[] }[] = [];
  for (const key of Object.keys(s.projects)) {
    const [kind, site, lots, defId] = key.split(':');
    if (kind !== 'build' || site !== siteId) continue;
    const list = lots.split('').map(Number);
    if (list.includes(lot)) out.push({ key, defId: defId as BuildingId, lots: list });
  }
  return out;
}

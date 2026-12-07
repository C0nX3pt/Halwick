import { RUIN } from '@/game/config/ruins';
import { projectKey } from './projects';
import type { GameState } from './types';

/** Level of a Blacksmith: the original ruin by id, or a plot-built one by building uid. 0 if it is neither or not restored. */
export function smithLevel(s: GameState, id: string) {
  if (RUIN[id]) return RUIN[id].kind === 'blacksmith' ? s.ruins[id]?.level ?? 0 : 0;
  const b = s.buildings[id];
  return b?.defId === 'blacksmith' ? b.level : 0;
}

export const ownsEquipment = (s: GameState, defId: string) => s.equipment.some((e) => e.defId === defId);

/** Materials already given toward a recipe. Shared by every Blacksmith, so progress follows the player between forges. */
export const craftFunds = (s: GameState, defId: string) => s.projects[projectKey.craft(defId)] ?? {};

import { AREA } from '@/game/config/areas';
import { BALANCE } from '@/game/config/balance';
import { GLOBAL, type BonusEffect, type BonusStat } from '@/game/config/bonuses';
import { BUILDINGS, warehouseCapacity, workshopSpeedBonus } from '@/game/config/buildings';
import { RUINS } from '@/game/config/ruins';
import { TERRITORY, type TerritoryId } from '@/game/config/territories';
import type { GameState } from './types';

export interface ActiveBonus extends BonusEffect {
  source: string;
}

/** Every bonus currently in effect, from all systems. Additive by design. */
export function activeBonuses(s: GameState): ActiveBonus[] {
  const out: ActiveBonus[] = [];
  for (const b of Object.values(s.buildings)) {
    const name = `${BUILDINGS[b.defId].name} Lv ${b.level}`;
    if (b.defId === 'lumberWorkshop') out.push({ source: name, stat: 'woodSpeed', scope: GLOBAL, value: workshopSpeedBonus(b.level) });
    if (b.defId === 'warehouse') out.push({ source: name, stat: 'storage', scope: GLOBAL, value: warehouseCapacity(b.level) });
  }
  for (const r of RUINS) {
    const level = s.ruins[r.id]?.level ?? 0;
    if (level > 0) for (const e of r.bonuses(level)) out.push({ ...e, source: `${r.name} Lv ${level}` });
  }
  if (s.story.flags.oldManStorage) out.push({ source: "The Old Man's cottage", stat: 'storage', scope: GLOBAL, value: BALANCE.homeStorage.oldMan });
  return out;
}

export interface BonusContext {
  territory?: TerritoryId;
  area?: string;
}

function applies(b: BonusEffect, ctx: BonusContext) {
  if (b.scope.kind === 'global') return true;
  if (b.scope.kind === 'territory') return b.scope.territory === ctx.territory;
  return b.scope.area === ctx.area;
}

export function bonusTotal(s: GameState, stat: BonusStat, ctx: BonusContext = {}) {
  let v = 0;
  for (const b of activeBonuses(s)) if (b.stat === stat && applies(b, ctx)) v += b.value;
  return v;
}

export function scopeLabel(b: BonusEffect) {
  if (b.scope.kind === 'global') return 'Everywhere';
  if (b.scope.kind === 'area') return AREA[b.scope.area]?.name ?? 'Area';
  return TERRITORY[b.scope.territory].name;
}

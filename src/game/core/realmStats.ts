import { CONNECTIONS } from '@/game/config/connections';
import { NODE_TYPES } from '@/game/config/nodeTypes';
import { RUINS } from '@/game/config/ruins';
import { AREAS } from '@/game/config/areas';
import { TERRITORIES, TERRITORY, type TerritoryId } from '@/game/config/territories';
import { NODES } from '@/game/config/worldgen';
import { territoryDiscoveries, territoryPaths } from './discovery';
import type { GameState } from './types';

export const HALL_GROUP_SIZE = 5;

/** The five-territory group a Village Hall oversees, e.g. Ironvale (5) covers 1-5, Territory 10 covers 6-10. */
export function hallScope(territory: TerritoryId): TerritoryId[] {
  const g = Math.ceil(TERRITORY[territory].index / HALL_GROUP_SIZE);
  return TERRITORIES.filter((t) => Math.ceil(t.index / HALL_GROUP_SIZE) === g).map((t) => t.id);
}

/** Discoveries found plus optional paths paved: every part counts toward 100%. */
export function territoryCompletion(s: GameState, territory: TerritoryId) {
  const d = territoryDiscoveries(s, territory);
  const p = territoryPaths(s, territory);
  return { found: d.found, discoveries: d.total, paved: p.built, paths: p.total, done: d.found + p.built, total: d.total + p.total };
}

/** Progress figures limited to `scope` territories, derived from the world itself so they are always exact. */
export function scopedStats(s: GameState, scope: TerritoryId[]) {
  const inScope = new Set(scope);
  const ruins = RUINS.filter((r) => inScope.has(r.territory));
  const permanent = NODES.filter((n) => inScope.has(n.territory) && !NODE_TYPES[n.type].renewable);
  const gated = TERRITORIES.filter((t) => t.gate && inScope.has(t.id));
  const conns = CONNECTIONS.filter((c) => c.between.some((t) => inScope.has(t)));
  const upgrades =
    ruins.reduce((a, r) => a + Math.max(0, (s.ruins[r.id]?.level ?? 0) - 1), 0) +
    AREAS.filter((a) => inScope.has(a.territory)).reduce((a, ar) => a + Math.max(0, (s.areas[ar.id] ?? 1) - 1), 0);
  const completion = scope.map((t) => territoryCompletion(s, t));
  return {
    territories: scope.length,
    unlocked: scope.filter((t) => s.territories[t].unlocked).length,
    restored: ruins.filter((r) => (s.ruins[r.id]?.level ?? 0) > 0).length,
    ruins: ruins.length,
    upgrades,
    cleared: permanent.filter((n) => s.nodes[n.id]?.depleted).length,
    permanent: permanent.length,
    routes: gated.filter((t) => s.territories[t.id].unlocked).length + conns.filter((c) => s.connections[c.id]?.restored).length,
    routeTotal: gated.length + conns.length,
    done: completion.reduce((a, c) => a + c.done, 0),
    total: completion.reduce((a, c) => a + c.total, 0),
  };
}

import { DISCOVERIES, DISCOVERY_BY_ID, HIDDEN_AREA, HIDDEN_CONNECTION, HIDDEN_EXIT, HIDDEN_POST, HIDDEN_RUIN, HIDDEN_SITE, type DiscoveryDef } from '@/game/config/discoveries';
import { NODE_TYPES } from '@/game/config/nodeTypes';
import { SITES, lotKey, siteLots } from '@/game/config/world';
import { DISCOVERY_NODES, NODE_DISCOVERIES } from '@/game/config/worldgen';
import { PATH_NODES, PATH_PROJECTS, pathRequires, type PathProjectDef } from '@/game/config/paths';
import type { TerritoryId } from '@/game/config/territories';
import type { GameState } from './types';

export const isDiscovered = (s: GameState, id: string) => s.discoveries[id] === true;

const hiddenBy = (s: GameState, id: string | undefined) => !!id && !isDiscovered(s, id);

export const siteHidden = (s: GameState, siteId: string) => hiddenBy(s, HIDDEN_SITE[siteId]);
export const ruinHidden = (s: GameState, ruinId: string) => hiddenBy(s, HIDDEN_RUIN[ruinId]);
/** True while the way into `territory` is still buried in the previous territory. */
export const exitHidden = (s: GameState, territory: TerritoryId) => hiddenBy(s, HIDDEN_EXIT[territory]);
export const areaHidden = (s: GameState, areaId: string) => hiddenBy(s, HIDDEN_AREA[areaId]);
export const postHidden = (s: GameState, territory: TerritoryId) => hiddenBy(s, HIDDEN_POST[territory]);
export const connectionHidden = (s: GameState, id: string) => hiddenBy(s, HIDDEN_CONNECTION[id]);

/** Found vs total discoveries in a territory; counts only, so nothing about undiscovered places leaks. */
export function territoryDiscoveries(s: GameState, territory: TerritoryId) {
  const list = DISCOVERIES.filter((d) => d.territory === territory);
  return { found: list.filter((d) => isDiscovered(s, d.id)).length, total: list.length };
}

export function discoveryProgress(s: GameState, id: string) {
  const nodes = DISCOVERY_NODES[id];
  const cleared = nodes.filter((n) => s.nodes[n]?.depleted).length;
  return { cleared, total: nodes.length };
}

/** Whether the player already invested in the hidden feature (older saves, or a feature with no growth on it). */
function targetStarted(s: GameState, d: DiscoveryDef) {
  if (!d.target) return false;
  const filled = (c: object) => Object.keys(c).length > 0;
  if (d.kind === 'plot') {
    const site = s.sites[d.target];
    const lots = siteLots(SITES.find((p) => p.id === d.target)!);
    return !!site && lots.some((l) => site.lots[l] !== null || s.lots[lotKey(d.target!, l)]?.prepared || filled(s.lots[lotKey(d.target!, l)]?.contributed ?? {}));
  }
  if (d.kind === 'ruin') {
    const r = s.ruins[d.target];
    return !!r && (r.level > 0 || filled(r.contributed));
  }
  if (d.kind === 'exit') {
    const t = s.territories[d.target as TerritoryId];
    return !!t && (t.unlocked || filled(t.contributed));
  }
  if (d.kind === 'area') return (s.areas[d.target] ?? 1) > 1;
  if (d.kind === 'post') return s.travelPosts[d.target as TerritoryId] === true;
  if (d.kind === 'bridge') {
    const c = s.connections[d.target];
    return !!c && (c.restored || filled(c.contributed));
  }
  return false;
}

const allCleared = (s: GameState, id: string) => DISCOVERY_NODES[id].every((n) => !s.nodes[n] || s.nodes[n].depleted);

/** Reveals discoveries that `nodeId` was the last piece of. Returns the newly revealed definitions. */
export function revealAfterClearing(s: GameState, nodeId: string): DiscoveryDef[] {
  const out: DiscoveryDef[] = [];
  for (const id of NODE_DISCOVERIES[nodeId] ?? []) {
    if (isDiscovered(s, id) || !allCleared(s, id)) continue;
    s.discoveries[id] = true;
    out.push(DISCOVERY_BY_ID[id]);
  }
  return out;
}

/** An old roadbed is found once the places it leads to are uncovered and the growth lying on it is cleared. */
const pathClear = (s: GameState, p: PathProjectDef) =>
  pathRequires(p).every((d) => isDiscovered(s, d)) && PATH_NODES[p.id].every((n) => !s.nodes[n] || s.nodes[n].depleted);

/** Optional paths found by the latest clearing (call after discoveries have been revealed). */
export function revealPathsAfterClearing(s: GameState): PathProjectDef[] {
  const out: PathProjectDef[] = [];
  for (const p of PATH_PROJECTS) {
    const ps = s.paths[p.id];
    if (!ps || ps.found || !pathClear(s, p)) continue;
    ps.found = true;
    out.push(p);
  }
  return out;
}

/** Built paths over total in a territory; optional, but part of full completion. */
export function territoryPaths(s: GameState, territory: TerritoryId) {
  const list = PATH_PROJECTS.filter((p) => p.territory === territory);
  return { built: list.filter((p) => s.paths[p.id]?.built).length, total: list.length };
}

/**
 * Brings discoveries in line with the world on load: features already cleared or already worked on stay revealed,
 * and growth over a feature the player had already restored, built on or opened is removed for good.
 */
export function settleDiscoveries(s: GameState) {
  for (const d of DISCOVERIES) {
    if (!isDiscovered(s, d.id) && (allCleared(s, d.id) || targetStarted(s, d))) s.discoveries[d.id] = true;
    // A revealed feature never stays buried, e.g. after a migration regrows Home for the new layout.
    if (!isDiscovered(s, d.id)) continue;
    for (const id of DISCOVERY_NODES[d.id]) {
      const n = s.nodes[id];
      if (!n || n.depleted) continue;
      n.depleted = true;
      n.remaining = 0;
      n.progress = NODE_TYPES[n.typeId].durability;
      n.respawnAt = null;
    }
  }
  for (const p of PATH_PROJECTS) {
    const ps = s.paths[p.id];
    if (ps && !ps.found && pathClear(s, p)) ps.found = true;
  }
}

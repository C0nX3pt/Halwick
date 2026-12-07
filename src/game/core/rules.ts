import { AREA, activeSlots, areaYieldBonus } from '@/game/config/areas';
import { BALANCE } from '@/game/config/balance';
import type { Cost } from '@/game/config/buildings';
import { CONNECTIONS, type ConnectionDef } from '@/game/config/connections';
import { EQUIPMENT, TIER_NAME, TIER_RANK, equipmentStat, type ToolType } from '@/game/config/equipment';
import { HAND_POWER, NODE_TYPES, type NodeTypeDef } from '@/game/config/nodeTypes';
import { RESOURCES, RESOURCE_IDS, type ResourceId } from '@/game/config/resources';
import { RUINS, requiredRuins, type RuinDef, type RuinFunction } from '@/game/config/ruins';
import { FUTURE_COST, FUTURE_EXIT, LAST_TERRITORY, TERRITORIES, TERRITORY, previousTerritory, type TerritoryId } from '@/game/config/territories';
import { DISCOVERY_BY_ID } from '@/game/config/discoveries';
import { costEntries } from './inventory';
import { LOT, SITES, lotCenter, lotKey, siteLots } from '@/game/config/world';
import { NODES } from '@/game/config/worldgen';
import { bonusTotal } from './bonuses';
import { circleIntersectsRect } from './collision';
import { areaHidden } from './discovery';
import { equipped, remainingCost } from './economy';
import type { GameState, NodeRuntime } from './types';

export interface ToolCheck {
  ok: boolean;
  power: number;
  speed: number;
  tool: ToolType;
  /** Name of the weakest tool that would work, when the current one is too weak. */
  needs?: string;
}

/** Owned tool for a node, with tier requirement check. Power includes global power bonuses. */
export function toolForNode(s: GameState, def: NodeTypeDef): ToolCheck {
  const bonus = bonusTotal(s, 'gatherPower');
  if (def.tool === 'hand') return { ok: true, power: HAND_POWER + bonus, speed: 1, tool: 'hand' };
  const inst = equipped(s, def.tool);
  const tier = inst ? EQUIPMENT[inst.defId].tier : null;
  const ok = !!tier && (!def.requiredTier || TIER_RANK[tier] >= TIER_RANK[def.requiredTier]);
  const toolName = def.tool === 'axe' ? 'Axe' : 'Pickaxe';
  return {
    ok,
    power: equipmentStat(inst, 'power') + bonus,
    speed: equipmentStat(inst, 'speed') || 1,
    tool: def.tool,
    needs: ok ? undefined : !tier ? `a ${toolName.toLowerCase()}` : def.requiredTier ? `${TIER_NAME[def.requiredTier]} ${toolName}` : undefined,
  };
}

/** Strikes needed with a given power. No minimum: power >= durability depletes in one hit. */
export const hitsToDeplete = (durability: number, power: number) => Math.max(1, Math.ceil(durability / Math.max(1, power)));

const PLACEMENT = new Map(NODES.map((n) => [n.id, n]));

export function isSlotActive(s: GameState, nodeId: string) {
  const p = PLACEMENT.get(nodeId);
  if (!p?.area) return true;
  if (areaHidden(s, p.area)) return false;
  return (p.slot ?? 0) < activeSlots(AREA[p.area], s.areas[p.area] ?? 1);
}

export const nodeArea = (nodeId: string) => PLACEMENT.get(nodeId)?.area;

/** Present in the world (not depleted and not a dormant upgrade slot). */
export const isNodePresent = (s: GameState, n: NodeRuntime) => !n.depleted && isSlotActive(s, n.id);

export function nodeYieldTotal(s: GameState, n: NodeRuntime) {
  const def = NODE_TYPES[n.typeId];
  const area = nodeArea(n.id);
  const y = bonusTotal(s, 'yield', { territory: n.territory, area });
  const base = def.quantity + (area ? areaYieldBonus(s.areas[area] ?? 1) : 0);
  return Math.round(base * (1 + y));
}

export function respawnSeconds(s: GameState, n: NodeRuntime) {
  const def = NODE_TYPES[n.typeId];
  return def.respawn / (1 + bonusTotal(s, 'respawnSpeed', { territory: n.territory, area: nodeArea(n.id) }));
}

const LOT_NODES = new Map<string, string[]>();
for (const site of SITES) {
  for (const lot of siteLots(site)) {
    const c = lotCenter(site, lot);
    const h = LOT.size / 2;
    LOT_NODES.set(
      lotKey(site.id, lot),
      NODES.filter((n) => circleIntersectsRect(n.x, n.z, NODE_TYPES[n.type].radius, c.x, c.z, h, h)).map((n) => n.id),
    );
  }
}

export function lotBlockers(s: GameState, siteId: string, lot: number) {
  return (LOT_NODES.get(lotKey(siteId, lot)) ?? []).filter((id) => isNodePresent(s, s.nodes[id]));
}

export type LotStatus = 'overgrown' | 'cleared' | 'prepared' | 'occupied';

export function lotStatus(s: GameState, siteId: string, lot: number): LotStatus {
  if (s.sites[siteId]?.lots[lot]) return 'occupied';
  if (lotBlockers(s, siteId, lot).length > 0) return 'overgrown';
  return s.lots[lotKey(siteId, lot)]?.prepared ? 'prepared' : 'cleared';
}

export function prepCost(siteId: string): Cost {
  const site = SITES.find((x) => x.id === siteId)!;
  return TERRITORY[site.territory].prepCost;
}

export const isRestored = (s: GameState, ruinId: string) => (s.ruins[ruinId]?.level ?? 0) > 0;

export function hasFunction(s: GameState, fn: RuinFunction) {
  return RUINS.some((r) => r.function === fn && isRestored(s, r.id));
}

export interface GateStatus {
  territory: TerritoryId;
  previous: TerritoryId;
  previousUnlocked: boolean;
  required: RuinDef[];
  missing: RuinDef[];
  /** The Travel Post the previous territory must restore first, if any. */
  postMissing: boolean;
  /** Crossings inside the previous territory that must be repaired first. */
  connections: ConnectionDef[];
  connectionsMissing: ConnectionDef[];
  /** All required structures in the previous territory are restored. */
  restorationsDone: boolean;
  cost: Cost;
  remaining: Cost;
  unlocked: boolean;
}

/** Territories whose Travel Post must stand before the road onward can be repaired. */
export const POST_REQUIRED: TerritoryId[] = ['home', 'northMeadow', 'oakwood', 'stonehill', 'ironvale', 'willowbrook', 'oakgrove', 'limestoneHollow', 'copperCreek', 'harvestCrossing'];

/** What the road beyond the last territory will ask for once the next territory exists. */
export function futureRequirements(s: GameState) {
  const t = LAST_TERRITORY;
  return [
    ...requiredRuins(t).map((r) => ({ label: r.name, done: isRestored(s, r.id) })),
    { label: 'Travel Post', done: s.travelPosts[t] },
    ...CONNECTIONS.filter((c) => c.requiredFor === 'future').map((c) => ({ label: c.name, done: !!s.connections[c.id]?.restored })),
    { label: DISCOVERY_BY_ID[FUTURE_EXIT].name, done: !!s.discoveries[FUTURE_EXIT] },
    ...costEntries(FUTURE_COST).map(([k, n]) => ({
      label: `${n} ${k === 'gold' ? 'Gold' : RESOURCES[k].name}`,
      done: (k === 'gold' ? s.gold : (s.storage[k] ?? 0) + (s.backpack[k] ?? 0)) >= n,
    })),
  ];
}

export function gateStatus(s: GameState, territory: TerritoryId): GateStatus {
  const prev = previousTerritory(territory)!;
  const required = requiredRuins(prev.id);
  const missing = required.filter((r) => !isRestored(s, r.id));
  const postMissing = POST_REQUIRED.includes(prev.id) && !s.travelPosts[prev.id];
  const connections = CONNECTIONS.filter((c) => c.requiredFor === territory);
  const connectionsMissing = connections.filter((c) => !s.connections[c.id]?.restored);
  const cost = TERRITORY[territory].unlockCost;
  return {
    territory,
    previous: prev.id,
    previousUnlocked: s.territories[prev.id].unlocked,
    required,
    missing,
    postMissing,
    connections,
    connectionsMissing,
    restorationsDone: missing.length === 0 && !postMissing && connectionsMissing.length === 0,
    cost,
    remaining: remainingCost(cost, s.territories[territory].contributed),
    unlocked: s.territories[territory].unlocked,
  };
}

export function farmProgress(s: GameState, farmId: string) {
  const f = s.farms[farmId];
  if (!f || f.stage === 'empty') return 0;
  if (f.stage === 'ready') return 1;
  return Math.min(1, (s.worldTime - f.plantedAt) / BALANCE.farming.growSeconds);
}

export function territoryProgress(s: GameState, id: TerritoryId) {
  const req = requiredRuins(id);
  return {
    restored: req.filter((r) => isRestored(s, r.id)).length,
    required: req.length,
    post: s.travelPosts[id],
    unlocked: s.territories[id].unlocked,
  };
}

/** Territories that actually contain nodes yielding the resource (derived from the world, not labels). */
export function territoriesWithResource(res: ResourceId): TerritoryId[] {
  return TERRITORIES.filter((t) => NODES.some((n) => n.territory === t.id && NODE_TYPES[n.type].resource === res)).map((t) => t.id);
}

/** Resources the player has held or can reach in an unlocked territory; others stay hidden in lists. */
export function discoveredResources(s: GameState): ResourceId[] {
  return RESOURCE_IDS.filter(
    (id) =>
      (s.backpack[id] ?? 0) > 0 ||
      (s.storage[id] ?? 0) > 0 ||
      TERRITORIES.some((t) => s.territories[t.id].unlocked && t.resources.includes(id)),
  );
}

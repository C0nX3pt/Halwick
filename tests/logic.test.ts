/* Hearthvale logic regression tests. Run with `npm test`. Pure simulation, no rendering. */
import { AREA, AREAS } from '@/game/config/areas';
import { EQUIPMENT, TIER_RANK, TOOL_POWER } from '@/game/config/equipment';
import { DISCOVERIES, DISCOVERY_BY_ID, HIDDEN_EXIT, HIDDEN_RUIN, HIDDEN_SITE } from '@/game/config/discoveries';
import { exitHidden, isDiscovered, ruinHidden, settleDiscoveries, siteHidden, territoryDiscoveries } from '@/game/core/discovery';
import { PATHS } from '@/game/config/world';
import { NODE_TYPES } from '@/game/config/nodeTypes';
import { RESOURCE_IDS, type ResourceId } from '@/game/config/resources';
import { RUIN, RUINS, requiredRuins, ruinUpgradeCost, tailorCapacity } from '@/game/config/ruins';
import { areaUpgradeCost } from '@/game/config/areas';
import { buildingCost } from '@/game/config/buildings';
import { CONNECTION, CONNECTIONS } from '@/game/config/connections';
import { projectKey } from '@/game/core/projects';
import { POST_REQUIRED, discoveredResources, futureRequirements } from '@/game/core/rules';
import { TERRITORIES, TERRITORY, previousTerritory, type TerritoryId } from '@/game/config/territories';
import { SITES, lotKey } from '@/game/config/world';
import { DISCOVERY_NODES, NODES } from '@/game/config/worldgen';
import { BALANCE } from '@/game/config/balance';
import { bonusTotal } from '@/game/core/bonuses';
import { backpackCapacity, backpackFree, remainingCost, storageCapacity, storageFree } from '@/game/core/economy';
import { GameEngine } from '@/game/core/engine';
import { costEntries } from '@/game/core/inventory';
import { gateStatus, hitsToDeplete, isRestored, lotBlockers, lotStatus, nodeYieldTotal, territoriesWithResource, toolForNode } from '@/game/core/rules';
import { createInitialState, restoreSave, SAVE_VERSION } from '@/game/core/save';
import {
  APP_KEY, LEGACY_SAVE_KEY, createAdventure, deleteSlot, listSlots, loadAppData, migrateLegacySave, readSlot, saveAppSettings, slotKey, writeSlot,
  type KeyValueStore, type SlotId,
} from '@/game/core/slots';
import {
  DEFAULT_APPEARANCE, EYE_COLORS, EYE_STYLES, FACES, HAIRSTYLES, HAIR_COLORS, SKIN_TONES, randomAppearance, type Appearance,
} from '@/game/config/appearance';
import { heightAt, isInsideWalkable, walkHeightAt } from '@/game/core/terrain';
import { COMMUNITIES, MAP_BOUNDS, MAP_TERRITORIES } from '@/game/config/atlas';
import { STRUCTURES, lotCenter, TIMBER_BRIDGE, BRIDGE, OAK_BRIDGE, OAK_RIVER } from '@/game/config/world';
import type { GameState, Interaction } from '@/game/core/types';
import type { Cost } from '@/game/config/buildings';
import { completeConversation, grantPickaxe, merchantArrived, ownsPickaxe, oldManPending } from '@/game/core/story';
import { CONVERSATIONS } from '@/game/config/dialogue';
import { BANNER, BANNER_DISCOVERY, HIDDEN_AREA, HIDDEN_CONNECTION, HIDDEN_POST, LANDMARKS, OAK_BRIDGE_DISCOVERY, SHRINE_DISCOVERY } from '@/game/config/discoveries';
import { areaHidden, connectionHidden } from '@/game/core/discovery';
import { regionalLumberRate, regionalStoneRate, REGIONAL_MARKET, VILLAGE_HALL } from '@/game/config/ruins';
import { LIME_RIDGE, RIDGES, STONE_RIDGE } from '@/game/config/world';
import { MEMORIAL_DISCOVERY, MONUMENT_DISCOVERY, STONE_PATH_DISCOVERY, WELL_DISCOVERY } from '@/game/config/discoveries';
import { MERCHANT_SPOT, OLD_MAN_SPOT, HOME_SITES, siteLots } from '@/game/config/world';
import { PATH_NODES, PATH_PROJECTS, PATH_PROJECT, pathCost, pathSegs } from '@/game/config/paths';
import { visualRadius } from '@/game/config/worldgen';
import { guidedDiscovery } from '@/game/core/story';
import { territoryPaths } from '@/game/core/discovery';
import { hallScope, scopedStats, territoryCompletion } from '@/game/core/realmStats';
import { validatePlacement } from '@/game/core/placement';
import { entrancePoints, gateNeeds, stripComponents, validateTerritory, validateWorld } from '@/game/core/territoryValidation';
import { migratePaving } from '@/game/core/save';
import { LEGACY_PATH_IDS, PATH_MARKER, pathHalfWidth, pathRequires } from '@/game/config/paths';
import { FUTURE_EXIT, FUTURE_PATH, LAST_TERRITORY, REGIONS, TERRITORY_CATEGORIES, territoryAt, territorySafeSpots } from '@/game/config/territories';
import { BUILDINGS, BUILDING_IDS } from '@/game/config/buildings';
import { LOT } from '@/game/config/world';
import { ARCH_OVERHANG, ARCH_SIZE, ARCH_STAGES, ARCH_VARIANTS, BUILDING_ARCH, RUIN_ARCH, archFit, archLook, plotBuildingKey, stageIndex, variantOf, visualStage } from '@/game/config/architecture';
import { segDist } from '@/game/config/world';
import { MANUFACTURERS, MANUFACTURING, RECIPES, inputCapacity, itemSeconds, outputCapacity, speedMultiplier } from '@/game/config/manufacturing';
import { offlineEfficiency } from '@/game/config/manufacturing';
import { FUTURE_COST } from '@/game/config/territories';
import { activeSlots } from '@/game/config/areas';
import { COPPER_RIVER } from '@/game/config/world';
import { CART_DISCOVERY } from '@/game/config/discoveries';
import { nodeArea } from '@/game/core/rules';
import { collectFrom } from '@/game/core/manufacturing';
import { BLACKSMITH_RUIN } from '@/game/config/buildings';
import { IRON_SMITHING_LEVEL, SMITH_RECIPE, SMITH_RECIPES, forgedUid } from '@/game/config/smithing';
import { craftFunds, ownsEquipment, smithLevel } from '@/game/core/smithing';
import { HARVEST_BRIDGE, HARVEST_RIVER, STONE_BRIDGES } from '@/game/config/world';
import { HARVEST_CROSS_DISCOVERY } from '@/game/config/discoveries';
import { DISCOVERY_NODES } from '@/game/config/worldgen';
import { journalEntries, journalUnread } from '@/game/core/journal';
import { historicalFound, historicalTotal } from '@/game/core/journal';
import { hallScope } from '@/game/core/realmStats';
import { TERRAIN_GRID } from '@/game/core/terrain';
import { farmIndicator, indicatorKey, indicatorSources, manufactoryIndicator } from '@/game/core/indicators';
import { outputCapacity } from '@/game/config/manufacturing';
import { canChangeRecipe, ensureManufactories, inputRoom, processManufacturing, productionState, setRecipe, startProduction, stopAfterCurrent } from '@/game/core/manufacturing';
const HOME_SITE_IDS = HOME_SITES.map((x) => x.id);

const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
  key: () => null,
  length: 0,
};

let passed = 0;
const failures: string[] = [];
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  ok  ${name}`);
  } catch (e) {
    failures.push(name);
    console.log(`  FAIL ${name}\n       ${(e as Error).message}`);
  }
}
function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}
const eq = (a: unknown, b: unknown, msg: string) => assert(a === b, `${msg}: expected ${String(b)}, got ${String(a)}`);

/** Everything revealed and the Old Man already met, so tests of other systems are not gated by overgrowth or the introduction. */
const fresh = () => {
  const s = createInitialState();
  revealAll(s);
  completeConversation(s, 'opening');
  return new GameEngine(s);
};
/** Reveals everything and records the incidental milestone lines as heard, so they do not pause unrelated tests. */
function revealAll(s: GameState) {
  for (const d of DISCOVERIES) s.discoveries[d.id] = true;
  for (const id of ['plotFound', 'cottageBuilt', 'marketFound', 'bannerThought'] as const) s.story.done[id] = true;
}
const hiddenWorld = () => new GameEngine(createInitialState());
/** A brand-new adventure right after the opening conversation: pickaxe in hand, nothing uncovered yet. */
const introduced = () => {
  const e = hiddenWorld();
  completeConversation(e.state, 'opening');
  return e;
};
const talking = (e: GameEngine) => e.dialogue?.id;
function finishDialogue(e: GameEngine) {
  for (let k = 0; e.dialogue && k < 50; k++) e.advanceDialogue();
  assert(!e.dialogue, 'conversation ends');
}
/** Clears a discovery's covering growth the way a player would, depositing whenever the backpack fills. */
function uncover(e: GameEngine, id: string) {
  for (const nid of DISCOVERY_NODES[id]) {
    const n = e.state.nodes[nid];
    for (let k = 0; !n.depleted && k < 300; k++) {
      if (backpackFree(e.state) < 5) e.state.backpack = {};
      e.strike(n);
    }
    assert(n.depleted, `could not clear ${nid}`);
  }
}
function rich(e: GameEngine, n = 100000) {
  for (const id of RESOURCE_IDS) e.state.storage[id] = n;
  e.state.gold = n;
}
const roundTrip = (s: GameState) => restoreSave(JSON.parse(JSON.stringify(s)));
const nodeOf = (s: GameState, type: string, territory?: TerritoryId) =>
  Object.values(s.nodes).find((n) => n.typeId === type && !n.depleted && (!territory || n.territory === territory))!;
function restoreAllRequired(e: GameEngine, t: TerritoryId) {
  for (const r of requiredRuins(t)) if (!isRestored(e.state, r.id)) assert(e.restoreRuin(r.id), `restore ${r.id}`);
  if (POST_REQUIRED.includes(t) && !e.state.travelPosts[t]) assert(e.restorePost(t), `restore the ${t} Travel Post`);
  for (const c of CONNECTIONS) if (c.requiredFor && (c.requiredFor === 'future' ? LAST_TERRITORY : previousTerritory(c.requiredFor)?.id) === t && !e.state.connections[c.id]?.restored) assert(e.restoreConnection(c.id), `repair ${c.id}`);
}
function unlockThrough(e: GameEngine, last: TerritoryId) {
  for (const t of TERRITORIES.slice(1)) {
    if (e.state.territories[t.id].unlocked) { if (t.id === last) return; continue; }
    restoreAllRequired(e, TERRITORIES[t.index - 2].id);
    assert(e.contribute(t.id), `contribute ${t.id}`);
    assert(e.state.territories[t.id].unlocked, `${t.id} unlocked`);
    if (t.id === last) return;
  }
}
function atDepot(e: GameEngine) {
  e.interaction = { kind: 'depot', id: 'depot-home', x: -5.5, z: 5.5 };
}
function clearLot(e: GameEngine, siteId: string, lot: number) {
  for (const id of lotBlockers(e.state, siteId, lot)) {
    const n = e.state.nodes[id];
    for (let k = 0; !n.depleted && k < 300; k++) {
      if (backpackFree(e.state) < 5) e.state.backpack = {};
      e.strike(n);
    }
    assert(n.depleted, `could not clear ${id}`);
  }
}
function giveTool(e: GameEngine, defId: string) {
  e.state.equipment.push({ uid: `t-${defId}`, defId, rarity: 'common', enhancement: 0, rolled: {} });
  const slot = EQUIPMENT[defId].slot;
  e.state.loadout[slot] = `t-${defId}`;
}

console.log('\nNodes & resources');
test('fixed durability and yield table', () => {
  const table: [string, number, number, ResourceId][] = [
    ['pine', 10, 5, 'wood'], ['rock', 15, 5, 'stone'], ['largePine', 25, 10, 'wood'], ['oak', 45, 6, 'oakWood'],
    ['limestone', 60, 6, 'limestone'], ['copper', 80, 5, 'copperOre'], ['hardwood', 120, 6, 'hardwood'], ['iron', 150, 5, 'ironOre'],
  ];
  for (const [id, dur, qty, res] of table) {
    for (const t of [id, `r${id[0].toUpperCase()}${id.slice(1)}`]) {
      const d = NODE_TYPES[t];
      if (!d) continue;
      eq(d.durability, dur, `${t} durability`);
      eq(d.quantity, qty, `${t} yield`);
      eq(d.resource, res, `${t} resource`);
    }
  }
});

test('advanced nodes yield only their own resource and none grow in the first five territories', () => {
  eq(NODE_TYPES.hardwood.resource, 'hardwood', 'hardwood resource');
  eq(NODE_TYPES.iron.resource, 'ironOre', 'iron resource');
  const advanced = ['hardwood', 'iron', 'copper', 'rHardwood', 'rIron'];
  const before = TERRITORIES.filter((t) => t.index <= 8).map((t) => t.id);
  assert(!NODES.some((n) => before.includes(n.territory) && advanced.includes(n.type)), 'only basic wood and stone nodes exist before Copper Creek');
  assert(NODES.every((n) => !['hardwood', 'iron', 'rHardwood', 'rIron'].includes(n.type)), 'no hardwood or iron anywhere');
});

test('power attributes: stone 5, copper 15, iron 35, kept separate from speed', () => {
  eq(EQUIPMENT.stoneAxe.base.power, TOOL_POWER.stone, 'stone');
  eq(EQUIPMENT.copperPickaxe.base.power, 15, 'copper');
  eq(EQUIPMENT.ironAxe.base.power, 35, 'iron');
  for (const d of Object.values(EQUIPMENT)) if (d.slot !== 'backpack') eq(d.base.speed, 1, `${d.id} speed`);
});

test('hits = durability / power: stone axe needs 5 hits on a large pine', () => {
  const e = fresh();
  const n = nodeOf(e.state, 'largePine');
  const before = e.state.backpack.wood ?? 0;
  let hits = 0;
  while (!n.depleted && hits < 50) {
    e.strike(n);
    hits++;
  }
  eq(hits, hitsToDeplete(NODE_TYPES.largePine.durability, 5), 'formula');
  eq(hits, 5, 'hits');
  eq((e.state.backpack.wood ?? 0) - before, NODE_TYPES.largePine.quantity, 'full yield');
});

test('one-hit depletion with enough power (no minimum hits)', () => {
  const e = fresh();
  giveTool(e, 'ironAxe');
  giveTool(e, 'ironPickaxe');
  for (const type of ['pine', 'largePine', 'rock']) {
    const n = nodeOf(e.state, type, 'home');
    e.strike(n);
    assert(n.depleted, `${type} one hit`);
  }
  eq(e.state.backpack.wood, 15, 'wood from pine + large pine');
});

test('stone tools gather every node in the five territories', () => {
  for (const d of Object.values(NODE_TYPES)) assert(!d.requiredTier || d.requiredTier === 'stone', `${d.id} needs only stone tools`);
  const e = introduced();
  for (const n of NODES) assert(toolForNode(e.state, NODE_TYPES[n.type]).ok, `${n.id} workable with the starting tools`);
  eq(NODE_TYPES.hardwood.durability, 120, 'hardwood durability unchanged');
  eq(NODE_TYPES.iron.durability, 150, 'iron durability unchanged');
});

test('copper and iron tools cannot be obtained in the first five territories', () => {
  const e = hiddenWorld();
  assert(!('buyTool' in e), 'no tool shop action');
  for (const r of RUINS) assert(!r.function || r.function === 'depot' || r.function === 'farm' || r.function === 'market', `${r.id} sells no tools`);
  for (const d of Object.values(EQUIPMENT)) assert(!('price' in d), `${d.id} has no price`);
  const tiers = e.state.equipment.map((x) => EQUIPMENT[x.defId].tier);
  assert(tiers.every((t) => t === 'stone'), 'starting loadout is stone');
});

test('renewable nodes respawn; permanent nodes never return', () => {
  const e = fresh();
  const r = nodeOf(e.state, 'rPine', 'home');
  const p = nodeOf(e.state, 'pine', 'home');
  while (!r.depleted) e.strike(r);
  while (!p.depleted) e.strike(p);
  e.state.player.x = 0;
  e.state.player.z = 30;
  for (let i = 0; i < 700; i++) e.update(0.1);
  assert(!r.depleted, 'renewable back');
  eq(r.remaining, r.total, 'refilled');
  assert(p.depleted, 'permanent stays gone');
  const loaded = roundTrip(e.state);
  assert(loaded.nodes[p.id].depleted, 'permanent stays gone after reload');
  eq(loaded.nodes[p.id].respawnAt, null, 'no respawn timer');
});

console.log('\nConstruction plots');
test('overgrown lots cannot be prepared until cleared', () => {
  const e = fresh();
  rich(e);
  const blockers = lotBlockers(e.state, 'home-plot-l1', 0);
  assert(blockers.length > 0, 'home-plot-l1 lot 0 starts overgrown');
  eq(lotStatus(e.state, 'home-plot-l1', 0), 'overgrown', 'status');
  assert(!e.preparePlot('home-plot-l1', 0), 'cannot prepare');
  assert(!e.build('home-plot-l1', [0], 'cottage'), 'cannot build');
  clearLot(e, 'home-plot-l1', 0);
  eq(lotStatus(e.state, 'home-plot-l1', 0), 'cleared', 'cleared');
  assert(!e.build('home-plot-l1', [0], 'cottage'), 'cannot build before preparing');
});

test('partial lot contributions persist across saves', () => {
  const e = fresh();
  clearLot(e, 'home-plot-l1', 0);
  e.state.storage = { wood: 8 };
  e.state.backpack = {};
  assert(e.preparePlot('home-plot-l1', 0), 'partial delivery');
  eq(e.state.lots[lotKey('home-plot-l1', 0)].contributed.wood, 8, 'wood recorded');
  eq(e.state.storage.wood, 0, 'wood spent once');
  const e2 = new GameEngine(roundTrip(e.state));
  eq(e2.state.lots[lotKey('home-plot-l1', 0)].contributed.wood, 8, 'persisted');
  eq(lotStatus(e2.state, 'home-plot-l1', 0), 'cleared', 'not yet prepared');
  e2.state.storage = { wood: 50, stone: 50 };
  assert(e2.preparePlot('home-plot-l1', 0), 'finish');
  eq(lotStatus(e2.state, 'home-plot-l1', 0), 'prepared', 'prepared');
  eq(e2.state.storage.wood, 50 - (20 - 8), 'only the remainder was charged');
});

test('every building fills exactly one lot, on any prepared lot', () => {
  const e = fresh();
  rich(e);
  const S = 'home-plot-s1', L = 'home-plot-l1';
  for (const [site, lot] of [[L, 0], [L, 1], [S, 0]] as const) clearLot(e, site, lot);
  assert(e.preparePlot(S, 0), 'prep lot 0');
  assert(!e.preparePlot(S, 1), 'a one-lot plot has no second lot');
  assert(!e.build(S, [0, 1], 'warehouse'), 'no building spans two lots');
  assert(e.build(S, [0], 'warehouse'), 'a warehouse fits a one-lot plot');
  eq(lotStatus(e.state, S, 0), 'occupied', 'occupied');
  assert(e.preparePlot(L, 0), 'prep one lot');
  assert(!e.build(L, [1], 'cottage'), 'the unprepared lot cannot be built on');
  assert(e.build(L, [0], 'warehouse'), 'warehouse on the first lot alone');
  assert(e.preparePlot(L, 1), 'prep second');
  assert(e.build(L, [1], 'warehouse'), 'a second warehouse beside it');
  assert(!e.build(L, [0], 'cottage'), 'no stacking');
  eq(Object.values(e.state.buildings).filter((b) => b.defId === 'warehouse').length, 3, 'three warehouses in one territory');
  for (const b of Object.values(e.state.buildings)) eq(b.lots.length, 1, 'one lot each');
  eq(HOME_SITE_IDS.map((id) => siteLots(SITES.find((x) => x.id === id)!).length).join(), '1,1,1,2,2', 'three one-lot and two two-lot Home sites');
});

test('preparation costs follow the territory table', () => {
  const want: Record<TerritoryId, string> = {
    home: 'wood20stone10', northMeadow: 'wood35stone20', oakwood: 'wood50stone30',
    stonehill: 'wood70stone50', ironvale: 'wood90stone60', willowbrook: 'wood100stone70',
    oakgrove: 'wood110stone80', limestoneHollow: 'wood120stone90', copperCreek: 'wood130stone100',
    harvestCrossing: 'wood140stone110',
  };
  for (const t of TERRITORIES) eq(costEntries(t.prepCost).map(([k, v]) => k + v).join(''), want[t.id], t.id);
});

console.log('\nRestoration & territories');
test('territories unlock strictly in sequence', () => {
  const e = fresh();
  rich(e);
  for (const r of RUINS) e.state.ruins[r.id].level = 1;
  assert(!e.contribute('oakwood'), 'cannot skip Northbrook');
  assert(!e.contribute('ironvale'), 'cannot skip to Ironvale');
  assert(!e.contribute('willowbrook'), 'cannot skip to Willowbrook');
  unlockThrough(e, LAST_TERRITORY);
  for (const t of TERRITORIES) assert(e.state.territories[t.id].unlocked, `${t.id} open`);
});

test('required restoration cannot be bypassed', () => {
  const e = fresh();
  rich(e);
  const g = gateStatus(e.state, 'northMeadow');
  eq(g.required.map((r) => r.id).join(), 'home-cottage,home-depot,home-market,home-lumber,home-stoneworks', 'five required Home buildings');
  assert(g.postMissing, 'the Travel Post is required too');
  assert(!e.contribute('northMeadow'), 'blocked before restoring');
  eq(Object.keys(e.state.territories.northMeadow.contributed).length, 0, 'nothing taken');
  for (const r of g.required) assert(e.restoreRuin(r.id), `restore ${r.id}`);
  assert(!e.contribute('northMeadow'), 'still blocked without the Travel Post');
  eq(Object.keys(e.state.territories.northMeadow.contributed).length, 0, 'still nothing taken');
  assert(e.restorePost('home'), 'restore post');
  assert(gateStatus(e.state, 'northMeadow').restorationsDone, 'all six done');
  assert(e.contribute('northMeadow'), 'contribute after restoring');
  assert(e.state.territories.northMeadow.unlocked, 'unlocked');
});

test('partial restoration contributions persist and are never double-charged', () => {
  const e = fresh();
  e.state.storage = { wood: 10 };
  e.state.backpack = { stone: 4 };
  assert(e.restoreRuin('home-depot'), 'partial');
  const e2 = new GameEngine(roundTrip(e.state));
  const rs = e2.state.ruins['home-depot'];
  eq(rs.contributed.wood, 10, 'wood saved');
  eq(rs.contributed.stone, 4, 'stone saved');
  eq(rs.level, 0, 'still damaged');
  e2.state.storage = { wood: 100, stone: 100 };
  assert(e2.restoreRuin('home-depot'), 'finish');
  eq(rs.level, 1, 'restored');
  eq(e2.state.storage.wood, 50, 'charged remainder only');
});

test('optional content never blocks progress', () => {
  const e = fresh();
  rich(e);
  unlockThrough(e, 'ironvale');
  for (const r of RUINS.filter((x) => !x.required)) eq(e.state.ruins[r.id].level, 0, `${r.id} untouched`);
  for (const t of TERRITORIES.slice(1)) if (!POST_REQUIRED.includes(t.id)) eq(e.state.travelPosts[t.id], false, `${t.id} post untouched`);
  for (const a of AREAS) eq(e.state.areas[a.id], 1, `${a.id} untouched`);
  for (const id of HOME_SITE_IDS) eq(lotStatus(e.state, id, 0) === 'occupied', false, `${id} not needed`);
  assert(!e.state.story.done.banner, 'the banner is optional');
});

test('unlock costs match the specification', () => {
  const want: Partial<Record<TerritoryId, string>> = {
    northMeadow: 'wood100stone75gold100', oakwood: 'wood200stone150gold250',
    stonehill: 'wood300stone250gold500', ironvale: 'wood450stone400gold800',
  };
  for (const [id, s] of Object.entries(want)) eq(costEntries(TERRITORY[id as TerritoryId].unlockCost).map(([k, v]) => k + v).join(''), s, id);
});

test('every required material is obtainable before it is needed', () => {
  const rank = (t: TerritoryId) => TERRITORY[t].index;
  const toolRankAt = () => 1;
  const source = (res: ResourceId, beforeIdx: number): boolean =>
    res === 'wheatSeeds' || res === 'wheat' ||
    NODES.some((n) => {
      const d = NODE_TYPES[n.type];
      return d.resource === res && rank(n.territory) <= beforeIdx && (!d.requiredTier || TIER_RANK[d.requiredTier] <= toolRankAt());
    }) ||
    Object.values(RECIPES).some((r) => r.output === res && rank(RUIN['willow-sawmill'].territory) <= beforeIdx && costEntries(r.inputs).every(([k]) => source(k, beforeIdx)));
  for (const t of TERRITORIES) {
    for (const [k] of costEntries(t.unlockCost)) if (k !== 'gold') assert(source(k, t.index - 1), `${t.id} unlock needs ${k}`);
    for (const [k] of costEntries(t.prepCost)) assert(k !== 'gold' && source(k, t.index), `${t.id} prep needs ${k}`);
    for (const r of RUINS.filter((x) => x.territory === t.id)) for (const [k] of costEntries(r.cost)) if (k !== 'gold') assert(source(k, t.index), `${r.id} needs ${k}`);
  }
  for (const c of CONNECTIONS) for (const [k] of costEntries(c.cost)) if (k !== 'gold') assert(source(k, Math.max(...c.between.map(rank))), `${c.id} needs ${k}`);
  const costs: Cost[] = [
    ...TERRITORIES.flatMap((t) => [t.unlockCost, t.prepCost]), ...RUINS.flatMap((r) => [r.cost, ruinUpgradeCost(r, 1)]),
    ...CONNECTIONS.map((c) => c.cost), ...AREAS.map((a) => areaUpgradeCost(a, 1)),
  ];
  const needed = new Set(costs.flatMap((c) => costEntries(c).map(([k]) => k)));
  for (const res of RESOURCE_IDS) {
    if (res === 'wheat' || !needed.has(res) || !NODES.some((n) => NODE_TYPES[n.type].resource === res)) continue;
    assert(Object.values(NODE_TYPES).some((d) => d.renewable && d.resource === res && AREAS.some((a) => a.nodeType === d.id) || res === 'wheatSeeds'), `${res} has a renewable source`);
  }
});

test('restored buildings provide working functions', () => {
  const e = fresh();
  rich(e);
  const base = storageCapacity(e.state);
  eq(base, 100, "the Old Man's storage only");
  e.restoreRuin('home-depot');
  eq(storageCapacity(e.state), base + 500, 'the depot adds 500 storage');
  assert(e.upgradeRuin('home-depot'), 'upgrade to level 2');
  eq(storageCapacity(e.state), base + 600, 'level 2 storage');
  e.restoreRuin('home-cottage');
  eq(storageCapacity(e.state), base + 700, 'your cottage adds 100');
  assert(!e.sell('wood', 1), 'no trading without the marketplace');
  e.restoreRuin('home-market');
  assert(e.sell('wood', 1), 'the marketplace enables selling');
  unlockThrough(e, 'northMeadow');
  assert(!e.plant('north-farm-1'), 'farmland unusable while damaged');
  e.restoreRuin('north-farm-1');
  assert(e.plant('north-farm-1'), 'farmland plantable once restored');
  const bp = backpackCapacity(e.state);
  e.restoreRuin('north-refuge-1');
  eq(backpackCapacity(e.state), bp, 'cottages no longer add backpack capacity');
});

console.log('\nAreas & bonuses');
test('area upgrades add nodes, yield and regrowth with local scope', () => {
  const e = fresh();
  rich(e);
  const a = AREAS.find((x) => x.id === 'home-woodland')!;
  const inArea = Object.values(e.state.nodes).filter((n) => NODES.find((p) => p.id === n.id)!.area === a.id);
  const active = () => inArea.filter((n) => e.isNodeActive(n)).length;
  eq(active(), 3, 'three nodes at level 1');
  eq(inArea.length, 13, 'room for thirteen at level 20');
  assert(e.upgradeArea(a.id), 'upgrade');
  eq(active(), 4, 'even level adds a node');
  const homeNode = inArea[0];
  eq(nodeYieldTotal(e.state, homeNode), 5, 'no yield bonus at level 2');
  assert(e.upgradeArea(a.id), 'upgrade to 3');
  eq(active(), 4, 'odd level adds no node');
  eq(nodeYieldTotal(e.state, homeNode), 7, 'odd level adds +2 yield');
  const northNode = nodeOf(e.state, 'rPine', 'northMeadow');
  eq(nodeYieldTotal(e.state, northNode), 5, 'other areas unaffected');
  for (let l = 4; l <= 20; l++) assert(e.upgradeArea(a.id), `upgrade to ${l}`);
  eq(active(), 13, 'thirteen nodes at level 20');
  eq(nodeYieldTotal(e.state, homeNode), 5 + 2 * 9, '+18 yield at level 20');
  assert(!e.upgradeArea(a.id), 'level 20 is the cap');
});

test('workshop bonuses apply everywhere and grow 0.5% per level', () => {
  const e = fresh();
  rich(e);
  const home = nodeOf(e.state, 'pine', 'home');
  const north = nodeOf(e.state, 'pine', 'northMeadow');
  const sh = e.gatherSpeed(NODE_TYPES.pine, home);
  e.restoreRuin('home-lumber');
  e.restoreRuin('home-stoneworks');
  assert(e.gatherSpeed(NODE_TYPES.pine, home) > sh, 'lumber workshop speeds woodcutting');
  eq(e.gatherSpeed(NODE_TYPES.pine, home), e.gatherSpeed(NODE_TYPES.pine, north), 'same everywhere');
  eq(bonusTotal(e.state, 'woodSpeed'), 0.005, 'level 1 is +0.5%');
  eq(bonusTotal(e.state, 'mineSpeed'), 0.005, 'stone workshop level 1 is +0.5%');
  e.state.ruins['home-lumber'].level = 20;
  eq(Math.round(bonusTotal(e.state, 'woodSpeed') * 1000) / 1000, 0.1, 'level 20 is +10%');
});

test('a T5 player one-hits many T1 nodes', () => {
  const e = fresh();
  giveTool(e, 'ironAxe');
  giveTool(e, 'ironPickaxe');
    const home = Object.values(e.state.nodes).filter((n) => n.territory === 'home' && NODE_TYPES[n.typeId].tool !== 'hand');
  const oneHit = home.filter((n) => toolForNode(e.state, NODE_TYPES[n.typeId]).power >= NODE_TYPES[n.typeId].durability);
  eq(oneHit.length, home.length, 'every home tree and rock');
});

console.log('\nTravel');
test('travel network: restore, travel, keep backpack, refuse locked/unrestored posts', () => {
  const e = fresh();
  rich(e);
  e.state.backpack = { wood: 7, stone: 3 };
  unlockThrough(e, 'northMeadow');
  const home = TERRITORY.home.travelPost;
  e.state.player.x = home.x - 1.5;
  e.state.player.z = home.z;
  assert(e.state.travelPosts.home, 'the Home post was restored for the bridge');
  assert(!e.restorePost('home'), 'a restored post is not paid twice');
  assert(!e.travel('northMeadow'), 'destination post not restored');
  assert(!e.restorePost('oakwood'), 'locked territory post cannot be restored');
  e.state.player.x = TERRITORY.northMeadow.travelPost.x - 1.5;
  e.state.player.z = TERRITORY.northMeadow.travelPost.z;
  assert(e.restorePost('northMeadow'), 'restore north post');
  assert(e.travel('home'), 'travel home');
  eq(e.currentTerritory, 'home', 'active territory updated');
  assert(e.travel('northMeadow'), 'travel back');
  eq(e.currentTerritory, 'northMeadow', 'arrived north');
  eq(e.state.backpack.wood, 7, 'backpack kept');
  assert(!e.canTravelTo('oakwood'), 'locked destination unselectable');
  assert(!e.travel('oakwood'), 'locked travel refused');
  const loaded = roundTrip(e.state);
  assert(loaded.travelPosts.home && loaded.travelPosts.northMeadow, 'posts persisted');
});

test('travel post costs match the specification', () => {
  const want = ['wood25stone15gold25', 'wood50stone30gold50', 'wood75stone50gold100', 'wood100stone75gold150', 'wood150stone100gold250', 'wood170stone115', 'wood190stone130planks10', 'wood210stone150planks15', 'wood230stone170planks20', 'wood250stone190planks25'];
  TERRITORIES.forEach((t, i) => eq(costEntries(t.travelPost.cost).map(([k, v]) => k + v).join(''), want[i], t.id));
});

test('resource filter lists territories that really contain the resource', () => {
  eq(territoriesWithResource('oakWood').join(), 'oakgrove,copperCreek,harvestCrossing', 'oakwood grows in Oakgrove and a little in Copper Creek and Harvest Crossing');
  eq(territoriesWithResource('copperOre').join(), 'copperCreek', 'copper ore only in Copper Creek');
  assert(territoriesWithResource('wood').includes('oakwood') && territoriesWithResource('stone').includes('oakwood'), 'Oakwood offers wood and stone');
  eq(TERRITORY.oakwood.resources.join(), 'wood,stone', 'Oakwood lists only basic resources');
  eq(TERRITORY.stonehill.resources.join(), 'wood,stone', 'Stonehill lists only basic resources');
  assert(territoriesWithResource('copperOre').every((t) => TERRITORY[t].index > 8), 'no copper seams in the first eight territories');
  eq(territoriesWithResource('limestone').join(), 'limestoneHollow,copperCreek,harvestCrossing', 'limestone in Limestone Hollow and a little in Copper Creek and Harvest Crossing');
  eq(territoriesWithResource('ironOre').length, 0, 'no iron seams in the first five territories');
  eq(territoriesWithResource('wood').length, TERRITORIES.length, 'wood everywhere');
  eq(territoriesWithResource('berries').join(), 'willowbrook', 'berries grow only in Willowbrook');
  eq(territoriesWithResource('stone').length, TERRITORIES.length, 'stone everywhere');
});

console.log('\nWorld layout');
test('territory content quantities within targets', () => {
  for (const t of TERRITORIES) {
    const ns = NODES.filter((n) => n.territory === t.id);
    const perm = (tool: string) => ns.filter((n) => !NODE_TYPES[n.type].renewable && NODE_TYPES[n.type].tool === tool).length;
    const ren = (tool: string) => ns.filter((n) => n.area && (n.slot ?? 0) < AREA[n.area].baseCount && NODE_TYPES[n.type].tool === tool).length;
    const trees = perm('axe');
    const minerals = perm('pickaxe');
    assert(trees >= 70, `${t.id} permanent trees ${trees}`);
    assert(minerals >= 40, `${t.id} permanent minerals ${minerals}`);
    const rt = ren('axe');
    const rm = ren('pickaxe');
    const sites = SITES.filter((s) => s.territory === t.id).length;
    const ruins = RUINS.filter((r) => r.territory === t.id).length;
    if (t.id === 'home') {
      eq(`${rt}/${rm}`, '3/3', 'home renewable woodland and quarry start with three nodes each');
      eq(sites, 5, 'home flexible plots');
      eq(ruins, 10, 'home permanent and predesignated buildings');
      eq(1 + ruins + sites + 1, 17, "17 Home building locations with the Old Man's cottage and the Travel Post");
      continue;
    }
    if (t.id === 'harvestCrossing') {
      eq(`${rt}/${rm}`, '3/3', 'Harvest Crossing woodland and quarry start with three nodes each');
      eq(sites, 12, 'Harvest Crossing single plots');
      eq(ruins, 12, 'depot, Blacksmith, hall, market, five cottages and three farms');
      continue;
    }
    if (t.id === 'ironvale') {
      eq(`${rt}/${rm}`, '3/3', 'village woodland and quarry start with three nodes each');
      eq(sites, 7, 'village flexible plots');
      eq(ruins, 11, 'village hall, market, depot, five cottages and three farms');
      continue;
    }
    assert(rt >= 8 && rt <= 30, `${t.id} renewable trees ${rt}`);
    assert(rm >= 8 && rm <= 25 || t.id === 'oakwood' && rm >= 15, `${t.id} renewable minerals ${rm}`);
    assert(sites >= 3 && sites <= 10, `${t.id} sites ${sites}`);
    assert(ruins >= 2 && ruins <= 8, `${t.id} abandoned structures ${ruins}`);
  }
  eq(new Set(NODES.map((n) => n.id)).size, NODES.length, 'unique node ids');
});

/**
 * Flood fill over the walkable world. With `progressive`, a standing node is cleared as soon as the player can stand
 * within gathering reach of it, which opens the ground it covered: the overgrowth must never wall itself in.
 */
function walkGrid(state: GameState, progressive: boolean) {
  const statics = JSON.parse(JSON.stringify(state)) as GameState;
  for (const n of Object.values(statics.nodes)) if (progressive) n.depleted = true;
  const cols = new GameEngine(statics).collidersSnapshot();
  const R = BALANCE.player.radius;
  const reach = BALANCE.gathering.range;
  const step = 0.5;
  const minX = -80, maxX = 80, maxZ = 60;
  const minZ = Math.floor(Math.min(...REGIONS.map((r) => r.cz - r.rz)) - 20);
  const W = Math.round((maxX - minX) / step) + 1;
  const H = Math.round((maxZ - minZ) / step) + 1;
  const blocked = new Uint8Array(W * H);
  const cover = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (!isInsideWalkable(minX + i * step, minZ + j * step, R, () => true, CONNECTIONS.map((c) => c.corridor))) blocked[j * W + i] = 1;
  }
  const cellsOf = (c: { x: number; z: number; kind: string; r?: number; hx?: number; hz?: number }) => {
    const out: number[] = [];
    const ext = c.kind === 'circle' ? c.r! + R : Math.max(c.hx!, c.hz!) + R;
    for (let j = Math.floor((c.z - ext - minZ) / step); j <= Math.ceil((c.z + ext - minZ) / step); j++) {
      for (let i = Math.floor((c.x - ext - minX) / step); i <= Math.ceil((c.x + ext - minX) / step); i++) {
        if (i < 0 || j < 0 || i >= W || j >= H) continue;
        const x = minX + i * step, z = minZ + j * step;
        const hit = c.kind === 'circle'
          ? Math.hypot(x - c.x, z - c.z) < c.r! + R - 0.05
          : Math.abs(x - c.x) < c.hx! + R - 0.05 && Math.abs(z - c.z) < c.hz! + R - 0.05;
        if (hit) out.push(j * W + i);
      }
    }
    return out;
  };
  for (const c of cols) for (const k of cellsOf(c)) blocked[k] = 1;
  type Live = { id: string; x: number; z: number; r: number; cells: number[] };
  const live: Live[] = [];
  const bucket = new Map<number, Live[]>();
  if (progressive) {
    const withNodes = new GameEngine(JSON.parse(JSON.stringify(state)) as GameState).collidersSnapshot();
    const key = (c: { x: number; z: number }) => `${c.x.toFixed(3)},${c.z.toFixed(3)}`;
    const staticKeys = new Set(cols.map(key));
    for (const c of withNodes) {
      if (c.kind !== 'circle' || staticKeys.has(key(c))) continue;
      const n = NODES.find((p) => Math.abs(p.x - c.x) < 1e-3 && Math.abs(p.z - c.z) < 1e-3 && !state.nodes[p.id].depleted);
      if (!n) continue;
      const l: Live = { id: n.id, x: c.x, z: c.z, r: c.r, cells: cellsOf(c) };
      for (const k of l.cells) cover[k]++;
      live.push(l);
      const b = Math.floor((c.z - minZ) / 4) * 1000 + Math.floor((c.x - minX) / 4);
      if (!bucket.has(b)) bucket.set(b, []);
      bucket.get(b)!.push(l);
    }
  }
  const cleared = new Set<string>();
  const seen = new Uint8Array(W * H);
  const free = (k: number) => !blocked[k] && !cover[k];
  const start = Math.round((BALANCE.player.spawn.z - minZ) / step) * W + Math.round((BALANCE.player.spawn.x - minX) / step);
  assert(free(start), 'spawn is free');
  const queue = [start];
  seen[start] = 1;
  const neighbours = (k: number) => {
    const i = k % W, j = (k - i) / W;
    const out: number[] = [];
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di, nj = j + dj;
      if (ni >= 0 && nj >= 0 && ni < W && nj < H) out.push(nj * W + ni);
    }
    return out;
  };
  while (queue.length) {
    const k = queue.pop()!;
    for (const nk of neighbours(k)) if (!seen[nk] && free(nk)) { seen[nk] = 1; queue.push(nk); }
    if (!progressive) continue;
    const i = k % W, j = (k - i) / W;
    const x = minX + i * step, z = minZ + j * step;
    const bx = Math.floor((x - minX) / 4), bz = Math.floor((z - minZ) / 4);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      for (const l of bucket.get((bz + dz) * 1000 + bx + dx) ?? []) {
        if (cleared.has(l.id) || Math.hypot(l.x - x, l.z - z) > l.r + R + reach) continue;
        cleared.add(l.id);
        for (const c of l.cells) {
          cover[c]--;
          if (!seen[c] && free(c) && neighbours(c).some((m) => seen[m])) { seen[c] = 1; queue.push(c); }
        }
      }
    }
  }
  const reachable = (x: number, z: number, r: number) => {
    for (let j = Math.floor((z - r - minZ) / step); j <= Math.ceil((z + r - minZ) / step); j++)
      for (let i = Math.floor((x - r - minX) / step); i <= Math.ceil((x + r - minX) / step); i++)
        if (i >= 0 && j >= 0 && i < W && j < H && seen[j * W + i] && Math.hypot(minX + i * step - x, minZ + j * step - z) <= r) return true;
    return false;
  };
  return { reachable, cleared, live };
}

const nearbyAll = (e: GameEngine) => (e as unknown as { interactables(): Interaction[] }).interactables();

function openWorld() {
  const e = hiddenWorld();
  for (const t of TERRITORIES) e.state.territories[t.id].unlocked = true;
  for (const a of AREAS) e.state.areas[a.id] = a.prototypeMaxLevel;
  return e;
}

function assertPointsReachable(reachable: (x: number, z: number, r: number) => boolean) {
  for (const s of SITES) assert(reachable(s.x, s.z, 5), `site ${s.id}`);
  for (const r of RUINS) assert(reachable(r.x, r.z, Math.max(r.collider.hx, r.collider.hz) + 2.2), `ruin ${r.id}`);
  for (const a of AREAS) assert(reachable(a.sign.x, a.sign.z, 1.8), `area sign ${a.id}`);
  for (const t of TERRITORIES) {
    assert(reachable(t.travelPost.x, t.travelPost.z, 2.6), `post ${t.id}`);
    if (t.gate) assert(reachable(t.gate.x, t.gate.z, 3), `gate ${t.id}`);
    assert(reachable(t.travelPost.x - 1.9, t.travelPost.z + 0.6, 0.6), `arrival point ${t.id}`);
  }
}

test('no overgrowth deadlock: clearing what is in reach eventually reaches every node', () => {
  const e = openWorld();
  const { cleared, live } = walkGrid(e.state, true);
  const stuck = live.filter((l) => !cleared.has(l.id)).map((l) => l.id);
  assert(stuck.length === 0, `${stuck.length} nodes can never be reached: ${stuck.slice(0, 8).join(', ')}`);
});

test('once cleared, every point of interest is reachable on foot', () => {
  const e = openWorld();
  for (const n of Object.values(e.state.nodes)) if (!NODE_TYPES[n.typeId].renewable) n.depleted = true;
  for (const d of DISCOVERIES) e.state.discoveries[d.id] = true;
  assertPointsReachable(walkGrid(e.state, false).reachable);
});

test('a new adventure arrives in the south with only the Old Man reachable and every Home feature buried', () => {
  const e = hiddenWorld();
  const s = e.state;
  eq(`${s.player.x},${s.player.z}`, `${BALANCE.player.spawn.x},${BALANCE.player.spawn.z}`, 'spawn');
  assert(s.player.z > 35, 'arrival is at the southern edge of Home');
  const { reachable } = walkGrid(s, false);
  assert(reachable(OLD_MAN_SPOT.x, OLD_MAN_SPOT.z, BALANCE.story.talkRadius), 'the Old Man can be reached without clearing anything');
  for (const id of HOME_SITE_IDS) assert(siteHidden(s, id), `${id} hidden`);
  for (const r of RUINS.filter((x) => x.territory === 'home')) assert(ruinHidden(s, r.id), `${r.id} hidden`);
  assert(exitHidden(s, 'northMeadow'), 'bridge hidden');
  for (const a of AREAS.filter((x) => x.territory === 'home')) assert(HIDDEN_AREA[a.id] && !isDiscovered(s, HIDDEN_AREA[a.id]), `${a.id} hidden`);
  assert(!isDiscovered(s, HIDDEN_POST.home), 'Home Travel Post hidden');
  const kinds = new Set(nearbyAll(e).map((i) => i.kind));
  eq([...kinds].join(), 'npc', 'the Old Man is the only thing to interact with');
});

console.log('\nFull playthrough');
test('a new game opens all ten territories, meets the Territory 11 checklist and clears every node using stone tools alone', () => {
  const e = hiddenWorld();
  const s = e.state;
  assert(!ownsPickaxe(s), 'no pickaxe before meeting the Old Man');
  s.player.x = OLD_MAN_SPOT.x;
  s.player.z = OLD_MAN_SPOT.z + 1.5;
  e.update(0.05);
  eq(talking(e), 'opening', 'the Old Man greets the new arrival');
  finishDialogue(e);
  assert(ownsPickaxe(s), 'pickaxe received');
  const have = (k: string) => (k === 'gold' ? s.gold : (s.storage[k as ResourceId] ?? 0) + (s.backpack[k as ResourceId] ?? 0));
  const contributedTo = (id: string) => s.ruins[id]?.contributed ?? {};
  const addCost = (need: Record<string, number>, c: Cost) => { for (const [k, v] of Object.entries(c)) need[k] = (need[k] ?? 0) + (v ?? 0); };
  const startTools = s.equipment.map((x) => x.defId).sort().join();
  const stockpile = costEntries(FUTURE_COST).reduce((n, [k, v]) => (k === 'gold' ? n : n + v), 0);
  const costSum = (c: Cost) => Object.values(c).reduce((n: number, v) => n + (v ?? 0), 0);
  /** Cheapest depot upgrade the depot panel offers, while storage is too small to hold the Territory 11 stockpile. */
  const depotUpgrade = () => {
    if (storageCapacity(s) >= stockpile + 100) return null;
    const options = RUINS.filter((r) => r.function === 'depot' && isRestored(s, r.id) && s.ruins[r.id].level < r.prototypeMaxLevel)
      .map((r) => ({ id: r.id, cost: ruinUpgradeCost(r, s.ruins[r.id].level + 1), key: projectKey.ruinUpgrade(r.id, s.ruins[r.id].level + 1) }));
    return options.sort((a, b) => costSum(a.cost) - costSum(b.cost))[0] ?? null;
  };
  let storageUpgrades = 0;
  let cycles = 0;
  for (const next of [...TERRITORIES.slice(1), undefined]) {
    const done = () => (next ? s.territories[next.id].unlocked : futureRequirements(s).every((r) => r.done));
    while (!done()) {
      assert(++cycles < 700, `stuck before ${next?.id ?? futureRequirements(s).filter((r) => !r.done).map((r) => r.label).join(', ')}`);
      const prev = next ? TERRITORIES[next.index - 2].id : LAST_TERRITORY;
      for (const r of requiredRuins(prev)) if (ruinHidden(s, r.id)) uncover(e, HIDDEN_RUIN[r.id]);
      if (POST_REQUIRED.includes(prev) && !isDiscovered(s, HIDDEN_POST[prev])) uncover(e, HIDDEN_POST[prev]);
      const crossings = next ? gateStatus(s, next.id).connections : CONNECTIONS.filter((c) => c.requiredFor === 'future');
      for (const c of crossings) if (HIDDEN_CONNECTION[c.id] && !isDiscovered(s, HIDDEN_CONNECTION[c.id])) uncover(e, HIDDEN_CONNECTION[c.id]);
      if (next && exitHidden(s, next.id)) uncover(e, HIDDEN_EXIT[next.id]);
      if (!next && !isDiscovered(s, FUTURE_EXIT)) uncover(e, FUTURE_EXIT);
      for (const a of AREAS) if (s.territories[a.territory].unlocked && HIDDEN_AREA[a.id] && !isDiscovered(s, HIDDEN_AREA[a.id])) uncover(e, HIDDEN_AREA[a.id]);
      const need: Record<string, number> = {};
      if (next) {
        const g = gateStatus(s, next.id);
        for (const r of g.missing) addCost(need, remainingCost(r.cost, contributedTo(r.id)));
        if (g.postMissing) addCost(need, remainingCost(TERRITORY[prev].travelPost.cost, s.projects[projectKey.post(prev)] ?? {}));
        for (const c of g.connectionsMissing) addCost(need, remainingCost(c.cost, s.connections[c.id]?.contributed ?? {}));
        if (g.restorationsDone) addCost(need, g.remaining);
      } else {
        for (const r of requiredRuins(prev)) if (!isRestored(s, r.id)) addCost(need, remainingCost(r.cost, contributedTo(r.id)));
        if (!s.travelPosts[prev]) addCost(need, remainingCost(TERRITORY[prev].travelPost.cost, s.projects[projectKey.post(prev)] ?? {}));
        for (const c of crossings) if (!s.connections[c.id]?.restored) addCost(need, remainingCost(c.cost, s.connections[c.id]?.contributed ?? {}));
        const up = Object.keys(need).length === 0 ? depotUpgrade() : null;
        if (up) addCost(need, remainingCost(up.cost, s.projects[up.key] ?? {}));
        else if (Object.keys(need).length === 0) addCost(need, FUTURE_COST);
      }
      const live = Object.values(s.nodes).filter((n) => !n.depleted && s.territories[n.territory].unlocked && e.isNodeActive(n));
      assert(live.every((n) => toolForNode(s, NODE_TYPES[n.typeId]).ok), 'every live node workable');
      const gatherable = new Set(live.map((n) => NODE_TYPES[n.typeId].resource));
      const short = RESOURCE_IDS.filter((r) => (need[r] ?? 0) > have(r) && gatherable.has(r));
      const targets = new Set<string>(short.length ? short : gatherable);
      for (const n of live) {
        if (backpackFree(s) <= 0) break;
        if (!targets.has(NODE_TYPES[n.typeId].resource)) continue;
        for (let k = 0; !n.depleted && backpackFree(s) > 0 && k < 100; k++) {
          if (e.strike(n) === 0 && backpackFree(s) < 5) { atDepot(e); e.depositAll(); }
        }
      }
      atDepot(e);
      e.depositAll();
      const mill = s.manufacturing['willow-sawmill'];
      if (mill && (need.planks ?? 0) > have('planks')) {
        e.interaction = { kind: 'ruin', id: 'willow-sawmill', x: RUIN['willow-sawmill'].x, z: RUIN['willow-sawmill'].z } as Interaction;
        e.manufactureDeposit('willow-sawmill', 'wood', 200, 'both');
        processManufacturing(s, 600, mill.lastProcessed);
        e.manufactureCollect('willow-sawmill', 'planks', 999);
        atDepot(e);
        e.depositAll();
      }
      if ((need.gold ?? 0) > s.gold || storageFree(s) < 60) {
        for (const r of RESOURCE_IDS) {
          const surplus = (s.storage[r] ?? 0) - (need[r] ?? 0);
          if (surplus > 0 && BALANCE.market.sell[r]) e.sell(r, surplus);
        }
      }
      for (const r of requiredRuins(prev)) if (!isRestored(s, r.id)) e.restoreRuin(r.id);
      if (POST_REQUIRED.includes(prev) && !s.travelPosts[prev]) e.restorePost(prev);
      for (const c of crossings) if (!s.connections[c.id]?.restored) e.restoreConnection(c.id);
      const up = next ? null : depotUpgrade();
      if (up && requiredRuins(prev).every((r) => isRestored(s, r.id)) && e.upgradeRuin(up.id) && !s.projects[up.key]) storageUpgrades++;
      finishDialogue(e);
      if (next && gateStatus(s, next.id).restorationsDone) e.contribute(next.id);
      s.worldTime += 120;
      e.update(0.05);
    }
  }
  for (const t of TERRITORIES) assert(s.territories[t.id].unlocked, `${t.id} unlocked`);
  eq(TERRITORIES.length, 10, 'ten territories played through');
  assert(storageUpgrades > 0 && storageCapacity(s) >= stockpile, `storage grew through ${storageUpgrades} depot upgrades to hold the ${stockpile}-item Territory 11 stockpile`);
  for (const a of AREAS) assert(!areaHidden(s, a.id), `${a.id} found by clearing its growth`);
  for (const n of Object.values(s.nodes)) {
    if (NODE_TYPES[n.typeId].renewable) continue;
    for (let k = 0; !n.depleted && k < 300; k++) {
      if (backpackFree(s) < 5) {
        atDepot(e);
        e.depositAll();
        if (storageFree(s) < 60) for (const r of RESOURCE_IDS) if ((s.storage[r] ?? 0) > 0 && BALANCE.market.sell[r]) e.sell(r, s.storage[r]!);
        if (backpackFree(s) < 5) e.state.backpack = {};
      }
      e.strike(n);
    }
    assert(n.depleted, `${n.id} cleared with stone tools`);
  }
  for (const d of DISCOVERIES) assert(isDiscovered(s, d.id), `${d.id} discovered`);
  eq(s.equipment.map((x) => x.defId).sort().join(), startTools, 'still only the starting tools and the Old Man\'s pickaxe');
  const loaded = roundTrip(s);
  eq(Object.keys(loaded.discoveries).length, DISCOVERIES.length, 'all discoveries persist');
  assert(Object.values(loaded.nodes).every((n) => NODE_TYPES[n.typeId].renewable || n.depleted), 'cleared land stays cleared');
});

console.log('\nSaves');
test('v1 save migrates without loss or duplication', () => {
  const covering = new Set(Object.values(DISCOVERY_NODES).flat());
  const [nGone, nPartial] = NODES.filter((n) => n.territory === 'ironvale' && !NODE_TYPES[n.type].renewable && !covering.has(n.id)).map((n) => n.id);
  const v1 = {
    version: 1, worldTime: 500, gold: 321,
    player: { x: 2, z: 4, rot: 0 },
    backpack: { wood: 12 }, storage: { stone: 40, wheat: 5 },
    nodes: {
      [nGone]: { depleted: true, respawnAt: null, remaining: 0, progress: 7 },
      [nPartial]: { depleted: false, remaining: 2, progress: 2, respawnAt: null },
    },
    sites: { 'site-1': { lots: ['b-1', null] }, 'site-2': { lots: ['b-2', 'b-2'] } },
    buildings: {
      'b-1': { uid: 'b-1', defId: 'cottage', siteId: 'site-1', lots: [0], level: 2 },
      'b-2': { uid: 'b-2', defId: 'warehouse', siteId: 'site-2', lots: [0, 1], level: 1 },
    },
    farm: { stage: 'growing', plantedAt: 480 },
    territories: { home: { unlocked: true, contributed: {} }, northMeadow: { unlocked: true, contributed: { wood: 100, stone: 75, gold: 100 } } },
    settings: { sound: false, music: true, soundVolume: 0.5, musicVolume: 0.2, zoom: 1.1 },
    equipment: [{ uid: 'eq-axe', defId: 'stoneAxe', rarity: 'common', enhancement: 0, rolled: {} }],
    loadout: { axe: 'eq-axe', pickaxe: 'eq-pickaxe', backpack: 'eq-backpack' },
  };
  const s = restoreSave(v1);
  eq(s.version, SAVE_VERSION, 'version');
  eq(s.gold, 321, 'gold');
  eq(s.backpack.wood, 12, 'backpack');
  eq(s.storage.stone, 40, 'storage');
  assert(!s.nodes[nGone].depleted, 'old Ironvale growth is replaced by the new village overgrowth');
  eq(s.nodes[nPartial].remaining, NODE_TYPES[s.nodes[nPartial].typeId].quantity, 'partial node reset to new scale');
  eq(Object.keys(s.buildings).length, 2, 'buildings kept, not duplicated');
  eq(s.buildings['b-1'].level, 2, 'level kept');
  eq(s.buildings['b-1'].siteId, 'home-plot-l1', 'cottage moved to a new large plot');
  eq(s.buildings['b-2'].siteId, 'home-plot-l2', 'warehouse moved to the other large plot');
  eq(lotStatus(s, 'home-plot-l1', 0), 'occupied', 'occupied lot');
  assert(s.lots[lotKey('home-plot-l2', 1)].prepared, 'double lot migrated as prepared');
  eq(s.buildings['b-2'].lots.join(), '0', 'the warehouse now fills one lot');
  eq(lotStatus(s, 'home-plot-l2', 1), 'prepared', 'its second lot is released, ready to build');
  assert(!siteHidden(s, 'home-plot-l1') && !siteHidden(s, 'home-plot-l2'), 'relocated plots are revealed');
  eq(s.farms['home-farm-west'].stage, 'growing', 'farm kept as the Western Farmland');
  assert(isRestored(s, 'home-farm-west'), 'Western Farmland restored');
  assert(s.territories.northMeadow.unlocked, 'Northbrook stays unlocked');
  for (const r of requiredRuins('home')) assert(isRestored(s, r.id), `${r.id} counts as restored`);
  assert(s.travelPosts.home, 'Home Travel Post counts as restored');
  assert(!s.territories.oakwood.unlocked, 'new territories locked');
  eq(s.settings.sound, false, 'settings kept');
  eq(s.equipment.filter((x) => x.defId === 'stoneAxe').length, 1, 'no duplicate starter tools');
  eq(s.equipment.filter((x) => x.defId === 'stonePickaxe').length, 1, 'exactly one pickaxe');
  assert(s.story.done.opening && s.story.done.tutorialEnd, 'introduction skipped');
  assert(!s.story.done.banner, 'banner conversation still available');
  eq(`${s.player.x},${s.player.z}`, `${BALANCE.player.spawn.x},${BALANCE.player.spawn.z}`, 'moved to the new arrival point');
  const again = roundTrip(s);
  eq(Object.keys(again.buildings).length, 2, 'stable after second load');
  eq(again.equipment.length, s.equipment.length, 'no tools added on reload');
});

test('v2 round trip keeps everything', () => {
  const e = fresh();
  rich(e);
  unlockThrough(e, 'stonehill');
  e.restoreRuin('ruin-stone-workshop');
  e.upgradeArea('home-quarry');
  const s = roundTrip(e.state);
  assert(s.territories.stonehill.unlocked, 'territory');
  eq(s.ruins['ruin-stone-workshop'].level, 1, 'ruin');
  eq(s.areas['home-quarry'], 2, 'area');
  eq(EQUIPMENT[s.equipment.find((x) => x.uid === s.loadout.pickaxe)!.defId].id, 'stonePickaxe', 'stone pickaxe still equipped');
  eq(s.storage.wood, e.state.storage.wood, 'no resource duplication');
});

console.log('\nPhase 1C: contributions');
const half = (c: Cost): Cost => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Math.floor((v ?? 0) / 2)]));
function setExact(e: GameEngine, c: Cost) {
  e.state.storage = {};
  e.state.backpack = {};
  e.state.gold = 0;
  for (const [k, v] of Object.entries(c)) {
    if (k === 'gold') e.state.gold = v ?? 0;
    else e.state.storage[k as ResourceId] = v ?? 0;
  }
}
const noNegatives = (s: GameState) =>
  [...Object.values(s.storage), ...Object.values(s.backpack), s.gold].every((v) => (v ?? 0) >= 0);

function partialFlow(name: string, cost: Cost, act: (e: GameEngine) => boolean, done: (s: GameState) => boolean, setup: (e: GameEngine) => void) {
  test(`${name}: partial funding persists, completes once covered, never over-charges`, () => {
    const e = fresh();
    setup(e);
    setExact(e, half(cost));
    assert(act(e), 'partial delivery accepted');
    assert(!done(e.state), 'not complete after half');
    assert(noNegatives(e.state), 'no negative inventory');
    const e2 = new GameEngine(roundTrip(e.state));
    assert(!done(e2.state), 'still incomplete after reload');
    assert(!act(e2), 'nothing left to give is refused');
    rich(e2, 5000);
    const before = { ...e2.state.storage, gold: e2.state.gold };
    assert(act(e2), 'final delivery');
    assert(done(e2.state), 'complete');
    for (const [k, v] of Object.entries(cost)) {
      const spent = (before[k as keyof typeof before] ?? 0) - (k === 'gold' ? e2.state.gold : e2.state.storage[k as ResourceId] ?? 0);
      eq(spent, (v ?? 0) - Math.floor((v ?? 0) / 2), `${k} charged only the remainder`);
    }
  });
}

partialFlow('building construction', buildingCost('cottage', 1),
  (e) => e.build('home-plot-s2', [0], 'cottage'),
  (s) => Object.values(s.buildings).some((b) => b.siteId === 'home-plot-s2'),
  (e) => { rich(e); clearLot(e, 'home-plot-s2', 0); e.preparePlot('home-plot-s2', 0); });

partialFlow('building upgrade', buildingCost('cottage', 2),
  (e) => e.upgrade(Object.keys(e.state.buildings)[0]),
  (s) => Object.values(s.buildings)[0].level === 2,
  (e) => { rich(e); clearLot(e, 'home-plot-s2', 0); e.preparePlot('home-plot-s2', 0); e.build('home-plot-s2', [0], 'cottage'); });

partialFlow('ruin restoration', RUIN['home-depot'].cost,
  (e) => e.restoreRuin('home-depot'),
  (s) => s.ruins['home-depot'].level === 1, () => {});

partialFlow('ruin upgrade', ruinUpgradeCost(RUIN['home-depot'], 2),
  (e) => e.upgradeRuin('home-depot'),
  (s) => s.ruins['home-depot'].level === 2,
  (e) => { rich(e); e.restoreRuin('home-depot'); });

partialFlow('area upgrade', areaUpgradeCost(AREA['home-quarry'], 2),
  (e) => e.upgradeArea('home-quarry'),
  (s) => s.areas['home-quarry'] === 2, () => {});

partialFlow('travel post', TERRITORY.home.travelPost.cost,
  (e) => e.restorePost('home'),
  (s) => s.travelPosts.home, () => {});

partialFlow('territory unlock', TERRITORY.northMeadow.unlockCost,
  (e) => e.contribute('northMeadow'),
  (s) => s.territories.northMeadow.unlocked,
  (e) => { rich(e); restoreAllRequired(e, 'home'); });

test('custom single-resource delivery gives only that resource, capped', () => {
  const e = fresh();
  rich(e, 1000);
  const need = RUIN['home-depot'].cost.wood ?? 0;
  assert(e.restoreRuin('home-depot', { key: 'wood', amount: 7 }), 'deliver 7 wood');
  eq(e.state.ruins['home-depot'].contributed.wood, 7, 'seven wood recorded');
  eq(e.state.ruins['home-depot'].contributed.stone ?? 0, 0, 'no stone taken');
  assert(e.restoreRuin('home-depot', { key: 'wood', amount: 99999 }), 'deliver rest of wood');
  eq(e.state.ruins['home-depot'].contributed.wood, need, 'never over-contributed');
  eq(e.state.storage.wood, 1000 - need, 'wood charged exactly once');
});

test('buildings keep working while an upgrade is being funded', () => {
  const e = fresh();
  rich(e);
  e.restoreRuin('home-depot');
  const cap = storageCapacity(e.state);
  setExact(e, half(ruinUpgradeCost(RUIN['home-depot'], 2)));
  assert(e.upgradeRuin('home-depot'), 'partial upgrade');
  eq(e.state.ruins['home-depot'].level, 1, 'still level 1');
  eq(storageCapacity(e.state), cap, 'level 1 capacity kept');
  assert(e.state.projects[projectKey.ruinUpgrade('home-depot', 2)], 'funds stored under level-2 key');
});

test('a planned building reserves its lot and refunds on cancel', () => {
  const e = fresh();
  rich(e);
  clearLot(e, 'home-plot-l2', 0); clearLot(e, 'home-plot-l2', 1);
  e.preparePlot('home-plot-l2', 0); e.preparePlot('home-plot-l2', 1);
  setExact(e, { wood: 5 });
  assert(e.build('home-plot-l2', [0], 'cottage'), 'partial cottage plan');
  rich(e);
  assert(!e.build('home-plot-l2', [0], 'warehouse'), 'other plan blocked on reserved lot');
  assert(e.build('home-plot-l2', [1], 'warehouse'), 'the neighbouring lot stays free for any building');
  const key = projectKey.build('home-plot-l2', [0], 'cottage');
  const wood = e.state.storage.wood!;
  assert(e.cancelBuild(key), 'cancel');
  eq(e.state.storage.wood! + (e.state.backpack.wood ?? 0), wood + 5, 'wood refunded');
  assert(!e.state.projects[key], 'plan removed');
  assert(e.build('home-plot-l2', [0], 'warehouse'), 'lot free again');
});

console.log('\nPhase 1C: market, depots, pack');
test('market sells from the chosen inventory', () => {
  const e = fresh();
  e.state.ruins['home-market'].level = 1;
  e.state.gold = 0;
  e.state.backpack = { wood: 10 };
  e.state.storage = { wood: 20 };
  assert(e.sell('wood', 4, 'backpack'), 'sell from backpack');
  eq(e.state.backpack.wood, 6, 'backpack reduced'); eq(e.state.storage.wood, 20, 'storage untouched');
  assert(e.sell('wood', 5, 'storage'), 'sell from storage');
  eq(e.state.storage.wood, 15, 'storage reduced'); eq(e.state.backpack.wood, 6, 'backpack untouched');
  assert(e.sell('wood', 10, 'both'), 'sell from both');
  eq(e.state.backpack.wood, 0, 'backpack first'); eq(e.state.storage.wood, 11, 'then storage');
  assert(e.sell('wood', 999, 'both'), 'sell more than held');
  eq(e.state.storage.wood, 0, 'emptied, never negative');
  eq(e.state.gold, (4 + 5 + 10 + 11) * BALANCE.market.sell.wood, 'paid unchanged price');
  assert(!e.sell('wood', 1, 'both'), 'nothing left');
});

test('deposits only at a depot; custom amounts; shared storage everywhere', () => {
  const e = fresh();
  e.state.backpack = { wood: 30, stone: 10 };
  e.state.storage = {};
  e.interaction = null;
  assert(!e.depositAll(), 'refused away from a depot');
  eq(e.state.backpack.wood, 30, 'nothing moved');
  atDepot(e);
  assert(e.deposit('wood', 12), 'custom deposit');
  eq(e.state.backpack.wood, 18, 'twelve left the pack'); eq(e.state.storage.wood, 12, 'twelve stored');
  eq(e.state.storage.stone ?? 0, 0, 'other resources untouched');
  const stored = { ...e.state.storage };
  rich(e);
  unlockThrough(e, 'northMeadow');
  e.state.storage = stored;
  e.state.backpack = { stone: 10 };
  e.state.ruins['ruin-north-depot'].level = 1;
  e.interaction = { kind: 'ruin', id: 'ruin-north-depot', x: 0, z: 0 };
  assert(e.depositAll(), 'regional depot deposits');
  eq(e.state.storage.wood, 12, 'same shared storage at every depot');
  e.state.ruins['ruin-north-depot'].level = 0;
  e.state.backpack = { stone: 1 };
  assert(!e.depositAll(), 'damaged depot refuses');
});

test('pack shows only discovered resources and capacity changes lose nothing', () => {
  const e = fresh();
  const d = discoveredResources(e.state);
  assert(d.includes('wood') && !d.includes('hardwood'), 'only home resources at start');
  e.state.backpack = { wood: 180 };
  const s = roundTrip(e.state);
  eq(s.backpack.wood, 180, 'over-capacity backpack kept after load');
  const e2 = new GameEngine(s);
  assert(backpackFree(e2.state) <= 0, 'gathering paused while over capacity');
});

console.log('\nPhase 1C: Tailor, saves, stats');
test("Tailor's Workshop is the only backpack upgrade and scales over 20 levels", () => {
  const e = fresh();
  rich(e);
  unlockThrough(e, 'oakwood');
  const base = backpackCapacity(e.state);
  eq(base, 100, 'base capacity 100');
  assert(e.restoreRuin('ruin-oak-tailor'), 'restore tailor');
  eq(backpackCapacity(e.state), base + tailorCapacity(1), 'level 1 bonus');
  for (let l = 2; l <= 5; l++) assert(e.upgradeRuin('ruin-oak-tailor'), `upgrade ${l}`);
  eq(backpackCapacity(e.state), base + tailorCapacity(5), 'level 5 bonus');
  eq(BALANCE.tailorIncrements.length, 20, 'increments for 20 levels');
  eq(RUIN['ruin-oak-tailor'].maxLevel, 20, 'max level 20');
  for (const r of RUINS.filter((x) => x.kind === 'cottage')) eq(r.bonuses?.length ?? 0, 0, `${r.id} has no bonus`);
});

test('v2 save migrates to v3 with projects, stats and an over-full backpack intact', () => {
  const e = fresh();
  rich(e);
  e.restoreRuin('home-depot');
  e.upgradeRuin('home-depot');
  const v2 = JSON.parse(JSON.stringify(e.state));
  v2.version = 2;
  delete v2.projects; delete v2.connections; delete v2.stats;
  v2.backpack = { wood: 250 };
  const s = restoreSave(v2);
  eq(s.version, SAVE_VERSION, 'upgraded version');
  eq(s.backpack.wood, 250, 'no backpack loss');
  assert(s.projects && Object.keys(s.projects).length === 0, 'empty projects');
  for (const c of CONNECTIONS) eq(s.connections[c.id].restored, false, `${c.id} closed`);
  eq(s.stats.upgradesCompleted, 1, 'stats derived from existing progress');
  eq(s.ruins['home-depot'].level, 2, 'ruin level kept');
});

test('kingdom stats count real events', () => {
  const e = fresh();
  rich(e);
  clearLot(e, 'home-plot-s2', 0);
  e.preparePlot('home-plot-s2', 0);
  e.build('home-plot-s2', [0], 'cottage');
  e.upgrade(Object.keys(e.state.buildings)[0]);
  eq(e.state.stats.buildingsBuilt, 1, 'built');
  eq(e.state.stats.upgradesCompleted, 1, 'upgraded');
  const before = e.state.stats.nodesCleared;
  const n = Object.values(e.state.nodes).find((x) => !x.depleted && !NODE_TYPES[x.typeId].renewable && toolForNode(e.state, NODE_TYPES[x.typeId]).ok)!;
  e.state.backpack = {};
  for (let k = 0; !n.depleted && k < 200; k++) e.strike(n);
  assert(n.depleted, 'node cleared');
  eq(e.state.stats.nodesCleared, before + 1, 'permanent clear counted');
});

console.log('\nPhase 1C: connections');
test("Miller's Trail cannot open early and works both ways once restored", () => {
  const c = CONNECTION['conn-millers-trail'];
  const e = fresh();
  rich(e);
  unlockThrough(e, 'northMeadow');
  assert(!e.restoreConnection(c.id), 'refused while Oakwood locked');
  eq(Object.keys(e.state.connections[c.id].contributed).length, 0, 'nothing taken');
  const mid = { x: (c.corridor.minX + c.corridor.maxX) / 2, z: (c.corridor.minZ + c.corridor.maxZ) / 2 };
  const unlocked = (t: TerritoryId) => e.state.territories[t].unlocked;
  assert(!isInsideWalkable(mid.x, mid.z, 0.5, unlocked), 'trail not walkable before');
  unlockThrough(e, 'oakwood');
  setExact(e, half(c.cost));
  assert(e.restoreConnection(c.id), 'partial');
  assert(!e.state.connections[c.id].restored, 'not yet');
  const e2 = new GameEngine(roundTrip(e.state));
  rich(e2);
  assert(e2.restoreConnection(c.id), 'finish');
  assert(e2.state.connections[c.id].restored, 'restored');
  const all = (t: TerritoryId) => e2.state.territories[t].unlocked;
  const road = [c.corridor];
  for (let z = c.ends[0].z; z >= c.ends[1].z; z -= 0.5) assert(isInsideWalkable(c.ends[0].x, z, 0.5, all, road), `walkable south at z ${z}`);
  for (let z = c.ends[1].z; z <= c.ends[0].z; z += 0.5) assert(isInsideWalkable(c.ends[1].x, z, 0.5, all, road), `walkable north at z ${z}`);
  const again = roundTrip(e2.state);
  assert(again.connections[c.id].restored, 'permanent after reload');
});

test('atlas: 5 communities x 20 slots, only the ten built territories defined', () => {
  assert(COMMUNITIES.length === 5, 'five communities');
  assert(COMMUNITIES.reduce((a, c) => a + c.slots, 0) === 100, '100 planned slots');
  const defined = COMMUNITIES.flatMap((c) => c.territories);
  assert(defined.length === 10 && TERRITORIES.every((t) => defined.includes(t.id)), 'exactly the ten territories');
  assert(MAP_TERRITORIES.length === 10 && TERRITORIES.every((t) => MAP_TERRITORIES.some((m) => m.territory === t.id)), 'every territory on the map');
});

test('terrain: built places stay flat, bridges stay above water', () => {
  const spots = [
    ...STRUCTURES.map((x) => ({ x: x.x, z: x.z, id: x.id })),
    ...RUINS.map((r) => ({ x: r.x, z: r.z, id: r.id })),
    ...SITES.flatMap((site) => siteLots(site).map((l) => ({ ...lotCenter(site, l), id: `${site.id}:${l}` }))),
    ...TERRITORIES.map((t) => ({ ...t.travelPost, id: `post-${t.id}` })),
  ];
  for (const p of spots) assert(Math.abs(heightAt(p.x, p.z)) < 0.35, `${p.id} sits on level ground (${heightAt(p.x, p.z).toFixed(2)})`);
  for (const b of [BRIDGE, TIMBER_BRIDGE, OAK_BRIDGE, { ...TIMBER_BRIDGE, ...TERRITORY.oakgrove.gate!.bridge! }]) {
    for (let dz = -b.length / 2; dz <= b.length / 2; dz += 0.5) assert(walkHeightAt(b.x, b.z + dz) >= 0.18, `bridge walkway at z ${b.z + dz}`);
  }
  for (const n of NODES) assert(Math.abs(heightAt(n.x, n.z)) < 1.6, `node ${n.id} reachable height`);
});

test('geography: Oakwood is entered only by its east road, never straight north', () => {
  const g = TERRITORY.oakwood.gate!;
  assert(g.exit === 'east' && g.x === 30, 'east exit');
  const open = (t: TerritoryId) => t !== 'stonehill' && t !== 'ironvale';
  for (let z = -76; z >= -86; z -= 1) assert(!isInsideWalkable(0, z, 0.5, open), `no central shortcut at z ${z}`);
  for (let z = g.corridor.maxZ - 0.5; z >= g.corridor.minZ + 0.5; z -= 1) assert(isInsideWalkable(30, z, 0.5, open), `east road walkable at z ${z}`);
  const shut = (t: TerritoryId) => t === 'home' || t === 'northMeadow';
  assert(!isInsideWalkable(30, g.barrierZ - 6, 0.5, shut), 'road closed while Oakwood is locked');
  for (const st of ['stonehill', 'ironvale'] as const) assert(TERRITORY[st].gate!.exit === 'north', `${st} central exit`);
});

console.log('\nPhase 1D: overgrowth & discovery');
const BEFORE_1D: Partial<Record<TerritoryId, number>> = { home: 95, northMeadow: 101, oakwood: 106, stonehill: 110, ironvale: 104, willowbrook: 104 };
const permanent = (t: TerritoryId) => NODES.filter((n) => n.territory === t && !NODE_TYPES[n.type].renewable);
const nearby = (e: GameEngine, x: number, z: number) => {
  e.state.player.x = x;
  e.state.player.z = z;
  return (e as unknown as { interactables(): Interaction[] }).interactables().filter((it) => Math.hypot(it.x - x, it.z - z) < 0.01);
};
const EXPANSION_PLOTS = ['oak-plot-s1', 'oak-plot-s2', 'oak-plot-l1', 'stone-plot-s1', 'stone-plot-s2', 'stone-plot-l1', 'village-plot-s4', 'village-plot-l3'];

test('permanent growth is at least 1.8x denser in every territory', () => {
  for (const t of TERRITORIES.filter((x) => BEFORE_1D[x.id] !== undefined)) {
    const n = permanent(t.id).length;
    assert(n >= BEFORE_1D[t.id]! * 1.8, `${t.id}: ${n} vs ${BEFORE_1D[t.id]} before`);
  }
  eq(new Set(NODES.map((n) => n.id)).size, NODES.length, 'unique ids');
});

test('209 discoveries, each buried under stone-tool growth in its own territory', () => {
  eq(DISCOVERIES.length, 209, 'discovery count');
  const per = Object.fromEntries(TERRITORIES.map((t) => [t.id, DISCOVERIES.filter((d) => d.territory === t.id).length]));
  eq(TERRITORIES.map((t) => per[t.id]).join(), '20,16,17,15,24,21,21,23,22,30', 'discoveries per territory');
  for (const d of DISCOVERIES) {
    const ids = DISCOVERY_NODES[d.id];
    assert(ids.length >= (d.id === BANNER_DISCOVERY ? 1 : 3), `${d.id} has covering growth (${ids.length})`);
    for (const id of ids) {
      const n = NODES.find((x) => x.id === id)!;
      eq(n.territory, d.territory, `${id} in ${d.territory}`);
      assert(!NODE_TYPES[n.type].renewable, `${id} is permanent`);
      assert(!NODE_TYPES[n.type].requiredTier || NODE_TYPES[n.type].requiredTier === 'stone', `${id} stone tier`);
    }
  }
  eq(DISCOVERIES.filter((d) => d.kind === 'exit').length, 9, 'one hidden exit per gate');
  for (const t of TERRITORIES.slice(1)) assert(HIDDEN_EXIT[t.id], `${t.id} entrance is hidden`);
});

test('undiscovered plots, ruins and exits are invisible to every action', () => {
  const e = hiddenWorld();
  rich(e);
  for (const t of TERRITORIES) e.state.territories[t.id].unlocked = t.id === 'home';
  const site = SITES.find((x) => x.id === 'home-plot-l1')!;
  assert(siteHidden(e.state, site.id), 'plot hidden');
  eq(nearby(e, site.x, site.z).filter((i) => i.kind === 'site').length, 0, 'no site prompt');
  assert(!e.preparePlot(site.id, 0) && !e.build(site.id, [0], 'cottage'), 'cannot prepare or build');
  const ruin = RUIN['home-depot'];
  assert(ruinHidden(e.state, ruin.id), 'depot hidden');
  eq(nearby(e, ruin.x, ruin.z).filter((i) => i.kind === 'ruin').length, 0, 'no ruin prompt');
  assert(!e.restoreRuin(ruin.id), 'cannot restore');
  assert(!e.collidersSnapshot().some((c) => c.kind === 'rect' && Math.abs(c.x - ruin.x) < 0.01 && Math.abs(c.z - ruin.z) < 0.01), 'no ruin collider');
  const gate = TERRITORY.northMeadow.gate!;
  assert(exitHidden(e.state, 'northMeadow'), 'bridge hidden');
  eq(nearby(e, gate.x, gate.z).filter((i) => i.kind === 'gate').length, 0, 'no gate prompt');
  e.state.ruins[ruin.id].level = 1;
  for (const r of requiredRuins('home')) e.state.ruins[r.id].level = 1;
  e.state.travelPosts.home = true;
  assert(!e.contribute('northMeadow'), 'cannot contribute to a buried exit');
  eq(Object.keys(e.state.territories.northMeadow.contributed).length, 0, 'nothing taken');
});

test('clearing the last covering node reveals the feature with effect and message', () => {
  const e = introduced();
  const PLOT = 'home-plot-l1';
  const id = HIDDEN_SITE[PLOT];
  const events: string[] = [];
  e.onEvent((ev) => { if (ev.type === 'discover' || ev.type === 'toast') events.push(ev.type === 'toast' ? ev.text : `discover:${ev.id}`); });
  const nodes = DISCOVERY_NODES[id];
  for (const nid of nodes.slice(0, -1)) for (let k = 0; !e.state.nodes[nid].depleted && k < 300; k++) { e.state.backpack = {}; e.strike(e.state.nodes[nid]); }
  assert(siteHidden(e.state, PLOT), 'still hidden with one node left');
  const partial = roundTrip(e.state);
  assert(!partial.discoveries[id], 'partial clearing is not a discovery after reload');
  eq(nodes.slice(0, -1).filter((n) => partial.nodes[n].depleted).length, nodes.length - 1, 'partial clearing persists');
  const last = e.state.nodes[nodes[nodes.length - 1]];
  for (let k = 0; !last.depleted && k < 300; k++) { e.state.backpack = {}; e.strike(last); }
  assert(isDiscovered(e.state, id) && !siteHidden(e.state, PLOT), 'revealed');
  assert(events.includes(`discover:${id}`), 'discover effect fired');
  assert(events.some((t) => t === `Discovered: ${DISCOVERY_BY_ID[id].name}`), 'discovery message');
  assert(e.revealTimes.has(id), 'reveal animation scheduled');
  const site = SITES.find((x) => x.id === PLOT)!;
  eq(nearby(e, site.x, site.z).filter((i) => i.kind === 'site').length, 1, 'site now interactable');
  const loaded = roundTrip(e.state);
  assert(loaded.discoveries[id], 'discovery persists');
  const e2 = new GameEngine(loaded);
  e2.state.player.x = BALANCE.player.spawn.x;
  e2.state.player.z = BALANCE.player.spawn.z;
  for (let i = 0; i < 2000; i++) e2.update(0.5);
  for (const n of nodes) assert(e2.state.nodes[n].depleted, `${n} never regrows`);
  assert(!siteHidden(e2.state, PLOT), 'never re-hidden');
});

test('every discovery is achievable by clearing its growth', () => {
  const e = introduced();
  for (const t of TERRITORIES) e.state.territories[t.id].unlocked = true;
  for (const d of DISCOVERIES) {
    uncover(e, d.id);
    assert(isDiscovered(e.state, d.id), `${d.id} revealed`);
  }
  const t = territoryDiscoveries(e.state, 'stonehill');
  eq(`${t.found}/${t.total}`, '15/15', 'stonehill counts');
});

test('kingdom discovery counts per territory', () => {
  const e = introduced();
  for (const t of TERRITORIES) eq(territoryDiscoveries(e.state, t.id).found, 0, `${t.id} starts at zero`);
  uncover(e, HIDDEN_RUIN['home-depot']);
  const h = territoryDiscoveries(e.state, 'home');
  eq(`${h.found}/${h.total}`, '1/20', 'home after one');
  eq(DISCOVERIES.reduce((a, d) => a + (isDiscovered(e.state, d.id) ? 1 : 0), 0), 1, 'overall');
});

test('the Oakwood plots and later expansion plots can be prepared and built once found', () => {
  const e = fresh();
  rich(e);
  for (const t of TERRITORIES) e.state.territories[t.id].unlocked = true;
  for (const id of EXPANSION_PLOTS) {
    const site = SITES.find((x) => x.id === id);
    assert(site, `${id} exists`);
    assert(HIDDEN_SITE[id], `${id} starts hidden`);
    clearLot(e, id, 0);
    assert(e.preparePlot(id, 0), `${id} prepared`);
    assert(e.build(id, [0], 'cottage'), `${id} cottage built`);
    eq(lotStatus(e.state, id, 0), 'occupied', `${id} occupied`);
  }
  const extra = TERRITORIES.map((t) => EXPANSION_PLOTS.filter((id) => SITES.find((x) => x.id === id)!.territory === t.id).length);
  eq(extra.join(), '0,0,3,3,2,0,0,0,0,0', 'plots per territory');
  for (const id of HOME_SITE_IDS) assert(HIDDEN_SITE[id], `${id} starts hidden`);
});

test('v3 saves: worked-on features are revealed and their growth removed', () => {
  const base = JSON.parse(JSON.stringify(createInitialState()));
  delete base.discoveries;
  delete base.story;
  base.version = 3;
  base.territories.northMeadow.unlocked = true;
  delete base.ruins['home-depot'];
  base.ruins['ruin-storehouse'] = { level: 1, contributed: {} };
  base.ruins['ruin-north-cottage'] = { level: 0, contributed: { wood: 5 } };
  delete base.ruins['north-refuge-1'];
  base.sites['site-7'] = { lots: ['b-9', null] };
  base.buildings['b-9'] = { uid: 'b-9', defId: 'cottage', siteId: 'site-7', lots: [0], level: 3 };
  const s = restoreSave(base);
  eq(s.version, SAVE_VERSION, 'migrated');
  for (const id of [HIDDEN_EXIT.northMeadow, HIDDEN_RUIN['home-depot'], HIDDEN_RUIN['north-refuge-1'], HIDDEN_SITE['home-plot-l1']]) {
    assert(s.discoveries[id], `${id} revealed`);
    assert(DISCOVERY_NODES[id].every((n) => s.nodes[n].depleted), `${id} growth removed`);
  }
  assert(!s.discoveries[HIDDEN_RUIN['home-refuge-1']], 'untouched features stay hidden');
  eq(s.buildings['b-9'].level, 3, 'building kept');
  eq(s.buildings['b-9'].siteId, 'home-plot-l1', 'building moved to a new plot');
  eq(s.ruins['home-depot'].level, 1, 'restoration kept under the new name');
  eq(s.ruins['north-refuge-1'].contributed.wood, 5, 'partial restoration kept');
  const again = roundTrip(s);
  eq(Object.keys(again.discoveries).length, Object.keys(s.discoveries).length, 'stable on second load');
});

test('gathering works anywhere in the world, independent of what is drawn', () => {
  const e = fresh();
  for (const t of TERRITORIES) e.state.territories[t.id].unlocked = true;
  const far = NODES.find((n) => n.territory === 'ironvale' && n.type === 'rock')!;
  const node = e.state.nodes[far.id];
  e.state.player.x = far.x;
  e.state.player.z = far.z + 0.9;
  e.state.backpack = {};
  for (let i = 0; i < 400 && !node.depleted; i++) e.update(0.1);
  assert(node.progress > 0 || node.depleted, 'auto-gathering works 230 units from spawn');
});

test('visible main roads are never blocked by permanent growth outside discoveries', () => {
  const cover = new Set(Object.values(DISCOVERY_NODES).flat());
  const seg = (px: number, pz: number, [ax, az, bx, bz]: number[]) => {
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(px - ax - t * dx, pz - az - t * dz);
  };
  for (const n of NODES) {
    if (NODE_TYPES[n.type].renewable || cover.has(n.id)) continue;
    for (const p of PATHS) assert(seg(n.x, n.z, p) > 0.9, `${n.id} sits on a road`);
  }
});

// ---------- Phase 1E: adventure slots and characters ----------

function memoryStore(failOn?: (key: string) => boolean): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      if (failOn?.(k)) throw new Error('QuotaExceededError');
      data.set(k, v);
    },
    removeItem: (k) => void data.delete(k),
  };
}
const target = (store: KeyValueStore, slot: SlotId) => ({ saveGame: (st: GameState) => writeSlot(store, slot, st), saveSettings: (st: GameState['settings']) => void saveAppSettings(store, st) });
const hero = (name: string, appearance: Partial<Appearance> = {}) => ({ name, appearance: { ...DEFAULT_APPEARANCE, ...appearance } });
const permanentNode = (s: GameState, territory: TerritoryId = 'home') =>
  Object.values(s.nodes).find((n) => n.territory === territory && !NODE_TYPES[n.typeId].renewable && NODE_TYPES[n.typeId].tool === 'axe' && !n.depleted)!;
function legacyV4() {
  const s = createInitialState() as unknown as Record<string, unknown> & GameState;
  for (const d of DISCOVERIES.filter((d) => d.territory === 'home')) s.discoveries[d.id] = true;
  s.gold = 4321;
  s.worldTime = 5400;
  s.skills.character = { level: 7, xp: 12 };
  s.territories.northMeadow.unlocked = true;
  const cleared = Object.values(s.nodes).filter((n) => n.territory === 'ironvale' && !NODE_TYPES[n.typeId].renewable).slice(0, 25);
  for (const n of cleared) {
    n.depleted = true;
    n.remaining = 0;
  }
  s.settings = { ...s.settings, sound: false, musicVolume: 0.1 };
  const raw = JSON.parse(JSON.stringify(s)) as Record<string, unknown>;
  delete raw.character;
  raw.version = 4;
  return { raw, cleared: cleared.map((n) => n.id) };
}

test('all customisation lists offer five choices, hairstyles five per base model', () => {
  eq(HAIRSTYLES.male.length, 5, 'male hairstyles');
  eq(HAIRSTYLES.female.length, 5, 'female hairstyles');
  eq(FACES.male.length, 5, 'male faces');
  eq(FACES.female.length, 5, 'female faces');
  for (const [name, list] of [['hair colors', HAIR_COLORS], ['eye styles', EYE_STYLES], ['eye colors', EYE_COLORS], ['skin tones', SKIN_TONES]] as const) eq(list.length, 5, name);
  for (let i = 0; i < 200; i++) {
    const a = randomAppearance();
    for (const k of ['hair', 'hairColor', 'face', 'eyes', 'eyeColor', 'skin'] as const) assert(a[k] >= 0 && a[k] < 5, `random ${k} in range`);
  }
});

test('male and female heroes are created with their names and looks, and persist', () => {
  const store = memoryStore();
  const look: Appearance = { body: 'female', hair: 3, hairColor: 4, face: 2, eyes: 1, eyeColor: 3, skin: 4 };
  assert(createAdventure(store, 1, hero('Aldric')), 'slot 1 created');
  assert(createAdventure(store, 2, { name: 'Maren', appearance: look }), 'slot 2 created');
  const a = readSlot(store, 1)!;
  const b = readSlot(store, 2)!;
  eq(a.character.name, 'Aldric', 'male name');
  eq(a.character.appearance.body, 'male', 'male body');
  eq(b.character.name, 'Maren', 'female name');
  eq(JSON.stringify(b.character.appearance), JSON.stringify(look), 'female appearance restored exactly');
  const sums = listSlots(store);
  assert(sums[1].status === 'occupied' && sums[1].name === 'Maren' && sums[1].appearance.hair === 3, 'slot list shows the customised hero');
  eq(sums[2].status, 'empty', 'slot 3 empty');
});

test('character names and looks are sanitised on load', () => {
  const store = memoryStore();
  createAdventure(store, 1, hero('Ser <b>Tom</b>!!'));
  eq(readSlot(store, 1)!.character.name, 'Ser bTomb', 'name cleaned');
  assert(!/[<>!]/.test(readSlot(store, 1)!.character.name), 'markup characters stripped');
  const raw = JSON.parse(store.getItem(slotKey(1))!);
  raw.character = { name: '   ', appearance: { body: 'elf', hair: 99, skin: -1, eyes: 2.5 } };
  store.setItem(slotKey(1), JSON.stringify(raw));
  const c = readSlot(store, 1)!.character;
  eq(c.name, 'Settler', 'blank name falls back');
  eq(c.appearance.body, 'male', 'unknown body falls back');
  eq(c.appearance.hair, DEFAULT_APPEARANCE.hair, 'out of range hair falls back');
  eq(c.appearance.skin, DEFAULT_APPEARANCE.skin, 'negative skin falls back');
  eq(c.appearance.eyes, DEFAULT_APPEARANCE.eyes, 'fractional eyes falls back');
});

test('appearance is purely cosmetic: identical play gives identical results', () => {
  const plain = new GameEngine(createInitialState(hero('A', { body: 'male' })));
  const fancy = new GameEngine(createInitialState(hero('B', { body: 'female', hair: 4, face: 4, eyes: 4, skin: 0, eyeColor: 2, hairColor: 3 })));
  for (const e of [plain, fancy]) {
    const n = permanentNode(e.state);
    for (let i = 0; i < 40 && !n.depleted; i++) e.strike(n);
  }
  const strip = (s: GameState) => JSON.stringify({ ...s, character: null });
  eq(strip(plain.state), strip(fancy.state), 'state matches apart from the character');
  eq(backpackCapacity(plain.state), backpackCapacity(fancy.state), 'capacity');
  eq(JSON.stringify(plain.state.equipment), JSON.stringify(fancy.state.equipment), 'equipment');
});

test('three adventure slots stay independent with no data leaking between them', () => {
  const store = memoryStore();
  for (const [slot, name] of [[1, 'One'], [2, 'Two'], [3, 'Three']] as const) assert(createAdventure(store, slot, hero(name, { body: slot === 2 ? 'female' : 'male' })), `slot ${slot}`);
  const before2 = store.getItem(slotKey(2));
  const before3 = store.getItem(slotKey(3));

  const e1 = new GameEngine(readSlot(store, 1)!, target(store, 1));
  completeConversation(e1.state, 'opening');
  e1.state.gold = 999;
  e1.state.storage.wood = 300;
  e1.state.territories.northMeadow.unlocked = true;
  uncover(e1, DISCOVERIES.find((d) => d.territory === 'home')!.id);
  const n = permanentNode(e1.state);
  for (let i = 0; i < 40 && !n.depleted; i++) e1.strike(n);
  assert(n.depleted, 'node cleared in slot 1');
  assert(e1.save(), 'slot 1 saved');

  eq(store.getItem(slotKey(2)), before2, 'slot 2 untouched byte for byte');
  eq(store.getItem(slotKey(3)), before3, 'slot 3 untouched byte for byte');
  const s1 = readSlot(store, 1)!;
  const s2 = readSlot(store, 2)!;
  eq(s1.gold, 999, 'slot 1 gold');
  eq(s2.gold, BALANCE.start.gold, 'slot 2 gold');
  eq(s2.storage.wood ?? 0, 0, 'slot 2 storage');
  eq(s2.territories.northMeadow.unlocked, false, 'slot 2 territory');
  eq(Object.keys(s2.discoveries).length, Object.keys(createInitialState().discoveries).length, 'slot 2 discoveries');
  eq(s2.nodes[n.id].depleted, false, 'slot 2 node intact');
  assert(s1.nodes[n.id].depleted, 'slot 1 node stays cleared');

  const e2 = new GameEngine(s2, target(store, 2));
  e2.state.gold = 5;
  e2.save();
  eq(readSlot(store, 1)!.gold, 999, 'switching back: slot 1 unaffected by slot 2');
  const sums = listSlots(store);
  assert(sums[0].status === 'occupied' && sums[0].territoriesUnlocked === 2, 'slot 1 summary territories');
  assert(sums[1].status === 'occupied' && sums[1].territoriesUnlocked === 1 && sums[1].name === 'Two', 'slot 2 summary');
});

test('occupied slots can never be overwritten by a new adventure', () => {
  const store = memoryStore();
  createAdventure(store, 1, hero('Keeper'));
  const e = new GameEngine(readSlot(store, 1)!, target(store, 1));
  e.state.gold = 777;
  e.save();
  const before = store.getItem(slotKey(1));
  eq(createAdventure(store, 1, hero('Intruder')), null, 'creation refused');
  eq(store.getItem(slotKey(1)), before, 'save unchanged');
  store.setItem(slotKey(2), '{not json');
  eq(createAdventure(store, 2, hero('Intruder')), null, 'damaged slot is not overwritten either');
  eq(listSlots(store)[1].status, 'damaged', 'damaged slot reported');
  eq(readSlot(store, 2), null, 'damaged slot cannot be loaded');
});

test('deleting one adventure leaves the others and app settings intact', () => {
  const store = memoryStore();
  for (const slot of [1, 2, 3] as const) createAdventure(store, slot, hero(`H${slot}`));
  saveAppSettings(store, { ...createInitialState().settings, music: false });
  const keep1 = store.getItem(slotKey(1));
  const keep3 = store.getItem(slotKey(3));
  const app = store.getItem(APP_KEY);
  deleteSlot(store, 2);
  eq(listSlots(store)[1].status, 'empty', 'slot 2 empty');
  eq(store.getItem(slotKey(1)), keep1, 'slot 1 kept');
  eq(store.getItem(slotKey(3)), keep3, 'slot 3 kept');
  eq(store.getItem(APP_KEY), app, 'app settings kept');
  assert(createAdventure(store, 2, hero('Fresh')), 'freed slot can be reused');
  eq(readSlot(store, 2)!.gold, BALANCE.start.gold, 'reused slot starts fresh');
});

test('legacy single save migrates into slot 1 with all progress intact', () => {
  const store = memoryStore();
  const { raw, cleared } = legacyV4();
  store.setItem(LEGACY_SAVE_KEY, JSON.stringify(raw));
  eq(migrateLegacySave(store), 'migrated', 'migrated');
  eq(store.getItem(LEGACY_SAVE_KEY), null, 'original removed after validation');
  const s = readSlot(store, 1)!;
  eq(s.version, SAVE_VERSION, 'current version');
  eq(s.gold, 4321, 'gold');
  eq(s.worldTime, 5400, 'playtime');
  eq(s.skills.character.level, 7, 'level');
  eq(s.territories.northMeadow.unlocked, true, 'territory');
  for (const id of cleared) assert(!s.nodes[id].depleted, `${id} regrows with the rebuilt village`);
  for (const d of DISCOVERIES.filter((d) => d.territory === 'home')) assert(s.discoveries[d.id], `${d.id} still discovered`);
  eq(s.character.name, 'Settler', 'default name');
  eq(JSON.stringify(s.character.appearance), JSON.stringify(DEFAULT_APPEARANCE), 'default look');
  eq(loadAppData(store).settings.sound, false, 'legacy settings became app settings');
  eq(s.settings.musicVolume, 0.1, 'loaded adventure uses app settings');
  eq(listSlots(store)[1].status, 'empty', 'slot 2 untouched');
  eq(migrateLegacySave(store), 'none', 'running again does nothing');
  const sum = listSlots(store)[0];
  assert(sum.status === 'occupied' && sum.level === 7 && sum.playtimeSeconds === 5400 && sum.territoriesUnlocked === 2, 'slot summary from real data');
});

test('legacy save is kept when the slot copy cannot be written or read', () => {
  const blocked = memoryStore((k) => k.startsWith('halwick.adventure'));
  const { raw } = legacyV4();
  blocked.setItem(LEGACY_SAVE_KEY, JSON.stringify(raw));
  eq(migrateLegacySave(blocked), 'kept', 'write failure keeps original');
  assert(blocked.getItem(LEGACY_SAVE_KEY), 'original still there');
  eq(listSlots(blocked)[0].status, 'empty', 'no half-written slot');

  const junk = memoryStore();
  junk.setItem(LEGACY_SAVE_KEY, '{"version": 99}');
  eq(migrateLegacySave(junk), 'kept', 'unknown version kept');
  assert(junk.getItem(LEGACY_SAVE_KEY), 'unknown save not deleted');
});

test('v4 saves gain a default character without losing progress', () => {
  const { raw, cleared } = legacyV4();
  const s = restoreSave(raw);
  eq(s.character.name, 'Settler', 'name');
  eq(s.gold, 4321, 'gold');
  for (const id of cleared) assert(!s.nodes[id].depleted, 'old Ironvale clearings regrow with the rebuilt village');
  for (const d of DISCOVERIES.filter((d) => d.territory === 'home')) assert(DISCOVERY_NODES[d.id].every((n) => s.nodes[n].depleted), `${d.id} stays uncovered`);
  assert(s.story.done.opening && ownsPickaxe(s), 'introduction skipped with the pickaxe in hand');
});

test('automatic saving writes to the adventure slot', () => {
  const store = memoryStore();
  createAdventure(store, 2, hero('Auto'));
  const e = new GameEngine(readSlot(store, 2)!, target(store, 2));
  e.state.gold = 1234;
  for (let i = 0; i < Math.ceil(BALANCE.save.autosaveSeconds / 0.1) + 2; i++) e.update(0.1);
  const s = readSlot(store, 2)!;
  eq(s.gold, 1234, 'autosaved gold');
  assert(s.worldTime > 0, 'playtime advanced and saved');
  eq(listSlots(store)[0].status, 'empty', 'no other slot written');
});

test('save and return to title, then reopening, restores every adventure', () => {
  const store = memoryStore();
  createAdventure(store, 1, hero('First'));
  createAdventure(store, 3, hero('Third', { body: 'female', hair: 1 }));
  const e = new GameEngine(readSlot(store, 3)!, target(store, 3));
  const n = permanentNode(e.state);
  for (let i = 0; i < 40 && !n.depleted; i++) e.strike(n);
  e.updateSettings({ zoom: BALANCE.camera.zoom.max, sound: false });
  assert(e.save(), 'save before returning to title');

  const reopened = memoryStore();
  for (const [k, v] of store.data) reopened.setItem(k, v);
  const s3 = readSlot(reopened, 3)!;
  assert(s3.nodes[n.id].depleted, 'cleared node persisted');
  eq(s3.character.appearance.hair, 1, 'appearance persisted');
  eq(readSlot(reopened, 1)!.character.name, 'First', 'other adventure persisted');
  eq(readSlot(reopened, 1)!.settings.sound, false, 'settings are app-wide');
  assert(!('settings' in JSON.parse(reopened.getItem(slotKey(3))!)), 'adventure saves do not carry app settings');
  const sum = listSlots(reopened)[2];
  assert(sum.status === 'occupied' && sum.lastPlayed !== null, 'last played recorded');

  const failing = new GameEngine(readSlot(store, 1)!, { saveGame: () => false, saveSettings: () => {} });
  eq(failing.save(), false, 'a failed save is reported so the player is not sent to the title');
});

// ---------- Phase 1F: the founding settlement ----------
console.log('\nPhase 1F: introduction & founding settlement');
const walkTo = (e: GameEngine, x: number, z: number) => { e.state.player.x = x; e.state.player.z = z; e.update(0.05); };
const seconds = (e: GameEngine, sec: number) => { for (let t = 0; t < sec; t += 0.1) e.update(0.1); };

test('a new adventure starts with a stone axe, a 100-capacity backpack, no pickaxe and no gold', () => {
  const s = createInitialState();
  eq(s.equipment.map((x) => x.defId).sort().join(), 'basicBackpack,stoneAxe', 'starting kit');
  assert(s.equipment.some((x) => x.defId === 'stoneAxe'), 'stone axe');
  assert(!ownsPickaxe(s), 'no pickaxe');
  eq(s.equipment.filter((x) => EQUIPMENT[x.defId].slot !== 'backpack').length, 1, 'the axe is the only tool');
  eq(backpackCapacity(s), 100, 'backpack capacity');
  eq(s.gold, 0, 'no gold');
  eq(storageCapacity(s), 0, 'no shared storage yet');
  eq(Object.keys(s.storage).length, 0, 'storage empty');
});

test('the opening conversation pauses play, gives the pickaxe once and equips it', () => {
  const e = hiddenWorld();
  walkTo(e, OLD_MAN_SPOT.x, OLD_MAN_SPOT.z + 2);
  eq(talking(e), 'opening', 'starts on approach');
  const p = { ...e.state.player };
  e.input.keyDown('KeyW');
  seconds(e, 1);
  eq(`${e.state.player.x},${e.state.player.z}`, `${p.x},${p.z}`, 'movement paused during the conversation');
  e.input.keyUp('KeyW');
  assert(!ownsPickaxe(e.state), 'no reward before the end');
  const lines = CONVERSATIONS.opening.lines.length;
  for (let i = 1; i < lines; i++) { e.advanceDialogue(); eq(e.dialogue?.line, i, `line ${i}`); }
  e.advanceDialogue();
  assert(!e.dialogue, 'finished');
  assert(ownsPickaxe(e.state), 'pickaxe received');
  eq(EQUIPMENT[e.state.equipment.find((x) => x.uid === e.state.loadout.pickaxe)!.defId].id, 'stonePickaxe', 'equipped automatically');
  eq(storageCapacity(e.state), 100, "the Old Man's storage");
  const count = e.state.equipment.length;
  completeConversation(e.state, 'opening');
  assert(!grantPickaxe(e.state), 'granting again does nothing');
  eq(e.state.equipment.length, count, 'no duplicate');
  const e2 = new GameEngine(roundTrip(e.state));
  walkTo(e2, OLD_MAN_SPOT.x, OLD_MAN_SPOT.z + 2);
  assert(!e2.dialogue, 'no re-trigger after reload');
  eq(e2.state.equipment.length, count, 'no duplicate after reload');
  assert(e2.talk('oldMan'), 'he still chats when asked');
  eq(talking(e2), 'oldManChat', 'a friendly word, not the opening');
  finishDialogue(e2);
  eq(e2.state.equipment.length, count, 'chatting gives nothing');
});

test('a conversation left mid-way replays from the start after reload without rewards', () => {
  const e = hiddenWorld();
  walkTo(e, OLD_MAN_SPOT.x, OLD_MAN_SPOT.z + 2);
  e.advanceDialogue();
  const e2 = new GameEngine(roundTrip(e.state));
  assert(!e2.state.story.done.opening && !ownsPickaxe(e2.state), 'unfinished conversation grants nothing');
  walkTo(e2, OLD_MAN_SPOT.x, OLD_MAN_SPOT.z + 2);
  eq(talking(e2), 'opening', 'plays again');
  finishDialogue(e2);
  assert(ownsPickaxe(e2.state), 'pickaxe after finishing');
});

test('shared storage grows 0, 100, 200, 700 while the backpack stays at 100', () => {
  const e = hiddenWorld();
  eq(storageCapacity(e.state), 0, 'nothing at the start');
  walkTo(e, OLD_MAN_SPOT.x, OLD_MAN_SPOT.z + 2);
  finishDialogue(e);
  eq(storageCapacity(e.state), 100, "the Old Man's cottage");
  const kinds = nearbyAll(e).map((i) => i.kind);
  assert(kinds.includes('depot'), "the Old Man's cottage accepts deposits");
  for (const d of DISCOVERIES) e.state.discoveries[d.id] = true;
  rich(e);
  assert(e.restoreRuin('home-cottage'), 'build your cottage');
  finishDialogue(e);
  eq(storageCapacity(e.state), 200, 'your cottage');
  assert(e.restoreRuin('home-depot'), 'restore the depot');
  eq(storageCapacity(e.state), 700, 'the storage depot');
  eq(backpackCapacity(e.state), 100, 'backpack unchanged');
});

test('the plot, cottage and market lines play once at their milestones', () => {
  const e = introduced();
  uncover(e, 'd-home-cottage');
  e.update(0.05);
  eq(talking(e), 'plotFound', 'plot found line');
  finishDialogue(e);
  rich(e);
  assert(e.restoreRuin('home-cottage'), 'build the cottage');
  e.update(0.05);
  eq(talking(e), 'cottageBuilt', 'cottage line');
  finishDialogue(e);
  e.update(0.05);
  assert(!e.dialogue, 'nothing repeats');
  const e2 = new GameEngine(roundTrip(e.state));
  e2.update(0.05);
  assert(!e2.dialogue, 'nothing repeats after reload');
});

test('the merchant arrives only after the depot and active play, walks in from the south and the timer persists', () => {
  const e = introduced();
  revealAll(e.state);
  rich(e);
  e.restoreRuin('home-cottage');
  finishDialogue(e);
  walkTo(e, 0, 20);
  seconds(e, BALANCE.story.merchantDelay + 5);
  eq(e.state.story.merchantIn, null, 'no countdown before the depot');
  assert(!e.merchantPosition(), 'no merchant yet');
  e.restoreRuin('home-depot');
  seconds(e, 10);
  const left = e.state.story.merchantIn!;
  assert(left > 0 && left < BALANCE.story.merchantDelay, 'counting down');
  const e2 = new GameEngine(roundTrip(e.state));
  eq(Math.round(e2.state.story.merchantIn! * 10), Math.round(left * 10), 'countdown saved');
  walkTo(e2, 0, 20);
  assert(Math.abs(e2.state.story.merchantIn! - left) <= 0.06, 'only active play counts');
  seconds(e2, left + 0.5);
  const m = e2.merchantPosition();
  assert(m, 'the merchant sets out');
  assert(m.z > 25, 'he enters from the south');
  for (let i = 0; i < 400 && !e2.dialogue; i++) e2.update(0.1);
  eq(talking(e2), 'merchant', 'he reaches the player and speaks');
  finishDialogue(e2);
  assert(merchantArrived(e2.state), 'arrival recorded');
  for (let i = 0; i < 400 && e2.merchantWalk; i++) e2.update(0.1);
  const at = e2.merchantPosition()!;
  assert(Math.hypot(at.x - MERCHANT_SPOT.x, at.z - MERCHANT_SPOT.z) < 0.5, 'he settles at the market');
  const e3 = new GameEngine(roundTrip(e2.state));
  seconds(e3, 5);
  assert(!e3.dialogue && !e3.merchantWalk, 'he never arrives twice');
});

test('selling and seeds need the restored marketplace; the tutorial ends at the Old Man', () => {
  const e = fresh();
  rich(e);
  assert(!e.sell('wood', 5), 'no selling before the market');
  assert(!e.buySeeds(1), 'no seeds before the market');
  completeConversation(e.state, 'merchant');
  assert(e.restoreRuin('home-market'), 'restore the marketplace');
  assert(e.sell('wood', 5), 'selling works');
  assert(e.buySeeds(1), 'seeds can be bought');
  eq(oldManPending(e.state), 'tutorialEnd', 'the Old Man wishes to speak');
  assert(e.oldManWishesToSpeak(), 'marker shown');
  walkTo(e, OLD_MAN_SPOT.x, OLD_MAN_SPOT.z + 2);
  eq(talking(e), 'tutorialEnd', 'final introduction conversation');
  finishDialogue(e);
  assert(e.state.story.done.tutorialEnd, 'introduction finished');
  eq(oldManPending(e.state), 'banner', 'only the optional banner talk remains, since the banner was already found');
});

test('the historical banner: thought on discovery, Old Man conversation, then displayed', () => {
  const e = introduced();
  assert(!isDiscovered(e.state, BANNER_DISCOVERY), 'banner hidden');
  uncover(e, BANNER_DISCOVERY);
  walkTo(e, BANNER.x, BANNER.z + 2);
  eq(talking(e), 'bannerThought', 'a passing thought');
  eq(CONVERSATIONS.bannerThought.lines.length, 1, 'one line');
  finishDialogue(e);
  eq(oldManPending(e.state), 'banner', 'the Old Man wants to hear about it');
  walkTo(e, OLD_MAN_SPOT.x, OLD_MAN_SPOT.z + 2);
  assert(!e.dialogue, 'it is not forced on the player');
  assert(e.talk('oldMan'), 'talk to him');
  eq(talking(e), 'banner', 'banner conversation');
  eq(CONVERSATIONS.banner.lines.length, 7, 'seven lines');
  finishDialogue(e);
  assert(e.state.story.done.banner, 'banner displayed');
  const e2 = new GameEngine(roundTrip(e.state));
  assert(e2.state.story.done.banner && !e2.oldManWishesToSpeak(), 'kept after reload');
});

test('every Home feature, post and area is concealed and inert until its growth is cleared', () => {
  const e = introduced();
  rich(e);
  for (const r of RUINS.filter((x) => x.territory === 'home')) assert(!e.restoreRuin(r.id), `${r.id} cannot be restored while buried`);
  assert(!e.restorePost('home'), 'buried post cannot be restored');
  for (const a of AREAS.filter((x) => x.territory === 'home')) {
    assert(!e.upgradeArea(a.id), `${a.id} cannot be upgraded while buried`);
    eq(nearby(e, a.sign.x, a.sign.z).filter((i) => i.kind === 'area').length, 0, `${a.id} no prompt`);
    const inArea = Object.values(e.state.nodes).filter((n) => NODES.find((p) => p.id === n.id)!.area === a.id);
    eq(inArea.filter((n) => e.isNodeActive(n)).length, 0, `${a.id} has no gatherable nodes while buried`);
  }
  for (const t of TERRITORIES.slice(1)) {
    if (!HIDDEN_POST[t.id]) continue;
    assert(!isDiscovered(e.state, HIDDEN_POST[t.id]), `${t.id} post buried`);
  }
  uncover(e, HIDDEN_AREA['home-woodland']);
  const wood = Object.values(e.state.nodes).filter((n) => NODES.find((p) => p.id === n.id)!.area === 'home-woodland');
  eq(wood.filter((n) => e.isNodeActive(n)).length, 3, 'woodland opens with three nodes');
  uncover(e, HIDDEN_POST.home);
  assert(e.restorePost('home'), 'found post can be restored');
});

test('Northbrook needs the cottage, depot, market, both workshops and the Travel Post, then the bridge', () => {
  const e = fresh();
  rich(e);
  const order = ['home-cottage', 'home-depot', 'home-market', 'home-lumber', 'home-stoneworks'];
  for (const id of order) {
    assert(!gateStatus(e.state, 'northMeadow').restorationsDone, `blocked before ${id}`);
    assert(!e.contribute('northMeadow'), `no bridge contribution before ${id}`);
    assert(e.restoreRuin(id), `restore ${id}`);
  }
  assert(!e.contribute('northMeadow'), 'no bridge contribution before the Travel Post');
  assert(e.restorePost('home'), 'Travel Post');
  const g = gateStatus(e.state, 'northMeadow');
  assert(g.restorationsDone && g.missing.length === 0 && !g.postMissing, 'six of six');
  assert(e.contribute('northMeadow'), 'the bridge accepts materials');
  assert(e.state.territories.northMeadow.unlocked, 'Northbrook Meadow unlocked');
  for (const r of RUINS.filter((x) => x.territory === 'home' && !x.required)) eq(e.state.ruins[r.id].level, 0, `${r.id} optional`);
});

test('every Home building and field upgrades to level 20 and stops there', () => {
  const e = fresh();
  rich(e, 10_000_000);
  for (const r of RUINS.filter((x) => x.territory === 'home')) {
    eq(r.maxLevel, 20, `${r.id} max level`);
    assert(e.restoreRuin(r.id), `restore ${r.id}`);
    for (let l = 2; l <= 20; l++) assert(e.upgradeRuin(r.id), `${r.id} to ${l}`);
    eq(e.state.ruins[r.id].level, 20, `${r.id} level 20`);
    assert(!e.upgradeRuin(r.id), `${r.id} capped`);
  }
  eq(storageCapacity(e.state), 100 + 100 + 500 + 100 * 19, 'depot level 20 storage');
  eq(e.harvestAmount('home-farm-west'), BALANCE.farming.harvestWheat + BALANCE.farming.harvestPerLevel * 19, 'field level 20 harvest');
});

test('existing v5 adventures keep progress and skip the introduction; untouched v5 saves get it', () => {
  const played = JSON.parse(JSON.stringify(createInitialState())) as Record<string, unknown> & GameState;
  delete (played as Record<string, unknown>).story;
  played.version = 5;
  played.worldTime = 900;
  played.gold = 250;
  played.stats.nodesCleared = 12;
  played.equipment.push({ uid: 'eq-pickaxe', defId: 'stonePickaxe', rarity: 'common', enhancement: 0, rolled: {} });
  const s = restoreSave(played);
  assert(s.story.done.opening && s.story.done.merchant && s.story.done.tutorialEnd, 'introduction skipped');
  eq(s.equipment.filter((x) => EQUIPMENT[x.defId].slot === 'pickaxe').length, 1, 'their pickaxe kept, no second one');
  eq(s.gold, 250, 'gold kept');
  assert(isRestored(s, 'home-depot') && isRestored(s, 'home-market'), 'depot and trading carry on');
  assert(storageCapacity(s) >= 600, 'storage carries on');
  assert(!s.story.done.banner, 'the banner remains to be found');
  const e = new GameEngine(s);
  walkTo(e, OLD_MAN_SPOT.x, OLD_MAN_SPOT.z + 2);
  assert(!e.dialogue, 'no introduction for a progressed adventure');

  const untouched = JSON.parse(JSON.stringify(createInitialState())) as Record<string, unknown>;
  delete untouched.story;
  untouched.version = 5;
  const u = restoreSave(untouched);
  assert(!u.story.done.opening && !ownsPickaxe(u), 'a brand-new v5 adventure plays the introduction');
});

console.log('\nPhase 1G-A: Oakwood Forest');
const OAK_BRIDGE_ID = 'conn-oak-bridge';
const farSide = (z: number) => z < OAK_RIVER.z - OAK_RIVER.halfWidth;
const nearSide = (z: number) => z > OAK_RIVER.z + OAK_RIVER.halfWidth;

test('Oakwood layout: three required workshops, two refuges, a farm, three plots, three areas, basic costs only', () => {
  const ruins = RUINS.filter((r) => r.territory === 'oakwood');
  eq(ruins.map((r) => r.id).join(), 'ruin-oak-depot,ruin-oak-tailor,ruin-oak-workshop,oak-refuge-1,oak-refuge-2,oak-farm-1', 'Oakwood buildings');
  eq(requiredRuins('oakwood').map((r) => r.id).sort().join(), 'ruin-oak-depot,ruin-oak-tailor,ruin-oak-workshop', 'required buildings');
  eq(SITES.filter((x) => x.territory === 'oakwood').map((x) => `${x.id}:${siteLots(x).length}`).join(), 'oak-plot-s1:1,oak-plot-s2:1,oak-plot-l1:2', 'two small plots and one large');
  const areas = AREAS.filter((a) => a.territory === 'oakwood');
  eq(areas.map((a) => `${a.id}:${a.nodeType}:${a.baseCount}`).join(), 'oak-grove:rPine:8,oak-deposit:rRock:8,oak-glade:rPine:8', 'gathering areas');
  for (const r of ruins) for (const [k] of costEntries(r.cost)) assert(['wood', 'stone', 'gold'].includes(k), `${r.id} costs only basic materials`);
  for (const [k] of costEntries(CONNECTION[OAK_BRIDGE_ID].cost)) assert(['wood', 'stone', 'gold'].includes(k), 'footbridge costs only basic materials');
  assert(NODES.every((n) => TERRITORY[n.territory].index > 6 || NODE_TYPES[n.type].resource !== 'oakWood'), 'no oakwood grows in the first six territories');
  eq(RUIN['ruin-oak-workshop'].maxLevel, 20, 'lumber workshop to level 20');
  eq(RUIN['ruin-oak-tailor'].maxLevel, 20, 'backpack workshop to level 20');
  const shrine = DISCOVERY_BY_ID[SHRINE_DISCOVERY];
  assert(shrine && shrine.kind === 'historical' && LANDMARKS.some((l) => l.id === SHRINE_DISCOVERY), 'the woodland shrine is a historical landmark');
  eq(territoryDiscoveries(createInitialState(), 'oakwood').total, 17, 'Oakwood discoveries counted');
});

test('the forest river splits Oakwood: workshops and post on the near bank, refuge, farm, plots, grove and shrine beyond', () => {
  for (const id of ['ruin-oak-depot', 'ruin-oak-tailor', 'ruin-oak-workshop', 'oak-refuge-1']) assert(nearSide(RUIN[id].z), `${id} before the river`);
  assert(nearSide(TERRITORY.oakwood.travelPost.z), 'Travel Post before the river');
  for (const id of ['oak-refuge-2', 'oak-farm-1']) assert(farSide(RUIN[id].z), `${id} beyond the river`);
  for (const id of ['oak-plot-l1', 'oak-plot-s2']) assert(farSide(SITES.find((x) => x.id === id)!.z), `${id} beyond the river`);
  assert(farSide(AREA['oak-glade'].z) && farSide(AREA['oak-glade'].sign.z), 'Deepwood Grove beyond the river');
  assert(farSide(LANDMARKS.find((l) => l.id === SHRINE_DISCOVERY)!.z), 'shrine beyond the river');
  assert(farSide(TIMBER_BRIDGE.z), 'the way to Stonehill lies beyond the river');
});

test('the forest river can only be crossed on the rebuilt footbridge', () => {
  const all = () => true;
  const c = CONNECTION[OAK_BRIDGE_ID];
  eq(c.style, 'bridge', 'internal crossing');
  eq(c.between.join(), 'oakwood,oakwood', 'inside Oakwood');
  for (let x = -40; x <= 40; x += 2) assert(!isInsideWalkable(x, OAK_RIVER.z, 0.5, all), `river blocks at x ${x}`);
  assert(!isInsideWalkable(0, OAK_RIVER.z, 0.5, all, [c.corridor]), 'the rest of the river still blocks once repaired');
  for (let z = c.corridor.maxZ; z >= c.corridor.minZ; z -= 0.5) assert(isInsideWalkable(OAK_BRIDGE.x, z, 0.5, all, [c.corridor]), `footbridge walkable at z ${z}`);
  assert(!isInsideWalkable(c.corridor.minX - 0.4, OAK_RIVER.z, 0.5, all, [c.corridor]), 'cannot step off the side of the footbridge');
  assert(nearSide(c.ends[0].z) && farSide(c.ends[1].z), 'one end on each bank');
});

test('Oakwood features, the footbridge and the far grove stay hidden and inert until uncovered', () => {
  const e = introduced();
  e.state.territories.northMeadow.unlocked = true;
  e.state.territories.oakwood.unlocked = true;
  rich(e);
  for (const r of RUINS.filter((x) => x.territory === 'oakwood')) assert(ruinHidden(e.state, r.id), `${r.id} hidden`);
  for (const x of SITES.filter((p) => p.territory === 'oakwood')) assert(siteHidden(e.state, x.id), `${x.id} hidden`);
  for (const a of AREAS.filter((p) => p.territory === 'oakwood')) assert(areaHidden(e.state, a.id), `${a.id} hidden`);
  assert(!isDiscovered(e.state, SHRINE_DISCOVERY), 'shrine undiscovered');
  assert(connectionHidden(e.state, OAK_BRIDGE_ID), 'footbridge hidden');
  assert(!e.restoreConnection(OAK_BRIDGE_ID), 'hidden footbridge cannot be repaired');
  const c = CONNECTION[OAK_BRIDGE_ID];
  for (const end of c.ends) eq(nearby(e, end.x, end.z).filter((i) => i.kind === 'connection').length, 0, 'no interaction at a hidden footbridge');
  uncover(e, OAK_BRIDGE_DISCOVERY);
  assert(!connectionHidden(e.state, OAK_BRIDGE_ID), 'footbridge found');
  eq(nearby(e, c.ends[0].x, c.ends[0].z).filter((i) => i.kind === 'connection').length, 1, 'footbridge can be worked on once found');
  assert(areaHidden(e.state, 'oak-glade'), 'finding the bridge does not reveal the far grove');
  assert(e.restoreConnection(OAK_BRIDGE_ID) && e.state.connections[OAK_BRIDGE_ID].restored, 'footbridge rebuilt');
  uncover(e, HIDDEN_AREA['oak-glade']);
  assert(!areaHidden(e.state, 'oak-glade'), 'far grove found by clearing it');
  assert(roundTrip(e.state).connections[OAK_BRIDGE_ID].restored, 'repair persists');
});

test('Stonehill needs the Oakwood depot, both workshops, the Travel Post and the rebuilt footbridge', () => {
  const e = fresh();
  rich(e);
  unlockThrough(e, 'oakwood');
  const g = gateStatus(e.state, 'stonehill');
  eq(g.required.map((r) => r.id).sort().join(), 'ruin-oak-depot,ruin-oak-tailor,ruin-oak-workshop', 'required buildings');
  eq(g.connections.map((c) => c.id).join(), OAK_BRIDGE_ID, 'footbridge required');
  assert(e.restoreRuin('ruin-oak-tailor') && e.upgradeRuin('ruin-oak-tailor'), 'backpack workshop usable before the river is crossed');
  for (const r of g.required) if (!isRestored(e.state, r.id)) assert(e.restoreRuin(r.id), `restore ${r.id}`);
  assert(e.restorePost('oakwood'), 'post');
  assert(!gateStatus(e.state, 'stonehill').restorationsDone, 'not done without the footbridge');
  assert(!e.contribute('stonehill'), 'blocked without the footbridge');
  eq(Object.keys(e.state.territories.stonehill.contributed).length, 0, 'nothing taken');
  assert(e.restoreConnection(OAK_BRIDGE_ID), 'repair footbridge');
  assert(gateStatus(e.state, 'stonehill').restorationsDone, 'all requirements met');
  assert(e.contribute('stonehill') && e.state.territories.stonehill.unlocked, 'Stonehill opens');
  assert(!CONNECTION['conn-millers-trail'].requiredFor, 'Miller\'s Trail stays optional');
});

test('the Forest Lumber Workshop speeds woodcutting in Oakwood only', () => {
  const e = fresh();
  rich(e);
  e.state.territories.northMeadow.unlocked = true;
  e.state.territories.oakwood.unlocked = true;
  const wood = (t: TerritoryId) => bonusTotal(e.state, 'woodSpeed', { territory: t });
  const oak = nodeOf(e.state, 'pine', 'oakwood');
  const home = nodeOf(e.state, 'pine', 'home');
  const [o0, h0, m0] = [e.gatherSpeed(NODE_TYPES.pine, oak), e.gatherSpeed(NODE_TYPES.pine, home), bonusTotal(e.state, 'mineSpeed', { territory: 'oakwood' })];
  const [wo0, wh0, wn0] = [wood('oakwood'), wood('home'), wood('northMeadow')];
  assert(e.restoreRuin('ruin-oak-workshop'), 'restore');
  assert(Math.abs(wood('oakwood') - wo0 - regionalLumberRate(1)) < 1e-9, '+2% in Oakwood at level 1');
  eq(regionalLumberRate(1), 0.02, '2% per level');
  eq(wood('home'), wh0, 'no bonus at Home');
  eq(wood('northMeadow'), wn0, 'Northbrook unaffected');
  assert(e.gatherSpeed(NODE_TYPES.pine, oak) > o0, 'Oakwood pines cut faster');
  eq(e.gatherSpeed(NODE_TYPES.pine, home), h0, 'Home pines unchanged');
  eq(bonusTotal(e.state, 'mineSpeed', { territory: 'oakwood' }), m0, 'mining unchanged');
  assert(e.upgradeRuin('ruin-oak-workshop'), 'upgrade');
  assert(Math.abs(wood('oakwood') - wo0 - regionalLumberRate(2)) < 1e-9, '+4% at level 2');
});

test('v6 adventures keep their progress; those past Oakwood get its new requirements and footbridge as done', () => {
  const v6 = (stonehill: boolean) => {
    const base = JSON.parse(JSON.stringify(createInitialState()));
    base.version = 6;
    base.territories.northMeadow.unlocked = true;
    base.territories.oakwood.unlocked = true;
    base.territories.stonehill.unlocked = stonehill;
    base.gold = 777;
    base.storage = { wood: 321, stone: 123 };
    base.skills.woodcutting = { level: 7, xp: 40 };
    for (const id of ['oak-refuge-1', 'ruin-oak-tailor', 'ruin-oak-workshop']) delete base.ruins[id];
    delete base.connections[OAK_BRIDGE_ID];
    base.ruins['ruin-oak-cottage'] = { level: 2, contributed: {} };
    base.ruins['ruin-oak-depot'] = { level: 4, contributed: {} };
    base.travelPosts.oakwood = false;
    base.sites['oak-site-3'] = { lots: ['b-o', null] };
    base.buildings['b-o'] = { uid: 'b-o', defId: 'cottage', siteId: 'oak-site-3', lots: [0], level: 2 };
    base.areas['oak-grove'] = 3;
    return restoreSave(base);
  };
  const s = v6(true);
  eq(s.version, SAVE_VERSION, 'migrated');
  for (const t of ['home', 'northMeadow', 'oakwood', 'stonehill'] as const) assert(s.territories[t].unlocked, `${t} stays unlocked`);
  eq(s.gold, 777, 'gold kept');
  eq(s.storage.wood, 321, 'storage kept');
  eq(s.skills.woodcutting.level, 7, 'skills kept');
  eq(s.ruins['ruin-oak-depot'].level, 4, 'depot upgrades kept');
  eq(s.ruins['oak-refuge-1'].level, 2, 'old cottage carried to the first refuge');
  eq(s.areas['oak-grove'], 3, 'area upgrades kept');
  const b = s.buildings['b-o'];
  assert(b && ['oak-plot-l1', 'oak-plot-s1', 'oak-plot-s2'].includes(b.siteId), 'building moved to a new Oakwood plot');
  eq(b.level, 2, 'building level kept');
  assert(!siteHidden(s, b.siteId), 'its plot is revealed');
  for (const id of ['ruin-oak-tailor', 'ruin-oak-workshop']) assert(isRestored(s, id) && !ruinHidden(s, id), `${id} counts as restored`);
  assert(s.travelPosts.oakwood, 'Oakwood Travel Post counts as restored');
  assert(s.connections[OAK_BRIDGE_ID].restored && !connectionHidden(s, OAK_BRIDGE_ID), 'footbridge counts as rebuilt');
  assert(DISCOVERY_NODES[OAK_BRIDGE_DISCOVERY].every((n) => s.nodes[n].depleted), 'footbridge growth cleared');
  assert(gateStatus(s, 'stonehill').restorationsDone, 'Stonehill requirements met');
  const again = roundTrip(s);
  assert(again.connections[OAK_BRIDGE_ID].restored && isRestored(again, 'ruin-oak-workshop'), 'stable on second load');

  const early = v6(false);
  assert(!early.connections[OAK_BRIDGE_ID].restored && !isRestored(early, 'ruin-oak-workshop'), 'adventures still in Oakwood rebuild the new requirements themselves');
  eq(early.ruins['ruin-oak-depot'].level, 4, 'their depot is kept');
});

console.log('\nPhase 1G-B1: Stonehill Ridge');
const STONE_PATH_ID = 'conn-stone-path';
const ridgeNorth = (z: number) => z > STONE_RIDGE.z + STONE_RIDGE.halfWidth;
const ridgeSouth = (z: number) => z < STONE_RIDGE.z - STONE_RIDGE.halfWidth;
const BASIC = ['wood', 'stone', 'gold'];

test('Stonehill layout: nine locations, three basic areas, rock-heavy with fewer trees than Oakwood', () => {
  const ruins = RUINS.filter((r) => r.territory === 'stonehill');
  eq(ruins.map((r) => r.id).join(), 'ruin-stone-depot,ruin-stone-workshop,stone-refuge-1,stone-refuge-2,stone-farm-1', 'Stonehill buildings');
  eq(requiredRuins('stonehill').map((r) => r.id).sort().join(), 'ruin-stone-depot,ruin-stone-workshop', 'required buildings');
  eq(SITES.filter((x) => x.territory === 'stonehill').map((x) => `${x.id}:${siteLots(x).length}`).join(), 'stone-plot-s1:1,stone-plot-s2:1,stone-plot-l1:2', 'two small plots and one large');
  eq(ruins.length + 3 + 1, 9, 'nine building locations with the Travel Post');
  const areas = AREAS.filter((a) => a.territory === 'stonehill');
  eq(areas.map((a) => `${a.id}:${a.nodeType}:${a.baseCount}:${a.maxLevel}`).join(), 'stone-grove:rRock:8:20,stone-woodland:rPine:8:20,stone-deposit:rRock:8:20', 'two quarries and a woodland');
  for (const r of ruins) for (const [k] of costEntries(r.cost)) assert(BASIC.includes(k), `${r.id} costs only basic materials`);
  for (const a of areas) for (let l = 1; l < a.maxLevel; l++) for (const [k] of costEntries(areaUpgradeCost(a, l))) assert(BASIC.includes(k), `${a.id} upgrades cost only basic materials`);
  for (const [k] of costEntries(CONNECTION[STONE_PATH_ID].cost)) assert(BASIC.includes(k), 'quarry path costs only basic materials');
  const res = new Set(NODES.filter((n) => n.territory === 'stonehill').map((n) => NODE_TYPES[n.type].resource));
  eq([...res].sort().join(), 'stone,wood', 'only wood and stone grow on the ridge');
  const trees = (t: TerritoryId) => NODES.filter((n) => n.territory === t && NODE_TYPES[n.type].tool === 'axe').length;
  const rocks = NODES.filter((n) => n.territory === 'stonehill' && NODE_TYPES[n.type].tool === 'pickaxe').length;
  assert(trees('stonehill') < trees('oakwood'), 'fewer trees than Oakwood');
  assert(rocks > trees('stonehill'), 'rock outnumbers timber');
  eq(RUIN['ruin-stone-workshop'].maxLevel, 20, 'stone workshop to level 20');
  const memorial = DISCOVERY_BY_ID[MEMORIAL_DISCOVERY];
  assert(memorial && memorial.kind === 'historical' && LANDMARKS.some((l) => l.id === MEMORIAL_DISCOVERY), 'the stone memorial is a historical landmark');
  eq(territoryDiscoveries(createInitialState(), 'stonehill').total, 15, 'Stonehill discoveries counted');
});

test('the ridge splits Stonehill: depot, post, workshop, a quarry and the woodland first; the deep quarry, memorial and exit beyond', () => {
  for (const id of ['ruin-stone-depot', 'ruin-stone-workshop', 'stone-refuge-1']) assert(ridgeNorth(RUIN[id].z), `${id} before the ridge`);
  assert(ridgeNorth(TERRITORY.stonehill.travelPost.z), 'Travel Post before the ridge');
  for (const id of ['stone-grove', 'stone-woodland']) assert(ridgeNorth(AREA[id].z) && ridgeNorth(AREA[id].sign.z), `${id} before the ridge`);
  assert(ridgeNorth(SITES.find((x) => x.id === 'stone-plot-s1')!.z), 'a plot before the ridge');
  for (const id of ['stone-refuge-2', 'stone-farm-1']) assert(ridgeSouth(RUIN[id].z), `${id} beyond the ridge`);
  for (const id of ['stone-plot-s2', 'stone-plot-l1']) assert(ridgeSouth(SITES.find((x) => x.id === id)!.z), `${id} beyond the ridge`);
  assert(ridgeSouth(AREA['stone-deposit'].z) && ridgeSouth(AREA['stone-deposit'].sign.z), 'Deep Quarry beyond the ridge');
  assert(ridgeSouth(LANDMARKS.find((l) => l.id === MEMORIAL_DISCOVERY)!.z), 'memorial beyond the ridge');
  assert(ridgeSouth(TERRITORY.ironvale.gate!.z), 'the way to Ironvale lies beyond the ridge');
  const yieldOf = (res: ResourceId, side: (z: number) => boolean) =>
    NODES.filter((n) => n.territory === 'stonehill' && side(n.z) && NODE_TYPES[n.type].resource === res).reduce((t, n) => t + NODE_TYPES[n.type].quantity, 0);
  const need = (res: 'wood' | 'stone') => (CONNECTION[STONE_PATH_ID].cost[res] ?? 0) + (RUIN['ruin-stone-depot'].cost[res] ?? 0) + (RUIN['ruin-stone-workshop'].cost[res] ?? 0);
  assert(yieldOf('wood', ridgeNorth) >= need('wood'), `near-side wood ${yieldOf('wood', ridgeNorth)} covers the path and workshops (${need('wood')})`);
  assert(yieldOf('stone', ridgeNorth) >= need('stone'), `near-side stone ${yieldOf('stone', ridgeNorth)} covers the path and workshops (${need('stone')})`);
  assert(yieldOf('stone', ridgeSouth) > yieldOf('wood', ridgeSouth), 'the far side is stone-heavy');
});

test('the ridge can only be crossed on the repaired quarry path', () => {
  const all = () => true;
  const c = CONNECTION[STONE_PATH_ID];
  eq(c.style, 'pass', 'rocky crossing, not a bridge');
  eq(c.between.join(), 'stonehill,stonehill', 'inside Stonehill');
  eq(c.requiredFor, 'ironvale', 'needed for Ironvale');
  for (let x = -40; x <= 40; x += 2) assert(!isInsideWalkable(x, STONE_RIDGE.z, 0.5, all), `ridge blocks at x ${x}`);
  assert(!isInsideWalkable(10, STONE_RIDGE.z, 0.5, all, [c.corridor]), 'the rest of the ridge still blocks once repaired');
  const cx = (c.corridor.minX + c.corridor.maxX) / 2;
  for (let z = c.corridor.maxZ; z >= c.corridor.minZ; z -= 0.5) assert(isInsideWalkable(cx, z, 0.5, all, [c.corridor]), `path walkable at z ${z}`);
  assert(ridgeNorth(c.ends[0].z) && ridgeSouth(c.ends[1].z), 'one end on each side');
  assert(walkHeightAt(cx, STONE_RIDGE.z) < 0.5, 'no climbing: the path stays at ground level');
});

test('Stonehill features, the quarry path and the deep quarry stay hidden; finding or repairing the path never reveals the deep quarry', () => {
  const e = introduced();
  for (const t of ['northMeadow', 'oakwood', 'stonehill'] as const) e.state.territories[t].unlocked = true;
  rich(e);
  for (const r of RUINS.filter((x) => x.territory === 'stonehill')) assert(ruinHidden(e.state, r.id), `${r.id} hidden`);
  for (const x of SITES.filter((p) => p.territory === 'stonehill')) assert(siteHidden(e.state, x.id), `${x.id} hidden`);
  for (const a of AREAS.filter((p) => p.territory === 'stonehill')) assert(areaHidden(e.state, a.id), `${a.id} hidden`);
  assert(!isDiscovered(e.state, MEMORIAL_DISCOVERY), 'memorial undiscovered');
  assert(exitHidden(e.state, 'ironvale'), 'Ironvale exit hidden');
  assert(connectionHidden(e.state, STONE_PATH_ID), 'quarry path hidden');
  assert(!e.restoreConnection(STONE_PATH_ID), 'hidden path cannot be repaired');
  const c = CONNECTION[STONE_PATH_ID];
  for (const end of c.ends) eq(nearby(e, end.x, end.z).filter((i) => i.kind === 'connection').length, 0, 'no interaction at a hidden path');
  eq(HIDDEN_CONNECTION[STONE_PATH_ID], STONE_PATH_DISCOVERY, 'the path is its own discovery');
  uncover(e, STONE_PATH_DISCOVERY);
  assert(!connectionHidden(e.state, STONE_PATH_ID), 'path found');
  eq(nearby(e, c.ends[0].x, c.ends[0].z).filter((i) => i.kind === 'connection').length, 1, 'path can be worked on once found');
  assert(areaHidden(e.state, 'stone-deposit'), 'finding the path does not reveal the deep quarry');
  assert(e.restoreConnection(STONE_PATH_ID) && e.state.connections[STONE_PATH_ID].restored, 'path repaired');
  assert(areaHidden(e.state, 'stone-deposit') && !isDiscovered(e.state, MEMORIAL_DISCOVERY), 'repairing the path reveals nothing beyond');
  uncover(e, HIDDEN_AREA['stone-deposit']);
  assert(!areaHidden(e.state, 'stone-deposit'), 'deep quarry found by clearing it');
  assert(roundTrip(e.state).connections[STONE_PATH_ID].restored, 'repair persists');
});

test('Ironvale needs the Stonehill depot, workshop, Travel Post and repaired quarry path, nothing else', () => {
  const e = fresh();
  rich(e);
  unlockThrough(e, 'stonehill');
  const g = gateStatus(e.state, 'ironvale');
  eq(g.required.map((r) => r.id).sort().join(), 'ruin-stone-depot,ruin-stone-workshop', 'required buildings');
  eq(g.connections.map((c) => c.id).join(), STONE_PATH_ID, 'quarry path required');
  assert(POST_REQUIRED.includes('stonehill'), 'Stonehill Travel Post required');
  for (const [k] of costEntries(TERRITORY.ironvale.unlockCost)) assert(BASIC.includes(k), 'Ironvale unlock is basic only');
  for (const r of g.required) assert(e.restoreRuin(r.id), `restore ${r.id}`);
  assert(!e.contribute('ironvale'), 'blocked without the post and path');
  assert(e.restorePost('stonehill'), 'post');
  assert(!gateStatus(e.state, 'ironvale').restorationsDone && !e.contribute('ironvale'), 'blocked without the path');
  eq(Object.keys(e.state.territories.ironvale.contributed).length, 0, 'nothing taken');
  assert(e.restoreConnection(STONE_PATH_ID), 'repair path');
  assert(e.contribute('ironvale') && e.state.territories.ironvale.unlocked, 'Ironvale opens');
  for (const id of ['stone-refuge-1', 'stone-refuge-2', 'stone-farm-1']) eq(e.state.ruins[id].level, 0, `${id} optional`);
  for (const id of ['stone-grove', 'stone-woodland', 'stone-deposit']) eq(e.state.areas[id], 1, `${id} optional`);
});

test('the Ridge Stone Workshop speeds mining in Stonehill only, without changing yields', () => {
  const e = fresh();
  rich(e);
  for (const t of ['northMeadow', 'oakwood', 'stonehill'] as const) e.state.territories[t].unlocked = true;
  const mine = (t: TerritoryId) => bonusTotal(e.state, 'mineSpeed', { territory: t });
  const ridge = nodeOf(e.state, 'rock', 'stonehill');
  const home = nodeOf(e.state, 'rock', 'home');
  const [r0, h0] = [e.gatherSpeed(NODE_TYPES.rock, ridge), e.gatherSpeed(NODE_TYPES.rock, home)];
  const [ms0, mh0, mo0, ws0] = [mine('stonehill'), mine('home'), mine('oakwood'), bonusTotal(e.state, 'woodSpeed', { territory: 'stonehill' })];
  const y0 = nodeYieldTotal(e.state, ridge);
  assert(e.restoreRuin('ruin-stone-workshop'), 'restore');
  eq(regionalStoneRate(1), 0.02, '2% per level');
  assert(Math.abs(mine('stonehill') - ms0 - regionalStoneRate(1)) < 1e-9, '+2% in Stonehill at level 1');
  eq(mine('home'), mh0, 'no bonus at Home');
  eq(mine('oakwood'), mo0, 'Oakwood unaffected');
  assert(e.gatherSpeed(NODE_TYPES.rock, ridge) > r0, 'ridge rocks mined faster');
  eq(e.gatherSpeed(NODE_TYPES.rock, home), h0, 'Home rocks unchanged');
  eq(bonusTotal(e.state, 'woodSpeed', { territory: 'stonehill' }), ws0, 'woodcutting unchanged');
  eq(nodeYieldTotal(e.state, ridge), y0, 'no yield bonus');
  assert(e.upgradeRuin('ruin-stone-workshop'), 'upgrade');
  assert(Math.abs(mine('stonehill') - ms0 - regionalStoneRate(2)) < 1e-9, '+4% at level 2');
  const [hb, sb] = [mine('home'), mine('stonehill')];
  assert(isRestored(e.state, 'home-stoneworks') ? e.upgradeRuin('home-stoneworks') : e.restoreRuin('home-stoneworks'), 'Home stoneworks still works');
  assert(mine('home') > hb, 'Home stoneworks speeds mining at Home');
  assert(Math.abs(mine('stonehill') - sb - (mine('home') - hb)) < 1e-9, 'and by the same amount on the ridge, with the regional bonus on top');
});

test('v7 adventures keep their progress; displaced buildings move, old materials refund, and saves past Stonehill are not blocked', () => {
  const v7 = (ironvale: boolean) => {
    const base = JSON.parse(JSON.stringify(createInitialState()));
    base.version = 7;
    for (const t of ['northMeadow', 'oakwood', 'stonehill']) base.territories[t].unlocked = true;
    base.territories.ironvale.unlocked = ironvale;
    if (!ironvale) base.territories.ironvale.contributed = { wood: 40, limestone: 30, copperOre: 5 };
    base.gold = 555;
    base.storage = { wood: 100, stone: 100 };
    base.skills.mining = { level: 6, xp: 10 };
    base.ruins['ruin-stone-depot'] = { level: 3, contributed: {} };
    base.ruins['ruin-stone-workshop'] = { level: 0, contributed: { wood: 20, limestone: 12 } };
    delete base.connections[STONE_PATH_ID];
    base.travelPosts.stonehill = false;
    base.sites['stone-site-3'] = { lots: ['b-s', null] };
    base.buildings['b-s'] = { uid: 'b-s', defId: 'cottage', siteId: 'stone-site-3', lots: [0], level: 2 };
    base.lots['stone-site-3:0'] = { prepared: true, contributed: {} };
    base.nodes['s-legacy-1'] = { id: 's-legacy-1', typeId: 'limestone', territory: 'stonehill', x: 0, z: -170, total: 6, remaining: 6, progress: 0, depleted: false, respawnAt: null };
    base.player.x = 0;
    base.player.z = -186;
    return restoreSave(base);
  };
  const s = v7(true);
  eq(s.version, SAVE_VERSION, 'migrated');
  for (const t of TERRITORIES.filter((x) => x.index <= 5)) assert(s.territories[t.id].unlocked, `${t.id} stays unlocked`);
  for (const t of TERRITORIES.filter((x) => x.index > 5)) assert(!s.territories[t.id].unlocked, `${t.id}, newer than the save, stays locked`);
  eq(s.skills.mining.level, 6, 'skills kept');
  eq(s.ruins['ruin-stone-depot'].level, 3, 'depot upgrades kept');
  const b = s.buildings['b-s'];
  assert(b && ['stone-plot-l1', 'stone-plot-s1', 'stone-plot-s2'].includes(b.siteId), 'building moved to a new Stonehill plot');
  eq(b.level, 2, 'building level kept');
  assert(!siteHidden(s, b.siteId), 'its plot is revealed');
  assert(isRestored(s, 'ruin-stone-workshop') && !ruinHidden(s, 'ruin-stone-workshop'), 'workshop counts as restored');
  assert(s.travelPosts.stonehill, 'Stonehill Travel Post counts as restored');
  assert(s.connections[STONE_PATH_ID].restored && !connectionHidden(s, STONE_PATH_ID), 'quarry path counts as repaired');
  assert(!exitHidden(s, 'ironvale'), 'the way to Ironvale stays visible');
  assert(gateStatus(s, 'ironvale').restorationsDone, 'Ironvale requirements met');
  assert(!s.nodes['s-legacy-1'] && !Object.values(s.nodes).some((n) => n.typeId === 'limestone' && TERRITORY[n.territory].index <= 6), 'retired limestone nodes dropped');
  assert(!s.sites['stone-site-3'] && !s.lots['stone-site-3:0'], 'removed plot dropped');
  const again = roundTrip(s);
  assert(again.connections[STONE_PATH_ID].restored && again.buildings['b-s'], 'stable on second load');

  const early = v7(false);
  assert(!early.connections[STONE_PATH_ID].restored && !isRestored(early, 'ruin-stone-workshop'), 'adventures still in Stonehill repair the path themselves');
  eq(early.ruins['ruin-stone-depot'].level, 3, 'their depot is kept');
  eq(early.ruins['ruin-stone-workshop'].contributed.wood, 20, 'wood still counts toward the workshop');
  assert(!('limestone' in early.ruins['ruin-stone-workshop'].contributed), 'limestone contribution refunded');
  eq(early.territories.ironvale.contributed.wood, 40, 'basic Ironvale contribution kept');
  assert(!('limestone' in early.territories.ironvale.contributed) && !('copperOre' in early.territories.ironvale.contributed), 'advanced Ironvale contribution refunded');
  eq(early.storage.limestone, 42, 'refunds land in storage');
  eq(early.storage.copperOre, 5, 'copper refunded');
  assert(ridgeNorth(early.player.z), 'player moved off the unreachable side of the ridge');
});

console.log('\nIronvale village');
test('Ironvale village: 19 locations, basic resources, every discovery hidden', () => {
  const ruins = RUINS.filter((r) => r.territory === 'ironvale');
  const sites = SITES.filter((x) => x.territory === 'ironvale');
  eq(ruins.length + sites.length + 1, 19, '19 locations with the Travel Post');
  eq(ruins.filter((r) => r.kind === 'cottage').length, 5, 'five refugee cottages');
  eq(ruins.filter((r) => r.kind === 'farmland').length, 3, 'three wheat farms');
  eq(sites.filter((x) => x.single).length, 4, 'four small plots');
  eq(sites.filter((x) => !x.single).length, 3, 'three large plots');
  const areas = AREAS.filter((a) => a.territory === 'ironvale');
  eq(areas.map((a) => `${a.nodeType}:${a.baseCount}:${a.maxLevel}`).sort().join(), 'rPine:3:20,rRock:3:20', 'one woodland and one quarry');
  assert(NODES.filter((n) => n.territory === 'ironvale').every((n) => ['pine', 'largePine', 'rock', 'rPine', 'rRock'].includes(n.type)), 'basic wood and stone only');
  const s = createInitialState();
  const found = DISCOVERIES.filter((d) => d.territory === 'ironvale');
  assert(found.length > 0 && found.every((d) => !isDiscovered(s, d.id)), 'every village discovery starts hidden');
  for (const r of ruins) assert(ruinHidden(s, r.id), `${r.id} hidden`);
  for (const x of sites) assert(siteHidden(s, x.id), `${x.id} hidden`);
  assert(LANDMARKS.some((l) => l.id === MONUMENT_DISCOVERY) && DISCOVERY_BY_ID[MONUMENT_DISCOVERY].territory === 'ironvale' && !isDiscovered(s, MONUMENT_DISCOVERY), 'a hidden historical monument');
});

test('Village Hall and Regional Market: single level, no bonuses; the market trades like Home', () => {
  const hall = RUIN[VILLAGE_HALL];
  const market = RUIN[REGIONAL_MARKET];
  assert(hall.required && !market.required, 'hall required, market optional');
  for (const r of [hall, market]) {
    eq(r.maxLevel, 1, `${r.id} single level`);
    eq(r.bonuses(1).length, 0, `${r.id} no bonus`);
  }
  eq(requiredRuins('ironvale').map((r) => r.id).sort().join(), 'village-depot,village-hall', 'depot and hall required');
  const e = fresh();
  rich(e);
  e.state.ruins['home-market'].level = 0;
  assert(!e.sell('wood', 1), 'no market, no trade');
  e.state.ruins[REGIONAL_MARKET].level = 1;
  const gold = e.state.gold;
  assert(e.sell('wood', 10), 'the Regional Market buys');
  eq(e.state.gold - gold, 10 * BALANCE.market.sell.wood!, 'same prices');
});

test('Territory 6 requirements: depot, hall and Travel Post', () => {
  const e = fresh();
  const g = () => gateStatus(e.state, 'willowbrook');
  assert(!g().restorationsDone, 'nothing done');
  eq(g().required.map((r) => r.id).sort().join(), 'village-depot,village-hall', 'depot and hall required');
  e.state.ruins['village-depot'].level = 1;
  e.state.ruins[VILLAGE_HALL].level = 1;
  assert(g().postMissing, 'Travel Post still needed');
  e.state.travelPosts.ironvale = true;
  assert(g().restorationsDone, 'all done');
});

test('the old ferry road now leads to Oakgrove with exactly the old requirements: depot, Sawmill, Travel Post, the road and a stock of planks', () => {
  const e = fresh();
  for (const t of TERRITORIES) e.state.territories[t.id].unlocked = t.index <= 6;
  e.state.gold = 0;
  e.state.storage = {};
  e.state.backpack = {};
  eq(HIDDEN_EXIT.oakgrove, 'd-willow-ferry-road', 'the ferry road discovery is the exit');
  eq(costEntries(TERRITORY.oakgrove.unlockCost).map(([k, v]) => k + v).sort().join(), 'gold1200,planks25,stone520,wood600', 'same stock as the old checklist');
  eq(requiredRuins('willowbrook').map((r) => r.id).sort().join(), 'willow-depot,willow-sawmill', 'depot and Sawmill');
  assert(POST_REQUIRED.includes('willowbrook'), 'Travel Post');
  eq(CONNECTIONS.filter((c) => c.requiredFor === 'oakgrove').length, 0, 'the timber bridge adds no repair of its own');
  e.state.discoveries[HIDDEN_EXIT.oakgrove] = false;
  assert(exitHidden(e.state, 'oakgrove') && !e.contribute('oakgrove'), 'hidden until the road is found');
  e.state.discoveries[HIDDEN_EXIT.oakgrove] = true;
  e.state.storage = { wood: 600, stone: 520, planks: 25 };
  e.state.gold = 1200;
  assert(!e.contribute('oakgrove'), 'blocked without the depot, Sawmill and post');
  eq(Object.keys(e.state.territories.oakgrove.contributed).length, 0, 'nothing taken');
  e.state.ruins['willow-depot'].level = 1;
  e.state.ruins['willow-sawmill'].level = 1;
  e.state.travelPosts.willowbrook = true;
  assert(gateStatus(e.state, 'oakgrove').restorationsDone, 'restorations done');
  assert(e.contribute('oakgrove') && e.state.territories.oakgrove.unlocked, 'Oakgrove opens');
  eq(`${e.state.storage.wood ?? 0},${e.state.storage.stone ?? 0},${e.state.storage.planks ?? 0},${e.state.gold}`, '0,0,0,0', 'exactly the stock is spent');
});

test('v8 saves: old Ironvale buildings move to village plots and old ruin payments are refunded', () => {
  const s = createInitialState() as unknown as Record<string, unknown> & GameState;
  const raw = JSON.parse(JSON.stringify(s)) as { version: number; ruins: Record<string, unknown>; buildings: Record<string, unknown>; player: unknown; storage: Record<string, number> };
  raw.version = 8;
  raw.ruins['ruin-iron-forge'] = { level: 1, contributed: { wood: 5 } };
  raw.buildings = { 'b-i': { uid: 'b-i', defId: 'cottage', siteId: 'iron-site-1', lots: [0], level: 2 } };
  raw.player = { x: 0, z: -240, rot: 0 };
  const wood = raw.storage.wood ?? 0;
  const out = restoreSave(raw);
  eq(out.version, SAVE_VERSION, 'migrated');
  assert(!('ruin-iron-forge' in out.ruins), 'old forge removed');
  eq((out.storage.wood ?? 0) - wood, 155, 'forge payment and contribution refunded');
  assert(out.buildings['b-i']?.siteId.startsWith('village-plot'), 'building relocated');
  eq(out.buildings['b-i'].level, 2, 'level kept');
  assert(Math.hypot(out.player.x - TERRITORY.ironvale.travelPost.x, out.player.z - TERRITORY.ironvale.travelPost.z) < 4, 'player moved to the Travel Post');
});

console.log('\nTrapped player recovery');test('farmland never blocks movement, in any state, in every territory', () => {
  for (const r of RUINS.filter((x) => x.kind === 'farmland')) {
    const e = fresh();
    for (const t of TERRITORIES) e.state.territories[t.id].unlocked = true;
    for (let pass = 0; pass < 2; pass++) {
      if (pass === 1) { e.state.farms[r.id] = { stage: 'growing', plantedAt: 0 }; (e as unknown as { rebuildColliders(): void }).rebuildColliders(); }
      eq(e.collidersSnapshot().filter((c) => c.kind === 'rect' && Math.abs(c.x - r.x) < 0.01 && Math.abs(c.z - r.z) < 0.01).length, 0, `${r.id} adds no collider (pass ${pass})`);
    }
  }
});

test('the Stonehill farm-by-boundary wedge: discovered farmland cannot trap the player', () => {
  const e = fresh();
  for (const t of TERRITORIES) e.state.territories[t.id].unlocked = true;
  const farm = RUIN['stone-farm-1'];
  // Reproduce the original bug: the player stands on the farmland when its discovery is revealed while
  // the territory boundary sits right behind them.
  e.state.player.x = farm.x;
  e.state.player.z = farm.z + farm.collider.hz - 0.3;
  e.state.ruins[farm.id].level = 1;
  (e as unknown as { rebuildColliders(): void }).rebuildColliders();
  const after = e.state.player;
  assert(isInsideWalkable(after.x, after.z, BALANCE.player.radius, e.isUnlocked, e.openRoads()), 'player stands on walkable ground');
  for (const c of e.collidersSnapshot()) {
    const f = c.kind === 'circle' ? Math.hypot(after.x - c.x, after.z - c.z) - c.r : Math.hypot(Math.max(0, Math.abs(after.x - c.x) - c.hx), Math.max(0, Math.abs(after.z - c.z) - c.hz));
    assert(f >= BALANCE.player.radius - 0.02, 'player clear of every collider');
  }
  // The wedged variant: a non-farmland ruin revealed under the player at the boundary edge.
  const cottage = RUIN['stone-refuge-1'];
  e.state.player.x = cottage.x;
  e.state.player.z = cottage.z + cottage.collider.hz - 0.3;
  e.state.ruins[cottage.id].level = 1;
  (e as unknown as { rebuildColliders(): void }).rebuildColliders();
  assert(isInsideWalkable(e.state.player.x, e.state.player.z, BALANCE.player.radius, e.isUnlocked, e.openRoads()), 'wedged player repositioned');
  e.update(0.1);
  assert(isInsideWalkable(e.state.player.x, e.state.player.z, BALANCE.player.radius, e.isUnlocked, e.openRoads()), 'still free after an update');
});

test('recovery returns the player to a validated safe location', () => {
  const e = fresh();
  for (const t of TERRITORIES) e.state.territories[t.id].unlocked = true;
  e.state.player.x = -8;
  e.state.player.z = STONE_RIDGE.z + 1.2;
  assert(e.recoverPlayer(), 'wedged player recovers');
  const p = e.state.player;
  assert(isInsideWalkable(p.x, p.z, BALANCE.player.radius, e.isUnlocked, e.openRoads()), 'recovery point is walkable');
  for (const c of e.collidersSnapshot()) {
    const f = c.kind === 'circle' ? Math.hypot(p.x - c.x, p.z - c.z) - c.r : Math.hypot(Math.max(0, Math.abs(p.x - c.x) - c.hx), Math.max(0, Math.abs(p.z - c.z) - c.hz));
    assert(f >= BALANCE.player.radius - 0.02, 'recovery point is clear of obstacles');
  }
  assert(p.z > STONE_RIDGE.z, 'stayed north of the ridge');
});

test('recovery prefers the restored Travel Post of the current territory', () => {
  const e = fresh();
  for (const t of TERRITORIES) e.state.territories[t.id].unlocked = true;
  e.state.travelPosts.stonehill = true;
  e.state.player.x = -8;
  e.state.player.z = STONE_RIDGE.z + 1.2;
  assert(e.recoverPlayer(), 'recovers');
  const post = TERRITORY.stonehill.travelPost;
  assert(Math.hypot(e.state.player.x - post.x, e.state.player.z - post.z) < 4, 'landed by the Travel Post');
});

test('a free player in the open is left alone by recovery', () => {
  const e = fresh();
  for (const t of TERRITORIES) e.state.territories[t.id].unlocked = true;
  const p = e.state.player;
  p.x = 0;
  p.z = -6;
  assert(!e.recoverPlayer(), 'open ground near the post needs no recovery');
  eq(p.x, 0, 'x untouched');
  eq(p.z, -6, 'z untouched');
});test('loading a save with a wedged player repositions them safely', () => {
  const { raw } = legacyV4();
  const s = restoreSave(raw);
  const e = new GameEngine(s);
  const p = e.state.player;
  assert(isInsideWalkable(p.x, p.z, BALANCE.player.radius, e.isUnlocked, e.openRoads()), 'player walkable after load');
});

console.log('\nPhase 1H-B: polish');
function clearNodes(e: GameEngine, ids: string[]) {
  for (const nid of ids) {
    const n = e.state.nodes[nid];
    for (let k = 0; !n.depleted && k < 300; k++) { e.state.backpack = {}; e.strike(n); }
    assert(n.depleted, `could not clear ${nid}`);
  }
}

test('intro guidance highlights the cottage cover, then the depot cover, then nothing', () => {
  const e = hiddenWorld();
  eq(guidedDiscovery(e.state), null, 'no guidance before the Old Man speaks');
  completeConversation(e.state, 'opening');
  eq(guidedDiscovery(e.state), 'd-home-cottage', 'cottage guided after the opening');
  eq(guidedDiscovery(roundTrip(e.state)), 'd-home-cottage', 'guidance stage survives reload');
  uncover(e, 'd-home-cottage');
  finishDialogue(e);
  eq(guidedDiscovery(e.state), null, 'nothing guided between finding the plot and building the cottage');
  rich(e);
  assert(e.restoreRuin('home-cottage'), 'build the cottage');
  e.update(0.05);
  finishDialogue(e);
  eq(guidedDiscovery(e.state), 'd-home-depot', 'depot guided once the cottage stands');
  eq(guidedDiscovery(roundTrip(e.state)), 'd-home-depot', 'depot stage survives reload');
  uncover(e, 'd-home-depot');
  eq(guidedDiscovery(e.state), null, 'guidance ends once the depot is found');
  const done = introduced();
  completeConversation(done.state, 'tutorialEnd');
  eq(guidedDiscovery(done.state), null, 'free exploration after the introduction');
});

test('discovery cover includes every permanent node whose canopy overhangs the feature', () => {
  const cover = new Set(Object.values(DISCOVERY_NODES).flat());
  for (const id of Object.keys(DISCOVERY_NODES)) {
    for (const nid of DISCOVERY_NODES[id]) assert(NODES.find((n) => n.id === nid), `${nid} exists`);
  }
  for (const n of NODES) {
    if (NODE_TYPES[n.type].renewable || cover.has(n.id)) continue;
    assert(visualRadius(n) > 0, `${n.id} has a drawn size`);
  }
  const big = NODES.filter((n) => n.type === 'largePine' && !NODE_TYPES[n.type].renewable);
  assert(big.every((n) => visualRadius(n) > NODE_TYPES[n.type].radius), 'canopies are wider than trunks');
});

test('a discovery becomes interactable on the same strike that announces it', () => {
  const e = introduced();
  const PLOT = 'home-plot-s1';
  const id = HIDDEN_SITE[PLOT];
  const site = SITES.find((x) => x.id === PLOT)!;
  let seen = -1;
  e.onEvent((ev) => { if (ev.type === 'discover' && ev.id === id) seen = nearby(e, site.x, site.z).filter((i) => i.kind === 'site').length; });
  uncover(e, id);
  eq(seen, 1, 'interaction available when the notification fires');
  assert(DISCOVERY_NODES[id].every((n) => e.state.nodes[n].depleted), 'no covering growth left standing');
});

test('optional paths: found by clearing, built incrementally, persisted, never required', () => {
  eq(PATH_PROJECTS.length, 74, 'seventy-four paving projects');
  eq(TERRITORIES.map((t) => PATH_PROJECTS.filter((p) => p.territory === t.id).length).join(), '8,7,7,5,8,9,7,7,7,9', 'per territory');
  const e = introduced();
  for (const t of TERRITORIES) e.state.territories[t.id].unlocked = true;
  const def = PATH_PROJECTS.find((p) => PATH_NODES[p.id].length > 0)!;
  assert(!e.state.paths[def.id].found, 'hidden at first');
  for (const d of pathRequires(def)) uncover(e, d);
  clearNodes(e, PATH_NODES[def.id]);
  assert(e.state.paths[def.id].found, 'found once its places are uncovered and its ground is clear');
  const cost = pathCost(def);
  for (const [k, v] of Object.entries(cost)) {
    assert(k === 'wood' || k === 'stone', `${k} is basic`);
    assert((v ?? 0) >= 5, 'modest cost');
  }
  e.state.storage = { wood: Math.floor((cost.wood ?? 0) / 2), stone: Math.floor((cost.stone ?? 0) / 2) };
  e.state.backpack = {};
  assert(e.buildPath(def.id), 'partial delivery');
  assert(!e.state.paths[def.id].built, 'not built after half');
  const e2 = new GameEngine(roundTrip(e.state));
  eq(e2.state.paths[def.id].contributed.wood, Math.floor((cost.wood ?? 0) / 2), 'contribution persisted');
  rich(e2);
  const before = e2.state.storage.wood!;
  assert(e2.buildPath(def.id), 'final delivery');
  assert(e2.state.paths[def.id].built, 'built');
  eq(before - e2.state.storage.wood!, (cost.wood ?? 0) - Math.floor((cost.wood ?? 0) / 2), 'charged only the remainder');
  assert(!e2.buildPath(def.id), 'one-time project');
  assert(roundTrip(e2.state).paths[def.id].built, 'built persists');
  for (const t of TERRITORIES) if (t.gate) assert(!JSON.stringify(gateStatus(e2.state, t.id)).includes('path-'), `${t.id} never requires a path`);
});

test('path routes are walkable and clear of buildings before and after paving', () => {
  const all = () => true;
  const roads = CONNECTIONS.map((c) => c.corridor);
  for (const p of PATH_PROJECTS) {
    for (const [ax, az, bx, bz] of pathSegs(p)) {
      const len = Math.hypot(bx - ax, bz - az);
      for (let t = 0; t <= len; t += 0.5) {
        const x = ax + ((bx - ax) * t) / len, z = az + ((bz - az) * t) / len;
        assert(isInsideWalkable(x, z, BALANCE.player.radius, all, roads), `${p.id} walkable at ${x.toFixed(1)},${z.toFixed(1)}`);
        for (const r of RUINS) if (r.kind !== 'farmland') assert(Math.abs(x - r.x) > r.collider.hx || Math.abs(z - r.z) > r.collider.hz, `${p.id} crosses ${r.id}`);
      }
    }
  }
  const e = fresh();
  const id = PATH_PROJECTS[0].id;
  const cols = new GameEngine(roundTrip(e.state)).collidersSnapshot().length;
  e.state.paths[id] = { found: true, built: true, contributed: {} };
  eq(new GameEngine(roundTrip(e.state)).collidersSnapshot().length, cols, 'paving adds no obstacles');
  const onMainRoad = (s: number[]) => PATHS.some((m) => segDist(s[0], s[1], m) < 0.01 && segDist(s[2], s[3], m) < 0.01);
  assert(PATH_PROJECTS.filter((p) => !p.main).every((p) => pathSegs(p).every((s) => !onMainRoad(s))), 'only main-road projects pave the mandatory roads');
  eq(TERRITORIES.map((t) => PATH_PROJECTS.filter((p) => p.territory === t.id && p.main).length).join(), '1,1,1,1,1,1,1,1,1,1', 'one main road per territory');
  assert(PATH_PROJECT[id], 'lookup by id');
});

test('territory completion counts discoveries and optional paths', () => {
  const e = introduced();
  const c0 = territoryCompletion(e.state, 'home');
  eq(c0.total, territoryDiscoveries(e.state, 'home').total + territoryPaths(e.state, 'home').total, 'total includes paths');
  eq(c0.done, 0, 'nothing done');
  const id = PATH_PROJECTS.find((p) => p.territory === 'home')!.id;
  e.state.paths[id].built = true;
  eq(territoryCompletion(e.state, 'home').paved, 1, 'paved path counted');
  eq(territoryCompletion(e.state, 'home').done, 1, 'counts toward completion');
});

test('building placement: with everything restored, no sealed pockets and every footprint approachable', () => {
  for (const t of TERRITORIES) {
    const r = validatePlacement(t.id);
    eq(r.unreachable.join(), '', `${t.id} unreachable footprints`);
    eq(r.pockets.length, 0, `${t.id} sealed pockets ${JSON.stringify(r.pockets.slice(0, 4))}`);
  }
  const e = fresh();
  for (const t of TERRITORIES) e.state.territories[t.id].unlocked = true;
  for (const c of CONNECTIONS) e.state.connections[c.id].restored = true;
  rich(e);
  clearLot(e, 'stone-plot-s2', 0);
  assert(e.preparePlot('stone-plot-s2', 0), 'prepare the boundary plot');
  const site = SITES.find((x) => x.id === 'stone-plot-s2')!;
  e.state.player.x = site.x + 1.2;
  e.state.player.z = site.z - 1.2;
  assert(e.build('stone-plot-s2', [0], 'cottage'), 'build with the player standing on the plot');
  const p = e.state.player;
  assert(isInsideWalkable(p.x, p.z, BALANCE.player.radius, e.isUnlocked, e.openRoads()), 'player on walkable ground');
  for (const c of e.collidersSnapshot()) {
    const d = c.kind === 'circle' ? Math.hypot(p.x - c.x, p.z - c.z) - c.r : Math.hypot(Math.max(0, Math.abs(p.x - c.x) - c.hx), Math.max(0, Math.abs(p.z - c.z) - c.hz));
    assert(d >= BALANCE.player.radius - 0.02, 'player clear of the new building');
  }
});

test('legacy saves gain path defaults without losing discoveries or cleared ground', () => {
  const { raw } = legacyV4();
  delete (raw as Record<string, unknown>).paths;
  const s = restoreSave(raw);
  for (const p of PATH_PROJECTS) assert(s.paths[p.id] && !s.paths[p.id].built, `${p.id} defaults`);
  for (const d of DISCOVERIES.filter((x) => x.territory === 'home')) assert(s.discoveries[d.id], `${d.id} still discovered`);
  for (const p of PATH_PROJECTS.filter((x) => x.territory === 'home')) {
    if (PATH_NODES[p.id].every((n) => s.nodes[n].depleted)) assert(s.paths[p.id].found, `${p.id} found over already-cleared ground`);
  }
  eq(s.version, SAVE_VERSION, 'version');
});

test('Village Hall statistics cover its own group of five territories', () => {
  eq(hallScope(RUIN[VILLAGE_HALL].territory).join(), 'home,northMeadow,oakwood,stonehill,ironvale', 'Ironvale hall covers 1-5');
  const e = fresh();
  const g = scopedStats(e.state, ['home']);
  eq(g.territories, 1, 'one territory');
  eq(g.ruins, RUINS.filter((r) => r.territory === 'home').length, 'only in-scope buildings');
  eq(g.permanent, NODES.filter((n) => n.territory === 'home' && !NODE_TYPES[n.type].renewable).length, 'only in-scope nodes');
  const full = scopedStats(e.state, hallScope('ironvale'));
  eq(full.ruins, RUINS.filter((r) => TERRITORY[r.territory].index <= 5).length, 'all five territories in the first group');
  eq(hallScope('willowbrook').join(), 'willowbrook,oakgrove,limestoneHollow,copperCreek,harvestCrossing', 'Willowbrook opens the second group, with Oakgrove, Limestone Hollow, Copper Creek and Harvest Crossing');
  eq(RUIN[VILLAGE_HALL].maxLevel, 1, 'still a single level');
});


console.log('\nPhase 1J-A: architecture');
test('visual stages: levels 1, 5, 10, 15 and 20 each open a new stage; single-level buildings keep one look', () => {
  const at = (l: number) => visualStage(l, 20);
  eq([1, 5, 10, 15, 20].map(at).join(), ARCH_STAGES.join(), 'one stage per milestone');
  eq([4, 9, 14, 19].map(at).join(), 'restored,established,developed,prosperous', 'stage holds until the next milestone');
  eq(new Set([1, 5, 10, 15, 20].map(at)).size, 5, 'five distinct stages');
  for (const b of Object.values(BUILDINGS)) eq(stageIndex(1, b.maxLevel), 0, `${b.id} starts restored`);
  eq(stageIndex(1, RUIN[VILLAGE_HALL].maxLevel), stageIndex(20, RUIN[VILLAGE_HALL].maxLevel), 'hall has a single look');
});

test('cosmetic variants are deterministic, in range and varied', () => {
  const ids = [...RUINS.map((r) => r.id), ...SITES.flatMap((s) => siteLots(s).map((l) => plotBuildingKey(s.id, [l])))];
  for (const id of ids) {
    const v = variantOf(id);
    assert(Number.isInteger(v) && v >= 0 && v < ARCH_VARIANTS, `${id} in range`);
    eq(variantOf(id), v, `${id} stable`);
  }
  eq(new Set(ids.map(variantOf)).size, ARCH_VARIANTS, 'all variants appear');
  const cottages = RUINS.filter((r) => r.kind === 'cottage').map((r) => variantOf(r.id));
  assert(new Set(cottages).size > 1, 'cottages differ from one another');
});

test('ruined and restored looks come from existing state, and a variant never changes on upgrade or reload', () => {
  const e = fresh();
  rich(e);
  const id = 'home-refuge-1';
  const look = (s: GameState) => archLook(RUIN_ARCH.cottage, id, s.ruins[id]?.level ?? 0, RUIN[id].maxLevel);
  const before = look(e.state);
  assert(before.ruined, 'unrestored is ruined');
  assert(e.restoreRuin(id), 'restore');
  const lv1 = look(e.state);
  assert(!lv1.ruined, 'restored');
  eq(lv1.stage, 0, 'level 1 still looks worn');
  eq(lv1.variant, before.variant, 'same variant as its ruin');
  for (let k = 0; k < 6; k++) e.upgradeRuin(id);
  const up = look(e.state);
  assert(up.stage >= 1, `upgraded stage (level ${e.state.ruins[id].level})`);
  eq(up.variant, lv1.variant, 'variant survives upgrades');
  const loaded = roundTrip(e.state);
  eq(JSON.stringify(look(loaded)), JSON.stringify(up), 'identical after reload');

  const S = 'home-plot-s1';
  clearLot(e, S, 0);
  assert(e.preparePlot(S, 0) && e.build(S, [0], 'cottage'), 'build cottage');
  const b = Object.values(e.state.buildings).find((x) => x.siteId === S)!;
  const key = plotBuildingKey(b.siteId, b.lots);
  assert(!key.includes(b.uid), 'variant key independent of the build time');
  e.upgrade(b.uid);
  const b2 = roundTrip(e.state).buildings[b.uid];
  eq(plotBuildingKey(b2.siteId, b2.lots), key, 'plot key stable after upgrade and reload');
  eq(b2.level, b.level, 'level untouched');
});

test('building models stay inside their allotted spaces at every stage', () => {
  for (const r of RUINS) {
    if (r.kind === 'farmland') continue;
    const kind = RUIN_ARCH[r.kind];
    const f = archFit(kind, r.collider);
    const { hx, hz } = ARCH_SIZE[kind].extent;
    assert(f > 0.85 && f <= 1, `${r.id} fit ${f}`);
    assert(hx * f <= r.collider.hx + ARCH_OVERHANG + 1e-9 && hz * f <= r.collider.hz + ARCH_OVERHANG + 1e-9, `${r.id} reaches past its space`);
    assert(ARCH_SIZE[kind].w / 2 * f <= r.collider.hx + 0.15 && ARCH_SIZE[kind].d / 2 * f <= r.collider.hz + 0.15, `${r.id} body inside its collider`);
  }
  const half = LOT.size / 2;
  for (const id of BUILDING_IDS) {
    const e = ARCH_SIZE[BUILDING_ARCH[id]].extent;
    assert(e.hx <= half && e.hz <= half, `${id} within one lot`);
    assert(e.hx * 2 <= LOT.offset * 2 + 0.01, `${id} never meets the building on the neighbouring lot`);
  }
  assert(ARCH_SIZE.travelPost.extent.hx <= 1.2, 'travel post compact');
});

test('upgrading never changes obstacles; every territory stays fully walkable', () => {
  const e = fresh();
  for (const t of TERRITORIES) e.state.territories[t.id].unlocked = true;
  rich(e);
  for (const r of RUINS) if (!isRestored(e.state, r.id)) e.restoreRuin(r.id);
  const S = 'home-plot-s1';
  clearLot(e, S, 0);
  assert(e.preparePlot(S, 0) && e.build(S, [0], 'cottage'), 'build cottage');
  const lowObstacles = JSON.stringify(new GameEngine(roundTrip(e.state)).collidersSnapshot());
  const s = roundTrip(e.state);
  for (const [id, r] of Object.entries(s.ruins)) if (r.level > 0) r.level = RUIN[id].maxLevel;
  for (const b of Object.values(s.buildings)) b.level = BUILDINGS[b.defId].maxLevel;
  eq(JSON.stringify(new GameEngine(s).collidersSnapshot()), lowObstacles, 'obstacles identical at level 20');
  for (const t of TERRITORIES) eq(validatePlacement(t.id).pockets.length, 0, `${t.id} no sealed pockets`);
  const rs = RUINS.filter((r) => r.kind === 'farmland');
  const cs = new GameEngine(s).collidersSnapshot();
  for (const f of rs) assert(!cs.some((c) => c.kind === 'rect' && c.x === f.x && c.z === f.z), `${f.id} farm walkable`);
});

test('existing saves load unchanged: appearance needs no new save data', () => {
  const e = fresh();
  rich(e);
  assert(e.restoreRuin('home-depot'), 'restore');
  e.upgradeRuin('home-depot');
  const raw = JSON.stringify(e.state);
  const loaded = restoreSave(JSON.parse(raw));
  eq(loaded.ruins['home-depot'].level, e.state.ruins['home-depot'].level, 'level kept');
  eq(loaded.version, SAVE_VERSION, 'same save version');
  eq(JSON.stringify(Object.keys(loaded).sort()), JSON.stringify(Object.keys(e.state).sort()), 'no new save fields');
  eq(loaded.player.x, e.state.player.x, 'position kept');
  eq(loaded.gold, e.state.gold, 'gold kept');
});

console.log('\nPhase 1J-B: construction, paving and territory architecture');
const plotState = (e: GameEngine, siteId: string, lot: number) => { clearLot(e, siteId, lot); assert(e.preparePlot(siteId, lot), `prepare ${siteId}:${lot}`); };
const unlockedRich = () => {
  const e = fresh();
  for (const t of TERRITORIES) e.state.territories[t.id].unlocked = true;
  for (const c of CONNECTIONS) e.state.connections[c.id].restored = true;
  rich(e);
  return e;
};

test('single-lot construction: every building fills exactly one prepared lot, any building on any lot', () => {
  for (const id of BUILDING_IDS) {
    const e = unlockedRich();
    for (const r of RUINS) e.state.ruins[r.id].level = Math.max(1, e.state.ruins[r.id].level);
    for (const site of SITES) {
      for (const lot of siteLots(site)) {
        plotState(e, site.id, lot);
        assert(!e.build(site.id, [0, 1], id), `${id} refuses two lots`);
        assert(e.build(site.id, [lot], id), `${id} on ${site.id}:${lot}`);
        assert(!e.build(site.id, [lot], id), `${site.id}:${lot} cannot be built twice`);
      }
    }
    const built = Object.values(e.state.buildings);
    eq(built.length, SITES.reduce((a, s) => a + siteLots(s).length, 0), `${id} fills every lot`);
    assert(built.every((b) => b.lots.length === 1 && b.defId === id), `${id} one lot each`);
  }
});

test('several buildings of one type, side by side on a large plot, each keep their own level and upgrades', () => {
  const e = unlockedRich();
  plotState(e, 'home-plot-l1', 0);
  plotState(e, 'home-plot-l1', 1);
  assert(e.build('home-plot-l1', [0], 'warehouse') && e.build('home-plot-l1', [1], 'warehouse'), 'two warehouses on one plot');
  plotState(e, 'home-plot-s1', 0);
  e.state.worldTime += 1;
  assert(e.build('home-plot-s1', [0], 'warehouse'), 'and a third elsewhere');
  const ws = Object.values(e.state.buildings).filter((b) => b.defId === 'warehouse');
  eq(ws.length, 3, 'three warehouses');
  eq(new Set(ws.map((b) => b.uid)).size, 3, 'distinct buildings');
  assert(e.upgrade(ws[0].uid), 'upgrade one');
  const s = roundTrip(e.state);
  eq(s.buildings[ws[0].uid].level, 2, 'upgraded one kept its level');
  eq(s.buildings[ws[1].uid].level, 1, 'the others unchanged');
  eq(s.sites['home-plot-l1'].lots.join(), [ws[0].uid, ws[1].uid].join(), 'both lots occupied by their own building');
});

test('partial construction deliveries persist per lot and never block the neighbouring lot', () => {
  const e = unlockedRich();
  plotState(e, 'north-plot-l1', 0);
  plotState(e, 'north-plot-l1', 1);
  const cost = buildingCost('cottage', 1);
  e.state.storage = { wood: Math.floor((cost.wood ?? 0) / 2) };
  e.state.backpack = {};
  e.state.gold = 0;
  assert(e.build('north-plot-l1', [0], 'cottage'), 'partial delivery accepted');
  const key = projectKey.build('north-plot-l1', [0], 'cottage');
  const s = roundTrip(e.state);
  eq(s.projects[key]?.wood, Math.floor((cost.wood ?? 0) / 2), 'contribution saved');
  eq(Object.keys(s.buildings).length, 0, 'not built yet');
  const e2 = new GameEngine(s);
  rich(e2);
  assert(!e2.build('north-plot-l1', [0], 'warehouse'), 'the planned lot holds its plan');
  assert(e2.build('north-plot-l1', [1], 'warehouse'), 'the other lot is free');
  const before = e2.state.storage.wood!;
  assert(e2.build('north-plot-l1', [0], 'cottage'), 'finish the cottage');
  eq(before - e2.state.storage.wood!, (cost.wood ?? 0) - Math.floor((cost.wood ?? 0) / 2), 'only the remainder charged');
  assert(!e2.state.projects[key], 'project closed');
});

/** A version-9 save holding a two-lot warehouse, a two-lot plan, and assorted paving. */
function legacyTwoLot() {
  const e = unlockedRich();
  plotState(e, 'home-plot-l1', 0);
  plotState(e, 'home-plot-l1', 1);
  plotState(e, 'home-plot-l2', 0);
  plotState(e, 'home-plot-l2', 1);
  const raw = JSON.parse(JSON.stringify(e.state));
  raw.version = 9;
  raw.buildings = { 'b-old': { uid: 'b-old', defId: 'warehouse', siteId: 'home-plot-l1', lots: [0, 1], level: 3 } };
  raw.sites['home-plot-l1'].lots = ['b-old', 'b-old'];
  raw.projects = { 'build:home-plot-l2:01:lumberWorkshop': { wood: 40, stone: 10 }, 'upgrade:b-old:4': { wood: 7 } };
  return raw as Record<string, unknown> & GameState;
}

test('two-lot buildings migrate to one lot: level, upgrades and deliveries kept, the freed lot is usable', () => {
  const raw = legacyTwoLot();
  const storage = { ...raw.storage };
  const s = restoreSave(JSON.parse(JSON.stringify(raw)));
  eq(s.buildings['b-old'].lots.join(), '0', 'keeps its first lot');
  eq(s.buildings['b-old'].level, 3, 'level kept');
  eq(s.buildings['b-old'].siteId, 'home-plot-l1', 'never moved to another plot or territory');
  eq(s.sites['home-plot-l1'].lots.join(), 'b-old,', 'second lot freed');
  assert(s.lots[lotKey('home-plot-l1', 1)].prepared, 'freed lot stays prepared');
  eq(s.projects['upgrade:b-old:4']?.wood, 7, 'upgrade deliveries kept');
  eq(s.projects[projectKey.build('home-plot-l2', [0], 'lumberWorkshop')]?.wood, 40, 'two-lot plan moved onto one lot');
  eq(Object.keys(s.projects).filter((k) => k.startsWith('build:')).length, 1, 'no duplicated plans');
  eq(s.storage.wood, storage.wood, 'nothing refunded when the plan fits');
  const e = new GameEngine(s);
  rich(e);
  assert(e.build('home-plot-l1', [1], 'cottage'), 'freed lot accepts a new building');
  eq(Object.values(e.state.buildings).length, 2, 'no duplicated building');
});

test('a plan with no free lot left is refunded rather than lost', () => {
  const raw = legacyTwoLot();
  raw.buildings['b-two'] = { uid: 'b-two', defId: 'cottage', siteId: 'home-plot-l2', lots: [0], level: 1 };
  raw.projects['build:home-plot-l2:1:warehouse'] = { stone: 5 };
  const wood = raw.storage.wood ?? 0;
  const s = restoreSave(JSON.parse(JSON.stringify(raw)));
  eq(Object.keys(s.projects).filter((k) => k.includes('lumberWorkshop')).length, 0, 'unplaceable plan removed');
  eq(s.storage.wood, wood + 40, 'its wood handed back');
  eq(s.projects['build:home-plot-l2:1:warehouse']?.stone, 5, 'single-lot plan untouched');
});

test('repeated migration and reloads are stable', () => {
  const s1 = restoreSave(JSON.parse(JSON.stringify(legacyTwoLot())));
  const s2 = roundTrip(s1);
  const s3 = roundTrip(s2);
  eq(JSON.stringify(s3.buildings), JSON.stringify(s1.buildings), 'buildings stable');
  eq(JSON.stringify(s3.projects), JSON.stringify(s1.projects), 'plans stable');
  eq(JSON.stringify(s3.paths), JSON.stringify(s1.paths), 'paving stable');
  eq(s3.storage.wood, s1.storage.wood, 'no repeated refunds');
  eq(s3.gold, s1.gold, 'no repeated gold');
});

test('paving migration: legacy ids map, paved stays paved without double charge, extra deliveries refunded', () => {
  const ids = Object.keys(LEGACY_PATH_IDS);
  eq(ids.length, 16, 'all sixteen earlier projects mapped');
  assert(ids.every((id) => PATH_PROJECT[LEGACY_PATH_IDS[id]]), 'every mapping lands on a current project');
  const [a, b, c] = ids.map((id) => PATH_PROJECT[LEGACY_PATH_IDS[id]]);
  const ca = pathCost(c);
  const { paths, refund } = migratePaving({
    [ids[0]]: { found: true, built: true, contributed: { wood: 9 } },
    [ids[1]]: { found: true, built: false, contributed: { stone: 2 } },
    [ids[2]]: { found: true, built: false, contributed: { wood: (ca.wood ?? 0) + 11 } },
    'path-removed-long-ago': { found: true, built: false, contributed: { stone: 6 } },
    'path-paved-long-ago': { found: true, built: true, contributed: { stone: 50 } },
  });
  assert(paths[a.id].built && paths[a.id].found, 'paved stays paved');
  eq(JSON.stringify(paths[a.id].contributed), '{}', 'paved needs nothing more');
  eq(paths[b.id].contributed.stone, 2, 'partial delivery kept');
  eq(paths[c.id].contributed.wood, ca.wood, 'capped at the new cost');
  eq(refund.wood, 11, 'excess wood back');
  eq(refund.stone, 6, 'unknown unpaved delivery back; a paved one already spent');
  const raw = legacyTwoLot();
  raw.paths = { [ids[0]]: { found: true, built: true, contributed: {} } } as GameState['paths'];
  const s = restoreSave(JSON.parse(JSON.stringify(raw)));
  assert(s.paths[a.id].built, 'paved survives a full load');
  for (const p of PATH_PROJECTS) assert(s.paths[p.id], `${p.id} present after load`);
});

test('paving networks: one connected network per territory joining every building, plot, post, entrance and exit', () => {
  for (const t of TERRITORIES) {
    const r = validateTerritory(t.id);
    eq(r.paving.join(' | '), '', `${t.id} paving`);
    assert(entrancePoints(t.id).length >= (t.gate ? 1 : 0) + (t.index < TERRITORIES.length ? 1 : 0), `${t.id} entrances listed`);
  }
  const split = stripComponents([
    { seg: [0, 0, 5, 0], hw: 1, label: 'a' },
    { seg: [5.5, 0, 9, 0], hw: 1, label: 'b' },
    { seg: [30, 0, 35, 0], hw: 1, label: 'c' },
  ]);
  eq(split.length, 2, 'the connectivity check separates a detached stretch');
});

test('paving is walkable ground everywhere, including Northbrook\'s Oakwood road and Oakwood\'s main road', () => {
  const roads = CONNECTIONS.map((c) => c.corridor);
  for (const id of ['path-north-east-road', 'path-oak-trail']) {
    const p = PATH_PROJECT[id];
    for (const [ax, az, bx, bz] of pathSegs(p)) {
      const len = Math.hypot(bx - ax, bz - az);
      for (let k = 0; k <= len; k += 0.25) {
        const x = ax + ((bx - ax) * k) / len, z = az + ((bz - az) * k) / len;
        assert(isInsideWalkable(x, z, BALANCE.player.radius, () => true, roads), `${p.id} at ${x.toFixed(1)},${z.toFixed(1)}`);
      }
    }
  }
  const locked = (t: TerritoryId) => t !== 'stonehill';
  assert(!isInsideWalkable(0, -150, BALANCE.player.radius, locked, []), 'barriers still stand while locked');
});

test('paving markers: walkable, approachable, clear of buildings and other interactions, on their own road', () => {
  for (const t of TERRITORIES) eq(validateTerritory(t.id).markers.join(' | '), '', `${t.id} markers`);
  eq(Object.keys(PATH_MARKER).length, PATH_PROJECTS.length, 'one marker each');
  for (const p of PATH_PROJECTS) {
    const m = PATH_MARKER[p.id];
    assert(Math.min(...pathSegs(p).map((sg) => segDist(m.x, m.z, sg))) <= pathHalfWidth(p), `${p.id} marker on its road`);
  }
  const e = fresh();
  for (const t of TERRITORIES) e.state.territories[t.id].unlocked = true;
  const p = PATH_PROJECTS[3];
  e.state.paths[p.id].found = true;
  e.state.player.x = PATH_MARKER[p.id].x;
  e.state.player.z = PATH_MARKER[p.id].z;
  const near = nearby(e, PATH_MARKER[p.id].x, PATH_MARKER[p.id].z);
  assert(near.some((i) => i.kind === 'path'), 'standing at the marker offers the paving project');
});

test('Village Hall: same footprint, function, cost and statistics after the redesign', () => {
  const h = RUIN[VILLAGE_HALL];
  eq(`${h.x},${h.z},${h.collider.hx},${h.collider.hz}`, '-8.5,-229,2.6,2.2', 'footprint unchanged');
  eq(JSON.stringify(h.cost), JSON.stringify({ wood: 320, stone: 260, gold: 250 }), 'cost unchanged');
  eq(h.kind, 'hall', 'still the hall');
  assert(h.required, 'still required for Territory 6');
  const f = archFit(RUIN_ARCH.hall, h.collider);
  assert(ARCH_SIZE.hall.extent.hx * f <= h.collider.hx + ARCH_OVERHANG + 1e-9, 'model inside its space');
  eq(hallScope('ironvale').length, 5, 'oversees five territories');
  eq(TERRITORY_CATEGORIES[TERRITORY.ironvale.category].hall, 'village', 'Ironvale is a village centre');
  eq(TERRITORY_CATEGORIES.major.hall, 'grand', 'major settlements reserve the Grand Town Hall');
});

test('territory configuration: categories, unique prefixes, growth and safe spots come from one definition', () => {
  eq(TERRITORIES.map((t) => t.category).join(), 'ordinary,ordinary,ordinary,ordinary,village,ordinary,ordinary,ordinary,ordinary,village', 'categories');
  eq(new Set(TERRITORIES.map((t) => t.nodePrefix)).size, TERRITORIES.length, 'unique node prefixes');
  for (const t of TERRITORIES) {
    assert(NODES.filter((n) => n.territory === t.id && !n.area).every((n) => n.id.startsWith(`${t.nodePrefix}-`)), `${t.id} nodes use its prefix`);
    assert(t.growth.trees.length && t.growth.cover.length, `${t.id} growth defined`);
    assert(territorySafeSpots(t.id, true).length >= 2, `${t.id} has recovery spots`);
    const cat = TERRITORY_CATEGORIES[t.category];
    assert(cat.minLots >= 1 && cat.label, `${t.id} category defaults`);
  }
  eq(TERRITORIES.map((t) => NODES.filter((n) => n.territory === t.id).length).join(), '364,285,327,333,386,366,321,293,338,313', 'resource layout pinned');
  assert(TERRITORY_CATEGORIES.village.minLots > TERRITORY_CATEGORIES.ordinary.minLots, 'villages offer more homes');
  assert(TERRITORY_CATEGORIES.village.growth.step <= TERRITORY_CATEGORIES.ordinary.growth.step || TERRITORY_CATEGORIES.village.growth.sparse < TERRITORY_CATEGORIES.ordinary.growth.sparse, 'villages have less open gathering');
});

test('generic territory validation passes for every territory', () => {
  eq(validateWorld().join(' | '), '', 'realm-wide ids and order');
  for (const t of TERRITORIES) {
    for (const [check, problems] of Object.entries(validateTerritory(t.id))) eq(problems.join(' | '), '', `${t.id} ${check}`);
  }
  const needs = gateNeeds('stonehill');
  assert(Object.keys(needs).every((k) => ['wood', 'stone', 'gold'].includes(k)), 'gates need basic materials only');
});

test('collision safety: buildings on boundary lots never trap the player, and recovery stays in the territory', () => {
  const e = unlockedRich();
  for (const site of SITES) {
    for (const lot of siteLots(site)) {
      plotState(e, site.id, lot);
      const c = lotCenter(site, lot);
      e.state.player.x = c.x;
      e.state.player.z = c.z;
      e.state.worldTime += 1;
      assert(e.build(site.id, [lot], 'warehouse'), `build ${site.id}:${lot}`);
      const p = e.state.player;
      assert(isInsideWalkable(p.x, p.z, BALANCE.player.radius, e.isUnlocked, e.openRoads()), `${site.id}:${lot} player on walkable ground`);
      for (const col of e.collidersSnapshot()) {
        const d = col.kind === 'circle' ? Math.hypot(p.x - col.x, p.z - col.z) - col.r : Math.hypot(Math.max(0, Math.abs(p.x - col.x) - col.hx), Math.max(0, Math.abs(p.z - col.z) - col.hz));
        assert(d >= BALANCE.player.radius - 0.02, `${site.id}:${lot} player clear of obstacles`);
      }
      eq(TERRITORIES.find((t) => Math.abs(t.cz - p.z) <= Math.abs(TERRITORY[site.territory].cz - p.z))?.id, site.territory, `${site.id}:${lot} stays in ${site.territory}`);
    }
  }
  for (const t of TERRITORIES) eq(validatePlacement(t.id).pockets.length, 0, `${t.id} no sealed pockets`);
});

console.log('\nPhase 2A-1: Willowbrook and manufacturing');
const MILL = 'willow-sawmill';
const atMill = (e: GameEngine, id = MILL) => {
  const b = e.state.buildings[id];
  e.interaction = (b ? { kind: 'site', id: b.siteId, x: 0, z: 0 } : { kind: 'ruin', id, x: RUIN[id].x, z: RUIN[id].z }) as Interaction;
};
const millEngine = () => {
  const e = unlockedRich();
  e.state.ruins[MILL].level = 1;
  ensureManufactories(e.state, Date.now());
  return e;
};

test('Willowbrook unlocks only after Ironvale, and its Sawmill is required to go further', () => {
  const e = fresh();
  rich(e);
  for (const r of RUINS) e.state.ruins[r.id].level = 1;
  unlockThrough(e, 'stonehill');
  assert(!e.contribute('willowbrook'), 'Ironvale must open first');
  unlockThrough(e, 'willowbrook');
  assert(e.state.territories.willowbrook.unlocked, 'Willowbrook open');
  eq(TERRITORIES[TERRITORY.willowbrook.index].id, 'oakgrove', 'Oakgrove follows Willowbrook');
  eq(requiredRuins('willowbrook').map((r) => r.id).sort().join(), 'willow-depot,willow-sawmill', 'depot and Sawmill required');
  assert(POST_REQUIRED.includes('willowbrook'), 'its Travel Post is required too');
  const s = createInitialState();
  for (const d of DISCOVERIES.filter((x) => x.territory === 'willowbrook')) assert(!isDiscovered(s, d.id), `${d.id} starts hidden`);
  assert(ruinHidden(s, MILL), 'the Sawmill ruin starts hidden');
});

test('berry bushes give berries; the renewable berry thicket regrows and upgrades', () => {
  const e = unlockedRich();
  const bush = nodeOf(e.state, 'rBerry', 'willowbrook');
  assert(bush && NODE_TYPES.rBerry.tool === 'hand', 'berry bushes need no tool');
  e.state.backpack = {};
  for (let k = 0; !bush.depleted && k < 50; k++) e.strike(bush);
  assert(bush.depleted && (e.state.backpack.berries ?? 0) > 0, 'picked berries land in the backpack');
  assert(NODE_TYPES.rBerry.renewable, 'berry bushes regrow');
  const area = AREA['willow-berries'];
  eq(area.territory, 'willowbrook', 'thicket in Willowbrook');
  eq(area.nodeType, 'rBerry', 'thicket grows berry bushes');
  const bushes = () => Object.values(e.state.nodes).filter((n) => n.typeId === 'rBerry' && n.territory === 'willowbrook').length;
  const before = bushes();
  assert(before > 0, 'thicket starts with bushes');
  assert(e.upgradeArea(area.id) && e.upgradeArea(area.id), 'thicket upgrades');
  assert(bushes() >= before, 'upgrading never removes bushes');
  eq(NODES.filter((n) => n.territory !== 'willowbrook' && NODE_TYPES[n.type].resource === 'berries').length, 0, 'no berries outside Willowbrook');
});

test('the Willowbrook Sawmill restores with wood and stone only and gains its own production stores', () => {
  const e = fresh();
  e.state.territories.willowbrook.unlocked = true;
  eq(costEntries(RUIN[MILL].cost).map(([k]) => k).sort().join(), 'stone,wood', 'no planks to restore it');
  e.state.storage = { ...RUIN[MILL].cost };
  e.state.backpack = {};
  assert(!e.state.manufacturing[MILL], 'no stores before restoration');
  assert(e.restoreRuin(MILL) && isRestored(e.state, MILL), 'restored');
  const m = e.state.manufacturing[MILL];
  assert(m && m.recipe === 'planks' && m.running, 'production stores created and ready');
});

test('additional Sawmills: locked until the original is restored, then any number, each independent', () => {
  const e = unlockedRich();
  e.state.ruins[MILL].level = 0;
  plotState(e, 'willow-plot-s1', 0);
  assert(!e.build('willow-plot-s1', [0], 'sawmill'), 'locked before restoration');
  e.state.ruins[MILL].level = 1;
  assert(e.build('willow-plot-s1', [0], 'sawmill'), 'buildable once restored');
  plotState(e, 'willow-plot-s2', 0);
  assert(e.build('willow-plot-s2', [0], 'sawmill'), 'a second in the same territory');
  plotState(e, 'home-plot-s1', 0);
  assert(e.build('home-plot-s1', [0], 'sawmill'), 'and one back home');
  const mills = Object.values(e.state.buildings).filter((b) => b.defId === 'sawmill');
  eq(mills.length, 3, 'three new Sawmills');
  assert(mills.every((b) => b.level === 1 && b.lots.length === 1 && e.state.manufacturing[b.uid]), 'level 1, one lot, own stores');
  const [a, b] = mills;
  atMill(e, a.uid);
  assert(e.manufactureDeposit(a.uid, 'wood', 40, 'storage'), 'fill one');
  eq(e.state.manufacturing[a.uid].input.wood, 40, 'first has wood');
  eq(e.state.manufacturing[b.uid].input.wood ?? 0, 0, 'second untouched');
  eq(e.state.manufacturing[MILL].input.wood ?? 0, 0, 'original untouched');
  e.state.manufacturing[a.uid].lastProcessed = 0;
  processManufacturing(e.state, 5, 0);
  eq(e.state.manufacturing[a.uid].output.planks, 1, 'first produces');
  eq(e.state.manufacturing[b.uid].output.planks ?? 0, 0, 'second idle');
  eq(BUILDINGS.sawmill.unlockedBy, MILL, 'the original is not a buildable copy');
  assert(!RUIN[MILL].category || RUIN[MILL].category === 'permanent', 'the original stays a permanent landmark');
});

test('capacities and speed grow linearly per level; the recipe ratio never changes', () => {
  eq([1, 2, 10, 20].map((l) => inputCapacity('sawmill', l)).join(), '100,105,145,195', 'input capacity');
  eq([1, 2, 10, 20].map((l) => outputCapacity('sawmill', l)).join(), '50,52,72,97', 'output capacity');
  eq(itemSeconds('planks', 1), 5, '5 s per plank at level 1');
  eq(Math.round(speedMultiplier(11) * 100) / 100, 1.3, '+3% speed per level');
  eq(RECIPES.planks.inputs.wood, 2, '2 wood per plank');
  eq(MANUFACTURING.offlineEfficiency, 0.25, 'offline at 25%');
  const e = millEngine();
  atMill(e);
  assert(e.manufactureDeposit(MILL, 'wood', 500, 'storage'), 'deposit');
  eq(e.state.manufacturing[MILL].input.wood, 100, 'deposit stops at capacity');
  assert(!e.manufactureDeposit(MILL, 'stone', 5, 'storage'), 'only recipe inputs accepted');
  e.state.ruins[MILL].level = 10;
  eq(inputRoom(e.state.manufacturing[MILL], 10, 'wood'), 45, 'upgraded capacity takes more');
});

test('deposits draw from backpack, storage or both in exact amounts; nothing moves away from the mill', () => {
  const e = millEngine();
  e.state.backpack = { wood: 30 };
  e.state.storage = { wood: 200 };
  e.interaction = null;
  assert(!e.manufactureDeposit(MILL, 'wood', 10, 'both'), 'must stand at the Sawmill');
  atMill(e);
  assert(e.manufactureDeposit(MILL, 'wood', 12, 'backpack'), 'from backpack');
  eq(e.state.backpack.wood, 18, 'backpack paid');
  assert(e.manufactureDeposit(MILL, 'wood', 8, 'storage'), 'from storage');
  eq(e.state.storage.wood, 192, 'storage paid');
  assert(e.manufactureDeposit(MILL, 'wood', 150, 'both'), 'from both');
  eq(e.state.backpack.wood, 0, 'backpack first');
  eq(e.state.storage.wood, 130, 'then storage, only what fits');
  eq(e.state.manufacturing[MILL].input.wood, 100, 'full');
});

test('production runs anywhere: in another territory, while busy elsewhere, and offline at 25%', () => {
  const e = millEngine();
  const m = e.state.manufacturing[MILL];
  m.input.wood = 100;
  e.state.player.x = TERRITORY.home.travelPost.x;
  e.state.player.z = TERRITORY.home.travelPost.z;
  e.interaction = null;
  for (let i = 0; i < 52; i++) e.update(0.1);
  eq(m.output.planks, 1, 'one plank after five seconds in Home');
  eq(m.input.wood, 98, 'two wood used');
  const t0 = 1_000_000;
  m.lastProcessed = t0;
  m.progress = 0;
  processManufacturing(e.state, 0.016, t0 + 200_000);
  eq(m.output.planks, 11, 'ten more planks in 200 s away (25% speed)');
  eq(m.lastProcessed, t0 + 200_000, 'time is consumed');
  processManufacturing(e.state, 0, t0 + 200_000);
  eq(m.output.planks, 11, 'the same time never counts twice');
  m.lastProcessed = t0;
  processManufacturing(e.state, 0, t0 + 10_000_000);
  eq(m.output.planks + m.input.wood / 2, 50, 'ratio held: every plank cost two wood');
  assert(m.output.planks <= outputCapacity('sawmill', 1), 'never past the output store');
});

test('collection: partial amounts and Collect All limited by the backpack; never into storage', () => {
  const e = millEngine();
  const m = e.state.manufacturing[MILL];
  m.output.planks = 40;
  m.manual.planks = 40;
  e.state.storage = {};
  e.state.backpack = { stone: backpackCapacity(e.state) - 15 };
  atMill(e);
  assert(e.manufactureCollect(MILL, 'planks', 5), 'take five');
  eq(e.state.backpack.planks, 5, 'five carried');
  eq(m.output.planks, 35, 'thirty-five left');
  assert(e.manufactureCollect(MILL, 'planks', 999), 'collect all');
  eq(e.state.backpack.planks, 15, 'only what fits');
  eq(m.output.planks, 25, 'the rest stays in the mill');
  eq(e.state.storage.planks ?? 0, 0, 'nothing sent to storage');
  assert(!e.manufactureCollect(MILL, 'planks', 1), 'full backpack collects nothing');
});

test('XP is granted on collection only, for the amount collected, once', () => {
  const e = millEngine();
  const m = e.state.manufacturing[MILL];
  e.state.skills.character = { level: 1, xp: 0 };
  e.state.backpack = {};
  m.input.wood = 20;
  m.lastProcessed = 0;
  processManufacturing(e.state, 25, 0);
  eq(m.output.planks, 5, 'five made');
  eq(e.state.skills.character.xp, 0, 'no XP for production itself');
  atMill(e);
  assert(e.manufactureCollect(MILL, 'planks', 2), 'collect two');
  eq(e.state.skills.character.xp, 2 * MANUFACTURING.productXp.planks!, 'XP for two');
  const e2 = new GameEngine(roundTrip(e.state));
  atMill(e2);
  assert(e2.manufactureCollect(MILL, 'planks', 99), 'collect the rest after loading');
  eq(e2.state.skills.character.xp, 5 * MANUFACTURING.productXp.planks!, 'XP for exactly five in total');
  m.output.planks = 3;
  m.manual.planks = 0;
  const xp = e.state.skills.character.xp;
  assert(e.manufactureCollect(MILL, 'planks', 3), 'collect untracked goods');
  eq(e.state.skills.character.xp, xp, 'goods already rewarded earn nothing twice');
});

test('Stop After Current finishes the item in hand, stops at once when idle, and never restarts by itself', () => {
  const e = millEngine();
  const m = e.state.manufacturing[MILL];
  m.input.wood = 20;
  m.progress = 0.5;
  m.lastProcessed = 0;
  atMill(e);
  assert(e.manufactureStop(MILL), 'request stop');
  assert(m.running && m.stopRequested, 'pending until the item is done');
  eq(productionState(m, 1), 'stopping', 'shown as stopping');
  processManufacturing(e.state, 30, 0);
  eq(m.output.planks, 1, 'only the current plank finished');
  assert(!m.running && !m.stopRequested, 'now stopped');
  processManufacturing(e.state, 60, 0);
  m.input.wood = 40;
  processManufacturing(e.state, 60, 0);
  eq(m.output.planks, 1, 'no automatic restart, even with new wood');
  assert(e.manufactureStart(MILL) && m.running, 'resume');
  processManufacturing(e.state, 5, 0);
  eq(m.output.planks, 2, 'producing again');
  m.progress = 0;
  assert(e.manufactureStop(MILL), 'stop between items');
  assert(!m.running, 'stops immediately when nothing is in progress');
  startProduction(m);
  m.input.wood = 0;
  m.progress = 0.3;
  stopAfterCurrent(m, 1);
  assert(!m.running, 'waiting for materials stops immediately');
});

test('Return Unused Materials sends what fits to storage and keeps the rest', () => {
  const e = millEngine();
  const m = e.state.manufacturing[MILL];
  m.input.wood = 60;
  e.state.storage = {};
  atMill(e);
  assert(e.manufactureReturn(MILL), 'returned');
  eq(e.state.storage.wood, 60, 'all to storage');
  eq(m.input.wood, 0, 'mill empty');
  m.input.wood = 60;
  e.state.storage = { stone: storageCapacity(e.state) - 25 };
  e.state.backpack = {};
  assert(e.manufactureReturn(MILL), 'partly returned');
  eq(e.state.storage.wood, 25, 'only what fits');
  eq(m.input.wood, 35, 'the rest stays');
  eq(e.state.backpack.wood ?? 0, 0, 'never into the backpack');
  e.state.storage.stone = storageCapacity(e.state);
  assert(!e.manufactureReturn(MILL), 'full storage takes nothing');
  eq(m.input.wood, 35, 'nothing lost');
});

test('recipe changes only while stopped and empty; free, and level is kept', () => {
  const e = millEngine();
  const m = e.state.manufacturing[MILL];
  m.input.wood = 4;
  assert(!canChangeRecipe(m), 'running with materials');
  m.running = false;
  assert(!canChangeRecipe(m), 'stopped but not empty');
  m.input = {};
  assert(canChangeRecipe(m), 'stopped and empty');
  eq(MANUFACTURERS.sawmill.recipes.join(), 'planks,oakPlanks', 'planks and oak planks');
  assert(!setRecipe(e.state, MILL, 'planks'), 'choosing the same recipe changes nothing');
  eq(e.state.ruins[MILL].level, 1, 'level kept');
});

test('saving mid-production and with a pending stop restores exactly; v10 saves migrate', () => {
  const e = millEngine();
  const m = e.state.manufacturing[MILL];
  m.input.wood = 30;
  m.output.planks = 7;
  m.manual.planks = 7;
  m.progress = 0.4;
  m.stopRequested = true;
  m.lastProcessed = Date.now() - 1000;
  const s = roundTrip(e.state);
  const r = s.manufacturing[MILL];
  eq(`${r.input.wood},${r.output.planks},${r.manual.planks},${r.progress}`, '30,7,7,0.4', 'stores and progress kept');
  assert(r.running && r.stopRequested, 'pending stop kept');
  eq(roundTrip(s).manufacturing[MILL].output.planks, 7, 'second load adds nothing');
  m.running = false;
  m.stopRequested = false;
  assert(!roundTrip(e.state).manufacturing[MILL].running, 'a stopped mill stays stopped');
  const v10 = JSON.parse(JSON.stringify(createInitialState()));
  v10.version = 10;
  delete v10.manufacturing;
  v10.gold = 321;
  v10.storage = { wood: 44 };
  v10.territories.northMeadow.unlocked = true;
  const mig = restoreSave(v10);
  eq(mig.version, SAVE_VERSION, 'migrated to the current version');
  eq(SAVE_VERSION, 11, 'version 11');
  eq(`${mig.gold},${mig.storage.wood},${mig.territories.northMeadow.unlocked}`, '321,44,true', 'progress kept');
  eq(Object.keys(mig.manufacturing).length, 0, 'no stores without a Sawmill');
  assert(!mig.territories.willowbrook.unlocked, 'Willowbrook starts locked');
  const junk = JSON.parse(JSON.stringify(e.state));
  junk.manufacturing[MILL] = { recipe: 'gold', input: { wood: -5 }, progress: 'x' };
  junk.manufacturing.ghost = { recipe: 'planks', input: { wood: 9 } };
  const clean = restoreSave(junk);
  assert(clean.manufacturing[MILL].recipe === 'planks' && clean.manufacturing[MILL].progress === 0, 'malformed record cleaned');
  assert(!clean.manufacturing.ghost, 'stores of missing buildings dropped');
});

test('upgrades keep the stores; planks join upgrade costs from level 6 with no circular dependency', () => {
  const e = millEngine();
  const m = e.state.manufacturing[MILL];
  m.input.wood = 50;
  m.output.planks = 10;
  assert(e.upgradeRuin(MILL) && e.state.ruins[MILL].level === 2, 'upgrade to 2');
  eq(`${m.input.wood},${m.output.planks}`, '50,10', 'contents kept');
  eq(inputCapacity('sawmill', 2), 105, 'capacity grew');
  for (let l = 2; l <= 5; l++) assert(!ruinUpgradeCost(RUIN[MILL], l).planks, `level ${l} needs no planks`);
  assert((ruinUpgradeCost(RUIN[MILL], 6).planks ?? 0) > 0, 'level 6 needs planks');
  assert(!buildingCost('sawmill', 1).planks && !buildingCost('cottage', 5).planks, 'early building levels need no planks');
  assert((buildingCost('cottage', 6).planks ?? 0) > 0, 'level 6 buildings need planks');
  assert(!ruinUpgradeCost(RUIN['home-depot'], 5).planks && (ruinUpgradeCost(RUIN['home-depot'], 6).planks ?? 0) > 0, 'other restorations too');
  e.state.ruins[MILL].level = 5;
  delete e.state.storage.planks;
  e.state.backpack = {};
  assert(e.upgradeRuin(MILL), 'partial delivery without planks');
  eq(e.state.ruins[MILL].level, 5, 'still level 5');
  const key = projectKey.ruinUpgrade(MILL, 6);
  assert((e.state.projects[key]?.wood ?? 0) > 0, 'wood contribution kept');
  const e2 = new GameEngine(roundTrip(e.state));
  assert((e2.state.projects[key]?.wood ?? 0) > 0, 'contribution survives saving');
  e2.state.storage.planks = 1000;
  assert(e2.upgradeRuin(MILL) && e2.state.ruins[MILL].level === 6, 'completes once planks arrive');
});

test('Willowbrook paving: nine connected projects; the road to Oakgrove appears only once the ferry road is found', () => {
  const ps = PATH_PROJECTS.filter((p) => p.territory === 'willowbrook');
  eq(ps.length, 9, 'nine projects');
  eq(ps.filter((p) => p.main).length, 1, 'one main road');
  for (const [check, problems] of Object.entries(validateTerritory('willowbrook'))) eq(problems.join(' | '), '', `willowbrook ${check}`);
  eq(validatePlacement('willowbrook').pockets.length, 0, 'no sealed pockets');
  const e = fresh();
  e.state.discoveries[HIDDEN_EXIT.oakgrove] = false;
  assert(exitHidden(e.state, 'oakgrove'), 'hidden before the ferry road is found');
  e.state.discoveries[HIDDEN_EXIT.oakgrove] = true;
  assert(!exitHidden(e.state, 'oakgrove'), 'the road to Oakgrove once found');
});

test('Territories 1-5 keep their layout, costs and discoveries', () => {
  eq(TERRITORIES.slice(0, 5).map((t) => t.id).join(), 'home,northMeadow,oakwood,stonehill,ironvale', 'order kept');
  eq(TERRITORIES.slice(0, 5).map((t) => NODES.filter((n) => n.territory === t.id).length).join(), '364,285,327,333,386', 'nodes kept');
  eq(TERRITORIES.slice(0, 5).map((t) => PATH_PROJECTS.filter((p) => p.territory === t.id).length).join(), '8,7,7,5,8', 'paving kept');
  assert(!NODES.some((n) => n.territory !== 'willowbrook' && n.type === 'rBerry'), 'no new node types outside Willowbrook');
  eq(TERRITORY.ironvale.unlockCost.wood !== undefined, true, 'Ironvale still costs basic materials');
});

console.log('\nPhase 2A-2: Oakgrove and Limestone Hollow');
const NEW_LANDS = ['oakgrove', 'limestoneHollow'] as const;
const OLD_LANDS = TERRITORIES.filter((t) => t.index <= 6).map((t) => t.id);

test('Oakgrove and Limestone Hollow unlock strictly in sequence after Willowbrook; everything in them starts hidden', () => {
  const e = fresh();
  rich(e);
  for (const r of RUINS) e.state.ruins[r.id].level = 1;
  unlockThrough(e, 'ironvale');
  assert(!e.contribute('oakgrove'), 'Willowbrook must open first');
  unlockThrough(e, 'willowbrook');
  assert(!e.contribute('limestoneHollow'), 'Oakgrove must open first');
  unlockThrough(e, 'oakgrove');
  assert(!e.state.territories.limestoneHollow.unlocked, 'Limestone Hollow still locked');
  unlockThrough(e, 'limestoneHollow');
  assert(e.state.territories.limestoneHollow.unlocked, 'Limestone Hollow open');
  eq(TERRITORIES.slice(0, 8).map((t) => t.index).join(), '1,2,3,4,5,6,7,8', 'eight in order before Copper Creek');
  eq(requiredRuins('oakgrove').map((r) => r.id).sort().join(), 'grove-depot,grove-workshop', 'Oakgrove depot and Lumber Workshop required');
  eq(requiredRuins('limestoneHollow').map((r) => r.id).sort().join(), 'hollow-depot,hollow-workshop', 'Hollow depot and Stone Workshop required');
  const s = createInitialState();
  for (const d of DISCOVERIES.filter((x) => NEW_LANDS.includes(x.territory as (typeof NEW_LANDS)[number]))) assert(!isDiscovered(s, d.id), `${d.id} starts hidden`);
  for (const t of NEW_LANDS) {
    for (const r of RUINS.filter((x) => x.territory === t)) assert(ruinHidden(s, r.id), `${r.id} hidden`);
    for (const x of SITES.filter((p) => p.territory === t)) assert(siteHidden(s, x.id), `${x.id} hidden`);
    for (const a of AREAS.filter((p) => p.territory === t)) assert(areaHidden(s, a.id), `${a.id} hidden`);
  }
});

test('Oakgrove layout: depot, post, Lumber Workshop, three cottages, a wheat farm, eight plots, a landmark; half the trees are oak', () => {
  const ruins = RUINS.filter((r) => r.territory === 'oakgrove');
  eq(ruins.map((r) => r.id).join(), 'grove-depot,grove-workshop,grove-refuge-1,grove-refuge-2,grove-refuge-3,grove-farm-1', 'buildings');
  eq(RUIN['grove-workshop'].kind, 'lumberWorkshop', 'regional lumber workshop');
  eq(RUIN['grove-workshop'].maxLevel, 20, 'to level 20');
  eq(SITES.filter((x) => x.territory === 'oakgrove').map((x) => siteLots(x).length).join(), '1,1,1,1,1,1,1,1', 'eight single plots');
  assert(LANDMARKS.some((l) => l.id === 'd-grove-stump' && l.model === 'stump'), 'Elder Oak Stump landmark');
  eq(DISCOVERY_BY_ID['d-grove-stump'].kind, 'historical', 'historical');
  for (const r of ruins) for (const [k] of costEntries(r.cost)) assert(['wood', 'stone', 'gold', 'planks'].includes(k), `${r.id} costs basics and planks only`);
  const trees = permanent('oakgrove').filter((n) => NODE_TYPES[n.type].tool === 'axe');
  const share = trees.filter((n) => n.type === 'oak').length / trees.length;
  assert(share >= 0.45 && share <= 0.6, `about half the permanent trees are oak (${share.toFixed(2)})`);
  eq(territoryDiscoveries(createInitialState(), 'oakgrove').total, 21, 'Oakgrove discoveries counted');
});

test('Limestone Hollow layout: depot, post, Stone Workshop, two cottages, a farm, ten plots, a landmark; half the rocks are limestone', () => {
  const ruins = RUINS.filter((r) => r.territory === 'limestoneHollow');
  eq(ruins.map((r) => r.id).join(), 'hollow-depot,hollow-workshop,hollow-refuge-1,hollow-refuge-2,hollow-farm-1', 'buildings');
  eq(RUIN['hollow-workshop'].kind, 'miningWorkshop', 'regional stone workshop');
  eq(SITES.filter((x) => x.territory === 'limestoneHollow').map((x) => siteLots(x).length).join(), '1,1,1,1,1,1,1,1,1,1', 'ten single plots');
  assert(LANDMARKS.some((l) => l.id === 'd-hollow-kiln' && l.model === 'kiln'), 'Old Lime Kiln landmark');
  eq(DISCOVERY_BY_ID['d-hollow-kiln'].kind, 'historical', 'historical');
  for (const r of ruins) assert(!('oakPlanks' in r.cost) && !('limestone' in r.cost), `${r.id} needs no oak planks or limestone`);
  const rocks = permanent('limestoneHollow').filter((n) => NODE_TYPES[n.type].tool === 'pickaxe');
  const share = rocks.filter((n) => n.type === 'limestone').length / rocks.length;
  assert(share >= 0.45 && share <= 0.6, `about half the permanent rocks are limestone (${share.toFixed(2)})`);
  eq(territoryDiscoveries(createInitialState(), 'limestoneHollow').total, 23, 'Hollow discoveries counted');
});

test('oakwood and limestone: stone tools gather them, they go into storage and sell', () => {
  const e = unlockedRich();
  for (const r of RUINS) e.state.ruins[r.id].level = Math.max(1, e.state.ruins[r.id].level);
  e.state.storage = {};
  for (const [type, res, t, price] of [['oak', 'oakWood', 'oakgrove', 3], ['limestone', 'limestone', 'limestoneHollow', 3]] as const) {
    eq(BALANCE.market.sell[res], price, `${res} sells for ${price}`);
    const n = nodeOf(e.state, type, t);
    assert(toolForNode(e.state, NODE_TYPES[type]).ok, `${type} workable with stone tools`);
    e.state.backpack = {};
    for (let k = 0; !n.depleted && k < 200; k++) e.strike(n);
    assert(n.depleted, `${type} cleared`);
    const got = e.state.backpack[res] ?? 0;
    eq(got, 6, `${type} yields six ${res}`);
    atDepot(e);
    e.depositAll();
    eq(e.state.storage[res], got, `${res} stored`);
    const g = e.state.gold;
    assert(e.sell(res, got), `${res} sold`);
    eq(e.state.gold - g, got * price, 'paid the listed price');
    assert(!roundTrip(e.state).nodes[n.id] || roundTrip(e.state).nodes[n.id].depleted, 'cleared node stays cleared after loading');
  }
  eq(BALANCE.market.sell.oakPlanks, 9, 'oak planks sell for 9');
});

test('specialised areas: four per territory, eight nodes at level 1, upgrades to 20 add nodes locally', () => {
  const want: Record<string, string> = {
    oakgrove: 'grove-woodland:rPine,grove-quarry:rRock,grove-oaks-west:rOak,grove-oaks-south:rOak',
    limestoneHollow: 'hollow-woodland:rPine,hollow-quarry:rRock,hollow-lime-north:rLimestone,hollow-lime-south:rLimestone',
  };
  for (const t of NEW_LANDS) eq(AREAS.filter((a) => a.territory === t).map((a) => `${a.id}:${a.nodeType}`).join(), want[t], `${t} areas`);
  const e = unlockedRich();
  rich(e, 1e8);
  for (const id of ['grove-oaks-west', 'hollow-lime-south']) {
    const a = AREA[id];
    eq(a.baseCount, 8, `${id} starts with eight`);
    eq(a.maxLevel, 20, `${id} to level 20`);
    const inArea = Object.values(e.state.nodes).filter((n) => NODES.find((p) => p.id === n.id)!.area === id);
    const active = () => inArea.filter((n) => e.isNodeActive(n)).length;
    eq(active(), 8, `${id} eight active`);
    const other = AREAS.find((x) => x.nodeType === a.nodeType && x.id !== id)!;
    const otherBefore = e.state.areas[other.id];
    for (let l = 2; l <= 20; l++) assert(e.upgradeArea(id), `${id} to ${l}`);
    assert(!e.upgradeArea(id), 'capped at 20');
    eq(active(), inArea.length, `${id} every slot active at 20`);
    assert(inArea.length > 8, 'upgrades added nodes');
    eq(e.state.areas[other.id], otherBefore, 'other areas unaffected');
    assert(NODE_TYPES[a.nodeType].renewable, 'area nodes regrow');
  }
});

test('oak planks: two oakwood make one in ten seconds, only at a Sawmill of level 4 once oakwood is known; never required', () => {
  const r = RECIPES.oakPlanks;
  eq(`${r.inputs.oakWood},${r.output},${r.outputQty},${r.seconds},${r.minLevel}`, '2,oakPlanks,1,10,4', 'recipe');
  const e = millEngine();
  plotState(e, 'willow-plot-s1', 0);
  assert(e.build('willow-plot-s1', [0], 'sawmill'), 'a second Sawmill');
  const second = Object.values(e.state.buildings).find((b) => b.defId === 'sawmill')!;
  for (const t of [...NEW_LANDS, 'copperCreek', 'harvestCrossing'] as const) e.state.territories[t].unlocked = false;
  e.state.storage = {};
  e.state.backpack = {};
  const m = e.state.manufacturing[MILL];
  m.running = false;
  atMill(e);
  assert(!e.manufactureRecipe(MILL, 'oakPlanks'), 'level 1 Sawmill cannot');
  e.state.ruins[MILL].level = 4;
  assert(!e.manufactureRecipe(MILL, 'oakPlanks'), 'oakwood not yet known');
  e.state.territories.oakgrove.unlocked = true;
  e.state.manufacturing[second.uid].running = false;
  atMill(e, second.uid);
  assert(!e.manufactureRecipe(second.uid, 'oakPlanks'), 'each Sawmill needs its own level 4');
  atMill(e);
  assert(e.manufactureRecipe(MILL, 'oakPlanks'), 'level 4 Sawmill switches');
  eq(e.state.manufacturing[second.uid].recipe, 'planks', 'the other Sawmill keeps its recipe');
  e.state.storage.oakWood = 40;
  assert(e.manufactureDeposit(MILL, 'oakWood', 40, 'storage'), 'oakwood deposited');
  assert(!e.manufactureDeposit(MILL, 'wood', 5, 'storage'), 'plain wood refused');
  startProduction(m);
  m.lastProcessed = 0;
  processManufacturing(e.state, 10.01, 0);
  eq(`${m.output.oakPlanks},${m.input.oakWood}`, '1,38', 'one oak plank from two oakwood in ten seconds');
  m.running = false;
  assert(!e.manufactureRecipe(MILL, 'planks'), 'cannot switch while holding materials');
  const total = () => (m.input.oakWood ?? 0) + 2 * (m.output.oakPlanks ?? 0) + (e.state.storage.oakWood ?? 0) + (e.state.backpack.oakWood ?? 0) + 2 * ((e.state.backpack.oakPlanks ?? 0) + (e.state.storage.oakPlanks ?? 0));
  const before = total();
  e.state.backpack = {};
  assert(e.manufactureCollect(MILL, 'oakPlanks', 99), 'collect');
  e.manufactureReturn(MILL);
  eq(total(), before, 'nothing lost or converted on the way out');
  eq(`${m.input.oakWood},${m.output.oakPlanks}`, '0,0', 'emptied');
  assert(e.manufactureRecipe(MILL, 'planks'), 'back to planks once empty');
  eq(e.state.ruins[MILL].level, 4, 'level kept');
  const costs: Cost[] = [
    ...TERRITORIES.flatMap((t) => [t.unlockCost, t.prepCost, t.travelPost.cost]), ...RUINS.flatMap((x) => [x.cost, ruinUpgradeCost(x, 1)]),
    ...CONNECTIONS.map((c) => c.cost), ...AREAS.map((a) => areaUpgradeCost(a, 1)), ...PATH_PROJECTS.map((p) => pathCost(p)),
  ];
  assert(costs.every((c) => !c.oakPlanks), 'oak planks are never required');
  assert(!futureRequirements(createInitialState()).some((x) => /oak planks/i.test(x.label)), 'not for Territory 9 either');
});

test('manufacturing saves keep the oak plank recipe, stores and level', () => {
  const e = millEngine();
  e.state.ruins[MILL].level = 4;
  const m = e.state.manufacturing[MILL];
  m.running = false;
  atMill(e);
  assert(e.manufactureRecipe(MILL, 'oakPlanks'), 'switched');
  m.input.oakWood = 12;
  m.output.oakPlanks = 3;
  m.manual.oakPlanks = 3;
  m.progress = 0.25;
  const r = roundTrip(e.state).manufacturing[MILL];
  eq(`${r.recipe},${r.input.oakWood},${r.output.oakPlanks},${r.progress}`, 'oakPlanks,12,3,0.25', 'kept');
  eq(roundTrip(e.state).ruins[MILL].level, 4, 'Sawmill level kept');
});

test('v11 saves from before the expansion load with the new lands closed and every bit of progress kept', () => {
  const raw = JSON.parse(JSON.stringify(createInitialState()));
  eq(SAVE_VERSION, 11, 'still version 11: the expansion needs no migration');
  for (const t of ['northMeadow', 'oakwood', 'stonehill', 'ironvale', 'willowbrook']) raw.territories[t].unlocked = true;
  for (const t of NEW_LANDS) delete raw.territories[t];
  for (const k of ['ruins', 'areas', 'connections', 'paths', 'travelPosts']) for (const id of Object.keys(raw[k])) if (/^(grove|hollow|conn-hollow)/.test(id) || NEW_LANDS.includes(id as never)) delete raw[k][id];
  for (const id of Object.keys(raw.nodes)) if (NEW_LANDS.includes(raw.nodes[id].territory)) delete raw.nodes[id];
  for (const id of Object.keys(raw.sites)) if (/^(grove|hollow)/.test(id)) delete raw.sites[id];
  for (const id of Object.keys(raw.lots)) if (/^(grove|hollow)/.test(id)) delete raw.lots[id];
  raw.gold = 4321;
  raw.storage = { wood: 77, planks: 14 };
  raw.ruins['willow-sawmill'] = { level: 3, contributed: {} };
  raw.discoveries = { 'd-willow-ferry-road': true };
  raw.manufacturing = { 'willow-sawmill': { recipe: 'planks', input: { wood: 20 }, output: { planks: 4 }, manual: { planks: 4 }, progress: 0.5, running: true } };
  raw.player = { x: 4, z: -316, rot: 0 };
  const s = restoreSave(raw);
  eq(`${s.gold},${s.storage.wood},${s.storage.planks},${s.ruins['willow-sawmill'].level}`, '4321,77,14,3', 'progress kept');
  eq(`${s.manufacturing['willow-sawmill'].input.wood},${s.manufacturing['willow-sawmill'].output.planks}`, '20,4', 'Sawmill stores kept');
  for (const t of NEW_LANDS) assert(!s.territories[t].unlocked, `${t} locked`);
  assert(s.territories.willowbrook.unlocked, 'Willowbrook kept');
  assert(!exitHidden(s, 'oakgrove'), 'the ferry road found before now leads to Oakgrove');
  for (const r of RUINS.filter((x) => NEW_LANDS.includes(x.territory as never))) eq(s.ruins[r.id].level, 0, `${r.id} added unrestored`);
  for (const a of AREAS.filter((x) => NEW_LANDS.includes(x.territory as never))) eq(s.areas[a.id], 1, `${a.id} added at level 1`);
  assert(s.connections['conn-hollow-passage'] && !s.connections['conn-hollow-passage'].restored, 'passage added unrepaired');
  eq(Object.values(s.nodes).filter((n) => NEW_LANDS.includes(n.territory as never)).length, NODES.filter((n) => NEW_LANDS.includes(n.territory as never)).length, 'new lands fully grown');
  const e = new GameEngine(s);
  assert(e.state.territories[territoryAt(e.state.player.z)].unlocked, 'player stands in open land');
});

test('the hidden Old Ridge Passage splits Limestone Hollow; everything Territory 9 asks for lies before it', () => {
  const c = CONNECTION['conn-hollow-passage'];
  eq(c.requiredFor, 'copperCreek', 'required for the road into Copper Creek');
  for (const [k] of costEntries(c.cost)) assert(['wood', 'stone', 'gold', 'planks'].includes(k), `passage costs basics and planks (${k})`);
  assert(HIDDEN_CONNECTION[c.id], 'passage starts hidden');
  const near = (z: number) => z > LIME_RIDGE.z + LIME_RIDGE.halfWidth;
  for (const id of ['hollow-depot', 'hollow-workshop']) assert(near(RUIN[id].z), `${id} before the ridge`);
  assert(near(TERRITORY.limestoneHollow.travelPost.z), 'Travel Post before the ridge');
  for (const id of ['hollow-woodland', 'hollow-quarry', 'hollow-lime-north']) assert(near(AREA[id].z), `${id} before the ridge`);
  assert(!near(AREA['hollow-lime-south'].z) && !near(DISCOVERY_BY_ID['d-hollow-old-road'].rects[0].z), 'lower quarry and the old road beyond');
  const open = (t: TerritoryId) => TERRITORY[t].index <= 8;
  for (let z = LIME_RIDGE.z + 1.5; z >= LIME_RIDGE.z - 1.5; z -= 0.5) assert(!isInsideWalkable(-16, z, 0.4, open), `ridge closed at z ${z}`);
  for (let z = LIME_RIDGE.z + 1.5; z >= LIME_RIDGE.z - 1.5; z -= 0.5) assert(isInsideWalkable(-16, z, 0.4, open, [c.corridor]), `passage open at z ${z}`);
  const e = fresh();
  rich(e);
  for (const r of RUINS) e.state.ruins[r.id].level = 1;
  unlockThrough(e, 'limestoneHollow');
  e.state.connections[c.id].restored = false;
  e.state.storage = {};
  e.state.backpack = {};
  e.state.gold = 0;
  assert(!e.restoreConnection(c.id), 'cannot repair without materials');
  e.state.storage = { ...c.cost } as Record<ResourceId, number>;
  e.state.gold = c.cost.gold ?? 0;
  assert(e.restoreConnection(c.id) && e.state.connections[c.id].restored, 'repaired');
  assert(roundTrip(e.state).connections[c.id].restored, 'repair saved');
});

test('the Old Hollow Road now opens Copper Creek with exactly the requirements it was announced with', () => {
  const g = TERRITORY.copperCreek;
  eq(costEntries(g.unlockCost).map(([k, v]) => k + v).join(), 'wood800,stone700,gold1800,planks50,oakWood40,limestone40', 'old Coming Soon cost kept');
  eq(HIDDEN_EXIT.copperCreek, 'd-hollow-old-road', 'the old road discovery is now the entrance');
  eq(previousTerritory('copperCreek')?.id, 'limestoneHollow', 'entered from the Hollow');
  eq(previousTerritory('harvestCrossing')?.id, 'copperCreek', 'Copper Creek leads on to Harvest Crossing');
  const e = fresh();
  rich(e);
  for (const r of RUINS) e.state.ruins[r.id].level = 1;
  unlockThrough(e, 'limestoneHollow');
  restoreAllRequired(e, 'limestoneHollow');
  e.state.connections['conn-hollow-passage'].restored = false;
  assert(!e.contribute('copperCreek'), 'the Old Ridge Passage must be repaired first');
  e.state.connections['conn-hollow-passage'].restored = true;
  assert(e.contribute('copperCreek') && e.state.territories.copperCreek.unlocked, 'Copper Creek opens');
});

test('the Old Creek Road now opens Harvest Crossing with exactly the requirements it was announced with', () => {
  const g = TERRITORY.harvestCrossing;
  eq(costEntries(g.unlockCost).map(([k, v]) => k + v).join(), 'wood900,stone800,gold2200,planks60,oakWood45,limestone45,copperOre40', 'old Coming Soon cost kept');
  assert(!costEntries(g.unlockCost).some(([k]) => /ingot|oakPlanks/i.test(k)), 'no oak planks or ingots');
  eq(HIDDEN_EXIT.harvestCrossing, 'd-copper-old-road', 'the old road discovery is now the entrance');
  eq(previousTerritory('harvestCrossing')?.id, 'copperCreek', 'entered from Copper Creek');
  eq(g.gate?.x, -12, 'the road leaves the far bank of Copper Creek where it always did');
  const e = fresh();
  rich(e);
  for (const r of RUINS) e.state.ruins[r.id].level = 1;
  unlockThrough(e, 'copperCreek');
  restoreAllRequired(e, 'copperCreek');
  e.state.connections['conn-copper-bridge'].restored = false;
  assert(!e.contribute('harvestCrossing'), 'the Old Creek Bridge must be repaired first');
  e.state.connections['conn-copper-bridge'].restored = true;
  assert(e.contribute('harvestCrossing') && e.state.territories.harvestCrossing.unlocked, 'Harvest Crossing opens');
});

test('Travel Posts and map: both new posts restore and travel; the atlas charts both lands', () => {
  const e = unlockedRich();
  for (const t of NEW_LANDS) {
    e.state.travelPosts[t] = false;
    assert(e.restorePost(t) && e.state.travelPosts[t], `${t} post restored`);
  }
  e.state.backpack = { wood: 3 };
  e.state.travelPosts.willowbrook = true;
  e.state.player.x = TERRITORY.willowbrook.travelPost.x - 1.8;
  e.state.player.z = TERRITORY.willowbrook.travelPost.z + 1.4;
  assert(e.travel('oakgrove'), 'travel to Oakgrove');
  eq(territoryAt(e.state.player.z), 'oakgrove', 'arrived in Oakgrove');
  assert(e.travel('limestoneHollow'), 'travel to Limestone Hollow');
  eq(territoryAt(e.state.player.z), 'limestoneHollow', 'arrived in the Hollow');
  eq(e.state.backpack.wood, 3, 'backpack kept');
  for (const t of NEW_LANDS) {
    const m = MAP_TERRITORIES.find((x) => x.territory === t)!;
    assert(m && m.label.z < TERRITORY[t].cz + 30 && m.label.z > TERRITORY[t].cz - 30, `${t} labelled on the map`);
    for (const p of territorySafeSpots(t, true)) assert(isInsideWalkable(p.x, p.z, 0.4, () => true), `${t} safe spot walkable`);
  }
  eq(MAP_TERRITORIES.find((m) => m.territory === 'oakgrove')!.biome, 'forest', 'Oakgrove drawn as forest');
  eq(MAP_TERRITORIES.find((m) => m.territory === 'limestoneHollow')!.biome, 'hills', 'the Hollow drawn as hills');
  assert(MAP_BOUNDS.minZ <= FUTURE_PATH.minZ, 'map reaches the road onward');
  assert(RIDGES.some((r) => r.territory === 'limestoneHollow' && r.connection === 'conn-hollow-passage'), 'the limestone ridge is charted');
});

test('paving: seven connected optional projects in each new territory, one main road, cobblestone kept small', () => {
  for (const t of NEW_LANDS) {
    const ps = PATH_PROJECTS.filter((p) => p.territory === t);
    eq(ps.length, 7, `${t} seven projects`);
    eq(ps.filter((p) => p.main).length, 1, `${t} one main road`);
    for (const [check, problems] of Object.entries(validateTerritory(t))) eq(problems.join(' | '), '', `${t} ${check}`);
    eq(validatePlacement(t).pockets.length, 0, `${t} no sealed pockets`);
  }
  const e = fresh();
  rich(e);
  for (const r of RUINS) e.state.ruins[r.id].level = 1;
  unlockThrough(e, 'limestoneHollow');
  assert(gateStatus(e.state, 'limestoneHollow').unlocked, 'reached without paving anything');
  for (const t of NEW_LANDS) for (const p of PATH_PROJECTS.filter((x) => x.territory === t)) eq(e.state.paths[p.id].built, false, `${p.id} optional`);
});

test('Territories 1-6 keep all 2,061 resource positions and identifiers', () => {
  const old = NODES.filter((n) => OLD_LANDS.includes(n.territory));
  const text = old.map((n) => [n.id, n.type, n.x.toFixed(4), n.z.toFixed(4), n.area ?? '', n.slot ?? '', n.territory].join('|')).join('\n');
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  eq(old.length, 2061, 'count');
  eq((h >>> 0).toString(16), '4afd3be0', 'fingerprint of every id, type, position, area and slot');
  eq(OLD_LANDS.map((t) => NODES.filter((n) => n.territory === t).length).join(), '364,285,327,333,386,366', 'per territory');
  eq(OLD_LANDS.map((t) => PATH_PROJECTS.filter((p) => p.territory === t).length).join(), '8,7,7,5,8,9', 'paving kept');
  eq(OLD_LANDS.map((t) => DISCOVERIES.filter((d) => d.territory === t).length).join(), '20,16,17,15,24,21', 'discoveries kept');
  assert(NODES.every((n) => TERRITORY[n.territory].index > 6 || (NODE_TYPES[n.type].resource !== 'oakWood' && NODE_TYPES[n.type].resource !== 'limestone')), 'no new resources in the first six');
});

console.log('\nPhase 2A-3: Copper Creek');
const SMELTER = 'copper-smelter';
const smelterEngine = () => {
  const e = unlockedRich();
  e.state.ruins[SMELTER].level = 1;
  ensureManufactories(e.state, Date.now());
  return e;
};
const awayFrom = (e: GameEngine, t: TerritoryId) => {
  const post = TERRITORY[t === 'home' ? 'copperCreek' : 'home'].travelPost;
  e.state.player.x = post.x - 1.8;
  e.state.player.z = post.z + 1.4;
};

test('regrowth: every renewable kind regrows wherever the player is, after repeated gathering, upgrades and reloads', () => {
  const cases: [string, ResourceId][] = [
    ['home-woodland', 'wood'], ['willow-quarry', 'stone'], ['willow-berries', 'berries'],
    ['grove-oaks-west', 'oakWood'], ['hollow-lime-north', 'limestone'], ['copper-mine-north', 'copperOre'],
  ];
  for (const [id, res] of cases) {
    const e = unlockedRich();
    rich(e, 1e12);
    const s = e.state;
    const t = AREA[id].territory;
    const nodes = () => Object.values(s.nodes).filter((n) => nodeArea(n.id) === id);
    const present = () => nodes().filter((n) => e.isNodeActive(n)).length;
    const gatherAll = () => {
      for (const n of nodes().filter((x) => e.isNodeActive(x))) for (let k = 0; !n.depleted && k < 200; k++) { s.backpack = {}; e.strike(n); }
    };
    eq(NODE_TYPES[nodes()[0].typeId].resource, res, `${id} yields ${res}`);
    assert(NODE_TYPES[nodes()[0].typeId].renewable, `${id} is renewable`);
    eq(present(), AREA[id].baseCount, `${id} base nodes`);
    for (let round = 1; round <= 3; round++) {
      gatherAll();
      eq(present(), 0, `${id} round ${round}: gathered out`);
      assert(nodes().filter((n) => n.depleted).every((n) => n.respawnAt !== null), `${id} round ${round}: every gathered node has a regrowth timer`);
      awayFrom(e, t);
      s.worldTime += NODE_TYPES[nodes()[0].typeId].respawn + 1;
      e.update(0.05);
      eq(present(), AREA[id].baseCount, `${id} round ${round}: regrown while the player is in another territory`);
    }
    for (let l = 1; l < AREA[id].maxLevel; l++) assert(e.upgradeArea(id), `${id} upgrade to ${l + 1}`);
    const full = activeSlots(AREA[id], AREA[id].maxLevel);
    eq(present(), full, `${id} at level ${AREA[id].maxLevel} grows ${full} nodes`);
    gatherAll();
    eq(present(), 0, `${id} upgraded area gathered out`);
    const reloaded = new GameEngine(roundTrip(s));
    const rNodes = Object.values(reloaded.state.nodes).filter((n) => nodeArea(n.id) === id);
    eq(reloaded.state.areas[id], AREA[id].maxLevel, `${id} level survives save and load`);
    assert(rNodes.filter((n) => n.depleted).length === full && rNodes.filter((n) => n.depleted).every((n) => n.respawnAt !== null), `${id} depletion and timers survive save and load`);
    reloaded.state.player.x = TERRITORY[t].travelPost.x - 1.8;
    reloaded.state.player.z = TERRITORY[t].travelPost.z + 1.4;
    reloaded.state.worldTime += NODE_TYPES[rNodes[0].typeId].respawn + 1;
    reloaded.update(0.05);
    eq(rNodes.filter((n) => reloaded.isNodeActive(n)).length, full, `${id} regrows after loading, with the player in its territory`);
    assert(rNodes.filter((n) => reloaded.isNodeActive(n)).every((n) => n.remaining === n.total && n.total > 0), `${id} regrown nodes are full`);
  }
});

test('regrowth: a node is only held back while the player stands on it, then returns full', () => {
  const e = unlockedRich();
  const n = Object.values(e.state.nodes).find((x) => nodeArea(x.id) === 'grove-oaks-west')!;
  for (let k = 0; !n.depleted && k < 200; k++) { e.state.backpack = {}; e.strike(n); }
  const due = n.respawnAt!;
  e.state.player.x = n.x;
  e.state.player.z = n.z;
  e.state.worldTime = due + 0.01;
  (e as unknown as { updateWorld(): void }).updateWorld();
  assert(n.depleted && n.respawnAt! > due, 'held back while stood on');
  awayFrom(e, 'oakgrove');
  e.state.worldTime = n.respawnAt! + 0.01;
  e.update(0.05);
  assert(!n.depleted && n.remaining === n.total && n.total > 0, 'returns once the player steps away');
});

test('regression: gathering areas yield nothing until uncovered, then their regrowing nodes are available', () => {
  const e = introduced();
  const s = e.state;
  for (const t of TERRITORIES) s.territories[t.id].unlocked = true;
  for (const id of ['grove-oaks-west', 'grove-oaks-south', 'hollow-lime-north', 'copper-mine-north', 'copper-mine-south']) {
    const nodes = Object.values(s.nodes).filter((n) => nodeArea(n.id) === id);
    assert(areaHidden(s, id) && nodes.every((n) => !e.isNodeActive(n)), `${id} buried: no nodes yet`);
    uncover(e, HIDDEN_AREA[id]);
    assert(!areaHidden(s, id), `${id} uncovered by clearing its growth`);
    eq(nodes.filter((n) => e.isNodeActive(n)).length, AREA[id].baseCount, `${id} base nodes available`);
  }
});

test('copper ore: 80 durability is 16 stone-tool hits (limestone 60 is 12), yields 5, renewable mines, sells for 5', () => {
  const d = NODE_TYPES.copper;
  eq(`${d.durability},${d.quantity},${d.resource},${d.tool}`, '80,5,copperOre,pickaxe', 'copper node');
  eq(hitsToDeplete(NODE_TYPES.limestone.durability, TOOL_POWER.stone), 12, 'limestone hits');
  eq(NODE_TYPES.rCopper.renewable, true, 'renewable copper in the mines');
  eq(NODE_TYPES.copper.renewable, false, 'permanent copper among the rocks');
  const e = unlockedRich();
  e.state.ruins['home-market'].level = 1;
  const n = nodeOf(e.state, 'copper', 'copperCreek');
  e.state.backpack = {};
  let hits = 0;
  while (!n.depleted && hits < 100) { e.strike(n); hits++; }
  eq(hits, hitsToDeplete(d.durability, TOOL_POWER.stone), 'formula');
  eq(hits, 16, 'sixteen hits with stone tools');
  eq(e.state.backpack.copperOre, 5, 'five ore in the backpack');
  atDepot(e);
  e.state.storage = {};
  assert(e.depositAll(), 'stored at a depot');
  eq(e.state.storage.copperOre, 5, 'ore in storage');
  eq(BALANCE.market.sell.copperOre, 5, 'sells for 5');
  e.state.storage.copperOre = 10;
  const gold = e.state.gold;
  assert(e.sell('copperOre', 10), 'sold at the market');
  eq(e.state.gold - gold, 50, 'ten ore for fifty gold');
});

test('Copper Creek layout: depot, Smelter, three cottages, a farm, eight plots, a cart, four areas; about half the rocks are copper', () => {
  eq(RUINS.filter((r) => r.territory === 'copperCreek').map((r) => r.id).sort().join(), 'copper-depot,copper-farm-1,copper-refuge-1,copper-refuge-2,copper-refuge-3,copper-smelter', 'buildings');
  eq(SITES.filter((x) => x.territory === 'copperCreek').map((x) => siteLots(x).length).join(), '1,1,1,1,1,1,1,1', 'eight single plots');
  assert(LANDMARKS.some((l) => l.id === CART_DISCOVERY && l.model === 'cart') && DISCOVERY_BY_ID[CART_DISCOVERY].kind === 'historical', 'ore cart landmark');
  const areas = AREAS.filter((a) => a.territory === 'copperCreek');
  eq(areas.map((a) => a.nodeType).join(), 'rPine,rRock,rCopper,rCopper', 'woodland, quarry, two copper mines');
  for (const a of areas) {
    eq(`${a.baseCount},${a.maxLevel}`, '8,20', `${a.id} 8 nodes, to level 20`);
    eq(NODES.filter((n) => n.area === a.id).length, activeSlots(a, 20), `${a.id} has room for every upgrade`);
  }
  const perm = NODES.filter((n) => n.territory === 'copperCreek' && !NODE_TYPES[n.type].renewable);
  const rocks = perm.filter((n) => NODE_TYPES[n.type].tool === 'pickaxe');
  const share = rocks.filter((n) => n.type === 'copper').length / rocks.length;
  assert(share >= 0.4 && share <= 0.6, `about half the rocks are copper (${share.toFixed(2)})`);
  assert(perm.some((n) => n.type === 'oak') && perm.some((n) => n.type === 'limestone'), 'a little oak and limestone');
  const s = createInitialState();
  for (const d of DISCOVERIES.filter((x) => x.territory === 'copperCreek')) assert(!isDiscovered(s, d.id), `${d.id} starts hidden`);
});

test('the hidden Old Creek Bridge splits Copper Creek; depot, post, Smelter and three gathering areas lie before it', () => {
  const c = CONNECTION['conn-copper-bridge'];
  eq(c.requiredFor, 'harvestCrossing', 'required for the road on to Harvest Crossing');
  eq(costEntries(c.cost).map(([k]) => k).sort().join(), 'gold,oakWood,planks,stone,wood', 'bridge materials');
  assert(HIDDEN_CONNECTION[c.id], 'bridge starts hidden');
  const near = (z: number) => z > COPPER_RIVER.z + COPPER_RIVER.halfWidth;
  for (const id of ['copper-depot', SMELTER]) assert(near(RUIN[id].z), `${id} before the creek`);
  assert(near(TERRITORY.copperCreek.travelPost.z) && near(TERRITORY.copperCreek.gate!.z), 'Travel Post and entrance before the creek');
  for (const id of ['copper-woodland', 'copper-quarry', 'copper-mine-north']) assert(near(AREA[id].z), `${id} before the creek`);
  assert(!near(AREA['copper-mine-south'].z) && !near(FUTURE_PATH.z), 'lower mine and the old road beyond');
  const open = (t: TerritoryId) => TERRITORY[t].index <= 9;
  for (let z = COPPER_RIVER.z + 1.5; z >= COPPER_RIVER.z - 1.5; z -= 0.5) assert(!isInsideWalkable(-6, z, 0.4, open), `creek closed at z ${z}`);
  for (let z = COPPER_RIVER.z + 1.5; z >= COPPER_RIVER.z - 1.5; z -= 0.5) assert(isInsideWalkable(-6, z, 0.4, open, [c.corridor]), `bridge open at z ${z}`);
  const e = unlockedRich();
  e.state.connections[c.id].restored = false;
  e.state.storage = {};
  e.state.backpack = {};
  e.state.gold = 0;
  assert(!e.restoreConnection(c.id), 'cannot repair without materials');
  e.state.storage = { ...c.cost } as Record<ResourceId, number>;
  e.state.gold = c.cost.gold ?? 0;
  assert(e.restoreConnection(c.id) && e.state.connections[c.id].restored, 'repaired');
  assert(roundTrip(e.state).connections[c.id].restored, 'repair saved');
});

test('the original Smelter restores with earlier materials; copper ingots are never required anywhere', () => {
  const r = RUIN[SMELTER];
  eq(costEntries(r.cost).map(([k]) => k).sort().join(), 'limestone,oakWood,planks,stone,wood', 'restoration materials');
  eq(`${r.kind},${r.required}`, 'smelter,true', 'a required Smelter');
  const costs: Cost[] = [
    ...RUINS.map((x) => x.cost), ...CONNECTIONS.map((x) => x.cost), ...TERRITORIES.map((x) => x.unlockCost), ...TERRITORIES.map((x) => x.travelPost.cost),
    ...AREAS.map((a) => areaUpgradeCost(a, 2)), FUTURE_COST,
    ...BUILDING_IDS.flatMap((id) => Array.from({ length: BUILDINGS[id].maxLevel }, (_, i) => buildingCost(id, i + 1))),
    ...RUINS.flatMap((x) => Array.from({ length: Math.max(0, x.maxLevel - 1) }, (_, i) => ruinUpgradeCost(x, i + 2))),
  ];
  assert(costs.every((c) => !c.copperIngot), 'no cost asks for ingots');
  assert(!r.cost.copperOre && !buildingCost('smelter', 1).copperOre, 'the Smelter itself needs no copper');
  const e = fresh();
  e.state.territories.copperCreek.unlocked = true;
  e.state.storage = { ...r.cost };
  e.state.backpack = {};
  assert(!e.state.manufacturing[SMELTER], 'no stores before restoration');
  assert(e.restoreRuin(SMELTER) && isRestored(e.state, SMELTER), 'restored');
  const m = e.state.manufacturing[SMELTER];
  assert(m && m.kind === 'smelter' && m.recipe === 'copperIngots' && m.running, 'Smelter stores created and ready');
});

test('copper ingots: three ore make one in fifteen seconds; the Smelter is configured on its own', () => {
  const rc = RECIPES.copperIngots;
  eq(`${rc.inputs.copperOre},${rc.output},${rc.outputQty},${rc.seconds}`, '3,copperIngot,1,15', 'recipe');
  eq(MANUFACTURERS.smelter.recipes.join(), 'copperIngots', 'only at a Smelter');
  assert(!MANUFACTURERS.sawmill.recipes.includes('copperIngots'), 'never at a Sawmill');
  eq([1, 2, 20].map((l) => inputCapacity('smelter', l)).join(), '100,105,195', 'input capacity +5% per level');
  eq([1, 2, 20].map((l) => outputCapacity('smelter', l)).join(), '50,52,97', 'output capacity +5% per level');
  eq(Math.round(speedMultiplier(11, 1, 'smelter') * 100) / 100, 1.3, '+3% speed per level');
  eq(Math.round(itemSeconds('copperIngots', 1) * 100) / 100, 15, 'fifteen seconds at level 1');
  eq(offlineEfficiency('smelter'), 0.25, 'offline at 25%');
  const own = MANUFACTURERS.smelter;
  eq(`${own.baseInput},${own.baseOutput},${own.inputPerLevel},${own.outputPerLevel},${own.speedPerLevel},${own.offlineEfficiency}`, '100,50,0.05,0.05,0.03,0.25', 'values set on the Smelter itself');
  eq(BALANCE.market.sell.copperIngot, 20, 'ingot sells for 20');
  eq(MANUFACTURING.productXp.copperIngot, 3, 'ingot XP');
});

test('the Smelter: deposit, smelt, save, offline at 25%, conserve ore, stop, collect with XP; Sawmills untouched', () => {
  const e = smelterEngine();
  e.state.ruins[MILL].level = 1;
  ensureManufactories(e.state, Date.now());
  const m = e.state.manufacturing[SMELTER];
  e.state.storage = { copperOre: 300, wood: 50 };
  e.state.backpack = {};
  e.interaction = null;
  assert(!e.manufactureDeposit(SMELTER, 'copperOre', 30, 'storage'), 'must stand at the Smelter');
  atMill(e, SMELTER);
  assert(!e.manufactureDeposit(SMELTER, 'wood', 5, 'storage'), 'only ore accepted');
  assert(e.manufactureDeposit(SMELTER, 'copperOre', 300, 'storage'), 'deposit');
  eq(`${m.input.copperOre},${e.state.storage.copperOre}`, '100,200', 'deposit stops at capacity, the rest stays stored');
  eq(e.state.manufacturing[MILL].input.wood ?? 0, 0, 'Sawmill untouched');
  startProduction(m);
  m.lastProcessed = 0;
  m.progress = 0;
  processManufacturing(e.state, 14.9, 0);
  eq(m.output.copperIngot ?? 0, 0, 'not yet at 14.9 s');
  processManufacturing(e.state, 0.2, 0);
  eq(`${m.output.copperIngot},${m.input.copperOre}`, '1,97', 'one ingot from three ore in fifteen seconds');
  eq(Object.keys(e.state.manufacturing[MILL].output).length, 0, 'Sawmill made nothing');
  const saved = roundTrip(e.state).manufacturing[SMELTER];
  eq(`${saved.kind},${saved.recipe},${saved.input.copperOre},${saved.output.copperIngot}`, 'smelter,copperIngots,97,1', 'stores saved');
  const t0 = 1_000_000;
  m.lastProcessed = t0;
  m.progress = 0;
  processManufacturing(e.state, 0, t0 + 600_000);
  eq(m.output.copperIngot, 11, 'ten more in 600 s away (60 s each at 25%)');
  m.lastProcessed = t0;
  processManufacturing(e.state, 0, t0 + 100_000_000);
  eq((m.input.copperOre ?? 0) + (m.output.copperIngot ?? 0) * 3, 100, 'ore conserved: three per ingot');
  assert((m.output.copperIngot ?? 0) <= outputCapacity('smelter', 1), 'never past the output store');
  assert(e.manufactureStop(SMELTER), 'stop control');
  assert(productionState(m, 1) === 'stopped' || productionState(m, 1) === 'stopping', 'stopped');
  e.state.storage = {};
  assert(e.manufactureReturn(SMELTER) && (m.input.copperOre ?? 0) === 0, 'unused ore returned');
  e.state.backpack = {};
  const got = collectFrom(e.state, SMELTER, 'copperIngot', 2);
  eq(`${got.moved},${got.xp}`, '2,6', 'collecting two ingots gives 6 XP');
  assert(e.manufactureCollect(SMELTER, 'copperIngot', 1) && e.state.backpack.copperIngot === 3, 'collect control');
  e.state.ruins['home-market'].level = 1;
  const gold = e.state.gold;
  assert(e.sell('copperIngot', 3, 'backpack') && e.state.gold - gold === 60, 'ingots sell for 20 each');
});

test('additional Smelters: locked until the original is restored, then independent; modest cost, one standard lot', () => {
  const e = unlockedRich();
  e.state.ruins[SMELTER].level = 0;
  plotState(e, 'copper-plot-s1', 0);
  assert(!e.build('copper-plot-s1', [0], 'smelter'), 'locked before restoration');
  e.state.ruins[SMELTER].level = 1;
  ensureManufactories(e.state, Date.now());
  assert(e.build('copper-plot-s1', [0], 'smelter'), 'buildable once restored');
  e.state.worldTime += 1;
  plotState(e, 'copper-plot-s3', 0);
  assert(e.build('copper-plot-s3', [0], 'smelter'), 'and another');
  const smelters = Object.values(e.state.buildings).filter((b) => b.defId === 'smelter');
  eq(smelters.length, 2, 'two new Smelters');
  assert(smelters.every((b) => e.state.manufacturing[b.uid]?.kind === 'smelter'), 'each with its own stores');
  e.state.storage.copperOre = 50;
  atMill(e, smelters[0].uid);
  assert(e.manufactureDeposit(smelters[0].uid, 'copperOre', 30, 'storage'), 'fill one');
  eq(e.state.manufacturing[smelters[1].uid].input.copperOre ?? 0, 0, 'the other untouched');
  eq(e.state.manufacturing[SMELTER].input.copperOre ?? 0, 0, 'the original untouched');
  eq(`${BUILDINGS.smelter.unlockedBy},${BUILDINGS.smelter.maxLevel}`, `${SMELTER},20`, 'unlocked by the original, to level 20');
  const c1 = buildingCost('smelter', 1);
  assert((c1.planks ?? 0) > 0 && (c1.planks ?? 0) <= 20 && !c1.copperIngot, 'a modest plank cost, no ingots');
  const ex = ARCH_SIZE.smelter.extent;
  assert(ex.hx <= LOT.size / 2 && ex.hz <= LOT.size / 2, 'footprint fits one standard lot');
  for (const t of ['copperCreek'] as const) eq(validatePlacement(t).pockets.length, 0, 'no sealed pockets with Smelters built');
});

test('Copper Creek Travel Post, map and paving', () => {
  const e = unlockedRich();
  e.state.travelPosts.copperCreek = false;
  assert(e.restorePost('copperCreek') && e.state.travelPosts.copperCreek, 'post restored');
  e.state.travelPosts.limestoneHollow = true;
  e.state.player.x = TERRITORY.limestoneHollow.travelPost.x - 1.8;
  e.state.player.z = TERRITORY.limestoneHollow.travelPost.z + 1.4;
  assert(e.travel('copperCreek'), 'travel to Copper Creek');
  eq(territoryAt(e.state.player.z), 'copperCreek', 'arrived');
  e.state.travelPosts.home = true;
  assert(e.travel('home'), 'and back home');
  const m = MAP_TERRITORIES.find((x) => x.territory === 'copperCreek');
  assert(m && m.label.z < TERRITORY.copperCreek.cz + 30 && m.label.z > TERRITORY.copperCreek.cz - 30, 'labelled on the map');
  assert(MAP_BOUNDS.minZ <= FUTURE_PATH.minZ, 'map reaches the road onward');
  for (const p of territorySafeSpots('copperCreek', true)) assert(isInsideWalkable(p.x, p.z, 0.4, () => true), 'safe spot walkable');
  const ps = PATH_PROJECTS.filter((p) => p.territory === 'copperCreek');
  eq(`${ps.length},${ps.filter((p) => p.main).length}`, '7,1', 'seven projects, one main road');
  for (const [check, problems] of Object.entries(validateTerritory('copperCreek'))) eq(problems.join(' | '), '', `copperCreek ${check}`);
  eq(validatePlacement('copperCreek').pockets.length, 0, 'no sealed pockets');
});

test('older saves load with Copper Creek closed, its plots present, and every bit of progress kept', () => {
  const e = unlockedRich();
  e.state.territories.copperCreek.unlocked = false;
  e.state.ruins['willow-sawmill'].level = 3;
  const raw = JSON.parse(JSON.stringify(e.state));
  for (const id of Object.keys(raw.sites)) if (id.startsWith('copper-')) delete raw.sites[id];
  for (const id of Object.keys(raw.nodes)) if (raw.nodes[id] && NODES.find((n) => n.id === id)?.territory === 'copperCreek') delete raw.nodes[id];
  delete raw.manufacturing[SMELTER];
  const s = restoreSave(raw);
  for (const site of SITES.filter((x) => x.territory === 'copperCreek')) assert(s.sites[site.id]?.lots, `${site.id} present after load`);
  eq(Object.values(s.nodes).filter((n) => n.territory === 'copperCreek').length, 338, 'Copper Creek growth present');
  eq(s.territories.copperCreek.unlocked, false, 'still closed');
  eq(s.ruins['willow-sawmill'].level, 3, 'progress kept');
  eq(s.storage.wood, 100000, 'storage kept');
});

test('Territories 1-8 keep all 2,675 resource positions and identifiers', () => {
  const ids = TERRITORIES.filter((t) => t.index <= 8).map((t) => t.id);
  const old = NODES.filter((n) => ids.includes(n.territory));
  const text = old.map((n) => [n.id, n.type, n.x.toFixed(4), n.z.toFixed(4), n.area ?? '', n.slot ?? '', n.territory].join('|')).join('\n');
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  eq(old.length, 2675, 'count');
  eq((h >>> 0).toString(16), '482666ae', 'fingerprint of every id, type, position, area and slot');
  eq(SAVE_VERSION, 11, 'no save migration needed');
});

console.log('\nPhase 2A-4: Harvest Crossing and the Blacksmith');
const SMITH = BLACKSMITH_RUIN;
const HARVEST = 'harvestCrossing' as const;
const smithEngine = () => {
  const e = unlockedRich();
  e.state.ruins[SMITH].level = 1;
  ensureManufactories(e.state, Date.now());
  return e;
};
const heldTotal = (s: GameState, k: string) => (k === 'gold' ? s.gold : (s.storage[k as ResourceId] ?? 0) + (s.backpack[k as ResourceId] ?? 0));
const equippedDef = (s: GameState, slot: 'axe' | 'pickaxe') => s.equipment.find((x) => x.uid === s.loadout[slot])!.defId;
const extraSmith = (e: GameEngine, siteId: string) => {
  plotState(e, siteId, 0);
  e.state.worldTime += 1;
  assert(e.build(siteId, [0], 'blacksmith'), `build a Blacksmith on ${siteId}`);
  return Object.values(e.state.buildings).find((b) => b.siteId === siteId && b.defId === 'blacksmith')!.uid;
};

test('Harvest Crossing layout: hidden at start; depot, Blacksmith, hall, market, five cottages, three farms, twelve plots, two areas, the cross', () => {
  eq(RUINS.filter((r) => r.territory === HARVEST).map((r) => r.id).sort().join(),
    'harvest-blacksmith,harvest-depot,harvest-farm-1,harvest-farm-2,harvest-farm-3,harvest-hall,harvest-market,harvest-refuge-1,harvest-refuge-2,harvest-refuge-3,harvest-refuge-4,harvest-refuge-5', 'buildings');
  eq(RUINS.filter((r) => r.territory === HARVEST && r.kind === 'cottage').length, 5, 'five cottages');
  eq(RUINS.filter((r) => r.territory === HARVEST && r.kind === 'farmland').length, 3, 'three farms');
  eq(requiredRuins(HARVEST).map((r) => r.id).sort().join(), 'harvest-blacksmith,harvest-depot,harvest-hall', 'depot, Blacksmith and hall required; market optional');
  eq(SITES.filter((x) => x.territory === HARVEST).map((x) => siteLots(x).length).join(), '1,1,1,1,1,1,1,1,1,1,1,1', 'twelve single plots');
  const areas = AREAS.filter((a) => a.territory === HARVEST);
  eq(areas.map((a) => a.nodeType).join(), 'rPine,rRock', 'woodland and quarry');
  for (const a of areas) {
    eq(`${a.baseCount},${a.maxLevel}`, '3,20', `${a.id} 3 nodes, to level 20`);
    eq(NODES.filter((n) => n.area === a.id).length, activeSlots(a, 20), `${a.id} has room for every upgrade`);
  }
  eq(NODES.filter((n) => n.territory === HARVEST).length, 313, 'resource spots');
  assert(LANDMARKS.some((l) => l.id === HARVEST_CROSS_DISCOVERY && l.model === 'cross') && DISCOVERY_BY_ID[HARVEST_CROSS_DISCOVERY].kind === 'historical', 'the old market cross');
  const s = createInitialState();
  for (const d of DISCOVERIES.filter((x) => x.territory === HARVEST)) assert(!isDiscovered(s, d.id), `${d.id} starts hidden`);
  assert(!s.territories.harvestCrossing.unlocked, 'starts locked');
  for (const [check, problems] of Object.entries(validateTerritory(HARVEST))) eq(problems.join(' | '), '', `layout validation: ${check}`);
});

test('the Old Stone Bridge splits Harvest Crossing; basic materials only, stone model, damaged until repaired', () => {
  const c = CONNECTION['conn-harvest-bridge'];
  eq(c.requiredFor, 'future', 'required for Territory 11');
  eq(costEntries(c.cost).map(([k, v]) => `${k}${v}`).sort().join(), 'gold450,limestone35,planks40,stone520,wood160', 'bridge cost');
  for (const k of ['oakPlanks', 'copperIngot', 'copperOre', 'oakWood'] as const) assert(!c.cost[k], `no ${k}`);
  assert(HIDDEN_CONNECTION[c.id] && STONE_BRIDGES.has(c.id), 'hidden stone bridge');
  const near = (z: number) => z > HARVEST_RIVER.z + HARVEST_RIVER.halfWidth;
  for (const id of ['harvest-depot', SMITH]) assert(near(RUIN[id].z), `${id} before the river`);
  assert(near(TERRITORY.harvestCrossing.travelPost.z) && near(TERRITORY.harvestCrossing.gate!.z), 'post and entrance before the river');
  assert(!near(RUIN['harvest-hall'].z) && !near(FUTURE_PATH.z), 'hall and the onward road beyond');
  const open = () => true;
  for (let z = HARVEST_RIVER.z + 2; z >= HARVEST_RIVER.z - 2; z -= 0.5) assert(!isInsideWalkable(HARVEST_BRIDGE.x, z, 0.4, open), `river closed at z ${z}`);
  for (let z = HARVEST_RIVER.z + 2; z >= HARVEST_RIVER.z - 2; z -= 0.5) assert(isInsideWalkable(HARVEST_BRIDGE.x, z, 0.4, open, [c.corridor]), `bridge open at z ${z}`);
  const e = unlockedRich();
  e.state.connections[c.id].restored = false;
  e.state.storage = { stone: 300, wood: 160 } as Record<ResourceId, number>;
  e.state.gold = 0;
  assert(e.restoreConnection(c.id) && !e.state.connections[c.id].restored, 'partial repair');
  const kept = roundTrip(e.state);
  eq(kept.connections[c.id].contributed.stone, 300, 'partial repair saved');
  e.state.storage = { stone: 220, planks: 40, limestone: 35 } as Record<ResourceId, number>;
  e.state.gold = 450;
  assert(e.restoreConnection(c.id) && e.state.connections[c.id].restored, 'repaired');
  eq(heldTotal(e.state, 'stone') + heldTotal(e.state, 'gold'), 0, 'charged exactly once');
});

test('the Blacksmith: dedicated model, restores and upgrades to level 20 with basic materials, never ingots', () => {
  eq(`${RUIN_ARCH[RUIN[SMITH].kind as 'blacksmith']},${BUILDING_ARCH.blacksmith}`, 'blacksmith,blacksmith', 'own building model, not the Smelter');
  const ex = ARCH_SIZE.blacksmith.extent;
  assert(ex.hx <= LOT.size / 2 && ex.hz <= LOT.size / 2, 'footprint fits one standard lot');
  eq(ARCH_STAGES.length, 5, 'five visual stages');
  const def = RUIN[SMITH];
  eq(`${def.required},${def.maxLevel},${def.prototypeMaxLevel}`, 'true,20,20', 'required, to level 20');
  const e = unlockedRich();
  e.state.ruins[SMITH].level = 0;
  for (const d of [...DISCOVERIES.filter((x) => x.territory === HARVEST)]) e.state.discoveries[d.id] = true;
  assert(e.restoreRuin(SMITH) && isRestored(e.state, SMITH), 'restored');
  for (let l = 2; l <= 20; l++) {
    const cost = ruinUpgradeCost(def, l);
    assert(!cost.copperIngot && !cost.oakPlanks, `level ${l} needs no ingots or oak planks`);
    assert(e.upgradeRuin(SMITH), `upgrade to ${l}`);
  }
  eq(e.state.ruins[SMITH].level, 20, 'level 20');
  assert(!e.upgradeRuin(SMITH), 'no further');
  assert(!def.cost.copperIngot && !def.cost.oakPlanks, 'restoration needs no ingots or oak planks');
});

test('additional Blacksmiths: locked until the original is restored, then each upgrades on its own to level 20', () => {
  const e = unlockedRich();
  e.state.ruins[SMITH].level = 0;
  plotState(e, 'harvest-plot-s1', 0);
  assert(!e.build('harvest-plot-s1', [0], 'blacksmith'), 'locked before restoration');
  e.state.ruins[SMITH].level = 1;
  assert(e.build('harvest-plot-s1', [0], 'blacksmith'), 'buildable once restored');
  const a = Object.values(e.state.buildings).find((x) => x.siteId === 'harvest-plot-s1')!.uid;
  const b = extraSmith(e, 'harvest-plot-s3');
  for (let l = 2; l <= 4; l++) assert(e.upgrade(a), `upgrade one to ${l}`);
  eq(`${e.state.buildings[a].level},${e.state.buildings[b].level},${e.state.ruins[SMITH].level}`, '4,1,1', 'independent levels');
  eq(`${BUILDINGS.blacksmith.unlockedBy},${BUILDINGS.blacksmith.maxLevel},${BUILDINGS.blacksmith.prototypeMaxLevel}`, `${SMITH},20,20`, 'unlocked by the original, to level 20');
  for (let l = 1; l <= 20; l++) assert(!buildingCost('blacksmith', l).copperIngot, `level ${l} needs no ingots`);
  eq(validatePlacement(HARVEST).pockets.length, 0, 'no sealed pockets with Blacksmiths built');
});

test('copper recipes: exact costs at Blacksmith level 1, power 15 against stone 5, iron reserved for level 5', () => {
  eq(SMITH_RECIPES.map((r) => `${r.equipment}:${costEntries(r.cost).map(([k, v]) => `${k}${v}`).sort().join('+')}@${r.minLevel}`).join(),
    'copperAxe:copperOre30+gold750+oakWood40@1,copperPickaxe:copperOre45+gold750+oakWood25@1', 'recipes');
  for (const r of SMITH_RECIPES) for (const k of ['copperIngot', 'oakPlanks', 'planks'] as const) assert(!r.cost[k], `${r.equipment} needs no ${k}`);
  eq(`${EQUIPMENT.copperAxe.base.power},${EQUIPMENT.stoneAxe.base.power},${EQUIPMENT.copperPickaxe.base.power},${EQUIPMENT.stonePickaxe.base.power}`, '15,5,15,5', 'power');
  eq(IRON_SMITHING_LEVEL, 5, 'iron reserved for level 5');
  assert(!SMITH_RECIPES.some((r) => EQUIPMENT[r.equipment].tier === 'iron'), 'no iron recipes yet');
  eq(smithLevel(createInitialState(), SMITH), 0, 'not a working forge until restored');
});

test('forging: partial deposits persist through saves, are shared by every Blacksmith, and finish instantly with the tool equipped', () => {
  const e = smithEngine();
  const other = extraSmith(e, 'harvest-plot-s1');
  const cost = SMITH_RECIPE.copperAxe.cost;
  e.state.storage = { oakWood: 15, copperOre: 10 } as Record<ResourceId, number>;
  e.state.backpack = {};
  e.state.gold = 300;
  atMill(e, SMITH);
  assert(e.craftEquipment(SMITH, 'copperAxe', { key: 'oakWood', amount: 10 }), 'chosen amount of one resource');
  eq(`${craftFunds(e.state, 'copperAxe').oakWood},${e.state.storage.oakWood}`, '10,5', 'only the chosen amount moved');
  assert(e.craftEquipment(SMITH, 'copperAxe'), 'everything else on hand');
  const funds = { ...craftFunds(e.state, 'copperAxe') };
  eq(`${funds.oakWood},${funds.copperOre},${funds.gold}`, '15,10,300', 'partial progress recorded');
  assert(!ownsEquipment(e.state, 'copperAxe'), 'not forged yet');
  eq(Object.keys(craftFunds(e.state, 'copperPickaxe')).length, 0, 'the pickaxe is untouched');

  const loaded = new GameEngine(roundTrip(e.state));
  eq(JSON.stringify(craftFunds(loaded.state, 'copperAxe')), JSON.stringify(funds), 'progress survives save and load');
  loaded.state.storage = { oakWood: 100, copperOre: 100 } as Record<ResourceId, number>;
  loaded.state.gold = 1000;
  atMill(loaded, other);
  const worldTime = loaded.state.worldTime;
  assert(loaded.craftEquipment(other, 'copperAxe'), 'finished at a different Blacksmith');
  eq(loaded.state.worldTime, worldTime, 'no crafting time');
  assert(ownsEquipment(loaded.state, 'copperAxe'), 'forged');
  eq(`${loaded.state.storage.oakWood},${loaded.state.storage.copperOre},${loaded.state.gold}`,
    `${100 - (cost.oakWood! - 15)},${100 - (cost.copperOre! - 10)},${1000 - (cost.gold! - 300)}`, 'only the remainder was charged');
  eq(craftFunds(loaded.state, 'copperAxe').oakWood, undefined, 'finished project cleared');
  eq(equippedDef(loaded.state, 'axe'), 'copperAxe', 'equipped automatically');
  eq(equippedDef(loaded.state, 'pickaxe'), 'stonePickaxe', 'the pickaxe slot is unchanged');
  assert(ownsEquipment(loaded.state, 'stoneAxe'), 'the stone axe is kept');
  const pine = nodeOf(loaded.state, 'pine');
  eq(toolForNode(loaded.state, NODE_TYPES[pine.typeId]).power, 15, 'copper axe power 15');
  const after = roundTrip(loaded.state);
  eq(after.equipment.filter((x) => x.defId === 'copperAxe').length, 1, 'unlock is permanent and single');
  eq(equippedDef(after, 'axe'), 'copperAxe', 'still equipped after loading');
});

test('forging rules: no duplicates, presence at a working Blacksmith required, nothing taken on refusal', () => {
  const e = smithEngine();
  e.state.storage = { oakWood: 500, copperOre: 500 } as Record<ResourceId, number>;
  e.state.gold = 5000;
  const before = JSON.stringify([e.state.storage, e.state.gold]);
  e.interaction = null;
  assert(!e.craftEquipment(SMITH, 'copperPickaxe'), 'refused away from the forge');
  atMill(e, 'copper-smelter');
  assert(!e.craftEquipment(SMITH, 'copperPickaxe'), 'refused at the wrong building');
  e.state.ruins['copper-smelter'].level = 1;
  assert(!e.craftEquipment('copper-smelter', 'copperPickaxe'), 'a Smelter is not a Blacksmith');
  e.state.ruins[SMITH].level = 0;
  atMill(e, SMITH);
  assert(!e.craftEquipment(SMITH, 'copperPickaxe'), 'refused at a damaged Blacksmith');
  assert(!e.craftEquipment(SMITH, 'ironPickaxe'), 'no iron recipe');
  eq(JSON.stringify([e.state.storage, e.state.gold]), before, 'nothing taken');
  e.state.ruins[SMITH].level = 1;
  assert(e.craftEquipment(SMITH, 'copperPickaxe'), 'forged in one go');
  eq(equippedDef(e.state, 'pickaxe'), 'copperPickaxe', 'equipped');
  eq(equippedDef(e.state, 'axe'), 'stoneAxe', 'axe progresses independently');
  const spent = JSON.stringify([e.state.storage, e.state.gold]);
  assert(!e.craftEquipment(SMITH, 'copperPickaxe'), 'cannot forge a second');
  eq(JSON.stringify([e.state.storage, e.state.gold]), spent, 'no resources lost on the refusal');
  eq(Object.keys(e.state.projects).filter((k) => k.startsWith('craft:')).length, 0, 'no stray crafting project');
  eq(e.state.equipment.filter((x) => x.uid === forgedUid('copperPickaxe')).length, 1, 'exactly one');
});

test('Territory 11 Coming Soon checklist: Depot, Blacksmith, Village Hall, Travel Post, Old Stone Bridge, the old road and basic stock', () => {
  eq(LAST_TERRITORY, HARVEST, 'Harvest Crossing is the last open territory');
  const labels = futureRequirements(createInitialState()).map((r) => r.label);
  eq(labels.join('|'), ['Regional Depot', 'Harvest Crossing Blacksmith', 'Village Hall', 'Travel Post', 'Old Stone Bridge', DISCOVERY_BY_ID[FUTURE_EXIT].name,
    '1000 Wood', '950 Stone', '2800 Gold', '80 Planks', '50 Oakwood', '55 Limestone', '50 Copper Ore'].join('|'), 'exact checklist');
  for (const k of ['copperIngot', 'oakPlanks'] as const) assert(!FUTURE_COST[k], `no ${k}`);
  assert(!labels.some((l) => /copper (axe|pickaxe)|ingot|oak planks/i.test(l)), 'no copper tools, ingots or oak planks');
  eq(DISCOVERY_BY_ID[FUTURE_EXIT].territory, HARVEST, 'the old road is found in Harvest Crossing');
  const e = unlockedRich();
  restoreAllRequired(e, HARVEST);
  e.state.discoveries[FUTURE_EXIT] = true;
  assert(futureRequirements(e.state).every((r) => r.done), 'all met');
  assert(e.state.equipment.every((x) => EQUIPMENT[x.defId].tier === 'stone'), 'met with stone tools only');
  eq(TERRITORIES.length, 10, 'Territory 11 not implemented');
});

test('the Harvest Crossing Village Hall keeps records for Territories 6-10', () => {
  eq(hallScope(HARVEST).map((t) => TERRITORY[t].index).join(), '6,7,8,9,10', 'scope');
  eq(RUIN['harvest-hall'].kind, 'hall', 'a Village Hall');
  const stats = scopedStats(fresh().state, hallScope(HARVEST));
  assert(stats && typeof stats === 'object', 'statistics available');
});

test('older saves load with Harvest Crossing closed, its plots and growth present, and every bit of progress kept', () => {
  const e = unlockedRich();
  e.state.territories.harvestCrossing.unlocked = false;
  e.state.ruins['copper-smelter'].level = 4;
  e.state.projects[projectKey.connection('conn-copper-bridge')] = { stone: 7 };
  const raw = JSON.parse(JSON.stringify(e.state));
  for (const id of Object.keys(raw.sites)) if (id.startsWith('harvest-')) delete raw.sites[id];
  for (const id of Object.keys(raw.ruins)) if (id.startsWith('harvest-')) delete raw.ruins[id];
  for (const id of Object.keys(raw.nodes)) if (NODES.find((n) => n.id === id)?.territory === HARVEST) delete raw.nodes[id];
  delete raw.territories.harvestCrossing;
  const s = restoreSave(raw);
  for (const site of SITES.filter((x) => x.territory === HARVEST)) assert(s.sites[site.id]?.lots, `${site.id} present after load`);
  for (const r of RUINS.filter((x) => x.territory === HARVEST)) eq(s.ruins[r.id]?.level, 0, `${r.id} damaged`);
  eq(Object.values(s.nodes).filter((n) => n.territory === HARVEST).length, 313, 'Harvest Crossing growth present');
  eq(s.territories.harvestCrossing.unlocked, false, 'still closed');
  eq(s.ruins['copper-smelter'].level, 4, 'progress kept');
  eq(s.storage.wood, 100000, 'storage kept');
  assert(s.equipment.every((x) => EQUIPMENT[x.defId].tier === 'stone'), 'starting tools only');
  const forged = smithEngine();
  forged.state.storage = { oakWood: 99, copperOre: 99 } as Record<ResourceId, number>;
  forged.state.gold = 2000;
  atMill(forged, SMITH);
  assert(forged.craftEquipment(SMITH, 'copperAxe'), 'forge');
  forged.state.storage = { oakWood: 5 } as Record<ResourceId, number>;
  assert(forged.craftEquipment(SMITH, 'copperPickaxe'), 'start the other');
  const back = roundTrip(forged.state);
  assert(ownsEquipment(back, 'copperAxe') && back.projects[projectKey.craft('copperPickaxe')]?.oakWood === 5, 'forged tool and partial recipe both saved');
  eq(SAVE_VERSION, 11, 'no save migration needed');
});

test('Territories 1-9 keep all 3,013 resource positions and identifiers', () => {
  const ids = TERRITORIES.filter((t) => t.index <= 9).map((t) => t.id);
  const old = NODES.filter((n) => ids.includes(n.territory));
  const text = old.map((n) => [n.id, n.type, n.x.toFixed(4), n.z.toFixed(4), n.area ?? '', n.slot ?? '', n.territory].join('|')).join('\n');
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  eq(ids.map((t) => NODES.filter((n) => n.territory === t).length).join(), '364,285,327,333,386,366,321,293,338', 'per territory');
  eq(old.length, 3013, 'count');
  eq((h >>> 0).toString(16), 'e36f4717', 'fingerprint of every id, type, position, area and slot');
});

console.log('\nPhase 2B: terrain coverage and production indicators');
test('the ground covers every territory and the road beyond, on the original vertex grid', () => {
  eq(TERRAIN_GRID.sizeX, 170, 'width unchanged');
  eq(TERRAIN_GRID.segX, 120, 'columns unchanged');
  eq(TERRAIN_GRID.northZ, 52, 'northern edge unchanged');
  eq(Math.round((TERRAIN_GRID.sizeZ / TERRAIN_GRID.segZ) * 1000), 1400, 'same 1.4 row spacing, so Territories 1-5 keep identical ground');
  const southmost = Math.min(...REGIONS.map((r) => r.cz - r.rz), FUTURE_PATH.minZ);
  assert(TERRAIN_GRID.southZ < southmost - 30, `ground reaches past the southern edge (${TERRAIN_GRID.southZ} vs ${southmost})`);
  for (const t of TERRITORIES) for (const r of REGIONS.filter((x) => x.territory === t.id)) {
    assert(r.cz + r.rz <= TERRAIN_GRID.northZ && r.cz - r.rz >= TERRAIN_GRID.southZ, `${t.id} lies wholly on the ground`);
  }
  assert(NODES.every((n) => n.z <= TERRAIN_GRID.northZ && n.z >= TERRAIN_GRID.southZ && Math.abs(n.x) <= TERRAIN_GRID.sizeX / 2), 'every resource spot sits on the ground');
  assert(RUINS.every((r) => r.z >= TERRAIN_GRID.southZ), 'every building stands on the ground');
});

const markerMill = () => {
  const e = unlockedRich();
  e.state.ruins[MILL].level = 1;
  ensureManufactories(e.state, 0);
  const m = e.state.manufacturing[MILL];
  m.input = {};
  m.output = {};
  m.manual = {};
  m.progress = 0;
  return { e, m };
};

test('production markers: working shows progress only; finished goods show alongside continuing progress', () => {
  const { e, m } = markerMill();
  eq(manufactoryIndicator(e.state, MILL), null, 'idle with nothing to collect shows nothing');
  m.input = { wood: 20 };
  m.progress = 0.4;
  const w = manufactoryIndicator(e.state, MILL)!;
  eq(`${w.item},${w.progress},${w.ready},${w.full}`, 'planks,0.4,0,false', 'working');
  m.lastProcessed = 0;
  processManufacturing(e.state, 7, 0);
  const both = manufactoryIndicator(e.state, MILL)!;
  assert(both.ready >= 1 && both.progress !== null && both.progress > 0 && both.progress < 1, 'ready goods and progress shown together, before the batch ends');
  eq(both.ready, m.output.planks, 'quantity matches the stores');
});

test('production markers: full output turns amber without misleading progress', () => {
  const { e, m } = markerMill();
  m.input = { wood: 20 };
  m.output = { planks: outputCapacity('sawmill', 1) };
  m.progress = 0.5;
  eq(productionState(m, 1), 'full', 'paused by full stores');
  const f = manufactoryIndicator(e.state, MILL)!;
  assert(f.full && f.progress === null, 'full, no progress bar');
  eq(f.ready, outputCapacity('sawmill', 1), 'shows the quantity waiting');
});

test('production markers: stopped or out of materials keep the collect marker; empty idle shows nothing', () => {
  const { e, m } = markerMill();
  m.output = { planks: 3 };
  m.running = false;
  const s1 = manufactoryIndicator(e.state, MILL)!;
  assert(s1.ready === 3 && s1.progress === null && !s1.full, 'stopped with goods');
  m.output = {};
  eq(manufactoryIndicator(e.state, MILL), null, 'stopped with nothing');
  m.running = true;
  m.output = { planks: 2 };
  eq(productionState(m, 1), 'noInput', 'out of wood');
  eq(manufactoryIndicator(e.state, MILL)!.ready, 2, 'still shows goods');
  e.state.ruins[MILL].level = 0;
  eq(manufactoryIndicator(e.state, MILL), null, 'never above a ruin');
});

test('farm markers: growing shows progress, ripe shows the harvest, empty and ruined show nothing', () => {
  const e = unlockedRich();
  const F = 'north-farm-1';
  e.state.ruins[F].level = 0;
  e.state.farms[F] = { stage: 'growing', plantedAt: e.state.worldTime };
  eq(farmIndicator(e.state, F, e.harvestAmount(F)), null, 'never above damaged farmland');
  e.state.ruins[F].level = 1;
  e.state.farms[F] = { stage: 'empty', plantedAt: 0 };
  eq(farmIndicator(e.state, F, e.harvestAmount(F)), null, 'empty field');
  assert(e.plant(F), 'plant');
  e.state.worldTime += BALANCE.farming.growSeconds / 2;
  const g = farmIndicator(e.state, F, e.harvestAmount(F))!;
  assert(g.item === 'wheat' && Math.abs((g.progress ?? 0) - 0.5) < 0.01 && g.ready === 0, 'half grown');
  e.state.worldTime += BALANCE.farming.growSeconds;
  e.update(0.1);
  eq(e.state.farms[F].stage, 'ready', 'ripe');
  const r = farmIndicator(e.state, F, e.harvestAmount(F))!;
  assert(r.progress === null && r.ready === e.harvestAmount(F), 'harvest marker with quantity');
  const before = e.state.storage.wheat ?? 0;
  e.state.backpack = {};
  assert(e.harvest(F), 'harvesting works as before');
  assert((e.state.backpack.wheat ?? 0) + (e.state.storage.wheat ?? 0) - before === r.ready, 'harvested what the marker showed');
  eq(farmIndicator(e.state, F, e.harvestAmount(F)), null, 'marker gone after harvest');
});

test('markers: restored sources only, no duplicates, rare redraws, read-only, unchanged by saves', () => {
  const e = unlockedRich();
  for (const r of RUINS) e.state.ruins[r.id].level = 0;
  e.state.manufacturing = {};
  eq(indicatorSources(e.state).makers.length + indicatorSources(e.state).farms.length, 0, 'nothing above ruins');
  e.state.ruins[MILL].level = 1;
  e.state.ruins['north-farm-1'].level = 1;
  plotState(e, 'willow-plot-s1', 0);
  assert(e.build('willow-plot-s1', [0], 'sawmill'), 'extra sawmill');
  ensureManufactories(e.state, 0);
  const src = indicatorSources(e.state);
  eq(src.makers.length, 2, 'original and built Sawmill');
  eq(new Set(src.makers).size, src.makers.length, 'no duplicate markers');
  assert(src.farms.includes('north-farm-1') && src.farms.length === 1, 'restored farmland only');
  for (const t of TERRITORIES) e.state.player.z = t.cz;
  eq(indicatorSources(e.state).makers.join(), src.makers.join(), 'travelling does not add markers');
  const m = e.state.manufacturing[MILL];
  m.input = { wood: 20 };
  m.progress = 0.41;
  const k1 = indicatorKey(manufactoryIndicator(e.state, MILL));
  m.progress = 0.43;
  eq(indicatorKey(manufactoryIndicator(e.state, MILL)), k1, 'tiny progress changes do not redraw');
  const snap = JSON.stringify(e.state);
  const interaction = e.interaction;
  for (const id of src.makers) manufactoryIndicator(e.state, id);
  farmIndicator(e.state, 'north-farm-1', 10);
  eq(JSON.stringify(e.state), snap, 'reading markers changes nothing');
  eq(e.interaction, interaction, 'interaction untouched');
  m.output = { planks: 4 };
  const loaded = roundTrip(e.state);
  eq(indicatorKey(manufactoryIndicator(loaded, MILL)), indicatorKey(manufactoryIndicator(e.state, MILL)), 'same marker after reload');
  atMill(e);
  assert(e.manufactureCollect(MILL, 'planks', 4), 'collection still goes through the building menu');
  eq(manufactoryIndicator(e.state, MILL)!.ready, 0, 'collect marker clears once collected');
});

test('all 3,326 resource spots are preserved', () => {
  eq(NODES.length, 3326, 'total spots');
});

console.log('\nPhase 2C: Historical Journal');
const HIST = DISCOVERIES.filter((d) => !!d.note);

test('the Journal lists exactly the discovered historical landmarks, grouped by territory in order, with no duplicates', () => {
  eq(HIST.length, 12, 'every historical record is in the Journal data');
  const e = hiddenWorld();
  eq(journalEntries(e.state).length, 0, 'nothing before discoveries');
  e.state.discoveries[MONUMENT_DISCOVERY] = true;
  e.state.discoveries[HARVEST_CROSS_DISCOVERY] = true;
  e.state.discoveries[WELL_DISCOVERY] = true;
  const entries = journalEntries(e.state);
  eq(entries.length, 3, 'three entries');
  eq(new Set(entries.map((x) => x.id)).size, 3, 'no duplicates');
  eq(entries.map((x) => x.territory).join(), 'northMeadow,ironvale,harvestCrossing', 'territory progression order');
  const ts = new Set(entries.map((x) => x.territory));
  const indexes = TERRITORIES.filter((x) => ts.has(x.id)).map((x) => x.index);
  assert(indexes.every((v, i) => i === 0 || v > indexes[i - 1]), 'territory sections are in realm order');
  eq(entries.find((x) => x.territory === 'northMeadow')!.name, 'Ruined Village Well', 'entry carries name and note');
  assert(entries.every((x) => x.note.length > 10), 'every entry carries its historical text');
});

test('undiscovered history stays completely hidden', () => {
  const e = hiddenWorld();
  eq(journalEntries(e.state).length, 0, 'nothing is listed');
  eq(journalUnread(e.state), 0, 'no unread count from hidden entries');
  const rich = hiddenWorld();
  rich.state.discoveries[HARVEST_CROSS_DISCOVERY] = true;
  assert(journalUnread(rich.state) > 0, 'discovered-but-unread shows the indicator');
});

test('reading an entry marks it read; it stays readable and other entries stay unread', () => {
  const e = hiddenWorld();
  e.state.discoveries[MEMORIAL_DISCOVERY] = true;
  e.state.discoveries[MONUMENT_DISCOVERY] = true;
  eq(journalEntries(e.state).filter((x) => !x.read).length, 2, 'both unread');
  assert(!e.readJournalEntry('no-such-entry'), 'unknown id refused');
  assert(e.readJournalEntry(MEMORIAL_DISCOVERY), 'reading works');
  const after = journalEntries(e.state);
  eq(after.find((x) => x.id === MEMORIAL_DISCOVERY)!.read, true, 'read');
  eq(after.find((x) => x.id === MONUMENT_DISCOVERY)!.read, false, 'other still unread');
  assert(e.readJournalEntry(MEMORIAL_DISCOVERY) === false, 'reading again changes nothing');
  eq(journalUnread(e.state), 1, 'unread count falls to one');
  const note = after.find((x) => x.id === MEMORIAL_DISCOVERY)!.note;
  eq(journalEntries(e.state).find((x) => x.id === MEMORIAL_DISCOVERY)!.note, note, 'still readable');
});

test('read status persists through saving and loading, and Journal progress is independent between slots', () => {
  const e = hiddenWorld();
  e.state.discoveries[MEMORIAL_DISCOVERY] = true;
  assert(e.readJournalEntry(MEMORIAL_DISCOVERY), 'read');
  e.state.discoveries[MONUMENT_DISCOVERY] = true;
  const loaded = roundTrip(e.state);
  eq(loaded.journalRead[MEMORIAL_DISCOVERY], true, 'read persisted');
  eq(journalUnread(loaded), 1, 'only the new discovery is unread');
  const other = new GameEngine(roundTrip(e.state));
  assert(other.readJournalEntry(MONUMENT_DISCOVERY), 'second adventure reads its own');
  eq(journalUnread(other.state), 0, 'second is fully read');
  eq(journalUnread(e.state), 1, 'first untouched');
});

test('older saves: previously discovered history arrives as unread; journalRead initializes safely', () => {
  const e = hiddenWorld();
  for (const d of HIST.slice(0, 4)) e.state.discoveries[d.id] = true;
  const loaded = roundTrip(e.state);
  assert(loaded.journalRead !== undefined, 'journalRead initialized');
  eq(journalEntries(loaded).length, 4, 'all previously discovered entries appear');
  eq(journalUnread(loaded), 4, 'every one starts unread');
  loaded.journalRead[HIST[0].id] = true;
  const again = roundTrip(loaded);
  eq(journalUnread(again), 3, 'read status kept on the next load');
});

test('discovery mechanics are unchanged: clearing still reveals, and the entry reaches the Journal', () => {
  const e = hiddenWorld();
  completeConversation(e.state, 'opening');
  rich(e);
  for (const id of DISCOVERY_NODES[MEMORIAL_DISCOVERY]) {
    const n = e.state.nodes[id];
    for (let k = 0; n && !n.depleted && k < 300; k++) { e.state.backpack = {}; e.strike(n); }
    assert(n.depleted, `cleared ${id}`);
  }
  assert(e.state.discoveries[MEMORIAL_DISCOVERY], 'clearing still reveals');
  assert(journalEntries(e.state).some((x) => x.id === MEMORIAL_DISCOVERY), 'the entry reaches the Journal');
  settleDiscoveries(e.state);
  eq(journalEntries(e.state).length, 1, 'settlement reveals nothing extra');
});

test('Village Hall records: historical counts per territory, Ironvale 1-5 and Harvest 6-10, revealing nothing hidden', () => {
  eq(hallScope('ironvale').join(), 'home,northMeadow,oakwood,stonehill,ironvale', 'Ironvale hall scope');
  eq(hallScope('harvestCrossing').join(), 'willowbrook,oakgrove,limestoneHollow,copperCreek,harvestCrossing', 'Harvest hall scope');
  eq(hallScope('ironvale').reduce((a, x) => a + historicalTotal(x), 0), 3, 'three records in Territories 1-5');
  eq(hallScope('harvestCrossing').reduce((a, x) => a + historicalTotal(x), 0), 9, 'nine records in Territories 6-10');
  eq(historicalTotal('home'), 0, 'Home itself keeps no records yet');
  const e = hiddenWorld();
  for (const x of TERRITORIES) eq(historicalFound(e.state, x.id), 0, `${x.id} starts empty`);
  e.state.discoveries[CART_DISCOVERY] = true;
  eq(historicalFound(e.state, 'copperCreek'), 1, 'copper creek count rises');
  eq(historicalFound(e.state, 'harvestCrossing'), 0, 'other territories untouched');
});
console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);

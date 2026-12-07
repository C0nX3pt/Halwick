import { AREAS } from '@/game/config/areas';
import { DEFAULT_APPEARANCE, DEFAULT_NAME, cleanName, sanitizeAppearance } from '@/game/config/appearance';
import { BALANCE } from '@/game/config/balance';
import { BUILDINGS, buildingCost, type BuildingId, type Cost } from '@/game/config/buildings';
import { EQUIPMENT, STARTING_LOADOUT, type EquipmentInstance, type EquipmentSlot } from '@/game/config/equipment';
import { NODE_TYPES } from '@/game/config/nodeTypes';
import { RESOURCE_IDS } from '@/game/config/resources';
import { RUINS } from '@/game/config/ruins';
import { SKILL_IDS } from '@/game/config/skills';
import { CONNECTIONS } from '@/game/config/connections';
import { LEGACY_PATH_IDS, PATH_PROJECT, PATH_PROJECTS, pathCost } from '@/game/config/paths';
import { TERRITORY, TERRITORY_IDS } from '@/game/config/territories';
import { CONVERSATIONS } from '@/game/config/dialogue';
import { SITES, lotKey, siteLots } from '@/game/config/world';
import { NODES } from '@/game/config/worldgen';
import { DISCOVERY_BY_ID } from '@/game/config/discoveries';
import { settleDiscoveries } from './discovery';
import { buildingMaker, cleanManufactory, ensureManufactories, manufactoryLevel, ruinMaker } from './manufacturing';
import { bestOwned } from './loadout';
import { PROJECT_PREFIXES, projectKey } from './projects';
import { emptyStory, grantPickaxe } from './story';
import type { CharacterInfo, GameState, Inventory, Settings } from './types';

export const SAVE_VERSION = 11;

type RawSave = Record<string, unknown> & { version?: number };

const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

/** Each entry upgrades a save from version `n` to `n + 1`. */
export const MIGRATIONS: Record<number, (s: RawSave) => RawSave> = {
  1: (s) => {
    // Phase 1 -> 1B: single farm becomes a farm map; nodes use the new durability scale;
    // lots holding a building count as prepared so nothing has to be paid twice.
    const nodes = obj(s.nodes);
    const migratedNodes: Record<string, unknown> = {};
    for (const [id, n] of Object.entries(nodes)) {
      const no = obj(n);
      migratedNodes[id] = no.depleted === true ? { depleted: true, respawnAt: no.respawnAt ?? null } : {};
    }
    const lots: Record<string, unknown> = {};
    for (const b of Object.values(obj(s.buildings))) {
      const bo = obj(b);
      if (!Array.isArray(bo.lots)) continue;
      for (const l of bo.lots) if (l === 0 || l === 1) lots[lotKey(String(bo.siteId), l)] = { prepared: true, contributed: {} };
    }
    return { ...s, version: 2, nodes: migratedNodes, lots, farms: { farm: s.farm } };
  },
  // 1B -> 1C: adds partial project funding, secondary connections and kingdom statistics.
  // The backpack is deliberately left untouched even if it now exceeds capacity.
  2: (s) => ({ ...s, version: 3, projects: {}, connections: {}, stats: null }),
  // 1C -> 1D: adds hidden discoveries; anything already cleared, restored, built or opened is revealed on load.
  3: (s) => ({ ...s, version: 4, discoveries: {} }),
  // 1D -> 1E: adventures gain a named, customisable character; older saves get the original villager look.
  4: (s) => ({ ...s, version: 5, character: { name: DEFAULT_NAME, appearance: DEFAULT_APPEARANCE } }),
  // 1E -> 1F: Home is rebuilt as the overgrown founding settlement. See migrateToFoundingSettlement.
  5: (s) => migrateToFoundingSettlement(s),
  // 1F -> 1G: Northbrook Meadow and Oakwood are rebuilt. See migrateToRegionalRedesign.
  6: (s) => migrateToRegionalRedesign(s),
  // 1G-A -> 1G-B1: Stonehill Ridge is rebuilt. See migrateToStonehill.
  7: (s) => migrateToStonehill(s),
  // 1G-B1 -> 1G-B2: Ironvale becomes the village centre. See migrateToVillage.
  8: (s) => migrateToVillage(s),
  // 1H -> 1J-B: every building fills one lot and paving follows the new networks. See migrateToSingleLots.
  9: (s) => migrateToSingleLots(s),
  // 1J-B -> 2A-1: Willowbrook opens and production buildings keep their own stores; nothing older changes.
  10: (s) => ({ ...s, manufacturing: {} }),
};

/** Lots a building filled before Phase 1J-B, so older migrations replay exactly as they shipped. */
const legacyLots = (id: BuildingId) => (id === 'warehouse' ? 2 : 1);

/** Moves buildings off removed plots onto free lots of the given plots; anything that does not fit is refunded to storage. */
function relocateBuildings(
  out: RawSave,
  removedSites: string[],
  plotIds: string[],
  parts: { buildings: Record<string, unknown>; lots: Record<string, unknown>; discoveries: Record<string, unknown>; storage: Record<string, number> },
) {
  const { buildings, lots, discoveries, storage } = parts;
  const taken = new Map<string, number[]>();
  for (const b of Object.values(buildings)) {
    const bo = obj(b);
    if (plotIds.includes(String(bo.siteId)) && Array.isArray(bo.lots)) taken.set(String(bo.siteId), [...(taken.get(String(bo.siteId)) ?? []), ...(bo.lots as number[])]);
  }
  for (const [uid, b] of Object.entries(buildings)) {
    const bo = obj(b);
    if (!removedSites.includes(String(bo.siteId))) continue;
    const defId = String(bo.defId) as BuildingId;
    const def = BUILDINGS[defId];
    delete buildings[uid];
    if (!def) continue;
    const plot = plotIds.map((id) => SITES.find((p) => p.id === id)!).find((p) => {
      const free = siteLots(p).filter((l) => !(taken.get(p.id) ?? []).includes(l));
      return free.length >= legacyLots(defId);
    });
    if (plot) {
      const used = taken.get(plot.id) ?? [];
      const lotList = siteLots(plot).filter((l) => !used.includes(l)).slice(0, legacyLots(defId));
      taken.set(plot.id, [...used, ...lotList]);
      buildings[uid] = { ...bo, siteId: plot.id, lots: lotList };
      for (const l of lotList) lots[lotKey(plot.id, l)] = { prepared: true, contributed: {} };
      discoveries[`d-${plot.id}`] = true;
      continue;
    }
    for (let lvl = 1; lvl <= Math.max(1, num(bo.level, 1)); lvl++) {
      for (const [k, n] of Object.entries(buildingCost(defId, lvl))) {
        if (k === 'gold') out.gold = num(out.gold, 0) + (n ?? 0);
        else storage[k] = num(storage[k], 0) + (n ?? 0);
      }
    }
  }
}

/**
 * Phase 1H -> 1J-B. Every ordinary building now fills a single lot:
 * - A building that filled both lots of a site keeps its level on the first lot; the second lot is released, still prepared.
 * - A partly funded two-lot plan keeps its deliveries on a free lot of the same site, or is refunded to storage.
 */
function migrateToSingleLots(s: RawSave): RawSave {
  const out: RawSave = { ...s, version: 10 };
  const buildings = { ...obj(s.buildings) } as Record<string, unknown>;
  const lots = { ...obj(s.lots) } as Record<string, unknown>;
  const projects = { ...obj(s.projects) } as Record<string, unknown>;
  const storage = { ...obj(s.storage) } as Record<string, number>;
  const used = new Set<string>();
  for (const [uid, b] of Object.entries(buildings)) {
    const bo = obj(b);
    const list = Array.isArray(bo.lots) ? bo.lots.filter((l): l is number => l === 0 || l === 1) : [];
    if (list.length === 0) continue;
    const keep = Math.min(...list);
    buildings[uid] = { ...bo, lots: [keep] };
    used.add(lotKey(String(bo.siteId), keep));
    for (const l of list) lots[lotKey(String(bo.siteId), l)] = { contributed: {}, ...obj(lots[lotKey(String(bo.siteId), l)]), prepared: true };
  }
  const builds = Object.keys(projects).map((key) => key.split(':')).filter((p) => p[0] === 'build');
  for (const [, siteId, lotStr] of builds) if (lotStr.length === 1) used.add(lotKey(siteId, Number(lotStr)));
  for (const parts of builds) {
    const [, siteId, lotStr, defId] = parts;
    if (lotStr.length === 1) continue;
    const key = parts.join(':');
    const site = SITES.find((p) => p.id === siteId);
    const free = site ? siteLots(site).find((l) => !used.has(lotKey(siteId, l))) : undefined;
    const cost = projects[key];
    delete projects[key];
    if (free !== undefined && BUILDINGS[defId as BuildingId]) {
      used.add(lotKey(siteId, free));
      projects[projectKey.build(siteId, [free], defId as BuildingId)] = cost;
    } else {
      for (const [k, v] of Object.entries(obj(cost))) {
        if (k === 'gold') out.gold = num(out.gold, 0) + num(v, 0);
        else storage[k] = num(storage[k], 0) + num(v, 0);
      }
    }
  }
  const paving = migratePaving(obj(s.paths));
  for (const [k, v] of Object.entries(paving.refund)) {
    if (k === 'gold') out.gold = num(out.gold, 0) + v;
    else storage[k] = num(storage[k], 0) + v;
  }
  return { ...out, buildings, lots, projects, storage, paths: paving.paths };
}

/**
 * Maps paving onto the 1J-B networks through `LEGACY_PATH_IDS`: paved stays paved, found stays found, and deliveries
 * carry over (anything beyond the new cost is handed back, so nothing is ever charged twice).
 */
export function migratePaving(old: Record<string, unknown>) {
  const paths: Record<string, { found: boolean; built: boolean; contributed: Record<string, number> }> = {};
  const refund: Record<string, number> = {};
  for (const [id, raw] of Object.entries(old)) {
    const to = LEGACY_PATH_IDS[id] ?? (PATH_PROJECT[id] ? id : undefined);
    const ps = obj(raw);
    const given = Object.entries(obj(ps.contributed)).map(([k, v]) => [k, Math.max(0, num(v, 0))] as const);
    if (!to) {
      if (ps.built !== true) for (const [k, v] of given) refund[k] = (refund[k] ?? 0) + v;
      continue;
    }
    const cur = (paths[to] ??= { found: false, built: false, contributed: {} });
    cur.built ||= ps.built === true;
    cur.found ||= ps.found === true || ps.built === true;
    for (const [k, v] of given) cur.contributed[k] = (cur.contributed[k] ?? 0) + v;
  }
  for (const [id, ps] of Object.entries(paths)) {
    // A paved project already spent what was delivered to it.
    if (ps.built) {
      ps.contributed = {};
      continue;
    }
    const cost = pathCost(PATH_PROJECT[id]) as Record<string, number>;
    for (const [k, v] of Object.entries(ps.contributed)) {
      const keep = Math.min(v, cost[k] ?? 0);
      if (v > keep) refund[k] = (refund[k] ?? 0) + v - keep;
      if (keep > 0) ps.contributed[k] = keep;
      else delete ps.contributed[k];
    }
  }
  return { paths, refund };
}

const REMOVED_NORTH_SITES = ['site-5', 'site-6', 'site-9', 'site-10', 'site-11', 'site-12', 'site-n1'];
const NORTH_PLOTS = ['north-plot-l1', 'north-plot-s1', 'north-plot-s2'];
const NORTH_RENAMES: Record<string, string> = { 'ruin-north-cottage': 'north-refuge-1', 'ruin-north-farmland': 'north-farm-1', 'ruin-oak-cottage': 'oak-refuge-1' };
const REMOVED_OAK_SITES = Array.from({ length: 8 }, (_, i) => `oak-site-${i + 1}`);
const OAK_PLOTS = ['oak-plot-l1', 'oak-plot-s1', 'oak-plot-s2'];
const OAK_REQUIRED = ['ruin-oak-depot', 'ruin-oak-workshop', 'ruin-oak-tailor'];

/**
 * Phase 1F -> 1G-A. Northbrook Meadow gets a new layout:
 * - The old cottage and farmland carry their level, deliveries and crop to the first refugee cottage and Meadow Farmland.
 * - Buildings on removed plots move to the new plots, or are refunded to storage.
 * - Northbrook growth is regenerated; if Oakwood is already open, the depot and Travel Post the road now requires count as restored.
 */
function migrateToRegionalRedesign(s: RawSave): RawSave {
  const out: RawSave = { ...s, version: 7 };
  const ruins = { ...obj(s.ruins) } as Record<string, unknown>;
  const buildings = { ...obj(s.buildings) } as Record<string, unknown>;
  const terr = obj(s.territories);
  const discoveries = { ...obj(s.discoveries) } as Record<string, unknown>;
  const farms = { ...obj(s.farms) } as Record<string, unknown>;
  const projects = { ...obj(s.projects) } as Record<string, unknown>;
  const storage = { ...obj(s.storage) } as Record<string, number>;
  const lots = { ...obj(s.lots) } as Record<string, unknown>;
  const travelPosts = { ...obj(s.travelPosts) } as Record<string, unknown>;

  for (const [from, to] of Object.entries(NORTH_RENAMES)) {
    if (ruins[from]) {
      ruins[to] = ruins[from];
      delete ruins[from];
      if (num(obj(ruins[to]).level, 0) > 0) discoveries[`d-${to}`] = true;
    }
    if (farms[from]) {
      farms[to] = farms[from];
      delete farms[from];
    }
  }
  for (const key of Object.keys(projects)) {
    const parts = key.split(':');
    if (parts.some((p) => REMOVED_NORTH_SITES.includes(p) || REMOVED_OAK_SITES.includes(p))) delete projects[key];
    else if (parts.some((p) => NORTH_RENAMES[p])) {
      projects[parts.map((p) => NORTH_RENAMES[p] ?? p).join(':')] = projects[key];
      delete projects[key];
    }
  }
  relocateBuildings(out, REMOVED_NORTH_SITES, NORTH_PLOTS, { buildings, lots, discoveries, storage });
  relocateBuildings(out, REMOVED_OAK_SITES, OAK_PLOTS, { buildings, lots, discoveries, storage });

  const nodes: Record<string, unknown> = {};
  for (const [id, n] of Object.entries(obj(s.nodes))) if (!/^(n-|north-|o-|oak-)/.test(id)) nodes[id] = n;

  const connections = { ...obj(s.connections) } as Record<string, unknown>;
  if (obj(terr.stonehill).unlocked === true) {
    for (const id of OAK_REQUIRED) ruins[id] = { contributed: {}, ...obj(ruins[id]), level: Math.max(1, num(obj(ruins[id]).level, 0)) };
    travelPosts.oakwood = true;
    connections['conn-oak-bridge'] = { restored: true, contributed: {} };
    for (const id of ['d-oak-bridge', 'd-post-oakwood', 'd-exit-stonehill']) discoveries[id] = true;
  }
  // Anything already restored in Oakwood stays in plain sight under the new layout.
  for (const [id, r] of Object.entries(ruins)) if ((id.startsWith('ruin-oak-') || id.startsWith('oak-')) && num(obj(r).level, 0) > 0) discoveries[`d-${id}`] = true;
  if (travelPosts.oakwood === true) discoveries['d-post-oakwood'] = true;
  for (const [id, lvl] of Object.entries(obj(s.areas))) if (id.startsWith('oak-') && num(lvl, 1) > 1) discoveries[`d-${id}`] = true;

  if (obj(terr.oakwood).unlocked === true) {
    ruins['ruin-north-depot'] = { contributed: {}, ...obj(ruins['ruin-north-depot']), level: Math.max(1, num(obj(ruins['ruin-north-depot']).level, 0)) };
    travelPosts.northMeadow = true;
    for (const id of ['d-ruin-north-depot', 'd-post-northMeadow', 'd-exit-oakwood']) discoveries[id] = true;
  }

  return { ...out, ruins, buildings, farms, projects, storage, lots, nodes, discoveries, travelPosts, connections };
}

const REMOVED_STONE_SITES = Array.from({ length: 8 }, (_, i) => `stone-site-${i + 1}`);
const STONE_PLOTS = ['stone-plot-l1', 'stone-plot-s1', 'stone-plot-s2'];
const STONE_REQUIRED = ['ruin-stone-depot', 'ruin-stone-workshop'];
const RIDGE_Z = -177;

/** Gives back deliveries the new Stonehill costs no longer ask for (limestone and copper ore). */
function refundUnused(contributed: unknown, cost: Cost, storage: Record<string, number>) {
  const kept: Record<string, number> = {};
  for (const [k, v] of Object.entries(obj(contributed))) {
    const n = num(v, 0);
    if (k in cost) kept[k] = n;
    else if (n > 0) storage[k] = num(storage[k], 0) + n;
  }
  return kept;
}

/**
 * Phase 1G-A -> 1G-B1. Stonehill Ridge gets a new layout split by a rocky ridge:
 * - Buildings on removed Stonehill plots move to the new plots, or are refunded to storage.
 * - Deliveries of materials the new costs no longer use are refunded to storage.
 * - Stonehill growth is regenerated; if Ironvale is already open, everything its road now requires counts as done.
 * - A character left beyond the ridge without the quarry path is moved back to the Travel Post side.
 */
function migrateToStonehill(s: RawSave): RawSave {
  const out: RawSave = { ...s, version: 8 };
  const ruins = { ...obj(s.ruins) } as Record<string, unknown>;
  const buildings = { ...obj(s.buildings) } as Record<string, unknown>;
  const terr = { ...obj(s.territories) } as Record<string, unknown>;
  const discoveries = { ...obj(s.discoveries) } as Record<string, unknown>;
  const projects = { ...obj(s.projects) } as Record<string, unknown>;
  const storage = { ...obj(s.storage) } as Record<string, number>;
  const lots = { ...obj(s.lots) } as Record<string, unknown>;
  const travelPosts = { ...obj(s.travelPosts) } as Record<string, unknown>;
  const connections = { ...obj(s.connections) } as Record<string, unknown>;

  for (const key of Object.keys(projects)) if (key.split(':').some((p) => REMOVED_STONE_SITES.includes(p))) delete projects[key];
  for (const key of Object.keys(lots)) if (REMOVED_STONE_SITES.includes(key.split(':')[0])) delete lots[key];
  relocateBuildings(out, REMOVED_STONE_SITES, STONE_PLOTS, { buildings, lots, discoveries, storage });

  for (const r of RUINS.filter((d) => d.territory === 'stonehill')) {
    if (!ruins[r.id]) continue;
    const ro = obj(ruins[r.id]);
    ruins[r.id] = { ...ro, contributed: refundUnused(ro.contributed, r.cost, storage) };
  }
  const iron = obj(terr.ironvale);
  if (iron.unlocked !== true && iron.contributed) {
    terr.ironvale = { ...iron, contributed: refundUnused(iron.contributed, TERRITORY.ironvale.unlockCost, storage) };
  }

  const nodes: Record<string, unknown> = {};
  for (const [id, n] of Object.entries(obj(s.nodes))) if (!/^(s-|stone-)/.test(id)) nodes[id] = n;

  if (iron.unlocked === true) {
    for (const id of STONE_REQUIRED) ruins[id] = { contributed: {}, ...obj(ruins[id]), level: Math.max(1, num(obj(ruins[id]).level, 0)) };
    travelPosts.stonehill = true;
    connections['conn-stone-path'] = { restored: true, contributed: {} };
    for (const id of ['d-stone-path', 'd-post-stonehill', 'd-exit-ironvale']) discoveries[id] = true;
  }
  for (const [id, r] of Object.entries(ruins)) if ((id.startsWith('ruin-stone-') || id.startsWith('stone-')) && num(obj(r).level, 0) > 0) discoveries[`d-${id}`] = true;
  if (travelPosts.stonehill === true) discoveries['d-post-stonehill'] = true;
  for (const [id, lvl] of Object.entries(obj(s.areas))) if (id.startsWith('stone-') && num(lvl, 1) > 1) discoveries[`d-${id}`] = true;

  const player = obj(s.player);
  const pz = num(player.z, 0);
  const pathOpen = obj(connections['conn-stone-path']).restored === true;
  if (!pathOpen && pz < RIDGE_Z + 2 && pz > TERRITORY.stonehill.cz - 26) {
    const post = TERRITORY.stonehill.travelPost;
    out.player = { ...player, x: post.x - 2, z: post.z - 1.5 };
  }

  return { ...out, ruins, buildings, projects, storage, lots, nodes, discoveries, travelPosts, connections, territories: terr };
}

const REMOVED_IRON_SITES = Array.from({ length: 8 }, (_, i) => `iron-site-${i + 1}`);
const VILLAGE_PLOTS = ['village-plot-l1', 'village-plot-l2', 'village-plot-l3', 'village-plot-s1', 'village-plot-s2', 'village-plot-s3', 'village-plot-s4'];
/** Base costs of the Ironvale structures and areas the village replaces, for refunding what was paid. */
const OLD_IRON_RUINS: Record<string, { cost: Cost; growth: number }> = {
  'ruin-iron-forge': { cost: { wood: 150, stone: 150, hardwood: 40, ironOre: 30 }, growth: 1.6 },
  'ruin-iron-cottage': { cost: { wood: 150, stone: 100, hardwood: 30 }, growth: 1.6 },
};
const OLD_IRON_AREAS: Record<string, Cost> = {
  'iron-grove': { wood: 120, hardwood: 30, gold: 200 },
  'iron-deposit': { stone: 150, ironOre: 25, gold: 250 },
};

/**
 * Phase 1G-B1 -> 1G-B2. Ironvale is rebuilt as an overgrown village centre:
 * - Buildings on the old Ironvale plots move to the new village plots, or are refunded to storage.
 * - Everything paid into the old forge, cottage and hardwood/iron areas is refunded (gold to the purse, the rest to storage).
 * - Ironvale growth is regenerated, and a character standing in Ironvale is moved to the Travel Post track.
 */
function migrateToVillage(s: RawSave): RawSave {
  const out: RawSave = { ...s, version: 9 };
  const ruins = { ...obj(s.ruins) } as Record<string, unknown>;
  const buildings = { ...obj(s.buildings) } as Record<string, unknown>;
  const discoveries = { ...obj(s.discoveries) } as Record<string, unknown>;
  const projects = { ...obj(s.projects) } as Record<string, unknown>;
  const storage = { ...obj(s.storage) } as Record<string, number>;
  const lots = { ...obj(s.lots) } as Record<string, unknown>;
  const areas = { ...obj(s.areas) } as Record<string, unknown>;
  const refund = (cost: unknown, scale = 1) => {
    for (const [k, v] of Object.entries(obj(cost))) {
      const n = Math.round(num(v, 0) * scale);
      if (n <= 0) continue;
      if (k === 'gold') out.gold = num(out.gold, 0) + n;
      else storage[k] = num(storage[k], 0) + n;
    }
  };

  const gone = [...REMOVED_IRON_SITES, ...Object.keys(OLD_IRON_RUINS), ...Object.keys(OLD_IRON_AREAS)];
  for (const key of Object.keys(projects)) {
    if (!key.split(':').some((p) => gone.includes(p))) continue;
    refund(projects[key]);
    delete projects[key];
  }
  for (const key of Object.keys(lots)) if (REMOVED_IRON_SITES.includes(key.split(':')[0])) delete lots[key];
  relocateBuildings(out, REMOVED_IRON_SITES, VILLAGE_PLOTS, { buildings, lots, discoveries, storage });

  for (const [id, old] of Object.entries(OLD_IRON_RUINS)) {
    const ro = obj(ruins[id]);
    refund(ro.contributed);
    for (let l = 1; l <= num(ro.level, 0); l++) refund(old.cost, old.growth ** (l - 1));
    delete ruins[id];
  }
  for (const [id, cost] of Object.entries(OLD_IRON_AREAS)) {
    for (let l = 2; l <= num(areas[id], 1); l++) refund(cost, 1.7 ** (l - 2));
    delete areas[id];
  }

  const nodes: Record<string, unknown> = {};
  for (const [id, n] of Object.entries(obj(s.nodes))) if (!/^(i-|iron-)/.test(id)) nodes[id] = n;

  const player = obj(s.player);
  if (num(player.z, 0) < TERRITORY.ironvale.cz + 31) {
    const post = TERRITORY.ironvale.travelPost;
    out.player = { ...player, x: post.x - 2, z: post.z - 1.5 };
  }

  return { ...out, ruins, buildings, projects, storage, lots, nodes, discoveries, areas };
}

/** Home sites and ruins that no longer exist in the founding-settlement layout. */
const REMOVED_HOME_SITES = ['site-1', 'site-2', 'site-3', 'site-4', 'site-7', 'site-8', 'site-h1', 'site-h2'];
const RUIN_RENAMES: Record<string, string> = { 'ruin-storehouse': 'home-depot', 'ruin-lodge': 'home-lumber' };
const RELOCATION_PLOTS = ['home-plot-l1', 'home-plot-l2', 'home-plot-s1', 'home-plot-s2', 'home-plot-s3'];

/**
 * Phase 1E -> 1F. Older adventures keep everything they earned:
 * - Adventures with any progress skip the introduction, keep their tools, and get the Old Man's storage.
 * - The old Home depot and merchant stall become the restored Storage Depot and Marketplace, so storage and trading carry on.
 * - The old storehouse and lodge ruins carry their level and deliveries over to the Storage Depot and Lumber Workshop.
 * - The old Home wheat field becomes the Western Farmland, restored, with any crop still growing.
 * - Buildings on removed Home plots move to the new flexible plots; any that do not fit are refunded to storage.
 * - If Northbrook is already open, every Home building the new bridge requirement asks for counts as restored.
 * - Home growth is regenerated for the new layout, so older Home clearing progress does not carry over; other territories are untouched.
 */
function migrateToFoundingSettlement(s: RawSave): RawSave {
  const out: RawSave = { ...s, version: 6 };
  const ruins = { ...obj(s.ruins) } as Record<string, unknown>;
  const buildings = { ...obj(s.buildings) } as Record<string, unknown>;
  const terr = obj(s.territories);
  const stats = obj(s.stats);
  const restoredAny = Object.values(ruins).some((r) => num(obj(r).level, 0) > 0);
  const unlockedBeyondHome = TERRITORY_IDS.some((id) => id !== 'home' && obj(terr[id]).unlocked === true);
  const progressed =
    num(stats.nodesCleared, 0) > 0 || Object.keys(buildings).length > 0 || restoredAny || unlockedBeyondHome || num(s.worldTime, 0) > 120;

  for (const [from, to] of Object.entries(RUIN_RENAMES)) {
    if (!ruins[from]) continue;
    const prev = obj(ruins[to]);
    const old = obj(ruins[from]);
    ruins[to] = num(prev.level, 0) >= num(old.level, 0) ? prev : old;
    delete ruins[from];
  }
  const discoveries = { ...obj(s.discoveries) } as Record<string, unknown>;
  const restore = (id: string) => {
    const r = obj(ruins[id]);
    ruins[id] = { contributed: {}, ...r, level: Math.max(1, num(r.level, 0)) };
  };
  if (progressed) {
    restore('home-depot');
    restore('home-market');
    restore('home-farm-west');
  }
  if (obj(terr.northMeadow).unlocked === true) for (const id of ['home-cottage', 'home-depot', 'home-market', 'home-lumber', 'home-stoneworks']) restore(id);

  const farms = { ...obj(s.farms) } as Record<string, unknown>;
  if (farms.farm) {
    if (!farms['home-farm-west']) farms['home-farm-west'] = farms.farm;
    delete farms.farm;
  }

  const projects = { ...obj(s.projects) } as Record<string, unknown>;
  for (const key of Object.keys(projects)) {
    const parts = key.split(':');
    if (parts.some((p) => REMOVED_HOME_SITES.includes(p))) delete projects[key];
    else if (parts.some((p) => RUIN_RENAMES[p])) {
      projects[parts.map((p) => RUIN_RENAMES[p] ?? p).join(':')] = projects[key];
      delete projects[key];
    }
  }

  const storage = { ...obj(s.storage) } as Record<string, number>;
  const lots = { ...obj(s.lots) } as Record<string, unknown>;
  relocateBuildings(out, REMOVED_HOME_SITES, RELOCATION_PLOTS, { buildings, lots, discoveries, storage });

  // Fresh Home growth: drop node states whose ids now belong to different places.
  const nodes: Record<string, unknown> = {};
  for (const [id, n] of Object.entries(obj(s.nodes))) if (!id.startsWith('h-') && !id.startsWith('home-')) nodes[id] = n;

  const player = obj(s.player);
  if (num(player.z, 0) > -29) out.player = { ...player, x: BALANCE.player.spawn.x, z: BALANCE.player.spawn.z, rot: Math.PI };

  const story = emptyStory();
  if (progressed) {
    for (const c of Object.values(CONVERSATIONS)) if (!c.repeatable && c.id !== 'bannerThought' && c.id !== 'banner') story.done[c.id] = true;
    story.flags.oldManStorage = true;
    story.merchantIn = 0;
  }

  const travelPosts = { ...obj(s.travelPosts) } as Record<string, unknown>;
  if (obj(terr.northMeadow).unlocked === true) travelPosts.home = true;

  return { ...out, ruins, buildings, farms, projects, storage, lots, nodes, discoveries, story, travelPosts };
}

export const defaultSettings = (): Settings => ({ sound: true, music: true, soundVolume: 0.7, musicVolume: 0.35, zoom: BALANCE.camera.zoom.default });

const unit = (v: unknown, fallback: number) => Math.min(1, Math.max(0, num(v, fallback)));

export function sanitizeSettings(v: unknown): Settings {
  const st = obj(v);
  const d = defaultSettings();
  const { min, max } = BALANCE.camera.zoom;
  return {
    sound: st.sound !== false,
    music: st.music !== false,
    soundVolume: unit(st.soundVolume, d.soundVolume),
    musicVolume: unit(st.musicVolume, d.musicVolume),
    zoom: Math.min(max, Math.max(min, num(st.zoom, d.zoom))),
  };
}

export function sanitizeCharacter(v: unknown): CharacterInfo {
  const c = obj(v);
  return { name: cleanName(c.name) || DEFAULT_NAME, appearance: sanitizeAppearance(c.appearance) };
}

export const farmIds = () => RUINS.filter((r) => r.function === 'farm').map((r) => r.id);

export function createInitialState(character: CharacterInfo = { name: DEFAULT_NAME, appearance: DEFAULT_APPEARANCE }): GameState {
  const nodes: GameState['nodes'] = {};
  for (const n of NODES) {
    const q = NODE_TYPES[n.type].quantity;
    nodes[n.id] = {
      id: n.id, typeId: n.type, x: n.x, z: n.z, territory: n.territory,
      remaining: q, total: q, progress: 0, depleted: false, respawnAt: null,
    };
  }
  const sites: GameState['sites'] = {};
  const lots: GameState['lots'] = {};
  for (const s of SITES) {
    sites[s.id] = { lots: [null, null] };
    for (const l of siteLots(s)) lots[lotKey(s.id, l)] = { contributed: {}, prepared: false };
  }

  const equipment: EquipmentInstance[] = (Object.keys(STARTING_LOADOUT) as EquipmentSlot[]).map((slot) => {
    const def = EQUIPMENT[STARTING_LOADOUT[slot]!];
    return { uid: `eq-${slot}`, defId: def.id, rarity: def.baseRarity, enhancement: 0, rolled: {} };
  });

  const state: GameState = {
    version: SAVE_VERSION,
    character: sanitizeCharacter(character),
    worldTime: 0,
    player: { x: BALANCE.player.spawn.x, z: BALANCE.player.spawn.z, rot: Math.PI },
    gold: BALANCE.start.gold,
    backpack: { ...BALANCE.start.backpack },
    storage: {},
    skills: Object.fromEntries(SKILL_IDS.map((id) => [id, { level: 1, xp: 0 }])) as GameState['skills'],
    equipment,
    loadout: bestOwned(equipment),
    nodes,
    sites,
    buildings: {},
    farms: Object.fromEntries(farmIds().map((id) => [id, { stage: 'empty', plantedAt: 0 }])),
    lots,
    ruins: Object.fromEntries(RUINS.map((r) => [r.id, { contributed: {}, level: 0 }])),
    areas: Object.fromEntries(AREAS.map((a) => [a.id, 1])),
    travelPosts: Object.fromEntries(TERRITORY_IDS.map((id) => [id, false])) as GameState['travelPosts'],
    projects: {},
    connections: Object.fromEntries(CONNECTIONS.map((c) => [c.id, { restored: false, contributed: {} }])),
    paths: Object.fromEntries(PATH_PROJECTS.map((p) => [p.id, { found: false, built: false, contributed: {} }])),
    manufacturing: {},
    stats: { nodesCleared: 0, buildingsBuilt: 0, upgradesCompleted: 0 },
    discoveries: {},
    journalRead: {},
    territories: Object.fromEntries(TERRITORY_IDS.map((id) => [id, { unlocked: id === 'home', contributed: {} }])) as GameState['territories'],
    story: emptyStory(),
    settings: defaultSettings(),
  };
  settleDiscoveries(state);
  return state;
}

function cleanInventory(v: unknown): Inventory {
  const src = obj(v);
  const out: Inventory = {};
  for (const id of RESOURCE_IDS) {
    const n = Math.max(0, Math.floor(num(src[id], 0)));
    if (n > 0) out[id] = n;
  }
  return out;
}

function cleanCost(v: unknown): Cost {
  const src = obj(v);
  const out: Cost = {};
  for (const id of [...RESOURCE_IDS, 'gold'] as const) {
    const n = Math.max(0, Math.floor(num(src[id], 0)));
    if (n > 0) out[id] = n;
  }
  return out;
}

/** Merges a saved snapshot onto a fresh world so newly added content always appears. */
function hydrate(raw: RawSave): GameState {
  const base = createInitialState(sanitizeCharacter(raw.character));
  const player = obj(raw.player);
  base.worldTime = num(raw.worldTime, 0);
  base.player = { x: num(player.x, base.player.x), z: num(player.z, base.player.z), rot: num(player.rot, 0) };
  base.gold = Math.max(0, Math.floor(num(raw.gold, base.gold)));
  base.backpack = cleanInventory(raw.backpack);
  base.storage = cleanInventory(raw.storage);

  const skills = obj(raw.skills);
  for (const id of SKILL_IDS) {
    const s = obj(skills[id]);
    base.skills[id] = { level: Math.max(1, Math.floor(num(s.level, 1))), xp: Math.max(0, num(s.xp, 0)) };
  }

  if (Array.isArray(raw.equipment)) {
    const seen = new Set<string>();
    const owned: EquipmentInstance[] = [];
    for (const e of raw.equipment) {
      const eo = obj(e);
      const defId = String(eo.defId);
      const uid = String(eo.uid);
      if (!EQUIPMENT[defId] || seen.has(uid)) continue;
      seen.add(uid);
      owned.push({ uid, defId, rarity: EQUIPMENT[defId].baseRarity, enhancement: 0, rolled: {} });
    }
    for (const starter of base.equipment) if (!owned.some((o) => o.defId === starter.defId)) owned.push(starter);
    base.equipment = owned;
    base.loadout = bestOwned(owned);
  }

  const nodes = obj(raw.nodes);
  for (const id of Object.keys(base.nodes)) {
    if (!nodes[id]) continue;
    const s = obj(nodes[id]);
    const n = base.nodes[id];
    const def = NODE_TYPES[n.typeId];
    if (s.depleted === true) {
      n.depleted = true;
      n.remaining = 0;
      n.progress = def.durability;
      // Permanent nodes never come back; renewable ones keep their timer.
      n.respawnAt = def.renewable ? num(s.respawnAt, base.worldTime) : null;
      continue;
    }
    n.total = Math.max(1, Math.floor(num(s.total, n.total)));
    n.remaining = Math.min(n.total, Math.max(0, Math.floor(num(s.remaining, n.total))));
    n.progress = Math.min(def.durability, Math.max(0, num(s.progress, 0)));
  }

  const lots = obj(raw.lots);
  for (const key of Object.keys(base.lots)) {
    const l = obj(lots[key]);
    base.lots[key] = { prepared: l.prepared === true, contributed: cleanCost(l.contributed) };
  }

  const buildings = obj(raw.buildings);
  for (const [uid, b] of Object.entries(buildings)) {
    const bo = obj(b);
    const siteId = String(bo.siteId);
    const defId = String(bo.defId) as BuildingId;
    const lotList = Array.isArray(bo.lots) ? bo.lots.filter((l): l is number => l === 0 || l === 1) : [];
    const site = base.sites[siteId];
    if (!site || !BUILDINGS[defId] || lotList.length !== 1 || !siteLots(SITES.find((p) => p.id === siteId)!).includes(lotList[0]) || site.lots[lotList[0]] !== null) continue;
    base.buildings[uid] = { uid, siteId, lots: lotList, defId, level: Math.max(1, Math.floor(num(bo.level, 1))) };
    site.lots[lotList[0]] = uid;
    base.lots[lotKey(siteId, lotList[0])].prepared = true;
  }

  const ruins = obj(raw.ruins);
  for (const r of RUINS) {
    const ro = obj(ruins[r.id]);
    base.ruins[r.id] = {
      level: Math.min(r.maxLevel, Math.max(0, Math.floor(num(ro.level, 0)))),
      contributed: cleanCost(ro.contributed),
    };
  }

  const areas = obj(raw.areas);
  for (const a of AREAS) base.areas[a.id] = Math.min(a.maxLevel, Math.max(1, Math.floor(num(areas[a.id], 1))));

  const posts = obj(raw.travelPosts);
  for (const id of TERRITORY_IDS) base.travelPosts[id] = posts[id] === true;

  for (const [key, c] of Object.entries(obj(raw.projects))) {
    if (!PROJECT_PREFIXES.includes(key.split(':')[0])) continue;
    const cost = cleanCost(c);
    if (Object.keys(cost).length > 0) base.projects[key] = cost;
  }

  const conns = obj(raw.connections);
  for (const c of CONNECTIONS) {
    const co = obj(conns[c.id]);
    base.connections[c.id] = { restored: co.restored === true, contributed: cleanCost(co.contributed) };
  }

  const paths = obj(raw.paths);
  for (const p of PATH_PROJECTS) {
    const ps = obj(paths[p.id]);
    base.paths[p.id] = { found: ps.found === true || ps.built === true, built: ps.built === true, contributed: cleanCost(ps.contributed) };
  }

  const farms = obj(raw.farms);
  for (const id of Object.keys(base.farms)) {
    const f = obj(farms[id]);
    if (f.stage === 'growing' || f.stage === 'ready') base.farms[id] = { stage: f.stage, plantedAt: num(f.plantedAt, base.worldTime) };
  }

  const terr = obj(raw.territories);
  for (const id of TERRITORY_IDS) {
    const t = obj(terr[id]);
    if (id !== 'home') base.territories[id].unlocked = t.unlocked === true;
    base.territories[id].contributed = cleanCost(t.contributed);
  }

  const stats = raw.stats ? obj(raw.stats) : null;
  base.stats = stats
    ? {
        nodesCleared: Math.max(0, Math.floor(num(stats.nodesCleared, 0))),
        buildingsBuilt: Math.max(0, Math.floor(num(stats.buildingsBuilt, 0))),
        upgradesCompleted: Math.max(0, Math.floor(num(stats.upgradesCompleted, 0))),
      }
    : deriveStats(base);

  for (const [id, v] of Object.entries(obj(raw.discoveries))) if (v === true && DISCOVERY_BY_ID[id]) base.discoveries[id] = true;

  const journalRead: Record<string, true> = {};
  for (const [id, v] of Object.entries(obj(raw.journalRead))) if (v === true) journalRead[id] = true;

  const story = obj(raw.story);
  const flagMap = (v: unknown) => Object.fromEntries(Object.entries(obj(v)).filter(([, f]) => f === true).map(([k]) => [k, true as const]));
  base.story = {
    done: Object.fromEntries(Object.keys(flagMap(story.done)).filter((id) => id in CONVERSATIONS).map((id) => [id, true as const])),
    flags: flagMap(story.flags),
    merchantIn: typeof story.merchantIn === 'number' && Number.isFinite(story.merchantIn) ? Math.max(0, story.merchantIn) : null,
  };
  // Never leave an adventure past the introduction without a pickaxe.
  if (base.story.done.opening) {
    base.story.flags.oldManStorage = true;
    grantPickaxe(base);
  }
  const now = Date.now();
  for (const [id, m] of Object.entries(obj(raw.manufacturing))) {
    const kind = base.ruins[id] ? ruinMaker(id) : base.buildings[id] ? buildingMaker(base.buildings[id].defId) : undefined;
    if (kind && manufactoryLevel(base, id) > 0) base.manufacturing[id] = cleanManufactory(obj(m), kind, now, cleanInventory);
  }
  ensureManufactories(base, now);
  settleDiscoveries(base);

  base.settings = sanitizeSettings(raw.settings);
  base.journalRead = journalRead;
  return base;
}

/** Reconstructs counters for saves made before statistics were tracked. */
function deriveStats(s: GameState): GameState['stats'] {
  const buildings = Object.values(s.buildings);
  return {
    nodesCleared: Object.values(s.nodes).filter((n) => n.depleted && !NODE_TYPES[n.typeId].renewable).length,
    buildingsBuilt: buildings.length,
    upgradesCompleted:
      buildings.reduce((a, b) => a + b.level - 1, 0) +
      Object.values(s.ruins).reduce((a, r) => a + Math.max(0, r.level - 1), 0) +
      Object.values(s.areas).reduce((a, l) => a + l - 1, 0),
  };
}

/** True when the parsed value is a save this build knows how to restore. */
export function isRestorable(parsed: unknown) {
  const v = num(obj(parsed).version, 0);
  return Number.isInteger(v) && v >= 1 && v <= SAVE_VERSION;
}

/** Applies migrations and hydrates a parsed save. */
export function restoreSave(parsed: unknown): GameState {
  let raw = obj(parsed) as RawSave;
  let v = num(raw.version, 0);
  if (!isRestorable(raw)) return createInitialState();
  while (v < SAVE_VERSION) {
    raw = MIGRATIONS[v](raw);
    v += 1;
  }
  return hydrate(raw);
}

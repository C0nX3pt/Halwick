import type { BuildingId } from '@/game/config/buildings';
import {
  MANUFACTURERS, MANUFACTURING, RECIPES, inputCapacity, itemSeconds, offlineEfficiency, outputCapacity, type ManufacturerKind, type RecipeId,
} from '@/game/config/manufacturing';
import { RESOURCES, type ResourceId } from '@/game/config/resources';
import { RUIN, RUINS, type RuinKind } from '@/game/config/ruins';
import { SITES, lotCenter } from '@/game/config/world';
import { backpackFree, storageFree } from './economy';
import { discoveredResources } from './rules';
import { usedCapacity } from './inventory';
import type { GameState, Inventory, ManufactoryState, SellSource } from './types';

const RUIN_MAKERS: Partial<Record<RuinKind, ManufacturerKind>> = { sawmill: 'sawmill', smelter: 'smelter' };
const BUILDING_MAKERS: Partial<Record<BuildingId, ManufacturerKind>> = { sawmill: 'sawmill', smelter: 'smelter' };

export const ruinMaker = (ruinId: string) => (RUIN[ruinId] ? RUIN_MAKERS[RUIN[ruinId].kind] : undefined);
export const buildingMaker = (defId: BuildingId) => BUILDING_MAKERS[defId];

/** Level of the ruin or building that owns a manufactory; 0 when it does not stand (yet). */
export function manufactoryLevel(s: GameState, id: string) {
  return s.ruins[id]?.level ?? s.buildings[id]?.level ?? 0;
}

export function manufactoryName(s: GameState, id: string) {
  return RUIN[id]?.name ?? MANUFACTURERS[s.manufacturing[id]?.kind ?? 'sawmill'].name;
}

export function manufactorySpot(s: GameState, id: string) {
  if (RUIN[id]) return { x: RUIN[id].x, z: RUIN[id].z };
  const b = s.buildings[id];
  if (!b) return null;
  return lotCenter(SITES.find((p) => p.id === b.siteId)!, b.lots[0]);
}

const fresh = (kind: ManufacturerKind, now: number): ManufactoryState => ({
  kind, recipe: MANUFACTURERS[kind].recipes[0], input: {}, output: {}, manual: {}, progress: 0, lastProcessed: now, running: true, stopRequested: false,
});

/** Every standing production building has its manufacturing record; existing records are left untouched. */
export function ensureManufactories(s: GameState, now: number) {
  for (const r of RUINS) {
    const kind = RUIN_MAKERS[r.kind];
    if (kind && (s.ruins[r.id]?.level ?? 0) > 0) s.manufacturing[r.id] ??= fresh(kind, now);
  }
  for (const b of Object.values(s.buildings)) {
    const kind = BUILDING_MAKERS[b.defId];
    if (kind) s.manufacturing[b.uid] ??= fresh(kind, now);
  }
}

export const inputUsed = (m: ManufactoryState) => usedCapacity(m.input);
export const outputUsed = (m: ManufactoryState) => usedCapacity(m.output);

/** Recipes this particular building may run at its own level (discovery and resource requirements honoured). */
export function availableRecipes(s: GameState, m: ManufactoryState, level: number): RecipeId[] {
  return MANUFACTURERS[m.kind].recipes.filter((id) => {
    const r = RECIPES[id];
    return level >= r.minLevel
      && (!r.requiresDiscovery || s.discoveries[r.requiresDiscovery])
      && (!r.requiresResource || discoveredResources(s).includes(r.requiresResource));
  });
}

export type ProductionState = 'working' | 'stopping' | 'stopped' | 'noInput' | 'full' | 'idle';

/** Whether the next item can be worked on right now, ignoring the player's start/stop choice. */
function readiness(m: ManufactoryState, level: number): 'working' | 'noInput' | 'full' | 'idle' {
  if (level <= 0) return 'idle';
  const r = RECIPES[m.recipe];
  if (Object.entries(r.inputs).some(([k, n]) => (m.input[k as ResourceId] ?? 0) < (n ?? 0))) return 'noInput';
  if (outputUsed(m) + r.outputQty * RESOURCES[r.output].weight > outputCapacity(m.kind, level)) return 'full';
  return 'working';
}

export function productionState(m: ManufactoryState, level: number): ProductionState {
  if (level <= 0) return 'idle';
  if (!m.running) return 'stopped';
  const r = readiness(m, level);
  return r === 'working' && m.stopRequested ? 'stopping' : r;
}

/** Starts (or resumes) production, cancelling any pending stop. */
export function startProduction(m: ManufactoryState) {
  m.running = true;
  m.stopRequested = false;
}

/** Finishes the item in progress, then stops; with nothing in progress it stops at once. Materials and goods stay. */
export function stopAfterCurrent(m: ManufactoryState, level: number) {
  if (!m.running) return;
  if (m.progress <= 0 || readiness(m, level) !== 'working') halt(m);
  else m.stopRequested = true;
}

/** Recipes can change only while stopped with empty input and output, so nothing is lost or converted. */
export function canChangeRecipe(m: ManufactoryState) {
  return !m.running && inputUsed(m) === 0 && outputUsed(m) === 0;
}

export function setRecipe(s: GameState, id: string, recipe: RecipeId) {
  const m = s.manufacturing[id];
  if (!m || m.recipe === recipe || !canChangeRecipe(m) || !availableRecipes(s, m, manufactoryLevel(s, id)).includes(recipe)) return false;
  m.recipe = recipe;
  m.progress = 0;
  return true;
}

/** Sends unused materials straight to shared storage, as much as fits; the rest stays in the building. */
export function returnUnused(s: GameState, id: string) {
  const m = s.manufacturing[id];
  if (!m) return 0;
  let moved = 0;
  for (const k of Object.keys(m.input) as ResourceId[]) {
    const n = Math.min(m.input[k] ?? 0, Math.floor(storageFree(s) / RESOURCES[k].weight));
    if (n <= 0) continue;
    m.input[k] = (m.input[k] ?? 0) - n;
    s.storage[k] = (s.storage[k] ?? 0) + n;
    moved += n;
  }
  return moved;
}

/**
 * Runs `seconds` of production at `efficiency`. Each item completes on its own; production pauses (keeping its
 * progress) the moment input runs short or the output is full, and nothing is ever discarded. Returns items made.
 */
export function advance(m: ManufactoryState, level: number, seconds: number, efficiency = 1, boost = 1, manual = true) {
  const r = RECIPES[m.recipe];
  const per = itemSeconds(m.recipe, level, boost) / efficiency;
  let t = seconds;
  let made = 0;
  if (m.stopRequested && (m.progress <= 0 || readiness(m, level) !== 'working')) halt(m);
  while (t > 0 && m.running && readiness(m, level) === 'working') {
    const need = (1 - m.progress) * per;
    if (t < need) {
      m.progress += t / per;
      break;
    }
    t -= need;
    m.progress = 0;
    for (const [k, n] of Object.entries(r.inputs)) m.input[k as ResourceId] = (m.input[k as ResourceId] ?? 0) - (n ?? 0);
    m.output[r.output] = (m.output[r.output] ?? 0) + r.outputQty;
    if (manual) m.manual[r.output] = (m.manual[r.output] ?? 0) + r.outputQty;
    made += 1;
    if (m.stopRequested) halt(m);
  }
  return made;
}

function halt(m: ManufactoryState) {
  m.running = false;
  m.stopRequested = false;
}

/**
 * Advances every manufactory to `now`. A short gap runs `dt` at full speed; a long one (the game was closed or
 * hidden) runs the time away at offline efficiency. `lastProcessed` always moves to `now`, so no time counts twice.
 */
export function processManufacturing(s: GameState, dt: number, now: number) {
  let made = 0;
  for (const [id, m] of Object.entries(s.manufacturing)) {
    const level = manufactoryLevel(s, id);
    const away = (now - m.lastProcessed) / 1000;
    if (level > 0) {
      made += away > MANUFACTURING.offlineAfter ? advance(m, level, away, offlineEfficiency(m.kind)) : advance(m, level, dt);
    }
    m.lastProcessed = Math.max(m.lastProcessed, now);
  }
  return made;
}

/** Units of `res` the building can still accept for its current recipe. */
export function inputRoom(m: ManufactoryState, level: number, res: ResourceId) {
  if (!(res in RECIPES[m.recipe].inputs)) return 0;
  return Math.max(0, Math.floor((inputCapacity(m.kind, level) - inputUsed(m)) / RESOURCES[res].weight));
}

/** Moves materials into the building from the backpack, storage, or both (backpack first). Returns units moved. */
export function depositInto(s: GameState, id: string, res: ResourceId, amount: number, source: SellSource) {
  const m = s.manufacturing[id];
  if (!m) return 0;
  let left = Math.min(Math.max(0, Math.floor(amount)), inputRoom(m, manufactoryLevel(s, id), res));
  let moved = 0;
  const pools: Inventory[] = source === 'backpack' ? [s.backpack] : source === 'storage' ? [s.storage] : [s.backpack, s.storage];
  for (const inv of pools) {
    const n = Math.min(left, inv[res] ?? 0);
    if (n <= 0) continue;
    inv[res] = (inv[res] ?? 0) - n;
    left -= n;
    moved += n;
  }
  if (moved > 0) m.input[res] = (m.input[res] ?? 0) + moved;
  return moved;
}

/** Moves finished goods into the backpack only, as far as it has room. Returns units moved and XP earned. */
export function collectFrom(s: GameState, id: string, res: ResourceId, amount: number) {
  const m = s.manufacturing[id];
  if (!m) return { moved: 0, xp: 0 };
  const fit = Math.floor(backpackFree(s) / RESOURCES[res].weight);
  const n = Math.min(Math.max(0, Math.floor(amount)), m.output[res] ?? 0, fit);
  if (n <= 0) return { moved: 0, xp: 0 };
  m.output[res] = (m.output[res] ?? 0) - n;
  s.backpack[res] = (s.backpack[res] ?? 0) + n;
  const eligible = Math.min(n, m.manual[res] ?? 0);
  m.manual[res] = (m.manual[res] ?? 0) - eligible;
  return { moved: n, xp: eligible * (MANUFACTURING.productXp[res] ?? 0) };
}

/** Cleans a saved record; anything malformed falls back to an empty building. */
export function cleanManufactory(raw: Record<string, unknown>, kind: ManufacturerKind, now: number, clean: (v: unknown) => Inventory): ManufactoryState {
  const recipe = MANUFACTURERS[kind].recipes.includes(raw.recipe as RecipeId) ? (raw.recipe as RecipeId) : MANUFACTURERS[kind].recipes[0];
  const output = clean(raw.output);
  const manual = clean(raw.manual);
  for (const k of Object.keys(manual) as ResourceId[]) manual[k] = Math.min(manual[k] ?? 0, output[k] ?? 0);
  const progress = typeof raw.progress === 'number' && Number.isFinite(raw.progress) ? Math.min(0.999, Math.max(0, raw.progress)) : 0;
  const last = typeof raw.lastProcessed === 'number' && Number.isFinite(raw.lastProcessed) ? Math.min(raw.lastProcessed, now) : now;
  const running = raw.running !== false;
  const stopRequested = running && raw.stopRequested === true;
  return { kind, recipe, input: clean(raw.input), output, manual, progress, lastProcessed: last, running, stopRequested };
}

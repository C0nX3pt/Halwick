import { AREAS } from '@/game/config/areas';
import { BALANCE } from '@/game/config/balance';
import { costEntries } from './inventory';
import { CONNECTIONS } from '@/game/config/connections';
import {
  DISCOVERIES, DISCOVERY_BY_ID, HIDDEN_AREA, HIDDEN_CONNECTION, HIDDEN_EXIT, HIDDEN_POST, HIDDEN_RUIN, HIDDEN_SITE, LANDMARKS,
} from '@/game/config/discoveries';
import { SAWMILL_RUIN, SMELTER_RUIN } from '@/game/config/buildings';
import { RECIPES, recipeMaker, type ManufacturerKind } from '@/game/config/manufacturing';
import { NODE_TYPES } from '@/game/config/nodeTypes';
import { RESOURCES, type ResourceId } from '@/game/config/resources';
import { PATH_MARKER, PATH_PROJECTS, footprintDistance, markerNodeGap, markerWins, pathHalfWidth, pathRequires, pathSegs } from '@/game/config/paths';
import { RUINS, requiredRuins } from '@/game/config/ruins';
import {
  FUTURE_COST, LAST_TERRITORY, REGIONS, TERRITORIES, TERRITORY, TERRITORY_CATEGORIES, nextTerritory, previousTerritory, territorySafeSpots, type TerritoryId,
} from '@/game/config/territories';
import { SITES, lotCenter, lotKey, segDist, siteLots, type Seg } from '@/game/config/world';
import { DISCOVERY_NODES, NODES } from '@/game/config/worldgen';
import { validatePlacement, type PlacementReport } from './placement';
import { hallScope, HALL_GROUP_SIZE } from './realmStats';
import { isInsideWalkable } from './terrain';

/**
 * Generic, data-driven checks for any territory. Everything here reads the territory configuration only, so a new
 * territory is validated by adding its id to TERRITORIES; tests assert that every list comes back empty.
 */

const R = BALANCE.player.radius;
const allOpen = () => true;
const allRoads = () => CONNECTIONS.map((c) => c.corridor);
const insideRegions = (t: TerritoryId, x: number, z: number, margin = 0) =>
  REGIONS.some((g) => g.territory === t && ((x - g.cx) / (g.rx - margin)) ** 2 + ((z - g.cz) / (g.rz - margin)) ** 2 <= 1);

const placementCache = new Map<TerritoryId, PlacementReport>();
const placement = (t: TerritoryId) => {
  if (!placementCache.has(t)) placementCache.set(t, validatePlacement(t));
  return placementCache.get(t)!;
};

/** Ids that must be unique realm-wide (saves key progress by them). */
export function validateWorld(): string[] {
  const out: string[] = [];
  const groups: [string, string[]][] = [
    ['territory', TERRITORIES.map((t) => t.id)],
    ['node prefix', TERRITORIES.map((t) => t.nodePrefix)],
    ['building', RUINS.map((r) => r.id)],
    ['plot', SITES.map((s) => s.id)],
    ['discovery', DISCOVERIES.map((d) => d.id)],
    ['paving', PATH_PROJECTS.map((p) => p.id)],
    ['crossing', CONNECTIONS.map((c) => c.id)],
    ['gathering area', AREAS.map((a) => a.id)],
    ['landmark', LANDMARKS.map((l) => l.id)],
    ['resource', NODES.map((n) => n.id)],
  ];
  for (const [kind, ids] of groups) {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) out.push(`duplicate ${kind} id ${id}`);
      seen.add(id);
    }
  }
  TERRITORIES.forEach((t, i) => {
    if (t.index !== i + 1) out.push(`${t.id} index ${t.index}, expected ${i + 1}`);
    if (i === 0 ? !!t.gate : !t.gate) out.push(`${t.id} ${i === 0 ? 'start territory has' : 'has no'} entrance gate`);
    if (i > 0 && t.cz >= TERRITORIES[i - 1].cz) out.push(`${t.id} does not continue the chain northwards`);
  });
  return out;
}

const segSegDist = (a: Seg, b: Seg) => {
  const cross = (p: [number, number], q: [number, number], r: [number, number]) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const [a0, a1, b0, b1]: [number, number][] = [[a[0], a[1]], [a[2], a[3]], [b[0], b[1]], [b[2], b[3]]];
  const d1 = cross(a0, a1, b0), d2 = cross(a0, a1, b1), d3 = cross(b0, b1, a0), d4 = cross(b0, b1, a1);
  if (d1 * d2 < 0 && d3 * d4 < 0) return 0;
  return Math.min(segDist(b0[0], b0[1], a), segDist(b1[0], b1[1], a), segDist(a0[0], a0[1], b), segDist(a1[0], a1[1], b));
};

export interface Strip { seg: Seg; hw: number; label: string }

/** Groups strips that touch or overlap into connected networks. */
export function stripComponents(strips: Strip[], tolerance = 0.25): Strip[][] {
  const parent = strips.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < strips.length; i++) {
    for (let j = i + 1; j < strips.length; j++) {
      if (find(i) === find(j)) continue;
      if (segSegDist(strips[i].seg, strips[j].seg) <= strips[i].hw + strips[j].hw + tolerance) parent[find(i)] = find(j);
    }
  }
  const groups = new Map<number, Strip[]>();
  strips.forEach((s, i) => groups.set(find(i), [...(groups.get(find(i)) ?? []), s]));
  return [...groups.values()];
}

const corridorStrip = (c: { minX: number; maxX: number; minZ: number; maxZ: number }, label: string): Strip => ({
  seg: [(c.minX + c.maxX) / 2, c.minZ, (c.minX + c.maxX) / 2, c.maxZ], hw: (c.maxX - c.minX) / 2, label,
});

/** Paving of the territory plus the crossings and entrance roads it joins up with. */
function territoryStrips(t: TerritoryId) {
  const paving: Strip[] = PATH_PROJECTS.filter((p) => p.territory === t).flatMap((p) => pathSegs(p).map((seg) => ({ seg, hw: pathHalfWidth(p), label: p.id })));
  const links: Strip[] = CONNECTIONS.filter((c) => c.corridor.territory === t).map((c) => corridorStrip(c.corridor, c.id));
  return { paving, links };
}

const pavingGap = (paving: Strip[], x: number, z: number) => Math.min(...paving.map((s) => segDist(x, z, s.seg) - s.hw));

/** Where the territory's entrance road arrives and where the road to the next territory leaves. */
export function entrancePoints(t: TerritoryId) {
  const out: { label: string; x: number; z: number }[] = [];
  const def = TERRITORY[t];
  if (def.gate) out.push({ label: 'entrance', x: (def.gate.corridor.minX + def.gate.corridor.maxX) / 2, z: def.gate.corridor.minZ });
  const next = nextTerritory(t);
  if (next?.gate) out.push({ label: `exit to ${next.id}`, x: next.gate.x, z: next.gate.z });
  return out;
}

const PAVING_REACH = { building: 1.6, post: 2.5, entrance: 2.5 };

function checkPaving(t: TerritoryId, out: string[]) {
  const { paving, links } = territoryStrips(t);
  if (!paving.length) {
    out.push('no paving network');
    return;
  }
  for (const s of paving) {
    const [ax, az, bx, bz] = s.seg;
    const len = Math.hypot(bx - ax, bz - az);
    for (let k = 0; k <= len; k += 0.5) {
      const x = ax + ((bx - ax) * k) / (len || 1), z = az + ((bz - az) * k) / (len || 1);
      if (!isInsideWalkable(x, z, R, allOpen, allRoads())) { out.push(`${s.label} crosses unwalkable ground at ${x.toFixed(1)},${z.toFixed(1)}`); break; }
    }
  }
  const comps = stripComponents([...paving, ...links]);
  if (comps.length > 1) out.push(`paving splits into ${comps.length} networks: ${comps.map((c) => [...new Set(c.map((s) => s.label))].join('+')).join(' / ')}`);
  for (const r of RUINS) if (r.territory === t) {
    const gap = pavingGap(paving, r.x, r.z) - Math.min(r.collider.hx, r.collider.hz);
    const edge = Math.min(...paving.map((s) => rectSegGap(r.x, r.z, r.collider.hx, r.collider.hz, s)));
    if (edge > PAVING_REACH.building && gap > PAVING_REACH.building) out.push(`${r.id} not reached by paving`);
  }
  for (const s of SITES) if (s.territory === t) for (const l of siteLots(s)) {
    const c = lotCenter(s, l);
    if (Math.min(...paving.map((p) => rectSegGap(c.x, c.z, 1.6, 1.6, p))) > PAVING_REACH.building) out.push(`${lotKey(s.id, l)} not reached by paving`);
  }
  const post = TERRITORY[t].travelPost;
  if (pavingGap(paving, post.x, post.z) > PAVING_REACH.post) out.push('Travel Post not reached by paving');
  for (const e of entrancePoints(t)) if (pavingGap([...paving, ...links], e.x, e.z) > PAVING_REACH.entrance) out.push(`${e.label} not reached by paving`);
  for (const n of NODES) {
    if (n.territory !== t || !NODE_TYPES[n.type].renewable) continue;
    if (paving.some((s) => segDist(n.x, n.z, s.seg) < NODE_TYPES[n.type].radius + s.hw)) out.push(`renewable ${n.id} lies under paving`);
  }
  for (const p of PATH_PROJECTS) if (p.territory === t) for (const id of pathRequires(p)) {
    if (DISCOVERY_BY_ID[id]?.territory !== t) out.push(`${p.id} waits on ${id} outside the territory`);
  }
}

const rectSegGap = (x: number, z: number, hx: number, hz: number, s: Strip) => {
  const [ax, az, bx, bz] = s.seg;
  const len = Math.hypot(bx - ax, bz - az);
  let best = Infinity;
  for (let k = 0; k <= len; k += 0.25) {
    const px = ax + ((bx - ax) * k) / (len || 1), pz = az + ((bz - az) * k) / (len || 1);
    best = Math.min(best, Math.hypot(Math.max(0, Math.abs(px - x) - hx), Math.max(0, Math.abs(pz - z) - hz)) - s.hw);
  }
  return best;
};

export const MARKER_RULES = { footprintGap: 1.2, nodeGap: 1, spacing: 5 };

function checkMarkers(t: TerritoryId, out: string[]) {
  const mine = PATH_PROJECTS.filter((p) => p.territory === t);
  const all = PATH_PROJECTS.map((p) => PATH_MARKER[p.id]);
  const report = placement(t);
  for (const p of mine) {
    const m = PATH_MARKER[p.id];
    if (!m) { out.push(`${p.id} has no marker`); continue; }
    if (!isInsideWalkable(m.x, m.z, R, allOpen, allRoads())) out.push(`${p.id} marker on unwalkable ground`);
    if (!report.reachableAt(m.x, m.z)) out.push(`${p.id} marker cannot be walked to`);
    if (footprintDistance(t, m.x, m.z) < MARKER_RULES.footprintGap) out.push(`${p.id} marker against a building`);
    if (markerNodeGap(p, m.x, m.z) < MARKER_RULES.nodeGap) out.push(`${p.id} marker crowded by resources`);
    if (!markerWins(t, m)) out.push(`${p.id} marker overlaps another interaction`);
    if (all.some((q) => q !== m && Math.hypot(q.x - m.x, q.z - m.z) < MARKER_RULES.spacing)) out.push(`${p.id} marker too close to another`);
    if (Math.min(...pathSegs(p).map((s) => segDist(m.x, m.z, s))) > pathHalfWidth(p)) out.push(`${p.id} marker is off its own road`);
  }
}

/** Point just outside the front face of an axis-aligned footprint, in the direction the building faces. */
const frontOf = (r: (typeof RUINS)[number]) => {
  const dx = Math.sin(r.rot), dz = Math.cos(r.rot);
  const k = Math.min(Math.abs(dx) > 1e-6 ? r.collider.hx / Math.abs(dx) : Infinity, Math.abs(dz) > 1e-6 ? r.collider.hz / Math.abs(dz) : Infinity);
  return { x: r.x + dx * (k + R + 0.4), z: r.z + dz * (k + R + 0.4) };
};

function checkFootprints(t: TerritoryId, out: string[]) {
  const report = placement(t);
  if (report.pockets.length) out.push(`${report.pockets.length} sealed pockets, e.g. ${JSON.stringify(report.pockets[0])}`);
  for (const id of report.unreachable) out.push(`${id} cannot be approached`);
  for (const r of RUINS) if (r.territory === t && r.kind !== 'farmland') {
    const f = frontOf(r);
    if (!report.reachableAt(f.x, f.z)) out.push(`${r.id} entrance is blocked`);
  }
  if (!territorySafeSpots(t, true).some((p) => report.reachableAt(p.x, p.z))) out.push('no safe recovery spot');
  const prev = previousTerritory(t)?.id;
  for (const p of territorySafeSpots(t, true)) if (!isInsideWalkable(p.x, p.z, R, (x) => x === t || x === prev)) out.push(`recovery spot ${p.x},${p.z} off walkable ground`);
}

function checkDiscoveries(t: TerritoryId, out: string[]) {
  for (const d of DISCOVERIES) {
    if (d.territory !== t) continue;
    const nodes = DISCOVERY_NODES[d.id] ?? [];
    if (!nodes.length && d.rects.length) out.push(`${d.id} has nothing covering it`);
    for (const nid of nodes) {
      const n = NODES.find((x) => x.id === nid)!;
      const def = NODE_TYPES[n.type];
      if (def.renewable) out.push(`${d.id} is covered by renewable ${nid}`);
      if (n.territory !== t) out.push(`${d.id} is covered by ${nid} from ${n.territory}`);
      if (def.requiredTier && def.requiredTier !== 'stone') out.push(`${d.id} needs better tools to uncover`);
    }
  }
  const targetTerritory: [Record<string, string>, (id: string) => TerritoryId | undefined][] = [
    [HIDDEN_RUIN, (id) => RUINS.find((r) => r.id === id)?.territory],
    [HIDDEN_SITE, (id) => SITES.find((s) => s.id === id)?.territory],
    [HIDDEN_AREA, (id) => AREAS.find((a) => a.id === id)?.territory],
    [HIDDEN_POST, (id) => (id in TERRITORY ? (id as TerritoryId) : undefined)],
    [HIDDEN_CONNECTION, (id) => CONNECTIONS.find((c) => c.id === id)?.corridor.territory],
    [HIDDEN_EXIT, (id) => (id in TERRITORY ? previousTerritory(id as TerritoryId)?.id : undefined)],
  ];
  for (const [map, owner] of targetTerritory) {
    for (const [target, did] of Object.entries(map)) {
      const d = DISCOVERY_BY_ID[did];
      if (d?.territory !== t) continue;
      const o = owner(target);
      if (!o) out.push(`${did} hides unknown ${target}`);
      else if (o !== t && !(map === HIDDEN_CONNECTION && CONNECTIONS.find((c) => c.id === target)?.between.includes(t))) out.push(`${did} hides ${target} of ${o}`);
    }
  }
}

function checkAreas(t: TerritoryId, out: string[]) {
  const mine = AREAS.filter((a) => a.territory === t);
  const report = placement(t);
  for (const a of mine) {
    if (!NODE_TYPES[a.nodeType]?.renewable) out.push(`${a.id} grows non-renewable ${a.nodeType}`);
    if (!insideRegions(t, a.x, a.z)) out.push(`${a.id} lies outside the territory`);
    if (!report.reachableAt(a.sign.x, a.sign.z)) out.push(`${a.id} sign cannot be reached`);
  }
  for (const res of ['wood', 'stone']) {
    if (!NODES.some((n) => n.territory === t && NODE_TYPES[n.type].renewable && NODE_TYPES[n.type].resource === res)) out.push(`no renewable ${res}`);
  }
}

/** Everything the territory demands before the road onward opens, by resource. */
export function gateNeeds(t: TerritoryId): Record<string, number> {
  const need: Record<string, number> = {};
  const add = (cost: Record<string, number | undefined>) => {
    for (const [k, v] of costEntries(cost)) need[k] = (need[k] ?? 0) + v;
  };
  for (const r of requiredRuins(t)) add(r.cost);
  add(TERRITORY[t].travelPost.cost);
  const next = nextTerritory(t);
  if (next) {
    add(next.unlockCost);
    for (const c of CONNECTIONS) if (c.requiredFor === next.id) add(c.cost);
  } else if (t === LAST_TERRITORY) {
    add(FUTURE_COST);
    for (const c of CONNECTIONS) if (c.requiredFor === 'future') add(c.cost);
  }
  return need;
}

const MAKER_TERRITORY: Record<ManufacturerKind, TerritoryId> = {
  sawmill: RUINS.find((r) => r.id === SAWMILL_RUIN)!.territory,
  smelter: RUINS.find((r) => r.id === SMELTER_RUIN)!.territory,
};

/** A resource the player can keep gathering (renewable nodes) or keep making (a reachable original maker fed by renewable input). */
function renewableBy(open: TerritoryId[], res: ResourceId): boolean {
  if (NODES.some((n) => open.includes(n.territory) && NODE_TYPES[n.type].renewable && NODE_TYPES[n.type].resource === res)) return true;
  if (RESOURCES[res].category !== 'manufactured') return false;
  return Object.values(RECIPES).some((r) => r.output === res && open.includes(MAKER_TERRITORY[recipeMaker(r.id)])
    && Object.keys(r.inputs).every((k) => renewableBy(open, k as ResourceId)));
}

/** Resources a territory introduces itself: listed there but in no earlier territory. */
const introducedBy = (t: TerritoryId) =>
  TERRITORY[t].resources.filter((res) => !TERRITORIES.some((x) => x.index < TERRITORY[t].index && x.resources.includes(res)));

function checkProgression(t: TerritoryId, out: string[]) {
  const def = TERRITORY[t];
  const prev = previousTerritory(t);
  if (def.gate && prev) {
    const c = def.gate.corridor;
    const cx = (c.minX + c.maxX) / 2;
    if (!insideRegions(prev.id, def.gate.x, def.gate.z)) out.push('entrance gate is not in the previous territory');
    if (!insideRegions(t, cx, c.minZ + 0.5) && !insideRegions(t, cx, c.minZ - 0.5)) out.push('entrance road does not reach the territory');
    if (!insideRegions(prev.id, cx, c.maxZ - 0.5) && !insideRegions(prev.id, cx, c.maxZ + 0.5)) out.push('entrance road does not leave the previous territory');
  }
  for (const c of CONNECTIONS) {
    if (c.corridor.territory !== t) continue;
    if (!c.between.includes(t)) out.push(`${c.id} corridor lies outside its territories`);
    if (c.requiredFor) {
      const owner = c.requiredFor === 'future' ? LAST_TERRITORY : previousTerritory(c.requiredFor)?.id;
      if (!owner || !c.between.includes(owner)) out.push(`${c.id} required for ${c.requiredFor} but not built from the territory before it`);
    }
    if (c.ends.every((e) => !isInsideWalkable(e.x, e.z, R, allOpen))) out.push(`${c.id} has no work site on open ground`);
  }
  // Essential restorations use basic materials, plus anything an earlier territory already provides; never what this territory introduces.
  const earlier = TERRITORIES.filter((x) => x.index < def.index).map((x) => x.id);
  for (const r of requiredRuins(t)) {
    for (const [k] of costEntries(r.cost)) {
      if (k === 'gold' || k === 'wood' || k === 'stone') continue;
      if (introducedBy(t).includes(k) || !renewableBy(earlier, k)) out.push(`${r.id} needs ${k}`);
    }
    const hid = HIDDEN_RUIN[r.id];
    if (hid && DISCOVERY_BY_ID[hid].territory !== t) out.push(`${r.id} hidden by a discovery elsewhere`);
  }
  const next = nextTerritory(t);
  if (next) {
    const exit = HIDDEN_EXIT[next.id];
    if (exit && DISCOVERY_BY_ID[exit].territory !== t) out.push(`exit to ${next.id} hidden by a discovery elsewhere`);
  }
  // Materials for the onward gate must come from territories already open at that point.
  const open = TERRITORIES.filter((x) => x.index <= def.index).map((x) => x.id);
  for (const [res, amount] of Object.entries(gateNeeds(t))) {
    if (res === 'gold') {
      if (!RUINS.some((r) => open.includes(r.territory) && r.function === 'market' && r.required)) out.push('no market to earn gold before the gate');
      continue;
    }
    if (renewableBy(open, res as ResourceId)) continue;
    const nodes = NODES.filter((n) => open.includes(n.territory) && NODE_TYPES[n.type].resource === res);
    const total = nodes.reduce((a, n) => a + NODE_TYPES[n.type].quantity, 0);
    if (total < amount) out.push(`only ${total} ${res} obtainable before the gate, ${amount} needed`);
  }
}

function checkCategory(t: TerritoryId, out: string[]) {
  const def = TERRITORY[t];
  const cat = TERRITORY_CATEGORIES[def.category];
  const halls = RUINS.filter((r) => r.territory === t && r.kind === 'hall');
  if (cat.hall === 'none' && halls.length) out.push('ordinary territory has a hall');
  if (cat.hall !== 'none' && halls.length !== 1) out.push(`${cat.label} needs exactly one hall, found ${halls.length}`);
  if (halls.length) {
    if (def.index % HALL_GROUP_SIZE !== 0) out.push(`hall in territory ${def.index}, halls belong to every ${HALL_GROUP_SIZE}th territory`);
    const scope = hallScope(t);
    if (!scope.includes(t) || scope.length > HALL_GROUP_SIZE || scope.some((x) => TERRITORY[x].index > def.index)) out.push(`hall statistics cover ${scope.join(',')}`);
  }
  if (cat.regionalMarket && !RUINS.some((r) => r.territory === t && r.function === 'market')) out.push(`${cat.label} needs a Regional Market`);
  const lots = SITES.filter((s) => s.territory === t).reduce((a, s) => a + siteLots(s).length, 0);
  if (lots < cat.minLots) out.push(`${lots} construction lots, ${cat.label} expects at least ${cat.minLots}`);
}

/** All generic checks for one territory, grouped by check name; an empty list for every group means it passes. */
export function validateTerritory(t: TerritoryId): Record<string, string[]> {
  const run = (fn: (t: TerritoryId, out: string[]) => void) => {
    const out: string[] = [];
    fn(t, out);
    return out;
  };
  return {
    footprints: run(checkFootprints),
    paving: run(checkPaving),
    markers: run(checkMarkers),
    discoveries: run(checkDiscoveries),
    gathering: run(checkAreas),
    progression: run(checkProgression),
    category: run(checkCategory),
  };
}

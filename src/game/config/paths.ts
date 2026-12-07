import { AREAS } from './areas';
import { BALANCE } from './balance';
import type { Cost } from './buildings';
import { CONNECTIONS } from './connections';
import { DISCOVERY_BY_ID, LANDMARKS } from './discoveries';
import { NODE_TYPES } from './nodeTypes';
import { RUINS } from './ruins';
import { FUTURE_PATH, LAST_TERRITORY, REGIONS, TERRITORIES, type TerritoryId } from './territories';
import { LOT, MAIN_ROADS, MERCHANT_SPOT, OLD_COTTAGE, OLD_MAN_SPOT, SITES, lotCenter, road, segDist, siteLots, type Seg } from './world';
import { DISCOVERY_NODES, NODES } from './worldgen';

export type PathStyle = 'cobble' | 'rustic' | 'timber';

/** A stretch of a paving project; `requires` names the discovery whose overgrown road it follows. */
export interface PathPart {
  segs: Seg[];
  requires?: string;
}

/**
 * Optional paving: one-time projects that never gate progress or change movement. Together the projects of a
 * territory pave its whole road network, each one a distinct stretch (a main road or a branch of lanes).
 */
export interface PathProjectDef {
  id: string;
  territory: TerritoryId;
  name: string;
  style: PathStyle;
  /** Main roads are laid wider than the lanes that branch from them. */
  main: boolean;
  parts: PathPart[];
}

export const MAIN_HALF_WIDTH = 1;
export const PATH_HALF_WIDTH = 0.75;

const CLIP_MARGIN = 0.05;
const PIECE = 0.5;

/** Paving stops at walls: old roadbeds run up to doors and sometimes behind ruins, but stones are never laid underneath. */
function clipToOpenGround(territory: TerritoryId, segs: Seg[]): Seg[] {
  const { rects } = footprints(territory);
  const inside = (x: number, z: number) => rects.some((r) => Math.abs(x - r.x) < r.hx + CLIP_MARGIN && Math.abs(z - r.z) < r.hz + CLIP_MARGIN);
  const out: Seg[] = [];
  for (const [ax, az, bx, bz] of segs) {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / PIECE));
    let start: [number, number] | null = null;
    let prev: [number, number] = [ax, az];
    for (let i = 1; i <= n; i++) {
      const cur: [number, number] = [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n];
      const open = !inside(prev[0], prev[1]) && !inside(cur[0], cur[1]) && !inside((prev[0] + cur[0]) / 2, (prev[1] + cur[1]) / 2);
      if (open && !start) start = prev;
      if (!open && start) { out.push([start[0], start[1], prev[0], prev[1]]); start = null; }
      prev = cur;
    }
    if (start) out.push([start[0], start[1], bx, bz]);
  }
  return out;
}

const d = (t: TerritoryId, id: string): PathPart => ({ segs: clipToOpenGround(t, roadFor(id, DISCOVERY_BY_ID[id].roads)), requires: id });
const line = (t: TerritoryId, ...pts: [number, number][]): PathPart => ({ segs: clipToOpenGround(t, road(...pts)) });
/**
 * Where an old roadbed cuts across ground nobody can stand on (the narrow necks between clearings), its paving
 * takes the walkable line instead. Keyed by territory main road or discovery id.
 */
const WALKABLE_LINES: Record<string, [number, number][]> = {
  // The east road reaches the Travel Post clearing through the neck south of the Backpack Workshop.
  'main:oakwood': [[30, -92], [29.6, -95], [28, -98.4], [25, -101.8], [21.6, -103.8], [18, -104.4], [14.8, -103.4], [12.4, -100.8], [10, -98.2], [6, -97.2], [2, -97.5]],
  'd-ruin-oak-tailor': [[23.4, -102.8], [22.2, -101], [20.6, -99.8]],
  'd-oak-shrine': [[-16.8, -120.8], [-16.3, -122.8], [-16.8, -124.4], [-18.4, -124.6], [-20.2, -125.2], [-22, -127.2], [-24.4, -128], [-27, -128.5], [-28.8, -128.8]],
  // The waterwheel is reached from the wheatfield track; the brookside line between them is too steep to stand on.
  'd-willow-wheel': [[-22, -304.4], [-21.6, -306.6], [-21, -308.6]],
  // The Oakwood road leaves the meadow by the higher ground north of its overgrown line.
  'd-exit-oakwood': [[-0.4, -60], [1.7, -62.6], [5, -64.6], [9.3, -65.4], [13, -64.6], [16.4, -63.6], [19.6, -64.4], [23, -66.6], [26.2, -69.6], [28.4, -71.6]],
};
const roadFor = (key: string, fallback: Seg[]) => (WALKABLE_LINES[key] ? road(...WALKABLE_LINES[key]) : fallback);

const mainRoad = (t: TerritoryId): PathPart => ({ segs: clipToOpenGround(t, roadFor(`main:${t}`, MAIN_ROADS[t])) });

/** A part is either a discovery id (follow its overgrown road) or an extra lane linking stretches around buildings. */
type PartSpec = string | { lane: [number, number][] };
const L = (...pts: [number, number][]): PartSpec => ({ lane: pts });
const part = (t: TerritoryId, s: PartSpec) => (typeof s === 'string' ? d(t, s) : line(t, ...s.lane));

const P = (id: string, territory: TerritoryId, name: string, style: PathStyle, ...parts: PartSpec[]): PathProjectDef =>
  ({ id: `path-${id}`, territory, name, style, main: false, parts: parts.map((s) => part(territory, s)) });
const M = (id: string, territory: TerritoryId, name: string, ...parts: PartSpec[]): PathProjectDef =>
  ({ id: `path-${id}`, territory, name, style: 'cobble', main: true, parts: [mainRoad(territory), ...parts.map((s) => part(territory, s))] });

export const PATH_PROJECTS: PathProjectDef[] = [
  M('home-trail', 'home', 'Halwick High Road', 'd-post-home', 'd-exit-northMeadow'),
  P('home-cottages', 'home', 'Cottage Row', 'cobble', 'd-home-cottage', 'd-home-refuge-3'),
  P('home-square', 'home', 'Market Square Paving', 'cobble', 'd-home-depot', 'd-home-market'),
  P('home-workshops', 'home', 'Workshop Walk', 'rustic', 'd-home-lumber', 'd-home-stoneworks'),
  P('home-plots', 'home', 'Plot Lanes', 'rustic', 'd-home-plot-s1', 'd-home-plot-s2', 'd-home-plot-s3'),
  P('home-west-fields', 'home', 'West Field Track', 'rustic', 'd-home-farm-west', 'd-home-plot-l1', L([-18.4, 10.3], [-19.2, 7.6], [-19, 4])),
  P('home-east-fields', 'home', 'East Field Track', 'rustic', 'd-home-farm-east', 'd-home-plot-l2', 'd-home-quarry', L([18.4, 10.3], [19.2, 7.6], [19, 4])),
  P('home-woodcutters', 'home', "Woodcutters' Trail", 'timber', 'd-home-woodland'),

  M('north-trail', 'northMeadow', 'Meadow High Road'),
  P('north-square', 'northMeadow', 'Depot Square', 'cobble', 'd-ruin-north-depot', 'd-post-northMeadow'),
  P('north-lane', 'northMeadow', 'Meadow Lane', 'cobble', 'd-north-refuge-1', 'd-north-refuge-2', 'd-north-refuge-3',
    L([-19, -46.1], [-20.6, -48.9], [-22.8, -49.3], [-24, -48.6])),
  P('north-farms', 'northMeadow', 'Farmstead Track', 'rustic', 'd-north-farm-1', 'd-north-farm-3', 'd-north-farm-2',
    L([17.6, -48.6], [21, -48.4], [24.6, -47.6], [27.6, -46.4])),
  P('north-plots', 'northMeadow', 'Well Lane', 'rustic', 'd-north-plot-s1', 'd-north-plot-s2', 'd-north-plot-l1', 'd-north-well',
    L([-3.4, -61.7], [-7, -60.6], [-11, -60.6], [-14.2, -60.9], [-16.8, -61.6], [-17.4, -63.2])),
  P('north-mill-lane', 'northMeadow', 'Old Mill Lane', 'rustic', 'd-north-woodland', 'd-mill-lane'),
  P('north-east-road', 'northMeadow', 'Oakwood Road', 'rustic', 'd-exit-oakwood'),

  M('oak-trail', 'oakwood', 'Oakwood East Road', 'd-post-oakwood'),
  P('oak-workshops', 'oakwood', "Woodwright's Walk", 'timber', 'd-ruin-oak-depot', 'd-ruin-oak-workshop', L([-1.5, -99], [-4, -98.2], [-6.5, -98], [-9, -98.8], [-10.4, -99.7])),
  P('oak-plots', 'oakwood', 'Fern Boardwalk', 'timber', 'd-oak-plot-s1', 'd-oak-grove', L([-14.4, -99.9], [-15, -102.6], [-17.6, -103], [-20.4, -102.6]), 'd-miller-road'),
  P('oak-tailor', 'oakwood', "Tailor's Lane", 'cobble', 'd-ruin-oak-tailor', 'd-oak-refuge-1'),
  P('oak-bridge', 'oakwood', 'Bridge Approach', 'timber', 'd-oak-bridge'),
  P('oak-brookside', 'oakwood', 'Brookside Lane', 'cobble', L([10, -120.4], [6, -120.6], [2, -121]), 'd-oak-refuge-2', 'd-oak-plot-l1', 'd-oak-shrine', L([-20.2, -125.2], [-22.2, -125], [-23.8, -124.6])),
  P('oak-south', 'oakwood', 'Southern Track', 'rustic', 'd-exit-stonehill', 'd-oak-farm-1', 'd-oak-plot-s2'),

  M('stone-trail', 'stonehill', 'Stonehill Rise', 'd-post-stonehill'),
  P('stone-yard', 'stonehill', 'Depot Yard', 'cobble', 'd-ruin-stone-depot', 'd-ruin-stone-workshop', 'd-stone-plot-s1', L([3.6, -164.2], [4, -166.4], [6, -167.2], [8, -166.8])),
  P('stone-ridge', 'stonehill', 'Ridge Trail', 'rustic', 'd-stone-woodland', 'd-stone-refuge-1', 'd-stone-path',
    L([-3.2, -159.8], [-5, -162.5], [-7.5, -162.6], [-9.4, -161.3], [-10.6, -160.7])),
  P('stone-quarry-yard', 'stonehill', 'Quarry Yard Lane', 'rustic', 'd-stone-refuge-2', 'd-stone-plot-l1', 'd-stone-plot-s2'),
  P('stone-south', 'stonehill', 'Ironvale Road', 'rustic', 'd-exit-ironvale', 'd-stone-farm-1'),

  M('village-trail', 'ironvale', 'Pass Road', 'd-post-ironvale'),
  P('village-gate', 'ironvale', 'Gatehouse Lane', 'cobble', 'd-village-depot', 'd-village-plot-s1', 'd-village-plot-s2',
    L([7.4, -217.4], [9, -220.4], [12.4, -220.6], [14.2, -217.8]), L([-3.8, -217.4], [-5, -219.5], [-7.6, -219.7], [-9, -218.5]), 'd-village-plot-s3'),
  P('village-square', 'ironvale', 'Village Square', 'cobble', L([0, -226], [0, -229]), 'd-village-hall', 'd-village-market', 'd-village-monument'),
  P('village-west', 'ironvale', 'West Row', 'cobble', L([0, -226], [-3.4, -225.2], [-8.5, -225], [-12.6, -226.2], [-11.4, -229.6]), 'd-village-refuge-1', 'd-village-refuge-5',
    L([-12.4, -218.6], [-13.3, -221.4], [-15.6, -221.7], [-17.6, -220.7]), L([-12.8, -225.8], [-13.4, -223.6], [-13.3, -221.6])),
  P('village-east', 'ironvale', 'East Row', 'cobble', L([0, -226], [3.4, -225.2], [8.5, -225], [12.4, -226.2], [10.8, -229.4]), 'd-village-refuge-2'),
  P('village-south', 'ironvale', 'Southern Row', 'cobble', 'd-village-refuge-3', 'd-village-refuge-4', 'd-village-plot-l1', 'd-village-plot-l2',
    L([-10.4, -239.8], [-12.4, -239.5]), L([10.4, -239.8], [12.4, -239.5])),
  P('village-lanes', 'ironvale', 'Orchard Lanes', 'rustic', 'd-village-plot-s4', 'd-village-plot-l3', 'd-village-north-road', L([2.4, -245.5], [4.4, -245.2], [6.4, -245.2], [8.6, -245.2])),
  P('village-farms', 'ironvale', 'Farm Tracks', 'rustic', 'd-village-farm-1', 'd-village-farm-2', 'd-village-farm-3',
    L([-15.6, -239.6], [-17.6, -239.1], [-19.6, -239.4]), L([18.2, -240.2], [21, -239.6], [24.6, -239.9])),
  M('willow-trail', 'willowbrook', 'Valley Road', 'd-post-willowbrook'),
  P('willow-yard', 'willowbrook', 'Sawyard Lane', 'cobble', 'd-willow-depot', 'd-willow-plot-s1', 'd-willow-sawmill'),
  P('willow-west', 'willowbrook', 'West Lane', 'rustic', 'd-willow-plot-s2', 'd-willow-farm-1'),
  P('willow-woods', 'willowbrook', 'Woodland Track', 'timber', 'd-willow-woodland', 'd-willow-plot-s5'),
  P('willow-mill', 'willowbrook', 'Mill Lane', 'cobble', 'd-willow-refuge-1', 'd-willow-plot-s4', 'd-willow-plot-s3'),
  P('willow-thicket', 'willowbrook', 'Thicket Path', 'rustic', 'd-willow-berries', 'd-willow-farm-2', 'd-willow-wheel'),
  P('willow-riverside', 'willowbrook', 'Riverside Row', 'cobble', 'd-willow-refuge-3', 'd-willow-refuge-2', 'd-willow-plot-s6'),
  P('willow-quarry', 'willowbrook', 'Quarry Track', 'rustic', 'd-willow-quarry', 'd-willow-plot-s8'),
  P('willow-ferry', 'willowbrook', 'Ferry Road', 'rustic', 'd-willow-ferry-road', 'd-willow-plot-s7'),

  M('grove-trail', 'oakgrove', 'Ferry Road South', 'd-post-oakgrove'),
  P('grove-yard', 'oakgrove', 'Depot Lane', 'cobble', 'd-grove-depot', 'd-grove-plot-s1', 'd-grove-plot-s2'),
  P('grove-workshop', 'oakgrove', "Sawyers' Walk", 'timber', 'd-grove-workshop', 'd-grove-plot-s3', 'd-grove-plot-s4'),
  P('grove-east', 'oakgrove', 'Eastern Track', 'rustic', 'd-grove-woodland', 'd-grove-refuge-1', 'd-grove-plot-s7', 'd-grove-quarry', 'd-grove-stump'),
  P('grove-west', 'oakgrove', 'Acorn Lane', 'rustic', 'd-grove-plot-s5', 'd-grove-farm-1'),
  P('grove-south', 'oakgrove', 'Oak Row', 'cobble', 'd-grove-refuge-2', 'd-grove-oaks-south', 'd-grove-refuge-3', 'd-grove-plot-s8'),
  P('grove-hollow-road', 'oakgrove', 'Hollow Road', 'rustic', 'd-grove-oaks-west', 'd-grove-plot-s6', 'd-exit-limestoneHollow'),

  M('hollow-trail', 'limestoneHollow', 'Hollow Road', 'd-post-limestoneHollow', 'd-hollow-woodland'),
  P('hollow-yard', 'limestoneHollow', 'Depot Yard', 'cobble', 'd-hollow-depot', 'd-hollow-plot-s1', 'd-hollow-workshop', 'd-hollow-plot-s4', 'd-hollow-passage'),
  P('hollow-upper', 'limestoneHollow', 'Upper Lane', 'rustic', 'd-hollow-plot-s2', 'd-hollow-plot-s3', 'd-hollow-lime-north'),
  P('hollow-quarry', 'limestoneHollow', 'Quarry Track', 'rustic', 'd-hollow-quarry', 'd-hollow-plot-s5'),
  P('hollow-south', 'limestoneHollow', 'Chalk Row', 'cobble', 'd-hollow-plot-s8', 'd-hollow-plot-s6', 'd-hollow-refuge-1', 'd-hollow-plot-s7', 'd-hollow-refuge-2', 'd-hollow-plot-s9'),
  P('hollow-lower', 'limestoneHollow', 'Lower Quarry Lane', 'rustic', 'd-hollow-lime-south', 'd-hollow-plot-s10'),
  P('hollow-kiln', 'limestoneHollow', 'Kiln Lane', 'rustic', 'd-hollow-kiln', 'd-hollow-farm-1', 'd-hollow-old-road'),

  M('copper-trail', 'copperCreek', 'Creek Road', 'd-post-copperCreek', 'd-copper-plot-s1', 'd-copper-woodland'),
  P('copper-yard', 'copperCreek', 'Smelter Yard', 'cobble', 'd-copper-depot', 'd-copper-smelter', 'd-copper-plot-s2', 'd-copper-plot-s4'),
  P('copper-upper', 'copperCreek', 'Upper Workings Track', 'rustic', 'd-copper-plot-s3', 'd-copper-quarry', 'd-copper-mine-north'),
  P('copper-bridge-lane', 'copperCreek', 'Bridge Lane', 'timber', 'd-copper-bridge'),
  P('copper-row', 'copperCreek', "Miners' Row", 'cobble', 'd-copper-refuge-1', 'd-copper-plot-s5', 'd-copper-refuge-2', 'd-copper-plot-s6'),
  P('copper-east', 'copperCreek', 'Cart Track', 'rustic', 'd-copper-plot-s8', 'd-copper-cart'),
  P('copper-west', 'copperCreek', 'Western Lane', 'rustic', 'd-copper-refuge-3', 'd-copper-mine-south', 'd-copper-plot-s7', 'd-copper-farm-1', 'd-copper-old-road'),

  M('harvest-trail', 'harvestCrossing', 'Copper Road', 'd-post-harvestCrossing', 'd-harvest-depot', 'd-harvest-blacksmith'),
  P('harvest-bridge-street', 'harvestCrossing', 'Bridge Street', 'cobble', 'd-harvest-plot-s1', 'd-harvest-bridge', 'd-harvest-plot-s3'),
  P('harvest-west', 'harvestCrossing', 'Woodside Lane', 'rustic', 'd-harvest-plot-s2', 'd-harvest-refuge-1', 'd-harvest-woodland', 'd-harvest-plot-s5', 'd-harvest-plot-s12'),
  P('harvest-quarry', 'harvestCrossing', 'Quarry Track', 'rustic', 'd-harvest-quarry', 'd-harvest-plot-s4'),
  P('harvest-square', 'harvestCrossing', 'Market Street', 'cobble', 'd-harvest-hall', 'd-harvest-market', 'd-harvest-cross'),
  P('harvest-fields', 'harvestCrossing', 'Field Row', 'rustic', 'd-harvest-refuge-2', 'd-harvest-plot-s6', 'd-harvest-farm-1', 'd-harvest-farm-2'),
  P('harvest-south', 'harvestCrossing', 'Market Road South', 'rustic', 'd-harvest-refuge-4', 'd-harvest-old-road'),
  P('harvest-east', 'harvestCrossing', 'Bankside Row', 'cobble', 'd-harvest-refuge-3', 'd-harvest-plot-s8', 'd-harvest-plot-s10', 'd-harvest-refuge-5'),
  P('harvest-orchard', 'harvestCrossing', 'Orchard Lanes', 'rustic', 'd-harvest-plot-s7', 'd-harvest-plot-s9', 'd-harvest-plot-s11', 'd-harvest-farm-3'),
];

export const PATH_PROJECT: Record<string, PathProjectDef> = Object.fromEntries(PATH_PROJECTS.map((p) => [p.id, p]));

/**
 * Where each pre-1J-B paving project now lives. Every old id was kept for the stretch of the network it covered,
 * so finished paving stays finished and deliveries carry over to the same project.
 */
export const LEGACY_PATH_IDS: Record<string, string> = Object.fromEntries(
  [
    'home-cottages', 'home-square', 'home-workshops', 'home-woodcutters', 'north-lane', 'north-farms', 'north-square',
    'oak-workshops', 'oak-plots', 'oak-brookside', 'stone-yard', 'stone-ridge', 'stone-quarry-yard',
    'village-square', 'village-gate', 'village-south',
  ].map((id) => [`path-${id}`, `path-${id}`]),
);

export const pathSegs = (p: PathProjectDef): Seg[] => p.parts.flatMap((x) => x.segs);
export const pathHalfWidth = (p: PathProjectDef) => (p.main ? MAIN_HALF_WIDTH : PATH_HALF_WIDTH);
/** Discoveries that must be uncovered before the old roadbed can be found. */
export const pathRequires = (p: PathProjectDef) => p.parts.flatMap((x) => (x.requires ? [x.requires] : []));

export const pathLength = (p: PathProjectDef) => pathSegs(p).reduce((a, [ax, az, bx, bz]) => a + Math.hypot(bx - ax, bz - az), 0);

const RATE: Record<PathStyle, { wood: number; stone: number }> = {
  cobble: { wood: 0.4, stone: 1.6 },
  rustic: { wood: 0.2, stone: 1.3 },
  timber: { wood: 1.5, stone: 0.2 },
};

/** Modest wood/stone scaled by paved area, rounded to fives. */
export function pathCost(p: PathProjectDef): Cost {
  const len = pathLength(p) * (pathHalfWidth(p) / PATH_HALF_WIDTH);
  const round = (v: number) => Math.max(5, Math.round(v / 5) * 5);
  return { wood: round(len * RATE[p.style].wood), stone: round(len * RATE[p.style].stone) };
}

export const PATH_XP = 3;

/** Permanent growth lying on a path; it is found once all of it is cleared. */
export const PATH_NODES: Record<string, string[]> = Object.fromEntries(
  PATH_PROJECTS.map((p) => {
    const segs = pathSegs(p);
    const hw = pathHalfWidth(p);
    return [p.id, NODES.filter((n) => n.territory === p.territory && !NODE_TYPES[n.type].renewable && segs.some((s) => segDist(n.x, n.z, s) < NODE_TYPES[n.type].radius + hw)).map((n) => n.id)];
  }),
);

// ---------- Work-site markers ----------

export interface Spot { x: number; z: number; r: number }

/** Every place the player can interact with besides resources, with its interaction reach. */
export function interactionSpots(territory: TerritoryId): Spot[] {
  const I = BALANCE.interaction;
  const out: Spot[] = [];
  for (const s of SITES) if (s.territory === territory) out.push({ x: s.x, z: s.z, r: I.site });
  for (const r of RUINS) if (r.territory === territory) out.push({ x: r.x, z: r.z, r: r.kind === 'farmland' ? I.farm : Math.max(r.collider.hx, r.collider.hz) + I.ruinExtra });
  for (const a of AREAS) if (a.territory === territory) out.push({ x: a.sign.x, z: a.sign.z, r: 2 });
  for (const t of TERRITORIES) {
    if (t.id !== territory) continue;
    out.push({ x: t.travelPost.x, z: t.travelPost.z, r: I.post });
    if (t.gate) out.push({ x: t.gate.x, z: t.gate.z, r: I.radius + 0.6 });
  }
  for (const c of CONNECTIONS) if (c.corridor.territory === territory) for (const e of c.ends) out.push({ x: e.x, z: e.z, r: I.radius + 0.6 });
  if (territory === 'home') {
    out.push({ ...OLD_MAN_SPOT, r: BALANCE.story.talkRadius }, { ...MERCHANT_SPOT, r: BALANCE.story.talkRadius }, { x: OLD_COTTAGE.x + 1.2, z: OLD_COTTAGE.z + 1.6, r: 3.2 });
  }
  if (territory === LAST_TERRITORY) out.push({ x: FUTURE_PATH.x, z: FUTURE_PATH.z, r: I.radius + 0.6 });
  return out;
}

/** Solid footprints a marker must stay clear of: buildings, ruins, lots, posts and landmarks (farmland included). */
export function footprints(territory: TerritoryId) {
  const rects: { x: number; z: number; hx: number; hz: number }[] = [];
  const circles: Spot[] = [];
  for (const r of RUINS) if (r.territory === territory) rects.push({ x: r.x, z: r.z, hx: r.collider.hx, hz: r.collider.hz });
  for (const s of SITES) if (s.territory === territory) for (const l of siteLots(s)) rects.push({ ...lotCenter(s, l), hx: LOT.size / 2, hz: LOT.size / 2 });
  if (territory === OLD_COTTAGE.territory && 'hx' in OLD_COTTAGE.collider) rects.push({ x: OLD_COTTAGE.x, z: OLD_COTTAGE.z, ...OLD_COTTAGE.collider });
  for (const t of TERRITORIES) if (t.id === territory) circles.push({ x: t.travelPost.x, z: t.travelPost.z, r: 0.75 });
  for (const l of LANDMARKS) circles.push({ x: l.x, z: l.z, r: l.r });
  return { rects, circles };
}

export function footprintDistance(territory: TerritoryId, x: number, z: number) {
  const { rects, circles } = footprints(territory);
  let best = Infinity;
  for (const r of rects) best = Math.min(best, Math.hypot(Math.max(0, Math.abs(x - r.x) - r.hx), Math.max(0, Math.abs(z - r.z) - r.hz)));
  for (const c of circles) best = Math.min(best, Math.hypot(x - c.x, z - c.z) - c.r);
  return best;
}

/** True when standing anywhere within `reach` of the marker selects this paving project over everything else nearby. */
export function markerWins(territory: TerritoryId, m: { x: number; z: number }, reach = 1) {
  const spots = interactionSpots(territory);
  const R = BALANCE.interaction.radius;
  for (let a = 0; a < 8; a++) {
    const px = m.x + Math.cos((a / 8) * Math.PI * 2) * reach;
    const pz = m.z + Math.sin((a / 8) * Math.PI * 2) * reach;
    const mine = Math.hypot(px - m.x, pz - m.z) / R;
    if (spots.some((s) => Math.hypot(px - s.x, pz - s.z) / s.r <= mine)) return false;
  }
  return true;
}

const MARKER_FOOTPRINT_GAP = 1.2;
/** Markers keep away from territory edges, so they never sit in a gateway or against the border. */
const inHeartland = (territory: TerritoryId, x: number, z: number) =>
  REGIONS.some((g) => g.territory === territory && ((x - g.cx) / g.rx) ** 2 + ((z - g.cz) / g.rz) ** 2 <= 0.8);
const MARKER_SPACING = 5;

/** Distance to the nearest resource still standing once the project is found (its own overgrowth is gone by then). */
export function markerNodeGap(p: PathProjectDef, x: number, z: number) {
  const cleared = new Set([...PATH_NODES[p.id], ...pathRequires(p).flatMap((id) => DISCOVERY_NODES[id])]);
  let best = Infinity;
  for (const n of NODES) if (n.territory === p.territory && !cleared.has(n.id)) best = Math.min(best, Math.hypot(n.x - x, n.z - z) - NODE_TYPES[n.type].radius);
  return best;
}

/**
 * Each project's work site: a point on its own roadbed in open ground, clear of footprints, resources and other
 * markers, where the paving project is the obvious thing to interact with. Preference goes to the most open spot.
 */
function placeMarkers(): Record<string, { x: number; z: number }> {
  const out: Record<string, { x: number; z: number }> = {};
  const placed: { x: number; z: number }[] = [];
  for (const p of PATH_PROJECTS) {
    let best: { x: number; z: number; score: number } | null = null;
    for (const [ax, az, bx, bz] of pathSegs(p)) {
      const len = Math.hypot(bx - ax, bz - az);
      for (let t = 0; t <= len; t += 0.5) {
        const x = ax + ((bx - ax) * t) / Math.max(len, 1e-6);
        const z = az + ((bz - az) * t) / Math.max(len, 1e-6);
        const foot = footprintDistance(p.territory, x, z);
        const node = markerNodeGap(p, x, z);
        if (foot < MARKER_FOOTPRINT_GAP || node < 1 || placed.some((q) => Math.hypot(q.x - x, q.z - z) < MARKER_SPACING)) continue;
        if (!inHeartland(p.territory, x, z) || !markerWins(p.territory, { x, z })) continue;
        const spots = interactionSpots(p.territory);
        const clear = Math.min(...spots.map((s) => Math.hypot(s.x - x, s.z - z) - s.r * 0.5));
        const score = Math.min(clear, 4) + Math.min(foot, 3) * 0.5 + Math.min(node, 3) * 0.3;
        if (!best || score > best.score + 1e-9) best = { x, z, score };
      }
    }
    if (!best) throw new Error(`No open marker spot on ${p.id}`);
    out[p.id] = { x: Math.round(best.x * 10) / 10, z: Math.round(best.z * 10) / 10 };
    placed.push(out[p.id]);
  }
  return out;
}

export const PATH_MARKER = placeMarkers();

export const pathSite = (p: PathProjectDef) => PATH_MARKER[p.id];

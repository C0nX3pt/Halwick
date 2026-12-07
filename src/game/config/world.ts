import { FUTURE_PATH, TERRITORIES, type TerritoryId } from './territories';

export type { TerritoryId, EllipseRegion, RectRegion } from './territories';
export { REGIONS, CORRIDORS } from './territories';

export interface NodePlacement {
  id: string;
  type: string;
  x: number;
  z: number;
  territory: TerritoryId;
  rot: number;
  scale: number;
  /** Renewable gathering area this node belongs to, and its slot (slots beyond the area level stay dormant). */
  area?: string;
  slot?: number;
}

export interface SitePlacement {
  id: string;
  territory: TerritoryId;
  x: number;
  z: number;
  /** Lots that start covered by permanent trees or rocks. */
  overgrown?: [boolean, boolean];
  /** Small plots hold a single lot, centred on the site. */
  single?: boolean;
}

export type StaticKind = 'oldCottage';

export interface StaticStructure {
  id: string;
  kind: StaticKind;
  territory: TerritoryId;
  x: number;
  z: number;
  rot: number;
  /** Circle obstacle radius, or rect half extents. */
  collider: { r: number } | { hx: number; hz: number };
}

export const LOT = { size: 4, offset: 2.2 };
/** Half-size of the square a finished building blocks on its lot; the gap between paired lots stays walkable. */
export const LOT_COLLIDER = 1.6;

export const RIVER = { z: -29, halfWidth: 2.6 };
/** Mossbrook: a narrow stream between Oakwood and Stonehill, crossed by the timber bridge. */
export const STREAM = { z: -142, halfWidth: 1.5 };
/** Oakwood's forest river: it runs the full width of the valley and splits Oakwood in two. */
export const OAK_RIVER = { z: -116, halfWidth: 2 };
/** Copper Creek's creek: runs the full width of the valley and splits the old mining settlement into two banks. */
export const COPPER_RIVER = { z: -486, halfWidth: 2 };
/** Harvest Crossing's broad river: splits the village into its arrival bank and its market bank. */
export const HARVEST_RIVER = { z: -550, halfWidth: 2.4 };
/** Waterways the player can never wade through, even inside an unlocked territory. Listed last so map bands still split at the territory streams. */
export const INNER_RIVERS = [OAK_RIVER, COPPER_RIVER, HARVEST_RIVER];
/** The Willow Brook: a decorative river along Willowbrook's far edge, beyond the walkable fields. */
export const WILLOW_RIVER = { z: -322, halfWidth: 2.2 };
export const WATERWAYS = [RIVER, STREAM, ...INNER_RIVERS, WILLOW_RIVER];
/** Stonehill's rocky ridge: a full-width band of outcrops splitting the territory, crossed only by the old quarry path. */
export const STONE_RIDGE = { z: -177, halfWidth: 1.6 };
/** Limestone Hollow's pale ridge: splits the hollow into a near and a far section, crossed only by the old ridge passage. */
export const LIME_RIDGE = { z: -414, halfWidth: 1.6 };
/** Impassable bands inside unlocked territories, crossed only by restored internal connections. */
export const INNER_BARRIERS = [...INNER_RIVERS, STONE_RIDGE, LIME_RIDGE];
/** Rock ridges drawn across their territory, broken only where their internal connection crosses. */
export const RIDGES: { territory: TerritoryId; z: number; connection: string; minX: number; maxX: number; pale: boolean }[] = [
  { territory: 'stonehill', z: STONE_RIDGE.z, connection: 'conn-stone-path', minX: -47, maxX: 47, pale: false },
  { territory: 'limestoneHollow', z: LIME_RIDGE.z, connection: 'conn-hollow-passage', minX: -46, maxX: 22, pale: true },
];
/** Gentle rises placed clear of buildings, lots and areas, so nothing built ever sits on a slope. */
export const MOUNDS: { x: number; z: number; r: number; h: number }[] = [
  { x: -44.5, z: -2.5, r: 8, h: 0.55 }, { x: -16.5, z: 39.5, r: 6, h: 0.5 }, { x: 16.5, z: 39.5, r: 6, h: 0.5 },
  { x: -41.5, z: -42, r: 6, h: 0.6 }, { x: 40, z: -37, r: 6, h: 0.6 }, { x: 0.5, z: -53.5, r: 5.9, h: 0.7 },
  { x: -14, z: -90.5, r: 4.5, h: 0.6 }, { x: 42, z: -125, r: 5.5, h: 0.8 },
  { x: 44, z: -160, r: 5, h: 1.8 }, { x: 44, z: -175, r: 5, h: 2 }, { x: -44, z: -174, r: 5, h: 2 },
  { x: 22, z: -177, r: 4.5, h: 1.5 }, { x: -27, z: -177, r: 4.5, h: 1.5 }, { x: -20, z: -196, r: 4.5, h: 1.3 }, { x: 19, z: -196, r: 4.5, h: 1.3 },
  { x: -41, z: -228.5, r: 4, h: 0.6 }, { x: 42, z: -229, r: 4, h: 0.6 }, { x: 40, z: -246, r: 4.5, h: 0.7 },
];
export const TIMBER_BRIDGE = { x: 0, z: STREAM.z, length: 6.5, width: 3 };
/** Collapsed footbridge over Oakwood's river, hidden until found. */
export const OAK_BRIDGE = { x: 10, z: OAK_RIVER.z, length: 7, width: 3 };
/** The broken timber bridge over Copper Creek, hidden until found. */
export const COPPER_BRIDGE = { x: -6, z: COPPER_RIVER.z, length: 7, width: 3 };
/** The great arched stone bridge of Harvest Crossing, hidden until found. */
export const HARVEST_BRIDGE = { x: -10, z: HARVEST_RIVER.z, length: 9, width: 3.4 };
/** Bridges of internal crossings, by connection. */
export const INNER_BRIDGES: Record<string, typeof OAK_BRIDGE> = { 'conn-oak-bridge': OAK_BRIDGE, 'conn-copper-bridge': COPPER_BRIDGE, 'conn-harvest-bridge': HARVEST_BRIDGE };
/** Internal crossings built as arched stone bridges rather than timber footbridges. */
export const STONE_BRIDGES = new Set(['conn-harvest-bridge']);
export const POND = { x: 16.5, z: 25.5, r: 3 };
export const BRIDGE = { x: 0, z: -29, length: 9, width: 3.4 };

export type Seg = [number, number, number, number];

/** Waypoints of Home's main trail, south to north; the merchant follows them on arrival. */
export const HOME_TRAIL_POINTS: [number, number][] = [[0, 44.5], [1, 39.5], [-0.9, 36.4], [0.6, 30], [-0.4, 24.5], [0.9, 14], [-0.7, 3], [0.4, -6], [-0.6, -12.5]];

export function segDist(px: number, pz: number, [ax, az, bx, bz]: Seg) {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

/** A gently curving road through waypoints (Catmull-Rom), as short straight segments. */
export function road(...pts: [number, number][]): Seg[] {
  const out: Seg[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const steps = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 2.5));
    let prev = p1;
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const at = (j: 0 | 1) =>
        0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
      const next: [number, number] = [at(0), at(1)];
      out.push([prev[0], prev[1], next[0], next[1]]);
      prev = next;
    }
  }
  return out;
}

const HOME_TRAIL = road(...HOME_TRAIL_POINTS);
const NORTH_TRAIL = road([0, -34], [0.8, -40], [-0.8, -47], [0.6, -54], [-0.4, -60]);

/**
 * Always-visible roads. Overgrown stretches (to hidden ruins, plots and exits) belong to their discovery
 * in `discoveries.ts` and only appear once uncovered.
 */
export const MAIN_ROADS: Record<TerritoryId, Seg[]> = {
  // Home: a winding trail from the southern arrival past the Old Man's cottage into the overgrown heart of the settlement.
  home: [...HOME_TRAIL, ...road([-0.9, 36.4], [-3.2, 34.6])],
  // Northbrook: only the old meadow track from the bridge survives; every branch lies under the grass.
  northMeadow: NORTH_TRAIL,
  // Oakwood: only the east road from Northbrook to the Travel Post clearing is still visible.
  oakwood: road([30, -92], [27, -95], [20, -95.6], [12, -96.4], [6, -97.2], [2, -97.5]),
  // Stonehill: only the track from the timber bridge to the Travel Post rise is still visible.
  stonehill: road([0, -147], [0.8, -151], [-0.4, -155], [0.4, -158]),
  // Ironvale: only the track from the pass to the Travel Post survives; the village beyond lies under the growth.
  ironvale: road([0, -206], [0.8, -210], [-0.4, -214], [0.4, -217]),
  // Willowbrook: only the cart track from the pass to the Travel Post survives; the fields beyond are overgrown.
  willowbrook: road([0, -268], [0.8, -272], [-0.4, -275], [0.4, -278]),
  // Oakgrove: only the ferry road from the timber bridge to the Travel Post survives under the oaks.
  oakgrove: road([4, -330], [4.6, -333], [3.6, -336], [4.2, -339]),
  // Limestone Hollow: only the hollow road from Oakgrove down to the Travel Post is still visible.
  limestoneHollow: road([-32, -389], [-31.4, -392], [-32, -395.6], [-31.4, -399]),
  // Copper Creek: only the old road down from the hollow to the Travel Post survives above the creek.
  copperCreek: road([-22, -456], [-21.4, -459], [-20.4, -462], [-19.4, -464]),
  // Harvest Crossing: only the old copper road down to the Travel Post survives on the arrival bank.
  harvestCrossing: road([-12, -522], [-11.4, -524.6], [-10.2, -527.4], [-8.6, -529.6]),
};

export const PATHS: Seg[] = [...Object.values(MAIN_ROADS).flat(), [0, -255, 0, -268], [4, -315, 4, -330], [-22, -443, -22, -460], [-12, -507, -12, -524], [FUTURE_PATH.x, FUTURE_PATH.maxZ, FUTURE_PATH.x, FUTURE_PATH.minZ]];

/** The only building standing when a new adventure begins. */
export const OLD_COTTAGE: StaticStructure = { id: 'old-cottage', kind: 'oldCottage', territory: 'home', x: -6.2, z: 32.5, rot: 0.25, collider: { hx: 2.2, hz: 1.8 } };

export const STRUCTURES: StaticStructure[] = [OLD_COTTAGE];
export const OLD_MAN_SPOT = { x: -2.5, z: 35.5, rot: 2.2 };
/** Where the merchant keeps his stall once he has arrived. */
export const MERCHANT_SPOT = { x: 3.2, z: 16.4, rot: -1.4 };
export const BANNER_DISPLAY = { x: -3.4, z: 30.6, rot: 0.25 };

/** Open flexible plots of the founding settlement: three small (one lot) and two large (two lots). */
export const HOME_SITES: SitePlacement[] = [
  { id: 'home-plot-s1', territory: 'home', x: 8.5, z: -4.5, single: true },
  { id: 'home-plot-s2', territory: 'home', x: -13.5, z: -14, single: true },
  { id: 'home-plot-s3', territory: 'home', x: 13.5, z: -14, single: true },
  { id: 'home-plot-l1', territory: 'home', x: -27, z: -15.5 },
  { id: 'home-plot-l2', territory: 'home', x: 27, z: -15.5 },
];

/** Northbrook plots: two small (one lot) and one large (two lots). */
export const NORTH_SITES: SitePlacement[] = [
  { id: 'north-plot-s1', territory: 'northMeadow', x: -10, z: -52, single: true },
  { id: 'north-plot-s2', territory: 'northMeadow', x: 10, z: -60, single: true },
  { id: 'north-plot-l1', territory: 'northMeadow', x: -12, z: -64 },
];

/** The damaged village well of Northbrook's old farming community. */
export const NORTH_WELL = { x: -8, z: -71, rot: 0.4 };

/** Oakwood plots: one small plot south of the river, one small and one large beyond the footbridge. */
export const OAK_SITES: SitePlacement[] = [
  { id: 'oak-plot-s1', territory: 'oakwood', x: -17.5, z: -99.5, single: true },
  { id: 'oak-plot-s2', territory: 'oakwood', x: -7, z: -130.5, single: true },
  { id: 'oak-plot-l1', territory: 'oakwood', x: -21.5, z: -121.5 },
];

/** The moss-covered woodland shrine on Oakwood's far bank. */
export const OAK_SHRINE = { x: -31, z: -129, rot: 0.5 };

/** Stonehill plots: one small plot by the workshop, one small and one large beyond the ridge. */
export const STONE_SITES: SitePlacement[] = [
  { id: 'stone-plot-s1', territory: 'stonehill', x: 15, z: -170, single: true },
  { id: 'stone-plot-s2', territory: 'stonehill', x: 9, z: -190, single: true },
  { id: 'stone-plot-l1', territory: 'stonehill', x: -9, z: -189 },
];

/** The weathered quarrymen's memorial beyond Stonehill's ridge. */
export const STONE_MEMORIAL = { x: -34, z: -184, rot: -0.4 };

/** Ironvale village plots: four small and three large around the square and the cottage lanes. */
export const VILLAGE_SITES: SitePlacement[] = [
  { id: 'village-plot-s1', territory: 'ironvale', x: 11, z: -217, single: true },
  { id: 'village-plot-s2', territory: 'ironvale', x: -15, z: -218, single: true },
  { id: 'village-plot-s3', territory: 'ironvale', x: 21, z: -219, single: true },
  { id: 'village-plot-s4', territory: 'ironvale', x: -7, z: -248, single: true },
  { id: 'village-plot-l1', territory: 'ironvale', x: -20.5, z: -242 },
  { id: 'village-plot-l2', territory: 'ironvale', x: 21, z: -243 },
  { id: 'village-plot-l3', territory: 'ironvale', x: 8, z: -248 },
];

/** The toppled founders' monument at the edge of Ironvale's village square. */
export const VILLAGE_MONUMENT = { x: 3.5, z: -234.5, rot: 0.3 };

/** Willowbrook plots: eight small single lots scattered among the timber cottages and the fields. */
export const WILLOW_SITES: SitePlacement[] = [
  { id: 'willow-plot-s1', territory: 'willowbrook', x: 7, z: -280, single: true },
  { id: 'willow-plot-s2', territory: 'willowbrook', x: -15, z: -282, single: true },
  { id: 'willow-plot-s3', territory: 'willowbrook', x: 6, z: -297, single: true },
  { id: 'willow-plot-s4', territory: 'willowbrook', x: -5, z: -298, single: true },
  { id: 'willow-plot-s5', territory: 'willowbrook', x: 19, z: -279, single: true },
  { id: 'willow-plot-s6', territory: 'willowbrook', x: -3, z: -310, single: true },
  { id: 'willow-plot-s7', territory: 'willowbrook', x: 10, z: -310, single: true },
  { id: 'willow-plot-s8', territory: 'willowbrook', x: 21, z: -294, single: true },
];

/** The broken waterwheel of Willowbrook's first mill, half sunk in the western meadow. */
export const WILLOW_WHEEL = { x: -20, z: -311, rot: 0.6 };

/** Oakgrove plots: eight small single lots in clearings among the oaks. */
export const GROVE_SITES: SitePlacement[] = [
  { id: 'grove-plot-s1', territory: 'oakgrove', x: 2, z: -343, single: true },
  { id: 'grove-plot-s2', territory: 'oakgrove', x: -9, z: -335, single: true },
  { id: 'grove-plot-s3', territory: 'oakgrove', x: 6, z: -352, single: true },
  { id: 'grove-plot-s4', territory: 'oakgrove', x: -6, z: -352, single: true },
  { id: 'grove-plot-s5', territory: 'oakgrove', x: -24, z: -346, single: true },
  { id: 'grove-plot-s6', territory: 'oakgrove', x: -24, z: -367.5, single: true },
  { id: 'grove-plot-s7', territory: 'oakgrove', x: 18, z: -356, single: true },
  { id: 'grove-plot-s8', territory: 'oakgrove', x: -14, z: -367, single: true },
];

/** The stump of Oakgrove's elder oak, felled long ago, in the eastern glade. */
export const GROVE_STUMP = { x: 22, z: -366, rot: 0.4 };

/** Limestone Hollow plots: five small lots on the near side of the ridge and five beyond the passage. */
export const HOLLOW_SITES: SitePlacement[] = [
  { id: 'hollow-plot-s1', territory: 'limestoneHollow', x: -24, z: -392, single: true },
  { id: 'hollow-plot-s2', territory: 'limestoneHollow', x: -14, z: -394, single: true },
  { id: 'hollow-plot-s3', territory: 'limestoneHollow', x: 0, z: -395, single: true },
  { id: 'hollow-plot-s4', territory: 'limestoneHollow', x: -22, z: -407, single: true },
  { id: 'hollow-plot-s5', territory: 'limestoneHollow', x: 16, z: -409, single: true },
  { id: 'hollow-plot-s6', territory: 'limestoneHollow', x: -9, z: -421, single: true },
  { id: 'hollow-plot-s7', territory: 'limestoneHollow', x: -20, z: -431, single: true },
  { id: 'hollow-plot-s8', territory: 'limestoneHollow', x: -25, z: -421.5, single: true },
  { id: 'hollow-plot-s9', territory: 'limestoneHollow', x: -11.5, z: -435, single: true },
  { id: 'hollow-plot-s10', territory: 'limestoneHollow', x: -3, z: -437, single: true },
];

/** The old lime kiln beyond Limestone Hollow's ridge, cold for generations. */
export const HOLLOW_KILN = { x: -38, z: -428, rot: -0.5 };

/** Copper Creek plots: four small lots on the near bank and four beyond the creek. */
export const COPPER_SITES: SitePlacement[] = [
  { id: 'copper-plot-s1', territory: 'copperCreek', x: -26, z: -462, single: true },
  { id: 'copper-plot-s2', territory: 'copperCreek', x: -1, z: -473, single: true },
  { id: 'copper-plot-s3', territory: 'copperCreek', x: 12, z: -459, single: true },
  { id: 'copper-plot-s4', territory: 'copperCreek', x: -16, z: -476, single: true },
  { id: 'copper-plot-s5', territory: 'copperCreek', x: -12, z: -497, single: true },
  { id: 'copper-plot-s6', territory: 'copperCreek', x: -1, z: -502, single: true },
  { id: 'copper-plot-s7', territory: 'copperCreek', x: -44, z: -496, single: true },
  { id: 'copper-plot-s8', territory: 'copperCreek', x: 20, z: -495, single: true },
];

/** The old miners' ore cart, abandoned on its rails beyond the creek. */
export const COPPER_CART = { x: 14, z: -500, rot: 0.5 };

/** Harvest Crossing plots: six small lots on the arrival bank and six beyond the stone bridge. */
export const HARVEST_SITES: SitePlacement[] = [
  { id: 'harvest-plot-s1', territory: 'harvestCrossing', x: -14, z: -540, single: true },
  { id: 'harvest-plot-s2', territory: 'harvestCrossing', x: -28, z: -535, single: true },
  { id: 'harvest-plot-s3', territory: 'harvestCrossing', x: -4, z: -543, single: true },
  { id: 'harvest-plot-s4', territory: 'harvestCrossing', x: 12, z: -544, single: true },
  { id: 'harvest-plot-s5', territory: 'harvestCrossing', x: -34, z: -546, single: true },
  { id: 'harvest-plot-s6', territory: 'harvestCrossing', x: -27, z: -563, single: true },
  { id: 'harvest-plot-s7', territory: 'harvestCrossing', x: 4, z: -565, single: true },
  { id: 'harvest-plot-s8', territory: 'harvestCrossing', x: 14, z: -556, single: true },
  { id: 'harvest-plot-s9', territory: 'harvestCrossing', x: -1, z: -569, single: true },
  { id: 'harvest-plot-s10', territory: 'harvestCrossing', x: 16, z: -563, single: true },
  { id: 'harvest-plot-s11', territory: 'harvestCrossing', x: 30, z: -563, single: true },
  { id: 'harvest-plot-s12', territory: 'harvestCrossing', x: -44, z: -533, single: true },
];

/** The toppled market cross that gave Harvest Crossing its name, at the head of the old market road. */
export const HARVEST_CROSS = { x: -10, z: -566, rot: 0.2 };

export const SITES: SitePlacement[] = [
  ...HOME_SITES, ...NORTH_SITES, ...OAK_SITES, ...STONE_SITES, ...VILLAGE_SITES, ...WILLOW_SITES, ...GROVE_SITES, ...HOLLOW_SITES, ...COPPER_SITES, ...HARVEST_SITES,
];

export const siteLots = (site: SitePlacement): number[] => (site.single ? [0] : [0, 1]);

export function lotCenter(site: SitePlacement, lot: number) {
  if (site.single) return { x: site.x, z: site.z };
  return { x: site.x + (lot === 0 ? -LOT.offset : LOT.offset), z: site.z };
}

export const lotKey = (siteId: string, lot: number) => `${siteId}:${lot}`;

export function territoryCz(id: TerritoryId) {
  return TERRITORIES.find((t) => t.id === id)!.cz;
}

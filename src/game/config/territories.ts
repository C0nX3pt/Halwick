import type { Cost } from './buildings';
import type { ResourceId } from './resources';

export type TerritoryId = 'home' | 'northMeadow' | 'oakwood' | 'stonehill' | 'ironvale' | 'willowbrook' | 'oakgrove' | 'limestoneHollow' | 'copperCreek' | 'harvestCrossing';

export interface EllipseRegion {
  territory: TerritoryId;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
}

export interface RectRegion {
  territory: TerritoryId;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface GateDef {
  id: string;
  /** Interaction point, inside the previous territory. */
  x: number;
  z: number;
  /** Blocking barrier while locked. */
  barrierZ: number;
  corridor: Omit<RectRegion, 'territory'>;
  /** bridge = stone bridge, woodBridge = timber bridge over a stream, barricade = woodland road, pass = rocky pass. */
  style: GateStyle;
  /** Side of the previous territory the road leaves from. */
  exit: 'north' | 'east' | 'west' | 'south';
  /** Where a timber bridge spans a river inside the corridor (defaults to the Mossbrook crossing). */
  bridge?: { x: number; z: number };
}

export type GateStyle = 'bridge' | 'woodBridge' | 'barricade' | 'pass';

export type TerritoryCategory = 'ordinary' | 'village' | 'major';

/** How densely overgrowth and gathering grounds fill the territory (see worldgen). */
export interface GrowthTheme {
  /** Grid spacing of candidate spots; smaller is denser. */
  step: number;
  /** Clustering noise above this value becomes thicket or outcrop. */
  thicket: number;
  /** Chance of a lone tree or rock outside thickets. */
  sparse: number;
  /** Mineral-noise above this value turns a spot into rock rather than trees. */
  mineralCut: number;
  trees: [string, number][];
  minerals: [string, number][];
  /** Stone-tool node types used to bury hidden features, so every discovery is reachable with starting tools. */
  cover: string[];
}

export type DecorKind = 'pine' | 'oak' | 'rock' | 'tuft' | 'flower' | 'bush' | 'log' | 'branch' | 'fern' | 'mushroom' | 'pebbles' | 'slab' | 'fence' | 'wall' | 'reed' | 'stump';

/** Non-interactive scenery around and beyond the walkable ground. */
export interface SceneryTheme {
  cluster: [DecorKind, number][];
  rim: DecorKind;
  rimChance: number;
  /** Share of outer scenery that is rock, and of the trees that are oaks. */
  rockBias: number;
  oakShare: number;
  /** Fallen material lying near the edge of the clearings. */
  debris: 'log' | 'slab';
}

export interface CategoryDefaults {
  label: string;
  /** Civic building every territory of this category is built around; none for ordinary territories. */
  hall: 'none' | 'village' | 'grand';
  /** A Regional Market selling to the realm is expected. */
  regionalMarket: boolean;
  /** Fewest flexible construction lots the layout should offer. */
  minLots: number;
  /** Starting growth for new territories of this category; each territory still overrides what it needs. */
  growth: GrowthTheme;
}

/**
 * Lightweight defaults per layout category. Ordinary territories are resource-led (forest, farmland, mining);
 * village centres (5, 10, 15) gather the region around a Village Hall and Regional Market with more homes and less
 * gathering ground; major settlements (20) are planned around a Grand Town Hall (configuration only for now).
 */
export const TERRITORY_CATEGORIES: Record<TerritoryCategory, CategoryDefaults> = {
  ordinary: {
    label: 'Ordinary territory', hall: 'none', regionalMarket: false, minLots: 3,
    growth: { step: 1.6, thicket: 0.34, sparse: 0.24, mineralCut: 0.5, trees: [['pine', 4], ['largePine', 3]], minerals: [['rock', 1]], cover: ['pine', 'rock', 'largePine', 'rock'] },
  },
  village: {
    label: 'Village centre', hall: 'village', regionalMarket: true, minLots: 6,
    growth: { step: 1.6, thicket: 0.36, sparse: 0.22, mineralCut: 0.5, trees: [['pine', 3], ['largePine', 1]], minerals: [['rock', 1]], cover: ['pine', 'rock', 'pine', 'largePine', 'rock'] },
  },
  major: {
    label: 'Major settlement', hall: 'grand', regionalMarket: true, minLots: 10,
    growth: { step: 1.8, thicket: 0.4, sparse: 0.16, mineralCut: 0.5, trees: [['pine', 3], ['largePine', 1]], minerals: [['rock', 1]], cover: ['pine', 'rock', 'pine', 'rock'] },
  },
};

export interface TerritoryDef {
  id: TerritoryId;
  index: number;
  name: string;
  tagline: string;
  /** Centre of the main clearing; territories chain northwards along -z. */
  cz: number;
  regions: Omit<EllipseRegion, 'territory'>[];
  /** Entrance gate from the previous territory (absent for the start). */
  gate?: GateDef;
  unlockCost: Cost;
  unlockXp: number;
  prepCost: Cost;
  travelPost: { x: number; z: number; cost: Cost };
  resources: ResourceId[];
  ground: { grass: string; grassAlt: string; hill: string };
  category: TerritoryCategory;
  /** Short unique prefix for generated resource ids; never change it once released (saves key nodes by id). */
  nodePrefix: string;
  growth: GrowthTheme;
  scenery: SceneryTheme;
  /** Extra hand-placed safe ground for "I'm Stuck" besides the Travel Post and entrance (the start territory needs one). */
  safeSpots?: { x: number; z: number }[];
}

const lobes = (cz: number) => [
  { cx: 0, cz, rx: 22, rz: 24 },
  { cx: -30, cz, rx: 16, rz: 20 },
  { cx: 30, cz, rx: 16, rz: 20 },
];

/** Road between two territories; side exits run between the side lobes (rz 20), central ones between main lobes. */
const roadGate = (id: string, prevCz: number, cz: number, style: GateStyle, exit: GateDef['exit'] = 'north'): GateDef => {
  const x = exit === 'east' ? 30 : exit === 'west' ? -30 : 0;
  const top = cz + (x ? 20 : 24);
  const prevBottom = prevCz - (x ? 20 : prevCz === -54 ? 22 : 24);
  return {
    id,
    x,
    z: prevBottom + 2,
    barrierZ: prevBottom - 1,
    corridor: { minX: x - 2, maxX: x + 2, minZ: top - 2, maxZ: prevBottom + 2.5 },
    style,
    exit,
  };
};

export const TERRITORIES: TerritoryDef[] = [
  {
    id: 'home', index: 1, name: 'Home Settlement', tagline: 'An overgrown settlement waiting to be reborn.', cz: 0,
    regions: [
      { cx: 0, cz: 0, rx: 22, rz: 26 },
      { cx: -32, cz: 2, rx: 16, rz: 22 },
      { cx: 32, cz: 2, rx: 16, rz: 22 },
      { cx: 0, cz: 32, rx: 22, rz: 13 },
    ],
    unlockCost: {}, unlockXp: 0,
    prepCost: { wood: 20, stone: 10 },
    travelPost: { x: -4, z: -8.5, cost: { wood: 25, stone: 15, gold: 25 } },
    resources: ['wood', 'stone', 'wheatSeeds', 'wheat'],
    ground: { grass: '#7fae55', grassAlt: '#93bd62', hill: '#6a8f4c' },
    category: 'ordinary', nodePrefix: 'h',
    growth: { step: 1.95, thicket: 0.44, sparse: 0.12, mineralCut: 0.5, trees: [['pine', 5], ['largePine', 3]], minerals: [['rock', 1]], cover: ['pine', 'largePine', 'rock', 'pine', 'rock'] },
    scenery: { cluster: [['flower', 0.4], ['bush', 0.2], ['tuft', 0.25], ['stump', 0.05], ['pebbles', 0.1]], rim: 'fence', rimChance: 0.35, rockBias: 0, oakShare: 0.24, debris: 'slab' },
    safeSpots: [{ x: 0, z: 41.5 }],
  },
  {
    id: 'northMeadow', index: 2, name: 'Northbrook Meadow', tagline: 'Open farmland past the river, long overgrown.', cz: -54,
    regions: [
      { cx: 0, cz: -54, rx: 20, rz: 22 },
      { cx: -30, cz: -54, rx: 16, rz: 20 },
      { cx: 30, cz: -54, rx: 16, rz: 20 },
    ],
    gate: {
      id: 'gate-north', x: 0, z: -23.2, barrierZ: -25.1,
      corridor: { minX: -1.7, maxX: 1.7, minZ: -34.5, maxZ: -24.5 }, style: 'bridge', exit: 'north',
    },
    unlockCost: { wood: 100, stone: 75, gold: 100 }, unlockXp: 150,
    prepCost: { wood: 35, stone: 20 },
    travelPost: { x: 6, z: -40.5, cost: { wood: 50, stone: 30, gold: 50 } },
    resources: ['wood', 'stone', 'wheatSeeds', 'wheat'],
    ground: { grass: '#a4c35f', grassAlt: '#bccb72', hill: '#81995a' },
    category: 'ordinary', nodePrefix: 'n',
    growth: { step: 2.0, thicket: 0.38, sparse: 0.14, mineralCut: 0.52, trees: [['pine', 4], ['largePine', 3]], minerals: [['rock', 1]], cover: ['pine', 'rock', 'largePine', 'rock'] },
    scenery: { cluster: [['flower', 0.35], ['reed', 0.3], ['tuft', 0.2], ['bush', 0.1], ['pebbles', 0.05]], rim: 'fence', rimChance: 0.3, rockBias: 0, oakShare: 0.24, debris: 'slab' },
  },
  {
    id: 'oakwood', index: 3, name: 'Oakwood Forest', tagline: 'Dense dark pinewoods split by a forest river.', cz: -112,
    regions: lobes(-112),
    gate: roadGate('gate-oakwood', -54, -112, 'barricade', 'east'),
    unlockCost: { wood: 200, stone: 150, gold: 250 }, unlockXp: 300,
    prepCost: { wood: 50, stone: 30 },
    travelPost: { x: 3.4, z: -95, cost: { wood: 75, stone: 50, gold: 100 } },
    resources: ['wood', 'stone'],
    ground: { grass: '#4f7f3c', grassAlt: '#5d8b43', hill: '#41603a' },
    category: 'ordinary', nodePrefix: 'o',
    growth: { step: 1.6, thicket: 0.3, sparse: 0.4, mineralCut: 0.58, trees: [['largePine', 5], ['pine', 4]], minerals: [['rock', 1]], cover: ['largePine', 'pine', 'rock', 'largePine', 'pine'] },
    scenery: { cluster: [['fern', 0.35], ['mushroom', 0.15], ['log', 0.12], ['branch', 0.15], ['bush', 0.13], ['stump', 0.1]], rim: 'wall', rimChance: 0.12, rockBias: 0, oakShare: 0.45, debris: 'log' },
  },
  {
    id: 'stonehill', index: 4, name: 'Stonehill Ridge', tagline: 'Weathered stone ridges split by an old quarry path.', cz: -172,
    regions: lobes(-172),
    gate: roadGate('gate-stonehill', -112, -172, 'woodBridge'),
    unlockCost: { wood: 300, stone: 250, gold: 500 }, unlockXp: 500,
    prepCost: { wood: 70, stone: 50 },
    travelPost: { x: 3.4, z: -155, cost: { wood: 100, stone: 75, gold: 150 } },
    resources: ['wood', 'stone'],
    ground: { grass: '#9aa468', grassAlt: '#afb07a', hill: '#8f8a7c' },
    category: 'ordinary', nodePrefix: 's',
    growth: { step: 1.6, thicket: 0.34, sparse: 0.24, mineralCut: 0.36, trees: [['pine', 3], ['largePine', 1]], minerals: [['rock', 1]], cover: ['rock', 'rock', 'pine', 'rock', 'largePine'] },
    scenery: { cluster: [['pebbles', 0.35], ['slab', 0.12], ['tuft', 0.25], ['flower', 0.13], ['branch', 0.15]], rim: 'wall', rimChance: 0.3, rockBias: 0.3, oakShare: 0.24, debris: 'slab' },
  },
  {
    id: 'ironvale', index: 5, name: 'Ironvale', tagline: 'An overgrown village of cottages and fields around an old square.', cz: -232,
    regions: lobes(-232),
    gate: roadGate('gate-ironvale', -172, -232, 'pass'),
    unlockCost: { wood: 450, stone: 400, gold: 800 }, unlockXp: 800,
    prepCost: { wood: 90, stone: 60 },
    travelPost: { x: 3.4, z: -215, cost: { wood: 150, stone: 100, gold: 250 } },
    resources: ['wood', 'stone', 'wheatSeeds', 'wheat'],
    ground: { grass: '#93b25a', grassAlt: '#a8bd68', hill: '#7c8f52' },
    category: 'village', nodePrefix: 'i',
    growth: TERRITORY_CATEGORIES.village.growth,
    scenery: { cluster: [['fern', 0.2], ['branch', 0.2], ['log', 0.12], ['mushroom', 0.13], ['pebbles', 0.2], ['stump', 0.15]], rim: 'wall', rimChance: 0.18, rockBias: 0.12, oakShare: 0.12, debris: 'log' },
  },
  {
    id: 'willowbrook', index: 6, name: 'Willowbrook', tagline: 'Riverside fields and an abandoned timber settlement around its old Sawmill.', cz: -292,
    // The clearing leans east of the valley road so the chain no longer runs in a straight line.
    regions: [
      { cx: 4, cz: -292, rx: 22, rz: 24 },
      { cx: -26, cz: -295, rx: 16, rz: 20 },
      { cx: 34, cz: -289, rx: 16, rz: 20 },
    ],
    gate: roadGate('gate-willowbrook', -232, -292, 'barricade'),
    // PROVISIONAL: Willowbrook costs pending the balancing phase.
    unlockCost: { wood: 550, stone: 480, gold: 1000 }, unlockXp: 1000,
    prepCost: { wood: 100, stone: 70 },
    travelPost: { x: 3.6, z: -275.5, cost: { wood: 170, stone: 115 } },
    resources: ['wood', 'stone', 'berries', 'wheatSeeds', 'wheat', 'planks'],
    ground: { grass: '#8fb85e', grassAlt: '#a2c46b', hill: '#6f9252' },
    category: 'ordinary', nodePrefix: 'w',
    growth: { ...TERRITORY_CATEGORIES.ordinary.growth, trees: [['pine', 5], ['largePine', 2]] },
    scenery: { cluster: [['reed', 0.25], ['flower', 0.25], ['tuft', 0.2], ['bush', 0.15], ['log', 0.08], ['stump', 0.07]], rim: 'fence', rimChance: 0.25, rockBias: 0.05, oakShare: 0.35, debris: 'log' },
  },
  {
    id: 'oakgrove', index: 7, name: 'Oakgrove', tagline: 'A dense old oak forest, its cottages and lanes lost among the trunks.', cz: -352,
    // Across the Willow Brook the clearing swings back west, and the road onward leaves from its far western glade.
    regions: [
      { cx: -4, cz: -352, rx: 22, rz: 24 },
      { cx: -32, cz: -354, rx: 16, rz: 20 },
      { cx: 26, cz: -350, rx: 16, rz: 20 },
    ],
    // The Old Ferry Road: Willowbrook's southern track, crossing the brook on a timber bridge.
    gate: {
      id: 'gate-oakgrove', x: 4, z: -314, barrierZ: -317,
      corridor: { minX: 2, maxX: 6, minZ: -331.5, maxZ: -313.5 }, style: 'woodBridge', exit: 'north', bridge: { x: 4, z: -322 },
    },
    // PROVISIONAL: the Old Ferry Road keeps the requirements it was announced with in Willowbrook.
    unlockCost: { wood: 600, stone: 520, gold: 1200, planks: 25 }, unlockXp: 1200,
    prepCost: { wood: 110, stone: 80 },
    travelPost: { x: 7.6, z: -338.4, cost: { wood: 190, stone: 130, planks: 10 } },
    resources: ['wood', 'stone', 'oakWood', 'wheatSeeds', 'wheat'],
    ground: { grass: '#5f8a42', grassAlt: '#6c954b', hill: '#4a6b39' },
    category: 'ordinary', nodePrefix: 'g',
    growth: { step: 1.6, thicket: 0.32, sparse: 0.3, mineralCut: 0.4, trees: [['oak', 6], ['pine', 2], ['largePine', 2]], minerals: [['rock', 1]], cover: ['oak', 'pine', 'oak', 'rock', 'oak', 'largePine'] },
    scenery: { cluster: [['fern', 0.3], ['mushroom', 0.15], ['log', 0.12], ['branch', 0.15], ['stump', 0.13], ['bush', 0.15]], rim: 'wall', rimChance: 0.12, rockBias: 0.05, oakShare: 0.75, debris: 'log' },
  },
  {
    id: 'limestoneHollow', index: 8, name: 'Limestone Hollow', tagline: 'A pale rocky hillside of limestone, split by an old ridge passage.', cz: -416,
    // The hollow lies south-west of Oakgrove's far glade; a limestone ridge splits it into a near and a far section.
    regions: [
      { cx: -22, cz: -416, rx: 22, rz: 28 },
      { cx: 6, cz: -404, rx: 16, rz: 16 },
      { cx: 4, cz: -432, rx: 14, rz: 12 },
    ],
    gate: {
      id: 'gate-limestoneHollow', x: -32, z: -372, barrierZ: -375,
      corridor: { minX: -34, maxX: -30, minZ: -393, maxZ: -371.5 }, style: 'barricade', exit: 'west',
    },
    // PROVISIONAL: Limestone Hollow costs pending the balancing phase.
    unlockCost: { wood: 700, stone: 600, gold: 1500, planks: 40, oakWood: 40 }, unlockXp: 1500,
    prepCost: { wood: 120, stone: 90 },
    travelPost: { x: -27, z: -397, cost: { wood: 210, stone: 150, planks: 15 } },
    resources: ['wood', 'stone', 'limestone', 'wheatSeeds', 'wheat'],
    ground: { grass: '#a3a774', grassAlt: '#b5b585', hill: '#9a9483' },
    category: 'ordinary', nodePrefix: 'l',
    growth: { step: 1.6, thicket: 0.34, sparse: 0.24, mineralCut: 0.4, trees: [['pine', 3], ['largePine', 1]], minerals: [['limestone', 3], ['rock', 1]], cover: ['limestone', 'rock', 'pine', 'limestone', 'largePine', 'rock'] },
    scenery: { cluster: [['pebbles', 0.35], ['slab', 0.15], ['tuft', 0.25], ['flower', 0.1], ['branch', 0.15]], rim: 'wall', rimChance: 0.3, rockBias: 0.35, oakShare: 0.2, debris: 'slab' },
  },
  {
    id: 'copperCreek', index: 9, name: 'Copper Creek', tagline: 'An abandoned mining settlement split in two by a copper-stained creek.', cz: -480,
    // Below the hollow the old road drops into a valley; the creek splits it into a near bank and a far bank.
    regions: [
      { cx: -12, cz: -480, rx: 26, rz: 28 },
      { cx: 18, cz: -468, rx: 14, rz: 15 },
      { cx: -34, cz: -500, rx: 14, rz: 12 },
      { cx: 12, cz: -499, rx: 12, rz: 9 },
    ],
    // Old Hollow Road South: once the road to lands not yet open, now the way down into Copper Creek.
    gate: {
      id: 'gate-copperCreek', x: -22, z: -442, barrierZ: -445,
      corridor: { minX: -24, maxX: -20, minZ: -457, maxZ: -441.5 }, style: 'barricade', exit: 'south',
    },
    // PROVISIONAL: the Old Hollow Road keeps the requirements it was announced with in Limestone Hollow.
    unlockCost: { wood: 800, stone: 700, gold: 1800, planks: 50, oakWood: 40, limestone: 40 }, unlockXp: 1800,
    prepCost: { wood: 130, stone: 100 },
    travelPost: { x: -16, z: -462, cost: { wood: 230, stone: 170, planks: 20 } },
    resources: ['wood', 'stone', 'copperOre', 'oakWood', 'limestone', 'wheatSeeds', 'wheat', 'copperIngot'],
    ground: { grass: '#8d9a5a', grassAlt: '#9ba664', hill: '#7f7254' },
    category: 'ordinary', nodePrefix: 'c',
    growth: {
      step: 1.6, thicket: 0.33, sparse: 0.26, mineralCut: 0.38,
      trees: [['pine', 4], ['largePine', 1], ['oak', 2]], minerals: [['copper', 6], ['rock', 6], ['limestone', 1]],
      cover: ['rock', 'pine', 'copper', 'largePine', 'copper', 'rock', 'pine'],
    },
    scenery: { cluster: [['pebbles', 0.3], ['tuft', 0.25], ['branch', 0.15], ['reed', 0.15], ['stump', 0.15]], rim: 'fence', rimChance: 0.2, rockBias: 0.25, oakShare: 0.25, debris: 'log' },
  },
  {
    id: 'harvestCrossing', index: 10, name: 'Harvest Crossing', tagline: 'A market village of fields and forges, split by a broad river and its old stone bridge.', cz: -548,
    // South of the creek the old road reaches a wide river valley; the village straddles the river on both banks.
    regions: [
      { cx: -10, cz: -548, rx: 24, rz: 26 },
      { cx: -40, cz: -550, rx: 16, rz: 20 },
      { cx: 20, cz: -552, rx: 16, rz: 20 },
    ],
    // Old Copper Road: once the road to lands not yet open, now the way south into Harvest Crossing.
    gate: {
      id: 'gate-harvestCrossing', x: -12, z: -506, barrierZ: -509,
      corridor: { minX: -14, maxX: -10, minZ: -524, maxZ: -505.5 }, style: 'barricade', exit: 'south',
    },
    // PROVISIONAL: the Old Copper Road keeps the requirements it was announced with in Copper Creek.
    unlockCost: { wood: 900, stone: 800, gold: 2200, planks: 60, oakWood: 45, limestone: 45, copperOre: 40 }, unlockXp: 2200,
    prepCost: { wood: 140, stone: 110 },
    travelPost: { x: -6, z: -530, cost: { wood: 250, stone: 190, planks: 25 } },
    // On the visible arrival road, which never carries overgrowth, well inside the arrival bank.
    safeSpots: [{ x: -11.2, z: -525.6 }],
    resources: ['wood', 'stone', 'oakWood', 'limestone', 'wheatSeeds', 'wheat'],
    ground: { grass: '#98b45c', grassAlt: '#a9bf69', hill: '#7d9152' },
    category: 'village', nodePrefix: 'x',
    growth: { ...TERRITORY_CATEGORIES.village.growth, trees: [['pine', 4], ['largePine', 1], ['oak', 1]], minerals: [['rock', 8], ['limestone', 1]] },
    scenery: { cluster: [['flower', 0.25], ['tuft', 0.25], ['reed', 0.15], ['branch', 0.15], ['stump', 0.1], ['pebbles', 0.1]], rim: 'fence', rimChance: 0.3, rockBias: 0.1, oakShare: 0.25, debris: 'log' },
  },
];

export const TERRITORY: Record<TerritoryId, TerritoryDef> = Object.fromEntries(
  TERRITORIES.map((t) => [t.id, t]),
) as Record<TerritoryId, TerritoryDef>;

export const TERRITORY_IDS = TERRITORIES.map((t) => t.id);

export const GATE_LABEL: Record<GateStyle, { noun: string; action: string }> = {
  bridge: { noun: 'Stone Bridge', action: 'Bridge' },
  woodBridge: { noun: 'Timber Bridge', action: 'Bridge' },
  barricade: { noun: 'Woodland Road', action: 'Road' },
  pass: { noun: 'Rocky Pass', action: 'Pass' },
};

const LAST = TERRITORIES[TERRITORIES.length - 1];
const LAST_BOTTOM = LAST.regions[0].cz - LAST.regions[0].rz;

/** The road beyond the last territory (not yet accessible), leaving the bottom of its main clearing. */
export const FUTURE_PATH = { x: LAST.regions[0].cx, z: LAST_BOTTOM + 2, barrierZ: LAST_BOTTOM - 1.5, minZ: LAST_BOTTOM - 16, maxZ: LAST_BOTTOM + 1 };
export const LAST_TERRITORY: TerritoryId = LAST.id;
/** PROVISIONAL: what the road onward will ask of the last territory once the next one exists. */
export const FUTURE_COST: Cost = { wood: 1000, stone: 950, gold: 2800, planks: 80, oakWood: 50, limestone: 55, copperOre: 50 };
/** Discovery that uncovers the road onward from the last territory. */
export const FUTURE_EXIT = 'd-harvest-old-road';

export const REGIONS: EllipseRegion[] = TERRITORIES.flatMap((t) => t.regions.map((r) => ({ ...r, territory: t.id })));

export const CORRIDORS: RectRegion[] = TERRITORIES.filter((t) => t.gate).map((t) => ({ ...t.gate!.corridor, territory: t.id }));

export function previousTerritory(id: TerritoryId): TerritoryDef | undefined {
  return TERRITORIES[TERRITORY[id].index - 2];
}

export function nextTerritory(id: TerritoryId): TerritoryDef | undefined {
  return TERRITORIES[TERRITORY[id].index];
}

/** Which territory a world position belongs to (nearest centre along the chain). */
export function territoryAt(z: number): TerritoryId {
  let best = TERRITORIES[0];
  for (const t of TERRITORIES) if (Math.abs(z - t.cz) < Math.abs(z - best.cz)) best = t;
  return best.id;
}

/**
 * Hand-placed safe ground for recovery, in preference order: the Travel Post forecourt, the territory's own
 * spots, the inner mouth of its entrance road, then the post site itself. None lies beyond a barrier.
 */
export function territorySafeSpots(id: TerritoryId, postRestored: boolean): { x: number; z: number }[] {
  const t = TERRITORY[id];
  const pts: { x: number; z: number }[] = [];
  if (postRestored) pts.push({ x: t.travelPost.x - 1.8, z: t.travelPost.z + 1.4 });
  pts.push(...(t.safeSpots ?? []));
  if (t.gate) {
    const dir = t.gate.exit === 'north' ? 1 : -1;
    pts.push({ x: t.gate.x, z: t.gate.z + dir * 3.6 }, { x: t.gate.x, z: t.gate.z + dir * 8 });
  }
  pts.push({ x: t.travelPost.x + 2.2, z: t.travelPost.z + 2.6 });
  return pts;
}

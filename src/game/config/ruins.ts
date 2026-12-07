import { BALANCE } from './balance';
import { GLOBAL, type BonusEffect } from './bonuses';
import { BLACKSMITH_RUIN, PLANKS_FROM_LEVEL, SAWMILL_RUIN, SMELTER_RUIN, plankCost, type Cost } from './buildings';
import { RECIPES, inputCapacity, itemSeconds, outputCapacity } from './manufacturing';
import { smithBenefits } from './smithing';
import type { TerritoryId } from './territories';

export type RuinKind = 'homestead' | 'market' | 'cottage' | 'depot' | 'farmland' | 'lumberWorkshop' | 'miningWorkshop' | 'hall' | 'tailor' | 'sawmill' | 'smelter' | 'blacksmith';

/** What a restored structure does besides its bonuses. */
export type RuinFunction = 'depot' | 'farm' | 'market';

/**
 * permanent: fixed, unique locations. predesignated: reserved for one building type now, but may be relocated
 * or demolished in a later phase. Open flexible plots are construction sites, not ruins.
 */
export type LocationCategory = 'permanent' | 'predesignated';

export interface RuinDef {
  id: string;
  territory: TerritoryId;
  kind: RuinKind;
  name: string;
  x: number;
  z: number;
  rot: number;
  collider: { hx: number; hz: number };
  /** Must be restored before the next territory can be unlocked. */
  required: boolean;
  category: LocationCategory;
  cost: Cost;
  function?: RuinFunction;
  /** Crops a farmland can grow; only wheat exists so far. */
  crops?: string[];
  /** Highest level reachable in this prototype; the architecture supports 20. */
  prototypeMaxLevel: number;
  maxLevel: number;
  upgradeGrowth: number;
  bonuses: (level: number) => BonusEffect[];
  /** Plain description of the benefit at a level. */
  describe: (level: number) => string;
}

const storage = (per: number) => (l: number): BonusEffect[] => [{ stat: 'storage', scope: GLOBAL, value: per * l }];
export const tailorCapacity = (level: number) => BALANCE.tailorIncrements.slice(0, level).reduce((a, b) => a + b, 0);
export const homeDepotCapacity = (level: number) => (level > 0 ? BALANCE.homeStorage.depot + BALANCE.homeStorage.depotPerLevel * (level - 1) : 0);
export const workshopRate = (level: number) => BALANCE.workshopSpeedPerLevel * level;
export const farmHarvest = (level: number) => BALANCE.farming.harvestWheat + BALANCE.farming.harvestPerLevel * (Math.max(1, level) - 1);
const pct = (v: number) => `${Math.round(v * 1000) / 10}%`;

const depot = (id: string, territory: TerritoryId, x: number, z: number, cost: Cost): RuinDef => ({
  id, territory, kind: 'depot', name: 'Regional Depot', x, z, rot: 0.3, collider: { hx: 1.6, hz: 1.2 },
  required: true, category: 'permanent', cost, function: 'depot', prototypeMaxLevel: 5, maxLevel: 20, upgradeGrowth: 1.6,
  bonuses: storage(100),
  describe: (l) => `Deposit here into shared storage. +${100 * l} storage capacity.`,
});

const refuge = (id: string, x: number, z: number, rot: number, territory: TerritoryId = 'home', cost: Cost = { wood: 40, stone: 25 }): RuinDef => ({
  id, territory, kind: 'cottage', name: 'Refugee Cottage', x, z, rot, collider: { hx: 2, hz: 1.7 },
  required: false, category: 'predesignated', cost,
  prototypeMaxLevel: 20, maxLevel: 20, upgradeGrowth: 1.4, bonuses: () => [],
  describe: (l) => `A shelter for families seeking a new home${l > 1 ? ` (level ${l})` : ''}. They will arrive in a future update.`,
});

const farm = (id: string, name: string, x: number, z: number, territory: TerritoryId = 'home', cost: Cost = { wood: 35, stone: 20 }, rot = 0): RuinDef => ({
  id, territory, kind: 'farmland', name, x, z, rot, collider: { hx: 3.1, hz: 2.6 },
  required: false, category: 'permanent', cost, function: 'farm', crops: ['wheat'],
  prototypeMaxLevel: 20, maxLevel: 20, upgradeGrowth: 1.4, bonuses: () => [],
  describe: (l) => `A wheat field: each harvest yields ${farmHarvest(l)} wheat.`,
});

/** The founding settlement. Every location starts buried; only the Old Man's cottage stands. */
const HOME_RUINS: RuinDef[] = [
  {
    id: 'home-cottage', territory: 'home', kind: 'homestead', name: 'Your Cottage', x: 6.2, z: 31, rot: -0.2,
    collider: { hx: 2, hz: 1.7 }, required: true, category: 'permanent', cost: { wood: 30, stone: 15 },
    function: 'depot', prototypeMaxLevel: 20, maxLevel: 20, upgradeGrowth: 1.45,
    bonuses: (l) => (l > 0 ? [{ stat: 'storage', scope: GLOBAL, value: BALANCE.homeStorage.cottage }] : []),
    describe: () => `A home of your own. Deposit here: +${BALANCE.homeStorage.cottage} shared storage.`,
  },
  {
    id: 'home-depot', territory: 'home', kind: 'depot', name: 'Storage Depot', x: -8.5, z: 19, rot: 0.2,
    collider: { hx: 1.8, hz: 1.4 }, required: true, category: 'permanent', cost: { wood: 60, stone: 40 },
    function: 'depot', prototypeMaxLevel: 20, maxLevel: 20, upgradeGrowth: 1.45,
    bonuses: (l) => [{ stat: 'storage', scope: GLOBAL, value: homeDepotCapacity(l) }],
    describe: (l) => `Deposit here into shared storage. +${homeDepotCapacity(l)} storage capacity.`,
  },
  {
    id: 'home-market', territory: 'home', kind: 'market', name: 'Marketplace', x: 8.5, z: 18.5, rot: -0.2,
    collider: { hx: 2, hz: 1.5 }, required: true, category: 'permanent', cost: { wood: 50, stone: 35 },
    function: 'market', prototypeMaxLevel: 20, maxLevel: 20, upgradeGrowth: 1.45, bonuses: () => [],
    describe: (l) => `The travelling merchant trades here${l > 1 ? ` (level ${l})` : ''}. Sell from your backpack, storage or both.`,
  },
  {
    id: 'home-lumber', territory: 'home', kind: 'lumberWorkshop', name: 'Lumber Workshop', x: -15.5, z: 7, rot: 0.3,
    collider: { hx: 2.1, hz: 1.7 }, required: true, category: 'permanent', cost: { wood: 70, stone: 45 },
    prototypeMaxLevel: 20, maxLevel: 20, upgradeGrowth: 1.45,
    bonuses: (l) => [{ stat: 'woodSpeed', scope: GLOBAL, value: workshopRate(l) }],
    describe: (l) => `+${pct(workshopRate(l))} woodcutting speed everywhere.`,
  },
  {
    id: 'home-stoneworks', territory: 'home', kind: 'miningWorkshop', name: 'Stone Workshop', x: 15.5, z: 7, rot: -0.3,
    collider: { hx: 2.1, hz: 1.7 }, required: true, category: 'permanent', cost: { wood: 45, stone: 70 },
    prototypeMaxLevel: 20, maxLevel: 20, upgradeGrowth: 1.45,
    bonuses: (l) => [{ stat: 'mineSpeed', scope: GLOBAL, value: workshopRate(l) }],
    describe: (l) => `+${pct(workshopRate(l))} mining speed everywhere.`,
  },
  refuge('home-refuge-1', -7, 7.5, 0.3),
  refuge('home-refuge-2', 7, 7.5, -0.3),
  refuge('home-refuge-3', -7.5, -4.5, 0.15),
  farm('home-farm-west', 'Western Farmland', -33, -5),
  farm('home-farm-east', 'Eastern Farmland', 33, -5),
];

/** Northbrook: a riverside depot, a western refugee hamlet and an eastern cluster of wheat fields. */
const NORTH_RUINS: RuinDef[] = [
  depot('ruin-north-depot', 'northMeadow', -6.5, -40, { wood: 70, stone: 50 }),
  refuge('north-refuge-1', -22, -46, 0.4, 'northMeadow', { wood: 50, stone: 30 }),
  refuge('north-refuge-2', -30, -50.5, 0.2, 'northMeadow', { wood: 50, stone: 30 }),
  refuge('north-refuge-3', -25, -57.5, 0.6, 'northMeadow', { wood: 50, stone: 30 }),
  farm('north-farm-1', 'Meadow Farmland', 22, -44, 'northMeadow', { wood: 40, stone: 25 }),
  farm('north-farm-2', 'Brookside Farmland', 31, -48.5, 'northMeadow', { wood: 40, stone: 25 }, 0.1),
  farm('north-farm-3', 'Hedgerow Farmland', 22, -54.5, 'northMeadow', { wood: 40, stone: 25 }),
];

export const regionalLumberRate = (level: number) => BALANCE.regionalLumberPerLevel * level;

/** Oakwood: depot, post and both workshops south of the river; the far bank holds the rest of the forest hamlet. */
const OAK_RUINS: RuinDef[] = [
  depot('ruin-oak-depot', 'oakwood', -6.5, -100.5, { wood: 90, stone: 70 }),
  {
    id: 'ruin-oak-tailor', territory: 'oakwood', kind: 'tailor', name: 'Backpack Workshop', x: 18, z: -100.5, rot: -0.2,
    collider: { hx: 1.9, hz: 1.6 }, required: true, category: 'permanent', cost: { wood: 80, stone: 50, gold: 40 },
    prototypeMaxLevel: 20, maxLevel: 20, upgradeGrowth: 1.35,
    bonuses: (l) => [{ stat: 'backpack', scope: GLOBAL, value: tailorCapacity(l) }],
    describe: (l) => `Stitches sturdier packs: +${tailorCapacity(l)} backpack capacity.`,
  },
  {
    id: 'ruin-oak-workshop', territory: 'oakwood', kind: 'lumberWorkshop', name: 'Forest Lumber Workshop', x: -9, z: -107.5, rot: 0.3,
    collider: { hx: 2.1, hz: 1.7 }, required: true, category: 'permanent', cost: { wood: 100, stone: 60, gold: 60 },
    prototypeMaxLevel: 20, maxLevel: 20, upgradeGrowth: 1.45,
    bonuses: (l) => [{ stat: 'woodSpeed', scope: { kind: 'territory', territory: 'oakwood' }, value: regionalLumberRate(l) }],
    describe: (l) => `+${pct(regionalLumberRate(l))} woodcutting speed in Oakwood Forest.`,
  },
  refuge('oak-refuge-1', 16, -107, -0.3, 'oakwood', { wood: 60, stone: 35 }),
  refuge('oak-refuge-2', -9, -124, 0.3, 'oakwood', { wood: 60, stone: 35 }),
  farm('oak-farm-1', 'Glade Farmland', 12, -128, 'oakwood', { wood: 50, stone: 30 }, -0.1),
];

export const regionalStoneRate = (level: number) => BALANCE.regionalStonePerLevel * level;

/** Stonehill: depot, post and stone workshop north of the ridge; the far side holds the quarry hamlet. */
const STONE_RUINS: RuinDef[] = [
  depot('ruin-stone-depot', 'stonehill', -6.5, -160, { wood: 100, stone: 90 }),
  {
    id: 'ruin-stone-workshop', territory: 'stonehill', kind: 'miningWorkshop', name: 'Ridge Stone Workshop', x: 7, z: -164, rot: -0.3,
    collider: { hx: 2.1, hz: 1.7 }, required: true, category: 'permanent', cost: { wood: 70, stone: 110, gold: 80 },
    prototypeMaxLevel: 20, maxLevel: 20, upgradeGrowth: 1.45,
    bonuses: (l) => [{ stat: 'mineSpeed', scope: { kind: 'territory', territory: 'stonehill' }, value: regionalStoneRate(l) }],
    describe: (l) => `+${pct(regionalStoneRate(l))} mining speed in Stonehill Ridge.`,
  },
  refuge('stone-refuge-1', -15, -168, 0.3, 'stonehill', { wood: 70, stone: 45 }),
  refuge('stone-refuge-2', 14, -184, -0.3, 'stonehill', { wood: 70, stone: 45 }),
  farm('stone-farm-1', 'Ridge Farmland', -23, -186, 'stonehill', { wood: 60, stone: 35 }, 0.1),
];

export const VILLAGE_HALL = 'village-hall';
export const REGIONAL_MARKET = 'village-market';

const VILLAGE_COTTAGE = { wood: 80, stone: 50 };
const VILLAGE_FARM = { wood: 70, stone: 40 };

/** Ironvale: an overgrown village around a central square, cottages behind it and wheat fields on the outskirts. */
const VILLAGE_RUINS: RuinDef[] = [
  depot('village-depot', 'ironvale', -6.5, -217, { wood: 120, stone: 100 }),
  {
    id: VILLAGE_HALL, territory: 'ironvale', kind: 'hall', name: 'Village Hall', x: -8.5, z: -229, rot: 0.25,
    collider: { hx: 2.6, hz: 2.2 }, required: true, category: 'permanent', cost: { wood: 320, stone: 260, gold: 250 },
    prototypeMaxLevel: 1, maxLevel: 1, upgradeGrowth: 1, bonuses: () => [],
    describe: () => 'The seat of local records: review the statistics of the five territories this hall oversees (Territories 1-5).',
  },
  {
    id: REGIONAL_MARKET, territory: 'ironvale', kind: 'market', name: 'Regional Market', x: 8.5, z: -229, rot: -0.25,
    collider: { hx: 2, hz: 1.5 }, required: false, category: 'permanent', cost: { wood: 150, stone: 120, gold: 100 },
    function: 'market', prototypeMaxLevel: 1, maxLevel: 1, upgradeGrowth: 1, bonuses: () => [],
    describe: () => 'Trade here at the same prices as the Home market, from your backpack, storage or both.',
  },
  refuge('village-refuge-1', -17, -230, 0.3, 'ironvale', VILLAGE_COTTAGE),
  refuge('village-refuge-2', 17, -230, -0.3, 'ironvale', VILLAGE_COTTAGE),
  refuge('village-refuge-3', -12, -243, 0.2, 'ironvale', VILLAGE_COTTAGE),
  refuge('village-refuge-4', 12, -243, -0.2, 'ironvale', VILLAGE_COTTAGE),
  refuge('village-refuge-5', -22, -224, 0.4, 'ironvale', VILLAGE_COTTAGE),
  farm('village-farm-1', 'Westfold Farmland', -33, -222, 'ironvale', VILLAGE_FARM),
  farm('village-farm-2', 'Millbrook Farmland', -33, -235, 'ironvale', VILLAGE_FARM, 0.05),
  farm('village-farm-3', 'Eastfold Farmland', 33, -236, 'ironvale', VILLAGE_FARM, -0.05),
];

// PROVISIONAL: Willowbrook restoration costs pending the balancing phase.
const WILLOW_COTTAGE = { wood: 90, stone: 55 };
const WILLOW_FARM = { wood: 80, stone: 45 };
const secs = (v: number) => `${Math.round(v * 10) / 10}s`;

/** Willowbrook: a riverside timber settlement around its old Sawmill, with wheat fields and berry thickets to the west. */
const WILLOW_RUINS: RuinDef[] = [
  depot('willow-depot', 'willowbrook', -6.5, -279, { wood: 140, stone: 110 }),
  {
    id: SAWMILL_RUIN, territory: 'willowbrook', kind: 'sawmill', name: 'Willowbrook Sawmill', x: 13, z: -289, rot: -0.15,
    collider: { hx: 2, hz: 1.8 }, required: true, category: 'permanent', cost: { wood: 160, stone: 110 },
    prototypeMaxLevel: 20, maxLevel: 20, upgradeGrowth: 1.25, bonuses: () => [],
    describe: (l) => {
      const r = RECIPES.planks;
      return `Saws ${r.inputs.wood} wood into ${r.outputQty} plank every ${secs(itemSeconds('planks', l))}. Holds ${inputCapacity('sawmill', l)} input and ${outputCapacity('sawmill', l)} goods. Oak planks unlock at level ${RECIPES.oakPlanks.minLevel} once oakwood is found.`;
    },
  },
  refuge('willow-refuge-1', -12, -292, 0.3, 'willowbrook', WILLOW_COTTAGE),
  refuge('willow-refuge-2', -14, -302, 0.2, 'willowbrook', WILLOW_COTTAGE),
  refuge('willow-refuge-3', 16, -302, -0.25, 'willowbrook', WILLOW_COTTAGE),
  farm('willow-farm-1', 'Brookside Wheatfield', -30, -283, 'willowbrook', WILLOW_FARM, 0.05),
  farm('willow-farm-2', 'Willow Bend Wheatfield', -28, -307, 'willowbrook', WILLOW_FARM, -0.05),
];

// PROVISIONAL: Oakgrove and Limestone Hollow restoration costs pending the balancing phase.
const GROVE_COTTAGE = { wood: 100, stone: 65, planks: 10 };
const GROVE_FARM = { wood: 90, stone: 55, planks: 5 };

/** Oakgrove: a woodcutters' hamlet lost in the oaks, with its depot and lumber workshop by the ferry road. */
const GROVE_RUINS: RuinDef[] = [
  depot('grove-depot', 'oakgrove', -3, -338, { wood: 150, stone: 120, planks: 10 }),
  {
    id: 'grove-workshop', territory: 'oakgrove', kind: 'lumberWorkshop', name: 'Grove Lumber Workshop', x: -12, z: -345, rot: 0.2,
    collider: { hx: 2.1, hz: 1.7 }, required: true, category: 'permanent', cost: { wood: 180, stone: 110, planks: 20 },
    prototypeMaxLevel: 20, maxLevel: 20, upgradeGrowth: 1.45,
    bonuses: (l) => [{ stat: 'woodSpeed', scope: { kind: 'territory', territory: 'oakgrove' }, value: regionalLumberRate(l) }],
    describe: (l) => `+${pct(regionalLumberRate(l))} woodcutting speed in Oakgrove, oaks included.`,
  },
  refuge('grove-refuge-1', 14, -347, -0.3, 'oakgrove', GROVE_COTTAGE),
  refuge('grove-refuge-2', -18, -358, 0.3, 'oakgrove', GROVE_COTTAGE),
  refuge('grove-refuge-3', -6, -366, 0.15, 'oakgrove', GROVE_COTTAGE),
  farm('grove-farm-1', 'Acorn Glade Wheatfield', -34, -346, 'oakgrove', GROVE_FARM, 0.05),
];

const HOLLOW_COTTAGE = { wood: 110, stone: 75, planks: 10 };
const HOLLOW_FARM = { wood: 100, stone: 65, planks: 5 };

/** Limestone Hollow: depot and stone workshop on the near side of the ridge; cottages and a field beyond the passage. */
const HOLLOW_RUINS: RuinDef[] = [
  depot('hollow-depot', 'limestoneHollow', -20, -399, { wood: 160, stone: 130, planks: 15 }),
  {
    id: 'hollow-workshop', territory: 'limestoneHollow', kind: 'miningWorkshop', name: 'Hollow Stone Workshop', x: -9, z: -401, rot: -0.2,
    collider: { hx: 2.1, hz: 1.7 }, required: true, category: 'permanent', cost: { wood: 130, stone: 190, planks: 20, oakWood: 20 },
    prototypeMaxLevel: 20, maxLevel: 20, upgradeGrowth: 1.45,
    bonuses: (l) => [{ stat: 'mineSpeed', scope: { kind: 'territory', territory: 'limestoneHollow' }, value: regionalStoneRate(l) }],
    describe: (l) => `+${pct(regionalStoneRate(l))} mining speed in Limestone Hollow, limestone included.`,
  },
  refuge('hollow-refuge-1', -28, -424, 0.25, 'limestoneHollow', HOLLOW_COTTAGE),
  refuge('hollow-refuge-2', -6, -431, -0.2, 'limestoneHollow', HOLLOW_COTTAGE),
  farm('hollow-farm-1', 'Chalkfield Wheatfield', -30, -435.5, 'limestoneHollow', HOLLOW_FARM, 0.05),
];

// PROVISIONAL: Copper Creek restoration costs pending the balancing phase.
const COPPER_COTTAGE = { wood: 120, stone: 85, planks: 12 };
const COPPER_FARM = { wood: 110, stone: 70, planks: 6 };

/** Copper Creek: depot, Travel Post and the old Smelter on the near bank; cottages and a field beyond the creek. */
const COPPER_RUINS: RuinDef[] = [
  depot('copper-depot', 'copperCreek', -5, -464, { wood: 170, stone: 140, planks: 20 }),
  {
    id: SMELTER_RUIN, territory: 'copperCreek', kind: 'smelter', name: 'Copper Creek Smelter', x: 8, z: -470, rot: -0.15,
    collider: { hx: 2.1, hz: 1.8 }, required: true, category: 'permanent', cost: { wood: 190, stone: 220, planks: 25, oakWood: 20, limestone: 25 },
    prototypeMaxLevel: 20, maxLevel: 20, upgradeGrowth: 1.25, bonuses: () => [],
    describe: (l) => {
      const r = RECIPES.copperIngots;
      return `Smelts ${r.inputs.copperOre} copper ore into ${r.outputQty} copper ingot every ${secs(itemSeconds('copperIngots', l))}. Holds ${inputCapacity('smelter', l)} input and ${outputCapacity('smelter', l)} goods.`;
    },
  },
  refuge('copper-refuge-1', -18, -494, 0.2, 'copperCreek', COPPER_COTTAGE),
  refuge('copper-refuge-2', 4, -496, -0.2, 'copperCreek', COPPER_COTTAGE),
  refuge('copper-refuge-3', -32, -494, 0.3, 'copperCreek', COPPER_COTTAGE),
  farm('copper-farm-1', 'Creekside Wheatfield', -38, -505, 'copperCreek', COPPER_FARM, 0.05),
];

export const HARVEST_HALL = 'harvest-hall';
export const HARVEST_MARKET = 'harvest-market';

// PROVISIONAL: Harvest Crossing restoration costs pending the balancing phase.
const HARVEST_COTTAGE = { wood: 130, stone: 95, planks: 14 };
const HARVEST_FARM = { wood: 120, stone: 80, planks: 8 };

/** Harvest Crossing: depot, post and the old Blacksmith on the arrival bank; the hall, market and fields beyond the stone bridge. */
const HARVEST_RUINS: RuinDef[] = [
  depot('harvest-depot', 'harvestCrossing', -18, -531, { wood: 190, stone: 160, planks: 25 }),
  {
    id: BLACKSMITH_RUIN, territory: 'harvestCrossing', kind: 'blacksmith', name: 'Harvest Crossing Blacksmith', x: 4, z: -538, rot: -0.15,
    collider: { hx: 2.1, hz: 1.8 }, required: true, category: 'permanent', cost: { wood: 220, stone: 260, gold: 200, planks: 30, copperOre: 25 },
    prototypeMaxLevel: 20, maxLevel: 20, upgradeGrowth: 1.25, bonuses: () => [],
    describe: (l) => smithBenefits(l).map((b) => `${b.label}: ${b.value}.`).join(' '),
  },
  {
    id: HARVEST_HALL, territory: 'harvestCrossing', kind: 'hall', name: 'Village Hall', x: -18, z: -560, rot: 0.15,
    collider: { hx: 2.6, hz: 2.2 }, required: true, category: 'permanent', cost: { wood: 420, stone: 380, gold: 500, planks: 40, limestone: 30, oakWood: 20 },
    prototypeMaxLevel: 1, maxLevel: 1, upgradeGrowth: 1, bonuses: () => [],
    describe: () => 'The seat of local records: review the statistics of the five territories this hall oversees (Territories 6-10).',
  },
  {
    id: HARVEST_MARKET, territory: 'harvestCrossing', kind: 'market', name: 'Regional Market', x: -2, z: -560, rot: -0.15,
    collider: { hx: 2, hz: 1.5 }, required: false, category: 'permanent', cost: { wood: 180, stone: 150, gold: 150, planks: 15 },
    function: 'market', prototypeMaxLevel: 1, maxLevel: 1, upgradeGrowth: 1, bonuses: () => [],
    describe: () => 'Trade here at the same prices as the Home market, from your backpack, storage or both.',
  },
  refuge('harvest-refuge-1', -24, -542, 0.2, 'harvestCrossing', HARVEST_COTTAGE),
  refuge('harvest-refuge-2', -28, -556, 0.25, 'harvestCrossing', HARVEST_COTTAGE),
  refuge('harvest-refuge-3', 6, -557, -0.2, 'harvestCrossing', HARVEST_COTTAGE),
  refuge('harvest-refuge-4', -20, -568, 0.15, 'harvestCrossing', HARVEST_COTTAGE),
  refuge('harvest-refuge-5', 24, -560, -0.25, 'harvestCrossing', HARVEST_COTTAGE),
  farm('harvest-farm-1', 'Riverside Wheatfield', -44, -558, 'harvestCrossing', HARVEST_FARM, 0.05),
  farm('harvest-farm-2', 'Crossway Wheatfield', -38, -566, 'harvestCrossing', HARVEST_FARM, -0.05),
  farm('harvest-farm-3', 'Sheaf Hill Wheatfield', 22, -568, 'harvestCrossing', HARVEST_FARM, 0.05),
];

export const RUINS: RuinDef[] = [...HOME_RUINS, ...NORTH_RUINS, ...OAK_RUINS, ...STONE_RUINS, ...VILLAGE_RUINS, ...WILLOW_RUINS, ...GROVE_RUINS, ...HOLLOW_RUINS, ...COPPER_RUINS, ...HARVEST_RUINS];

/** Timber-framed structures ask for more planks once upgrades reach level 6. */
const TIMBER_KINDS = new Set<RuinKind>(['homestead', 'cottage', 'lumberWorkshop', 'sawmill']);

export const RUIN: Record<string, RuinDef> = Object.fromEntries(RUINS.map((r) => [r.id, r]));

export function ruinUpgradeCost(def: RuinDef, nextLevel: number): Cost {
  const out: Cost = {};
  for (const [k, v] of Object.entries(def.cost)) out[k as keyof Cost] = Math.round((v ?? 0) * def.upgradeGrowth ** (nextLevel - 1));
  if (nextLevel >= PLANKS_FROM_LEVEL) out.planks = (out.planks ?? 0) + plankCost(nextLevel, TIMBER_KINDS.has(def.kind));
  return out;
}

export function requiredRuins(territory: TerritoryId) {
  return RUINS.filter((r) => r.territory === territory && r.required);
}

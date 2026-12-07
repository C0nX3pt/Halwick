import { inputCapacity, outputCapacity, speedMultiplier } from './manufacturing';
import type { ResourceId } from './resources';

import { smithBenefits } from './smithing';

export type BuildingId = 'cottage' | 'lumberWorkshop' | 'warehouse' | 'sawmill' | 'smelter' | 'blacksmith';
export type Cost = Partial<Record<ResourceId | 'gold', number>>;

/** Every ordinary building fills exactly one lot; any type can be built on any prepared lot, any number of times. */
export interface BuildingDef {
  id: BuildingId;
  name: string;
  description: string;
  baseCost: Cost;
  /** Multiplier applied to cost for each level beyond 1. */
  costGrowth: number;
  /** Absolute cap the system supports. */
  maxLevel: number;
  /** Levels playable in the current prototype. */
  prototypeMaxLevel: number;
  xpOnBuild: number;
  /** Timber-framed buildings ask for more planks from level 6. */
  timber: boolean;
  /** Growth of the gold asked from level 3 (default 1.8). */
  goldGrowth?: number;
  /** Only offered once this abandoned structure has been restored. */
  unlockedBy?: string;
  benefits: (level: number) => { label: string; value: string }[];
}

/** The original Willowbrook Sawmill; restoring it unlocks Sawmills on any prepared lot. */
export const SAWMILL_RUIN = 'willow-sawmill';
/** The original Copper Creek Smelter; restoring it unlocks Smelters on any prepared lot. */
export const SMELTER_RUIN = 'copper-smelter';
/** The original Harvest Crossing Blacksmith; restoring it unlocks Blacksmiths on any prepared lot. */
export const BLACKSMITH_RUIN = 'harvest-blacksmith';

export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  cottage: {
    id: 'cottage',
    name: 'Cottage',
    description: 'A cosy timber home. Future villagers will live here.',
    baseCost: { wood: 25, stone: 10 },
    costGrowth: 1.6,
    maxLevel: 20,
    prototypeMaxLevel: 5,
    xpOnBuild: 30,
    timber: true,
    benefits: (l) => [{ label: 'Population capacity', value: `${cottagePopulation(l)}` }],
  },
  lumberWorkshop: {
    id: 'lumberWorkshop',
    name: 'Lumber Workshop',
    description: 'Sharpens tools and will one day turn logs into planks.',
    baseCost: { wood: 40, stone: 20 },
    costGrowth: 1.65,
    maxLevel: 20,
    prototypeMaxLevel: 5,
    xpOnBuild: 45,
    timber: true,
    benefits: (l) => [
      { label: 'Woodcutting speed', value: `+${Math.round(workshopSpeedBonus(l) * 100)}%` },
      { label: 'Plank production', value: 'Coming soon' },
    ],
  },
  warehouse: {
    id: 'warehouse',
    name: 'Warehouse',
    description: 'A sturdy barn that expands your shared storage.',
    baseCost: { wood: 75, stone: 40 },
    costGrowth: 1.7,
    maxLevel: 20,
    prototypeMaxLevel: 5,
    xpOnBuild: 80,
    timber: false,
    benefits: (l) => [{ label: 'Shared storage', value: `+${warehouseCapacity(l)}` }],
  },
  sawmill: {
    id: 'sawmill',
    name: 'Sawmill',
    description: 'Saws wood into planks, one plank at a time, even while you are away.',
    // PROVISIONAL: additional Sawmill costs pending the balancing phase.
    baseCost: { wood: 90, stone: 60 },
    costGrowth: 1.25,
    maxLevel: 20,
    prototypeMaxLevel: 20,
    xpOnBuild: 60,
    timber: true,
    goldGrowth: 1.25,
    unlockedBy: SAWMILL_RUIN,
    benefits: (l) => [
      { label: 'Input capacity', value: `${inputCapacity('sawmill', l)}` },
      { label: 'Output capacity', value: `${outputCapacity('sawmill', l)}` },
      { label: 'Production speed', value: `${Math.round(speedMultiplier(l) * 100)}%` },
    ],
  },
  smelter: {
    id: 'smelter',
    name: 'Smelter',
    description: 'Smelts copper ore into copper ingots, one ingot at a time, even while you are away.',
    // PROVISIONAL: additional Smelter costs pending the balancing phase.
    baseCost: { wood: 80, stone: 110, planks: 10 },
    costGrowth: 1.25,
    maxLevel: 20,
    prototypeMaxLevel: 20,
    xpOnBuild: 70,
    timber: false,
    goldGrowth: 1.25,
    unlockedBy: SMELTER_RUIN,
    benefits: (l) => [
      { label: 'Input capacity', value: `${inputCapacity('smelter', l)}` },
      { label: 'Output capacity', value: `${outputCapacity('smelter', l)}` },
      { label: 'Production speed', value: `${Math.round(speedMultiplier(l, 1, 'smelter') * 100)}%` },
    ],
  },
  blacksmith: {
    id: 'blacksmith',
    name: 'Blacksmith',
    description: 'An anvil and forge where tools are made to order. Higher levels unlock new recipes.',
    // PROVISIONAL: additional Blacksmith costs pending the balancing phase.
    baseCost: { wood: 110, stone: 140, planks: 12 },
    costGrowth: 1.25,
    maxLevel: 20,
    prototypeMaxLevel: 20,
    xpOnBuild: 70,
    timber: false,
    goldGrowth: 1.25,
    unlockedBy: BLACKSMITH_RUIN,
    benefits: smithBenefits,
  },
};

// PROVISIONAL: plank amounts pending the balancing phase.
export const PLANKS_FROM_LEVEL = 6;
/** Planks asked for reaching `level`: none below level 6, then a modest, rising amount (double for timber). */
export function plankCost(level: number, timber: boolean) {
  if (level < PLANKS_FROM_LEVEL) return 0;
  return Math.round((timber ? 8 : 4) * Math.pow(1.35, level - PLANKS_FROM_LEVEL));
}

export const BUILDING_IDS = Object.keys(BUILDINGS) as BuildingId[];

export function cottagePopulation(level: number) {
  return level * 2;
}
export function workshopSpeedBonus(level: number) {
  return level * 0.05;
}
export function warehouseCapacity(level: number) {
  return 250 * level;
}

/** Cost to reach `level` (level 1 = construction). */
export function buildingCost(id: BuildingId, level: number): Cost {
  const def = BUILDINGS[id];
  const mult = Math.pow(def.costGrowth, level - 1);
  const out: Cost = {};
  for (const [k, v] of Object.entries(def.baseCost)) {
    out[k as keyof Cost] = Math.round((v as number) * mult);
  }
  if (level >= 3) out.gold = Math.round(20 * Math.pow(def.goldGrowth ?? 1.8, level - 3));
  const planks = plankCost(level, def.timber);
  if (planks > 0) out.planks = (out.planks ?? 0) + planks;
  return out;
}

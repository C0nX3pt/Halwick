import type { Cost } from './buildings';
import type { TerritoryId } from './territories';

export interface AreaDef {
  id: string;
  territory: TerritoryId;
  name: string;
  /** Renewable node type that grows here. */
  nodeType: string;
  x: number;
  z: number;
  r: number;
  /** Upgrade signpost (interaction point). */
  sign: { x: number; z: number };
  baseCount: number;
  prototypeMaxLevel: number;
  maxLevel: number;
  upgradeCost: Cost;
  costGrowth: number;
  ground: 'woodland' | 'quarry' | 'berry';
}

const MAX_LEVEL = 20;

const area = (
  id: string, territory: TerritoryId, name: string, nodeType: string, x: number, z: number, r: number,
  sign: { x: number; z: number }, upgradeCost: Cost, ground: AreaDef['ground'], baseCount = 15, costGrowth = 1.7,
): AreaDef => ({
  id, territory, name, nodeType, x, z, r, sign, baseCount,
  prototypeMaxLevel: MAX_LEVEL, maxLevel: MAX_LEVEL, upgradeCost, costGrowth, ground,
});

export const AREAS: AreaDef[] = [
  area('home-woodland', 'home', 'Renewable Woodland', 'rPine', -33, 12.5, 5.6, { x: -25.8, z: 12 }, { wood: 30, stone: 15, gold: 10 }, 'woodland', 3, 1.3),
  area('home-quarry', 'home', 'Renewable Quarry', 'rRock', 33, 12.5, 5.6, { x: 25.8, z: 12 }, { wood: 15, stone: 30, gold: 10 }, 'quarry', 3, 1.3),
  area('north-woodland', 'northMeadow', 'Meadow Woodland', 'rPine', -34, -62, 5.5, { x: -26, z: -61.2 }, { wood: 45, stone: 25, gold: 40 }, 'woodland', 8),
  area('north-quarry', 'northMeadow', 'Meadow Quarry', 'rRock', 31, -63, 5.5, { x: 23.4, z: -62 }, { wood: 25, stone: 45, gold: 40 }, 'quarry', 8),
  area('oak-grove', 'oakwood', 'Forest Woodland', 'rPine', -35, -107, 5.5, { x: -27, z: -106 }, { wood: 60, stone: 30, gold: 60 }, 'woodland', 8),
  area('oak-deposit', 'oakwood', 'Forest Quarry', 'rRock', 36, -107, 5.5, { x: 28.5, z: -106 }, { wood: 30, stone: 60, gold: 60 }, 'quarry', 8),
  area('oak-glade', 'oakwood', 'Deepwood Grove', 'rPine', 28, -126, 5.5, { x: 20.5, z: -124 }, { wood: 70, stone: 35, gold: 70 }, 'woodland', 8),
  area('stone-grove', 'stonehill', 'Ridge Quarry', 'rRock', 33, -163, 5.5, { x: 25.5, z: -162 }, { wood: 35, stone: 70, gold: 70 }, 'quarry', 8),
  area('stone-woodland', 'stonehill', 'Ridge Pinewood', 'rPine', -32, -162, 5.5, { x: -24.5, z: -161.5 }, { wood: 70, stone: 35, gold: 70 }, 'woodland', 8),
  area('stone-deposit', 'stonehill', 'Deep Quarry', 'rRock', 33, -186, 5.5, { x: 25.5, z: -185 }, { wood: 40, stone: 80, gold: 80 }, 'quarry', 8),
  area('village-woodland', 'ironvale', 'Village Woodland', 'rPine', -30, -245.5, 4.2, { x: -27, z: -240 }, { wood: 90, stone: 45, gold: 90 }, 'woodland', 3),
  area('village-quarry', 'ironvale', 'Village Quarry', 'rRock', 33, -222, 4.2, { x: 26, z: -226 }, { wood: 45, stone: 90, gold: 90 }, 'quarry', 3),
  // PROVISIONAL: Willowbrook area upgrade costs pending the balancing phase.
  area('willow-woodland', 'willowbrook', 'Brookside Woodland', 'rPine', 35, -282, 5.5, { x: 27.5, z: -281.6 }, { wood: 100, stone: 50, gold: 100 }, 'woodland', 8),
  area('willow-quarry', 'willowbrook', 'Brookside Quarry', 'rRock', 35, -298, 5.5, { x: 27.5, z: -297.5 }, { wood: 50, stone: 100, gold: 100 }, 'quarry', 8),
  area('willow-berries', 'willowbrook', 'Berry Thicket', 'rBerry', -30, -295, 5, { x: -22.5, z: -295.6 }, { wood: 80, stone: 40, gold: 90 }, 'berry', 8),
  // PROVISIONAL: Oakgrove and Limestone Hollow area upgrade costs pending the balancing phase.
  area('grove-woodland', 'oakgrove', 'Grove Pinewood', 'rPine', 30, -342, 5.5, { x: 22.8, z: -341.6 }, { wood: 110, stone: 55, gold: 110 }, 'woodland', 8),
  area('grove-quarry', 'oakgrove', 'Grove Quarry', 'rRock', 31, -358, 5.5, { x: 23.8, z: -357.4 }, { wood: 55, stone: 110, gold: 110 }, 'quarry', 8),
  area('grove-oaks-west', 'oakgrove', 'Western Oak Stand', 'rOak', -38, -362, 5.5, { x: -30.6, z: -361.4 }, { wood: 130, stone: 60, gold: 130 }, 'woodland', 8),
  area('grove-oaks-south', 'oakgrove', 'Southern Oak Stand', 'rOak', 8.5, -363, 5.8, { x: 1.6, z: -361 }, { wood: 130, stone: 60, gold: 130 }, 'woodland', 8),
  area('hollow-woodland', 'limestoneHollow', 'Hollow Pinewood', 'rPine', -36, -405, 5, { x: -29, z: -404.4 }, { wood: 120, stone: 60, gold: 120 }, 'woodland', 8),
  area('hollow-quarry', 'limestoneHollow', 'Hollow Quarry', 'rRock', 14, -399, 5, { x: 7.4, z: -398.4 }, { wood: 60, stone: 120, gold: 120 }, 'quarry', 8),
  area('hollow-lime-north', 'limestoneHollow', 'Upper Limestone Quarry', 'rLimestone', 2, -406, 5.2, { x: -4.6, z: -406 }, { wood: 70, stone: 140, gold: 140 }, 'quarry', 8),
  area('hollow-lime-south', 'limestoneHollow', 'Lower Limestone Quarry', 'rLimestone', 8, -432, 5.6, { x: 1.2, z: -430.6 }, { wood: 70, stone: 140, gold: 140 }, 'quarry', 8),
  // PROVISIONAL: Copper Creek area upgrade costs pending the balancing phase.
  area('copper-woodland', 'copperCreek', 'Creek Pinewood', 'rPine', -31, -472, 5, { x: -24.6, z: -471.6 }, { wood: 130, stone: 65, gold: 130 }, 'woodland', 8),
  area('copper-quarry', 'copperCreek', 'Creek Quarry', 'rRock', 24, -460, 5.2, { x: 18.6, z: -461 }, { wood: 65, stone: 130, gold: 130 }, 'quarry', 8),
  area('copper-mine-north', 'copperCreek', 'Upper Copper Workings', 'rCopper', 22.5, -475, 5.2, { x: 16.8, z: -474.2 }, { wood: 80, stone: 150, gold: 150 }, 'quarry', 8),
  area('copper-mine-south', 'copperCreek', 'Lower Copper Workings', 'rCopper', -24, -504, 5.4, { x: -29.4, z: -501.6 }, { wood: 80, stone: 150, gold: 150 }, 'quarry', 8),
  // PROVISIONAL: Harvest Crossing area upgrade costs pending the balancing phase. Major-village standard: three starting nodes.
  area('harvest-woodland', 'harvestCrossing', 'Crossing Woodland', 'rPine', -46, -541, 4.5, { x: -39.4, z: -541.6 }, { wood: 140, stone: 70, gold: 140 }, 'woodland', 3),
  area('harvest-quarry', 'harvestCrossing', 'Crossing Quarry', 'rRock', 26, -541, 4.5, { x: 19.6, z: -541.2 }, { wood: 70, stone: 140, gold: 140 }, 'quarry', 3),
];

export const AREA: Record<string, AreaDef> = Object.fromEntries(AREAS.map((a) => [a.id, a]));

export function areaUpgradeCost(def: AreaDef, nextLevel: number): Cost {
  const out: Cost = {};
  for (const [k, v] of Object.entries(def.upgradeCost)) out[k as keyof Cost] = Math.round((v ?? 0) * def.costGrowth ** (nextLevel - 2));
  return out;
}

/** Even levels add one node; odd levels after 1 add yield instead. Regrowth time and durability never change. */
export const activeSlots = (def: AreaDef, level: number) => def.baseCount + Math.floor(level / 2);
/** Every slot an area can ever use; positions are reserved for all of them from the start. */
export const maxSlots = (def: AreaDef) => activeSlots(def, def.maxLevel);
/** Extra units each node yields at a level (+2 on every odd level after 1). */
export const areaYieldBonus = (level: number) => 2 * Math.floor((Math.max(1, level) - 1) / 2);

export function describeArea(def: AreaDef, level: number) {
  const bonus = areaYieldBonus(level);
  return `${activeSlots(def, level)} nodes${bonus ? `, +${bonus} yield per node` : ''}`;
}

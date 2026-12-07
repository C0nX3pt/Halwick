import type { ResourceId } from './resources';

export type RecipeId = 'planks' | 'oakPlanks' | 'copperIngots';
export type ManufacturerKind = 'sawmill' | 'smelter';

export interface RecipeDef {
  id: RecipeId;
  name: string;
  /** Consumed when each item completes; the ratio never changes with level. */
  inputs: Partial<Record<ResourceId, number>>;
  output: ResourceId;
  outputQty: number;
  /** Seconds per item at level 1 and no boosts. */
  seconds: number;
  minLevel: number;
  /** Discovery that must be uncovered before the recipe can be chosen. */
  requiresDiscovery?: string;
  /** Resource the player must have discovered (held, stored or found in an unlocked territory). */
  requiresResource?: ResourceId;
}

export interface ManufacturerDef {
  kind: ManufacturerKind;
  name: string;
  recipes: RecipeId[];
  /** Total units of input and of finished goods held at level 1. */
  baseInput: number;
  baseOutput: number;
  /** Per-building overrides of the shared MANUFACTURING growth and offline values. */
  inputPerLevel?: number;
  outputPerLevel?: number;
  speedPerLevel?: number;
  offlineEfficiency?: number;
}

// PROVISIONAL: every number below awaits the balancing phase.
export const RECIPES: Record<RecipeId, RecipeDef> = {
  planks: { id: 'planks', name: 'Planks', inputs: { wood: 2 }, output: 'planks', outputQty: 1, seconds: 5, minLevel: 1 },
  oakPlanks: { id: 'oakPlanks', name: 'Oak Planks', inputs: { oakWood: 2 }, output: 'oakPlanks', outputQty: 1, seconds: 10, minLevel: 4, requiresResource: 'oakWood' },
  copperIngots: { id: 'copperIngots', name: 'Copper Ingots', inputs: { copperOre: 3 }, output: 'copperIngot', outputQty: 1, seconds: 15, minLevel: 1 },
};

export const MANUFACTURERS: Record<ManufacturerKind, ManufacturerDef> = {
  sawmill: { kind: 'sawmill', name: 'Sawmill', recipes: ['planks', 'oakPlanks'], baseInput: 100, baseOutput: 50 },
  smelter: {
    kind: 'smelter', name: 'Smelter', recipes: ['copperIngots'], baseInput: 100, baseOutput: 50,
    inputPerLevel: 0.05, outputPerLevel: 0.05, speedPerLevel: 0.03, offlineEfficiency: 0.25,
  },
};

export const MANUFACTURING = {
  maxLevel: 20,
  inputPerLevel: 0.05,
  outputPerLevel: 0.05,
  speedPerLevel: 0.03,
  /** Share of normal speed while the game is closed. */
  offlineEfficiency: 0.25,
  /** A gap between ticks longer than this (seconds) counts as time away. */
  offlineAfter: 10,
  /** Character XP per manually made unit, granted once when it is collected. */
  productXp: { planks: 1, oakPlanks: 2, copperIngot: 3 } as Partial<Record<ResourceId, number>>,
};

const scale = (per: number, level: number) => 1 + per * (Math.max(1, level) - 1);

const def = (kind: ManufacturerKind) => MANUFACTURERS[kind];
export const recipeMaker = (recipe: RecipeId) => (Object.keys(MANUFACTURERS) as ManufacturerKind[]).find((k) => MANUFACTURERS[k].recipes.includes(recipe))!;
export const offlineEfficiency = (kind: ManufacturerKind) => def(kind).offlineEfficiency ?? MANUFACTURING.offlineEfficiency;

export const inputCapacity = (kind: ManufacturerKind, level: number) => Math.floor(def(kind).baseInput * scale(def(kind).inputPerLevel ?? MANUFACTURING.inputPerLevel, level));
export const outputCapacity = (kind: ManufacturerKind, level: number) => Math.floor(def(kind).baseOutput * scale(def(kind).outputPerLevel ?? MANUFACTURING.outputPerLevel, level));
/** `boost` is the hook for future temporary speed boosts (1 = none). */
export const speedMultiplier = (level: number, boost = 1, kind: ManufacturerKind = 'sawmill') => scale(def(kind).speedPerLevel ?? MANUFACTURING.speedPerLevel, level) * boost;
export const itemSeconds = (recipe: RecipeId, level: number, boost = 1) => RECIPES[recipe].seconds / speedMultiplier(level, boost, recipeMaker(recipe));

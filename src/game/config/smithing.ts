import type { Cost } from './buildings';
import { EQUIPMENT } from './equipment';

/**
 * Blacksmith recipes: one-off equipment made to order at a Blacksmith the player is standing at. Materials go in
 * a little at a time like construction; the item is forged the moment the last of them arrives.
 */
export interface SmithRecipe {
  /** Equipment definition the recipe forges; also the recipe id. */
  equipment: string;
  cost: Cost;
  /** Blacksmith level that offers the recipe. */
  minLevel: number;
}

export const SMITH_RECIPES: SmithRecipe[] = [
  { equipment: 'copperAxe', cost: { oakWood: 40, copperOre: 30, gold: 750 }, minLevel: 1 },
  { equipment: 'copperPickaxe', cost: { oakWood: 25, copperOre: 45, gold: 750 }, minLevel: 1 },
];

export const SMITH_RECIPE: Record<string, SmithRecipe> = Object.fromEntries(SMITH_RECIPES.map((r) => [r.equipment, r]));

/** Reserved for iron tools, which are not forged yet. */
export const IRON_SMITHING_LEVEL = 5;

/** Owned copies of forged equipment use a stable id, so a recipe can only ever be forged once. */
export const forgedUid = (equipment: string) => `eq-${equipment}`;

export const smithRecipesAt = (level: number) => SMITH_RECIPES.filter((r) => level >= r.minLevel);

export function smithBenefits(level: number) {
  return [
    { label: 'Recipes', value: smithRecipesAt(level).map((r) => EQUIPMENT[r.equipment].name).join(', ') || 'None' },
    { label: 'Iron tools', value: level >= IRON_SMITHING_LEVEL ? 'Coming soon' : `Level ${IRON_SMITHING_LEVEL} (coming soon)` },
  ];
}

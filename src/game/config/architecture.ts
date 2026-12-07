/**
 * Visual configuration for buildings: which development stage and cosmetic variant a building
 * shows, and the space its model may occupy. Pure data, so it can be tested without rendering.
 */

import type { RuinKind } from '@/game/config/ruins';
import type { BuildingId } from '@/game/config/buildings';

export const ARCH_STAGES = ['restored', 'established', 'developed', 'prosperous', 'masterwork'] as const;
export type ArchStage = (typeof ARCH_STAGES)[number];

export type ArchKind =
  | 'cottage' | 'homestead' | 'depot' | 'warehouse' | 'lumberWorkshop' | 'miningWorkshop'
  | 'tailor' | 'market' | 'hall' | 'travelPost' | 'sawmill' | 'smelter' | 'blacksmith';

export const ARCH_VARIANTS = 4;

/** Which architectural model each ruin kind and plot building uses. New building types add an entry here. */
export const RUIN_ARCH: Record<Exclude<RuinKind, 'farmland'>, ArchKind> = {
  homestead: 'homestead', market: 'market', cottage: 'cottage', depot: 'depot', lumberWorkshop: 'lumberWorkshop',
  miningWorkshop: 'miningWorkshop', hall: 'hall', tailor: 'tailor', sawmill: 'sawmill', smelter: 'smelter', blacksmith: 'blacksmith',
};
export const BUILDING_ARCH: Record<BuildingId, ArchKind> = { cottage: 'cottage', lumberWorkshop: 'lumberWorkshop', warehouse: 'warehouse', sawmill: 'sawmill', smelter: 'smelter', blacksmith: 'blacksmith' };

/** Stage index 0-4: levels 1-4, 5-9, 10-14, 15-19, 20. Single-level buildings keep one finished look. */
export function stageIndex(level: number, maxLevel = 20): number {
  if (maxLevel <= 1) return 2;
  return Math.max(0, Math.min(4, Math.floor(level / 5)));
}

export const visualStage = (level: number, maxLevel = 20): ArchStage => ARCH_STAGES[stageIndex(level, maxLevel)];

/** Stable 0-3 variant from an identifier that never changes for the building (ruin id or site + lot). */
export function variantOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return (h >>> 0) % ARCH_VARIANTS;
}

/** Identifier used for a plot building's variant: its plot and first lot, which survive upgrades and reloads. */
export const plotBuildingKey = (siteId: string, lots: number[]) => `${siteId}#${Math.min(...lots)}`;

export interface ArchLook {
  kind: ArchKind;
  ruined: boolean;
  stage: number;
  variant: number;
}

export function archLook(kind: ArchKind, id: string, level: number, maxLevel = 20): ArchLook {
  return { kind, ruined: level <= 0, stage: level <= 0 ? 0 : stageIndex(level, maxLevel), variant: variantOf(id) };
}

/**
 * Body sizes and the largest half-extents (x, z) any stage of the model reaches, props included.
 * Models read their sizes from here and never scale with level, so footprints stay fixed.
 */
export const ARCH_SIZE: Record<ArchKind, { w: number; d: number; h: number; extent: { hx: number; hz: number } }> = {
  cottage: { w: 2.7, d: 2.2, h: 1.5, extent: { hx: 1.95, hz: 1.75 } },
  homestead: { w: 3.1, d: 2.5, h: 1.65, extent: { hx: 2.3, hz: 1.95 } },
  depot: { w: 3, d: 2.2, h: 1.9, extent: { hx: 1.95, hz: 1.6 } },
  warehouse: { w: 2.7, d: 2.3, h: 2.3, extent: { hx: 1.9, hz: 1.7 } },
  lumberWorkshop: { w: 2.1, d: 2.1, h: 1.5, extent: { hx: 1.95, hz: 1.6 } },
  miningWorkshop: { w: 2.5, d: 2.2, h: 1.55, extent: { hx: 2.4, hz: 1.7 } },
  tailor: { w: 2.6, d: 2.2, h: 1.55, extent: { hx: 2.4, hz: 1.75 } },
  market: { w: 2.6, d: 1, h: 2.2, extent: { hx: 2.1, hz: 1.6 } },
  hall: { w: 4, d: 3, h: 2.3, extent: { hx: 2.6, hz: 2.35 } },
  travelPost: { w: 1, d: 1, h: 2.6, extent: { hx: 1.15, hz: 1.15 } },
  sawmill: { w: 2.5, d: 2.1, h: 1.7, extent: { hx: 1.95, hz: 1.8 } },
  smelter: { w: 2.5, d: 2.1, h: 1.6, extent: { hx: 1.95, hz: 1.8 } },
  blacksmith: { w: 2.4, d: 2, h: 1.6, extent: { hx: 1.95, hz: 1.8 } },
};

/** How far eaves and props may reach past a ruin's collision box; the box itself stays the walkable boundary. */
export const ARCH_OVERHANG = 0.25;

/** Fixed per-building scale (never level-dependent) that keeps a model inside its allotted space. */
export function archFit(kind: ArchKind, space: { hx: number; hz: number }): number {
  const e = ARCH_SIZE[kind].extent;
  return Math.min(1, (space.hx + ARCH_OVERHANG) / e.hx, (space.hz + ARCH_OVERHANG) / e.hz);
}

import type { TerritoryId } from './territories';

/**
 * World atlas: the realm is organised as communities of territory slots (5 x 20 = 100 planned).
 * Only the first community's first ten slots exist; the rest are declared so maps and saves can grow without reshaping.
 */
export interface CommunityDef {
  id: string;
  name: string;
  slots: number;
  /** Territory occupying each slot, in progression order. Unfilled slots are simply absent. */
  territories: TerritoryId[];
}

export type Biome = 'meadow' | 'farmland' | 'forest' | 'hills' | 'mountains';

export interface MapTerritoryDef {
  territory: TerritoryId;
  community: string;
  slot: number;
  biome: Biome;
  /** Label anchor in world coordinates. */
  label: { x: number; z: number };
}

export const COMMUNITIES: CommunityDef[] = [
  { id: 'vale', name: 'The Hearthvale', slots: 20, territories: ['home', 'northMeadow', 'oakwood', 'stonehill', 'ironvale', 'willowbrook', 'oakgrove', 'limestoneHollow', 'copperCreek', 'harvestCrossing'] },
  { id: 'marches', name: 'The Northern Marches', slots: 20, territories: [] },
  { id: 'coast', name: 'The Saltwind Coast', slots: 20, territories: [] },
  { id: 'highlands', name: 'The Grey Highlands', slots: 20, territories: [] },
  { id: 'fens', name: 'The Low Fens', slots: 20, territories: [] },
];

export const MAP_TERRITORIES: MapTerritoryDef[] = [
  { territory: 'home', community: 'vale', slot: 0, biome: 'meadow', label: { x: 0, z: 22 } },
  { territory: 'northMeadow', community: 'vale', slot: 1, biome: 'farmland', label: { x: 0, z: -44 } },
  { territory: 'oakwood', community: 'vale', slot: 2, biome: 'forest', label: { x: 0, z: -132 } },
  { territory: 'stonehill', community: 'vale', slot: 3, biome: 'hills', label: { x: 0, z: -190 } },
  { territory: 'ironvale', community: 'vale', slot: 4, biome: 'farmland', label: { x: 0, z: -250 } },
  { territory: 'willowbrook', community: 'vale', slot: 5, biome: 'meadow', label: { x: 2, z: -300 } },
  { territory: 'oakgrove', community: 'vale', slot: 6, biome: 'forest', label: { x: -6, z: -372 } },
  { territory: 'limestoneHollow', community: 'vale', slot: 7, biome: 'hills', label: { x: -4, z: -416 } },
  { territory: 'copperCreek', community: 'vale', slot: 8, biome: 'hills', label: { x: -8, z: -470 } },
  { territory: 'harvestCrossing', community: 'vale', slot: 9, biome: 'farmland', label: { x: -8, z: -540 } },
];

/** World-space extent the map covers. */
export const MAP_BOUNDS = { minX: -66, maxX: 66, minZ: -592, maxZ: 52 };

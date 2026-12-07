import type { Cost } from './buildings';
import type { RectRegion, TerritoryId } from './territories';

export interface ConnectionDef {
  id: string;
  name: string;
  /** Both territories must be unlocked before work can begin. */
  between: [TerritoryId, TerritoryId];
  style: 'road' | 'bridge' | 'pass';
  /** Work sites at each end; either end can receive deliveries. */
  ends: { x: number; z: number }[];
  /** Walkable strip once restored. */
  corridor: RectRegion;
  cost: Cost;
  xp: number;
  /** Must be repaired before the road into this territory (or, for 'future', the road beyond the last territory) can be. */
  requiredFor?: TerritoryId | 'future';
  /** Hidden by a discovery until uncovered. */
  hidden?: boolean;
}

export const CONNECTIONS: ConnectionDef[] = [
  {
    id: 'conn-millers-trail',
    name: "Miller's Trail",
    between: ['northMeadow', 'oakwood'],
    style: 'road',
    ends: [{ x: -30, z: -72 }, { x: -30, z: -94 }],
    corridor: { territory: 'oakwood', minX: -32, maxX: -28, minZ: -95, maxZ: -71 },
    cost: { wood: 120, stone: 80, gold: 60 },
    xp: 120,
  },
  {
    id: 'conn-oak-bridge',
    name: 'Collapsed Footbridge',
    between: ['oakwood', 'oakwood'],
    style: 'bridge',
    ends: [{ x: 10, z: -112.4 }, { x: 10, z: -119.6 }],
    corridor: { territory: 'oakwood', minX: 8.3, maxX: 11.7, minZ: -120.5, maxZ: -111.5 },
    cost: { wood: 150, stone: 100, gold: 150 },
    xp: 150,
    requiredFor: 'stonehill',
    hidden: true,
  },
  {
    id: 'conn-stone-path',
    name: 'Old Quarry Path',
    between: ['stonehill', 'stonehill'],
    style: 'pass',
    ends: [{ x: -8, z: -173.9 }, { x: -8, z: -180.1 }],
    corridor: { territory: 'stonehill', minX: -9.8, maxX: -6.2, minZ: -180.5, maxZ: -173.5 },
    cost: { wood: 160, stone: 220, gold: 200 },
    xp: 200,
    requiredFor: 'ironvale',
    hidden: true,
  },
  {
    id: 'conn-hollow-passage',
    name: 'Old Ridge Passage',
    between: ['limestoneHollow', 'limestoneHollow'],
    style: 'pass',
    ends: [{ x: -16, z: -410.9 }, { x: -16, z: -417.1 }],
    corridor: { territory: 'limestoneHollow', minX: -17.8, maxX: -14.2, minZ: -417.5, maxZ: -410.5 },
    // PROVISIONAL: pending the balancing phase.
    cost: { wood: 220, stone: 260, gold: 250, planks: 20 },
    xp: 250,
    requiredFor: 'copperCreek',
    hidden: true,
  },
  {
    id: 'conn-copper-bridge',
    name: 'Old Creek Bridge',
    between: ['copperCreek', 'copperCreek'],
    style: 'bridge',
    ends: [{ x: -6, z: -482.4 }, { x: -6, z: -489.6 }],
    corridor: { territory: 'copperCreek', minX: -7.7, maxX: -4.3, minZ: -490.5, maxZ: -481.5 },
    // PROVISIONAL: pending the balancing phase.
    cost: { wood: 260, stone: 200, gold: 300, planks: 30, oakWood: 20 },
    xp: 280,
    requiredFor: 'harvestCrossing',
    hidden: true,
  },
  {
    id: 'conn-harvest-bridge',
    name: 'Old Stone Bridge',
    between: ['harvestCrossing', 'harvestCrossing'],
    style: 'bridge',
    ends: [{ x: -10, z: -545.2 }, { x: -10, z: -554.8 }],
    corridor: { territory: 'harvestCrossing', minX: -11.7, maxX: -8.3, minZ: -555.6, maxZ: -544.4 },
    // PROVISIONAL: pending the balancing phase. Mostly stone; nothing forged or milled from oak.
    cost: { wood: 160, stone: 520, gold: 450, planks: 40, limestone: 35 },
    xp: 320,
    requiredFor: 'future',
    hidden: true,
  },
];

export const CONNECTION: Record<string, ConnectionDef> = Object.fromEntries(CONNECTIONS.map((c) => [c.id, c]));

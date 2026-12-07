import type { ResourceId } from './resources';

export const BALANCE = {
  player: {
    speed: 5.2,
    radius: 0.42,
    turnSpeed: 12,
    spawn: { x: 0, z: 41.5 },
  },
  camera: {
    /** Camera offset from target; tuned for a portrait viewport. */
    height: 15,
    distance: 11,
    /** World units that must stay visible either side of the player, however narrow the screen. */
    minHalfWidth: 7.5,
    maxFit: 2.2,
    /** Look ahead (negative z = north) so more of the path forward is visible. */
    lookAhead: 2.6,
    followSharpness: 6,
    fov: 55,
    zoom: { default: 1, min: 0.75, max: 1.35 },
  },
  gathering: {
    /** Extra distance beyond node radius at which gathering starts. */
    range: 1.15,
  },
  inventory: {
    storageBaseCapacity: 0,
  },
  /** Shared storage granted by the founding settlement's storage buildings. */
  homeStorage: {
    oldMan: 100,
    cottage: 100,
    depot: 500,
    depotPerLevel: 100,
  },
  /** Global gathering speed per Lumber / Stone Workshop level (0.005 = +0.5%, so +10% at level 20). */
  workshopSpeedPerLevel: 0.005,
  /** Woodcutting speed per level of a regional Lumber Workshop, applied only inside its own territory. */
  regionalLumberPerLevel: 0.02,
  /** Mining speed per level of a regional Stone Workshop, applied only inside its own territory. */
  regionalStonePerLevel: 0.02,
  story: {
    /** Active play seconds after the depot is restored before the merchant arrives. */
    merchantDelay: 25,
    merchantWalkSpeed: 3.4,
    talkRadius: 3.4,
  },
  interaction: {
    radius: 3.2,
    site: 5.2,
    farm: 5,
    post: 2.8,
    /** Added to a ruin's larger half-extent. */
    ruinExtra: 2.4,
  },
  farming: {
    seedCost: 5,
    growSeconds: 60,
    harvestWheat: 15,
    harvestPerLevel: 3,
    xpCharacter: 20,
    xpFarming: 40,
  },
  market: {
    sell: {
      wood: 1, stone: 1, wheat: 3, wheatSeeds: 0,
      oakWood: 3, limestone: 3, copperOre: 5, hardwood: 6, ironOre: 8,
      // PROVISIONAL: berries, planks, oakwood, limestone and oak plank prices pending the balancing phase.
      berries: 2, planks: 4, oakPlanks: 9,
      // PROVISIONAL: copper ore (above) and copper ingot prices pending the balancing phase.
      copperIngot: 20,
    } as Record<ResourceId, number>,
    seedPrice: 2,
    seedBundle: 5,
  },
  /** Extra backpack capacity granted by each Tailor's Workshop level (index 0 = level 1). Tune freely; no final cap is set. */
  tailorIncrements: [10, 10, 10, 10, 15, 15, 15, 15, 15, 20, 20, 20, 20, 20, 25, 25, 25, 25, 25, 30],
  /** Backpack fill ratio that triggers the near-full warning. */
  backpackWarnRatio: 0.85,
  restoreXp: 40,
  start: {
    gold: 0,
    backpack: {} as Partial<Record<ResourceId, number>>,
  },
  save: {
    autosaveSeconds: 4,
  },
};

/** XP needed to advance from `level` to `level + 1`. Cap 100. */
export const XP_CURVE = {
  base: 40,
  exponent: 1.55,
  maxLevel: 100,
};

export function xpToNext(level: number): number {
  return Math.round(XP_CURVE.base * Math.pow(level, XP_CURVE.exponent));
}

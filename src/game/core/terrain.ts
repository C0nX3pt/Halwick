import { CONNECTIONS } from '@/game/config/connections';
import { CORRIDORS, FUTURE_PATH, REGIONS, TERRITORIES, type RectRegion, type TerritoryId } from '@/game/config/territories';
import { INNER_BARRIERS, MOUNDS, POND, WATERWAYS } from '@/game/config/world';
import { fbm, smoothstep } from './noise';

const BRIDGE_CORRIDORS = [
  ...TERRITORIES.filter((t) => t.gate && (t.gate.style === 'bridge' || t.gate.style === 'woodBridge')).map((t) => t.gate!.corridor),
  ...CONNECTIONS.filter((c) => c.style === 'bridge').map((c) => c.corridor),
];

/** Valleys between territories plus the visible future road, so the terrain stays low along them. */
const VALLEYS = [...CORRIDORS, ...CONNECTIONS.map((c) => c.corridor), { minX: FUTURE_PATH.x - 2, maxX: FUTURE_PATH.x + 2, minZ: FUTURE_PATH.minZ, maxZ: FUTURE_PATH.maxZ }];

const GRID_STEP = 1.4;
const GRID_NORTH = 52;
/** How far past the southern edge of the world the ground continues, so the horizon never shows through. */
const GRID_SOUTH_MARGIN = 60;
const southmost = Math.min(...REGIONS.map((r) => r.cz - r.rz), ...CORRIDORS.map((c) => c.minZ), FUTURE_PATH.minZ) - GRID_SOUTH_MARGIN;
const segZ = Math.ceil((GRID_NORTH - southmost) / GRID_STEP);
/** Ground mesh extent, derived from the territories so every new territory is covered on the same vertex grid. */
export const TERRAIN_GRID = {
  sizeX: 170, segX: 120, segZ, sizeZ: segZ * GRID_STEP, northZ: GRID_NORTH, southZ: GRID_NORTH - segZ * GRID_STEP, centerZ: GRID_NORTH - (segZ * GRID_STEP) / 2,
};

/** Approximate distance outside the walkable ellipses and corridors (negative = inside). */
export function regionDistance(x: number, z: number) {
  let d = Infinity;
  for (const r of REGIONS) {
    const nx = (x - r.cx) / r.rx;
    const nz = (z - r.cz) / r.rz;
    const v = (Math.sqrt(nx * nx + nz * nz) - 1) * Math.min(r.rx, r.rz);
    if (v < d) d = v;
  }
  for (const c of VALLEYS) {
    const dx = Math.max(c.minX - x, 0, x - c.maxX);
    const dz = Math.max(c.minZ - z, 0, z - c.maxZ);
    const v = Math.hypot(dx, dz) - 1.5;
    if (v < d) d = v;
  }
  return d;
}

export function heightAt(x: number, z: number) {
  const d = regionDistance(x, z);
  let h = (fbm(x * 0.07, z * 0.07) - 0.5) * 0.7;
  h += smoothstep(0.6, 8, d) * (1.6 + fbm(x * 0.045 + 11, z * 0.045 - 7) * 6);

  for (const m of MOUNDS) {
    const md = Math.hypot(x - m.x, z - m.z) / m.r;
    if (md < 1) h += m.h * (1 - smoothstep(0, 1, md));
  }

  for (const w of WATERWAYS) {
    const rd = Math.abs(z - w.z);
    const carve = 1 - smoothstep(w.halfWidth - 0.8, w.halfWidth + 0.5, rd);
    h = h * (1 - carve) + -1.1 * carve;
  }

  const pd = Math.hypot(x - POND.x, z - POND.z);
  const pondCarve = 1 - smoothstep(POND.r - 0.9, POND.r + 0.3, pd);
  h = h * (1 - pondCarve) + -0.9 * pondCarve;
  return h;
}

/** Height used for placing actors: bridges keep the walkway level above water. */
export function walkHeightAt(x: number, z: number) {
  for (const c of BRIDGE_CORRIDORS) {
    if (x >= c.minX - 0.3 && x <= c.maxX + 0.3 && z >= c.minZ && z <= c.maxZ) return Math.max(heightAt(x, z), 0.18);
  }
  return heightAt(x, z);
}

export function isInsideWalkable(
  x: number, z: number, radius: number, unlocked: (t: TerritoryId) => boolean, openRoads: RectRegion[] = [],
) {
  for (const c of openRoads) {
    if (x >= c.minX + radius && x <= c.maxX - radius && z >= c.minZ && z <= c.maxZ) return true;
  }
  if (INNER_BARRIERS.some((w) => Math.abs(z - w.z) < w.halfWidth + radius)) return false;
  for (const r of REGIONS) {
    if (!unlocked(r.territory)) continue;
    const nx = (x - r.cx) / (r.rx - radius);
    const nz = (z - r.cz) / (r.rz - radius);
    if (nx * nx + nz * nz <= 1) return true;
  }
  for (const c of CORRIDORS) {
    if (!unlocked(c.territory)) continue;
    if (x >= c.minX + radius && x <= c.maxX - radius && z >= c.minZ && z <= c.maxZ) return true;
  }
  return false;
}

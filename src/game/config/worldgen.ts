import { fbm, mulberry32 } from '@/game/core/noise';
import { AREAS, maxSlots } from './areas';
import { CONNECTIONS } from './connections';
import { ALL_ROADS, DISCOVERIES, inRect, type Rect } from './discoveries';
import { NODE_TYPES } from './nodeTypes';
import { heightAt } from '@/game/core/terrain';
import { RUINS } from './ruins';
import { REGIONS, TERRITORIES, FUTURE_PATH, type TerritoryId } from './territories';
import { BALANCE } from './balance';
import { INNER_BARRIERS, LOT, MERCHANT_SPOT, OLD_MAN_SPOT, PATHS, POND, SITES, WATERWAYS, STRUCTURES, segDist, type NodePlacement, type Seg } from './world';


const insideRegion = (t: TerritoryId, x: number, z: number, margin: number) =>
  REGIONS.some((r) => r.territory === t && ((x - r.cx) / (r.rx - margin)) ** 2 + ((z - r.cz) / (r.rz - margin)) ** 2 <= 1);

const DISCOVERY_RECTS: Rect[] = DISCOVERIES.filter((d) => !d.late).flatMap((d) => d.rects);
const ROAD_CLEARANCE = 1.35;

/** Ground that must never hold scenery or overgrowth: buildings, signs, posts, water, trails and spawn. */
function isFixedFeature(x: number, z: number, clearance: number, buriedFeature = false, lateGrowth = false) {
  for (const s of STRUCTURES) {
    const c = s.collider;
    const r = 'r' in c ? c.r : Math.max(c.hx, c.hz);
    if (Math.hypot(x - s.x, z - s.z) < r + 1.6 + clearance) return true;
  }
  if (!buriedFeature) {
    if (AREAS.some((a) => Math.hypot(x - a.x, z - a.z) < a.r + 1.2 + clearance || Math.hypot(x - a.sign.x, z - a.sign.z) < 1.6 + clearance)) return true;
    if (TERRITORIES.some((t) => Math.hypot(x - t.travelPost.x, z - t.travelPost.z) < 3.2 + clearance)) return true;
  }
  if (WATERWAYS.some((w) => Math.abs(z - w.z) < w.halfWidth + 1.2)) return true;
  if (INNER_BARRIERS.some((w) => Math.abs(z - w.z) < w.halfWidth + 0.9)) return true;
  for (const c of CONNECTIONS) if (x > c.corridor.minX - 1.5 && x < c.corridor.maxX + 1.5 && z > c.corridor.minZ - 1.5 && z < c.corridor.maxZ + 1.5) return true;
  if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 1.4) return true;
  const spawn = BALANCE.player.spawn;
  if (Math.hypot(x - spawn.x, z - spawn.z) < 3.5 + clearance) return true;
  if (Math.hypot(x - OLD_MAN_SPOT.x, z - OLD_MAN_SPOT.z) < 2.6 + clearance) return true;
  if (Math.hypot(x - MERCHANT_SPOT.x, z - MERCHANT_SPOT.z) < 1.2 + clearance) return true;
  // The road north out of Ironvale stays clear exactly as it was while it was the end of the realm.
  if (!lateGrowth && Math.abs(x) < 3 && z < -251 && z > -268) return true;
  // Likewise Willowbrook's ferry road, kept clear as it was while it led to lands not yet open.
  if (!lateGrowth && Math.abs(x - 4) < 3 && z < -311 && z > -335) return true;
  // Likewise Limestone Hollow's southern road down to Copper Creek.
  if (Math.abs(x + 22) < 3 && z < -439 && z > -457) return true;
  // And Copper Creek's southern road down to Harvest Crossing.
  if (Math.abs(x + 12) < 3 && z < -503 && z > -524) return true;
  return Math.abs(x - FUTURE_PATH.x) < 3 && z < FUTURE_PATH.z + 3;
}

/** True when (x, z) is kept clear of gameplay features (roads, buildings, lots, areas, gates, hidden ground). */
function isReserved(x: number, z: number, clearance: number) {
  if (ALL_ROADS.some((p) => segDist(x, z, p) < ROAD_CLEARANCE + clearance)) return true;
  if (isFixedFeature(x, z, clearance)) return true;
  if (RUINS.some((r) => Math.abs(x - r.x) < r.collider.hx + 1.1 + clearance && Math.abs(z - r.z) < r.collider.hz + 1.1 + clearance)) return true;
  if (SITES.some((s) => Math.abs(x - s.x) < LOT.size + 0.5 + clearance && Math.abs(z - s.z) < LOT.size / 2 + 0.5 + clearance)) return true;
  if (TERRITORIES.some((t) => t.gate && Math.hypot(x - t.gate.x, z - t.gate.z) < 3.5 + clearance)) return true;
  return DISCOVERY_RECTS.some((r) => inRect(r, x, z, clearance + 0.3));
}

const pickWeighted = (list: [string, number][], r: number) => {
  let t = r * list.reduce((a, [, w]) => a + w, 0);
  for (const [type, w] of list) if ((t -= w) < 0) return type;
  return list[list.length - 1][0];
};

const circleHitsRect = (x: number, z: number, r: number, b: Rect) =>
  Math.hypot(Math.max(0, Math.abs(x - b.x) - b.hx), Math.max(0, Math.abs(z - b.z) - b.hz)) < r;

const onRoads = (x: number, z: number, r: number, roads: Seg[]) => roads.some((p) => segDist(x, z, p) < r + 0.5);

function generate(): NodePlacement[] {
  const all: NodePlacement[] = [];
  const spacingOk = (x: number, z: number, r: number, pad = 0.55) =>
    all.every((n) => Math.abs(n.x - x) > 3 || Math.abs(n.z - z) > 3 || Math.hypot(n.x - x, n.z - z) >= r + NODE_TYPES[n.type].radius + pad);

  // Renewable areas fill every slot up to the level-20 maximum.
  for (const a of AREAS) {
    const rand = mulberry32(hash(a.id));
    const def = NODE_TYPES[a.nodeType];
    let slot = 0;
    for (const n of all) {
      if (n.territory === a.territory && NODE_TYPES[n.type].renewable && n.type === a.nodeType && Math.hypot(n.x - a.x, n.z - a.z) <= a.r) {
        n.area = a.id;
        n.slot = slot++;
      }
    }
    const want = maxSlots(a);
    for (let tries = 0; slot < want && tries < 4000; tries++) {
      const ang = rand() * Math.PI * 2;
      const rad = Math.sqrt(rand()) * (a.r - def.radius * 0.6);
      const x = a.x + Math.cos(ang) * rad;
      const z = a.z + Math.sin(ang) * rad;
      if (!insideRegion(a.territory, x, z, def.radius + 0.4)) continue;
      if (!spacingOk(x, z, def.radius * 0.75, 0.2)) continue;
      all.push({ id: `${a.id}-${slot}`, type: a.nodeType, x, z, territory: a.territory, rot: rand() * Math.PI * 2, scale: 0.85 + rand() * 0.2, area: a.id, slot });
      slot++;
    }
  }

  for (const t of TERRITORIES) {
    const rand = mulberry32(hash(t.id) ^ 0x5eed);
    const prefix = t.nodePrefix;
    const cfg = t.growth;

    // Hidden features: bury their ground and roads under stone-tool growth.
    let ci = 0;
    let buried = false;
    let late = false;
    const rng = rand;
    const cover = (x: number, z: number) => {
      const type = cfg.cover[Math.floor(rng() * cfg.cover.length)];
      const r = NODE_TYPES[type].radius;
      const inCorridor = TERRITORIES.some((tt) => tt.gate && x > tt.gate.corridor.minX && x < tt.gate.corridor.maxX && z > tt.gate.corridor.minZ && z < tt.gate.corridor.maxZ + 1);
      if (!insideRegion(t.id, x, z, r * 0.4) && !inCorridor) return;
      if (isFixedFeature(x, z, 0, buried, late) || !spacingOk(x, z, r, 0.12)) return;
      all.push({ id: `${prefix}-c${ci++}`, type, x, z, territory: t.id, rot: rng() * Math.PI * 2, scale: 0.85 + rng() * 0.25 });
    };
    const bury = (d: (typeof DISCOVERIES)[number]) => {
      buried = d.kind === 'area' || d.kind === 'post';
      for (const b of d.rects) {
        for (let gx = -b.hx + 0.85; gx <= b.hx - 0.5; gx += 1.75) {
          for (let gz = -b.hz + 0.85; gz <= b.hz - 0.5; gz += 1.75) cover(b.x + gx + (rng() - 0.5) * 0.6, b.z + gz + (rng() - 0.5) * 0.6);
        }
      }
      for (const [ax, az, bx, bz] of d.roads) {
        const len = Math.hypot(bx - ax, bz - az);
        const nx = -(bz - az) / (len || 1);
        const nz = (bx - ax) / (len || 1);
        for (let k = 0; k <= len; k += 1.9) {
          const side = (Math.round(ax * 7 + az * 3 + k) % 2 ? 1 : -1) * (0.35 + rng() * 0.35);
          cover(ax + ((bx - ax) * k) / (len || 1) + nx * side, az + ((bz - az) * k) / (len || 1) + nz * side);
        }
      }
    };
    DISCOVERIES.filter((d) => d.territory === t.id && !d.late).forEach(bury);

    // Untouched countryside: noise-shaped thickets and outcrops with open glades and lone trees between.
    let wi = 0;
    const seed = (hash(t.id) % 1000) * 0.37;
    const zMin = Math.min(...t.regions.map((r) => r.cz - r.rz));
    const zMax = Math.max(...t.regions.map((r) => r.cz + r.rz));
    for (let gz = zMax; gz >= zMin; gz -= cfg.step) {
      for (let gx = -48; gx <= 48; gx += cfg.step) {
        const x = gx + (rand() - 0.5) * cfg.step * 0.9;
        const z = gz + (rand() - 0.5) * cfg.step * 0.9;
        const dense = fbm(x * 0.085 + seed, z * 0.085 - seed) > cfg.thicket;
        if (!dense && rand() > cfg.sparse) continue;
        const rocky = fbm(x * 0.06 - seed + 40, z * 0.06 + 17) > cfg.mineralCut;
        const type = pickWeighted(rocky ? cfg.minerals : cfg.trees, rand());
        const r = NODE_TYPES[type].radius;
        if (!insideRegion(t.id, x, z, r + 0.5)) continue;
        if (isReserved(x, z, r)) continue;
        if (Math.abs(heightAt(x, z)) > 1.5) continue;
        if (!spacingOk(x, z, r, dense ? 0.12 : 0.8)) continue;
        all.push({ id: `${prefix}-w${wi++}`, type, x, z, territory: t.id, rot: rand() * Math.PI * 2, scale: 0.82 + rand() * 0.32 });
      }
    }
    late = true;
    DISCOVERIES.filter((d) => d.territory === t.id && d.late).forEach(bury);
  }

  // Keep visible roads walkable.
  const isCover = (id: string) => /^[a-z]-c\d/.test(id);
  return all.filter((n) => NODE_TYPES[n.type].renewable || isCover(n.id) || !PATHS.some((p) => segDist(n.x, n.z, p) < NODE_TYPES[n.type].radius + 0.55));
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const NODES: NodePlacement[] = generate();

const CANOPY: Record<string, number> = { pine: 1.15, largePine: 1.62, rock: 1.0 };
const OVERHANG_TOLERANCE = 0.35;
/** Ground radius a node visibly covers once drawn (canopy or boulder spread at its scale). */
export const visualRadius = (n: NodePlacement) => (CANOPY[n.type] ?? NODE_TYPES[n.type].radius * 1.3) * n.scale;

/** Permanent nodes that must be cleared to reveal each discovery. */
export const DISCOVERY_NODES: Record<string, string[]> = Object.fromEntries(
  DISCOVERIES.map((d) => [
    d.id,
    NODES.filter((n) => {
      if (n.territory !== d.territory || NODE_TYPES[n.type].renewable) return false;
      // Canopies draw past the trunk radius; a node visibly overhanging the feature must be cleared too.
      const r = Math.max(NODE_TYPES[n.type].radius, visualRadius(n) - OVERHANG_TOLERANCE);
      return d.rects.some((b) => circleHitsRect(n.x, n.z, r, b)) || onRoads(n.x, n.z, r, d.roads);
    }).map((n) => n.id),
  ]),
);

/** Discoveries each node helps uncover. */
export const NODE_DISCOVERIES: Record<string, string[]> = {};
for (const [id, nodes] of Object.entries(DISCOVERY_NODES)) for (const n of nodes) (NODE_DISCOVERIES[n] ??= []).push(id);

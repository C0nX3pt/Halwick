import { BALANCE } from '@/game/config/balance';
import { CONNECTIONS } from '@/game/config/connections';
import { LANDMARKS } from '@/game/config/discoveries';
import { RUINS } from '@/game/config/ruins';
import { REGIONS, TERRITORIES, type TerritoryId } from '@/game/config/territories';
import { LOT_COLLIDER, OLD_MAN_SPOT, POND, SITES, STRUCTURES, lotCenter, lotKey, siteLots } from '@/game/config/world';
import { resolveColliders, type Collider } from './collision';
import { isInsideWalkable } from './terrain';

const STEP = 0.5;

interface Blocker { id: string; territory: TerritoryId; c: Collider }

/** Every footprint that can block movement once the territory is fully restored (resources excluded: they can be cleared). */
export function worstCaseBlockers(): Blocker[] {
  const out: Blocker[] = [];
  for (const st of STRUCTURES) {
    const c = st.collider;
    out.push({ id: st.id, territory: st.territory, c: 'r' in c ? { kind: 'circle', x: st.x, z: st.z, r: c.r } : { kind: 'rect', x: st.x, z: st.z, hx: c.hx, hz: c.hz } });
  }
  for (const r of RUINS) if (r.kind !== 'farmland') out.push({ id: r.id, territory: r.territory, c: { kind: 'rect', x: r.x, z: r.z, hx: r.collider.hx, hz: r.collider.hz } });
  for (const l of LANDMARKS) {
    const t = TERRITORIES.find((d) => REGIONS.some((g) => g.territory === d.id && ((l.x - g.cx) / g.rx) ** 2 + ((l.z - g.cz) / g.rz) ** 2 <= 1));
    if (t) out.push({ id: l.id, territory: t.id, c: { kind: 'circle', x: l.x, z: l.z, r: l.r } });
  }
  for (const t of TERRITORIES) out.push({ id: `post-${t.id}`, territory: t.id, c: { kind: 'circle', x: t.travelPost.x, z: t.travelPost.z, r: 0.75 } });
  out.push({ id: 'pond', territory: 'home', c: { kind: 'circle', x: POND.x, z: POND.z, r: POND.r - 0.2 } });
  out.push({ id: 'old-man', territory: 'home', c: { kind: 'circle', x: OLD_MAN_SPOT.x, z: OLD_MAN_SPOT.z, r: 0.45 } });
  for (const site of SITES) {
    for (const lot of siteLots(site)) {
      const lc = lotCenter(site, lot);
      out.push({ id: lotKey(site.id, lot), territory: site.territory, c: { kind: 'rect', x: lc.x, z: lc.z, hx: LOT_COLLIDER, hz: LOT_COLLIDER } });
    }
  }
  return out;
}

const footprintDist = (c: Collider, x: number, z: number) =>
  c.kind === 'circle'
    ? Math.hypot(x - c.x, z - c.z) - c.r
    : Math.hypot(Math.max(0, Math.abs(x - c.x) - c.hx), Math.max(0, Math.abs(z - c.z) - c.hz));

export interface PlacementReport {
  territory: TerritoryId;
  /** Standing cells in the main connected ground. */
  reachable: number;
  /** Standing cells sealed off from the main ground: a player there would be trapped. */
  pockets: { x: number; z: number }[];
  /** Footprints with no reachable standing cell beside them (so they could not be approached). */
  unreachable: string[];
  /** Whether the nearest standing cell (within one step) belongs to the main ground. */
  reachableAt: (x: number, z: number) => boolean;
}

/**
 * Validates a territory with everything restored and every crossing open: all standing ground must
 * form one connected area and every footprint must be approachable. Use it when placing new buildings.
 */
export function validatePlacement(territory: TerritoryId): PlacementReport {
  const radius = BALANCE.player.radius;
  const blockers = worstCaseBlockers();
  const colliders = blockers.map((b) => b.c);
  const roads = CONNECTIONS.map((c) => c.corridor);
  const own = (t: TerritoryId) => t === territory;
  const regions = REGIONS.filter((r) => r.territory === territory);
  const minX = Math.min(...regions.map((r) => r.cx - r.rx));
  const maxX = Math.max(...regions.map((r) => r.cx + r.rx));
  const minZ = Math.min(...regions.map((r) => r.cz - r.rz));
  const maxZ = Math.max(...regions.map((r) => r.cz + r.rz));
  const w = Math.ceil((maxX - minX) / STEP) + 1;
  const h = Math.ceil((maxZ - minZ) / STEP) + 1;
  const ok = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = minX + i * STEP;
      const z = minZ + j * STEP;
      if (!isInsideWalkable(x, z, radius, own, roads)) continue;
      if (colliders.some((c) => footprintDist(c, x, z) < radius)) continue;
      const f = resolveColliders(x, z, radius, colliders);
      if (Math.hypot(f.x - x, f.z - z) <= 0.01) ok[j * w + i] = 1;
    }
  }
  // Diagonal steps too: the player moves continuously, not along grid axes.
  const neighbours = (k: number, i: number) => {
    const out = [k - w, k + w];
    if (i > 0) out.push(k - 1, k - w - 1, k + w - 1);
    if (i < w - 1) out.push(k + 1, k - w + 1, k + w + 1);
    return out;
  };
  // The main ground is the largest connected area; anything else is a sealed pocket.
  const comp = new Int32Array(w * h).fill(-1);
  const sizes: number[] = [];
  for (let k0 = 0; k0 < ok.length; k0++) {
    if (!ok[k0] || comp[k0] >= 0) continue;
    const id = sizes.length;
    let size = 0;
    const queue = [k0];
    comp[k0] = id;
    while (queue.length) {
      const k = queue.pop()!;
      size++;
      const i = k % w;
      for (const m of neighbours(k, i)) {
        if (m >= 0 && m < ok.length && ok[m] && comp[m] < 0) { comp[m] = id; queue.push(m); }
      }
    }
    sizes.push(size);
  }
  const main = sizes.indexOf(Math.max(...sizes));
  const seen = comp.map((c) => (c === main ? 1 : 0));
  const pockets: { x: number; z: number }[] = [];
  let reachable = 0;
  for (let k = 0; k < ok.length; k++) {
    if (!ok[k]) continue;
    if (seen[k]) reachable++;
    else pockets.push({ x: minX + (k % w) * STEP, z: minZ + Math.floor(k / w) * STEP });
  }
  const unreachable = blockers
    .filter((b) => b.territory === territory && !b.id.startsWith('post-') && b.id !== 'pond' && b.id !== 'old-man')
    .filter((b) => {
      for (let k = 0; k < ok.length; k++) {
        if (seen[k] && footprintDist(b.c, minX + (k % w) * STEP, minZ + Math.floor(k / w) * STEP) < radius + 1.2) return false;
      }
      return true;
    })
    .map((b) => b.id);
  const reachableAt = (x: number, z: number) => {
    const i0 = Math.round((x - minX) / STEP), j0 = Math.round((z - minZ) / STEP);
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        const i = i0 + di, j = j0 + dj;
        if (i >= 0 && i < w && j >= 0 && j < h && seen[j * w + i]) return true;
      }
    }
    return false;
  };
  return { territory, reachable, pockets, unreachable, reachableAt };
}

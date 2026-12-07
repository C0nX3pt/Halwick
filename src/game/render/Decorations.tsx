import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { SITES, STRUCTURES, WATERWAYS } from '@/game/config/world';
import { NODES } from '@/game/config/worldgen';
import { ALL_ROADS } from '@/game/config/discoveries';
import { TERRITORY, territoryAt, type DecorKind } from '@/game/config/territories';
import { fbm, mulberry32 } from '@/game/core/noise';
import { heightAt, regionDistance } from '@/game/core/terrain';
import { GEO, MAT } from '@/game/render/assets';

interface Part {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
  offset: [number, number, number];
  scale: [number, number, number];
  tint?: [string, string];
  shadow?: boolean;
  /** Base tilt applied before the random yaw (for lying logs, leaning stones). */
  rot?: [number, number, number];
}


const PARTS: Record<DecorKind, Part[]> = {
  pine: [
    { geo: GEO.trunk, mat: MAT.trunk, offset: [0, 0.5, 0], scale: [1, 1, 1] },
    { geo: GEO.cone, mat: MAT.pineDark, offset: [0, 1.6, 0], scale: [1.2, 1.7, 1.2], tint: ['#2e6e40', '#3d8a4c'], shadow: true },
    { geo: GEO.cone, mat: MAT.pine, offset: [0, 2.6, 0], scale: [0.85, 1.4, 0.85], tint: ['#3a8048', '#4d9a55'], shadow: true },
  ],
  oak: [
    { geo: GEO.trunk, mat: MAT.trunk, offset: [0, 0.7, 0], scale: [1.4, 1.4, 1.4] },
    { geo: GEO.oakBlob, mat: MAT.oak, offset: [0, 2.2, 0], scale: [1.4, 1.2, 1.4], tint: ['#5d9f43', '#8cc45a'], shadow: true },
  ],
  rock: [{ geo: GEO.rock, mat: MAT.rock, offset: [0, 0.3, 0], scale: [1, 0.7, 0.9], tint: ['#8c9398', '#aab0b3'], shadow: true }],
  bush: [{ geo: GEO.oakBlob, mat: MAT.oak, offset: [0, 0.35, 0], scale: [0.7, 0.5, 0.7], tint: ['#5c9a44', '#7fb950'] }],
  tuft: [{ geo: GEO.tuft, mat: MAT.sprout, offset: [0, 0.15, 0], scale: [1, 1, 1], tint: ['#6fae4e', '#9bd066'] }],
  flower: [{ geo: GEO.sphere, mat: MAT.plaster, offset: [0, 0.12, 0], scale: [0.09, 0.09, 0.09], tint: ['#f4e27a', '#f29db0'] }],
  log: [
    { geo: GEO.cylinder, mat: MAT.trunk, offset: [0, 0.22, 0], scale: [0.24, 2.2, 0.24], rot: [0, 0, Math.PI / 2], tint: ['#6e4a2c', '#86603a'], shadow: true },
    { geo: GEO.oakBlob, mat: MAT.moss, offset: [0.5, 0.42, 0], scale: [0.35, 0.12, 0.25] },
  ],
  branch: [{ geo: GEO.cylinder, mat: MAT.rubbleWood, offset: [0, 0.06, 0], scale: [0.06, 1.3, 0.06], rot: [0.1, 0, Math.PI / 2 - 0.08] }],
  fern: [{ geo: GEO.cone, mat: MAT.pine, offset: [0, 0.22, 0], scale: [0.42, 0.45, 0.42], tint: ['#3f7d3e', '#5c9a48'] }],
  mushroom: [
    { geo: GEO.cylinder, mat: MAT.plaster, offset: [0, 0.07, 0], scale: [0.04, 0.14, 0.04] },
    { geo: GEO.sphere, mat: MAT.awningA, offset: [0, 0.15, 0], scale: [0.11, 0.06, 0.11], tint: ['#b8452f', '#d7a35a'] },
  ],
  pebbles: [
    { geo: GEO.rock, mat: MAT.rock, offset: [0, 0.08, 0], scale: [0.22, 0.14, 0.2], tint: ['#8c9398', '#b0b4b0'] },
    { geo: GEO.rock, mat: MAT.rock, offset: [0.32, 0.06, 0.18], scale: [0.15, 0.1, 0.14], tint: ['#7f878b', '#a3a8a6'] },
    { geo: GEO.rock, mat: MAT.rock, offset: [-0.25, 0.05, 0.26], scale: [0.12, 0.08, 0.12], tint: ['#8c9398', '#c2bfae'] },
  ],
  slab: [
    { geo: GEO.rock, mat: MAT.rock, offset: [0, 0.6, 0], scale: [0.6, 1.3, 0.5], rot: [0.12, 0, 0.1], tint: ['#9a9f9c', '#c9c2aa'], shadow: true },
    { geo: GEO.rock, mat: MAT.rock, offset: [0.8, 0.35, 0.3], scale: [0.5, 0.75, 0.45], rot: [-0.1, 0, -0.18], tint: ['#8c9398', '#b8b39c'], shadow: true },
  ],
  fence: [
    { geo: GEO.box, mat: MAT.timber, offset: [-0.9, 0.4, 0], scale: [0.1, 0.8, 0.1] },
    { geo: GEO.box, mat: MAT.timber, offset: [0.9, 0.4, 0], scale: [0.1, 0.8, 0.1] },
    { geo: GEO.box, mat: MAT.wood, offset: [0, 0.6, 0], scale: [1.95, 0.08, 0.06], tint: ['#9c6c3c', '#b5885a'] },
    { geo: GEO.box, mat: MAT.wood, offset: [0, 0.32, 0], scale: [1.95, 0.08, 0.06], tint: ['#9c6c3c', '#b5885a'] },
  ],
  wall: [
    { geo: GEO.box, mat: MAT.stone, offset: [0, 0.35, 0], scale: [2.2, 0.7, 0.5], tint: ['#a8a397', '#c2bcae'], shadow: true },
    { geo: GEO.box, mat: MAT.stoneDark, offset: [-0.5, 0.85, 0], scale: [1, 0.35, 0.45], shadow: true },
    { geo: GEO.oakBlob, mat: MAT.moss, offset: [0.6, 0.72, 0], scale: [0.45, 0.12, 0.3] },
  ],
  reed: [{ geo: GEO.stalk, mat: MAT.sprout, offset: [0, 0.35, 0], scale: [1, 1.1, 1], tint: ['#6f9a48', '#a5b864'] }],
  stump: [
    { geo: GEO.cylinder, mat: MAT.stump, offset: [0, 0.15, 0], scale: [0.3, 0.3, 0.3], shadow: true },
    { geo: GEO.disc, mat: MAT.woodLight, offset: [0, 0.31, 0], scale: [0.27, 0.27, 0.27], rot: [-Math.PI / 2, 0, 0] },
  ],
};

/** Per-territory flavour: share of each small prop inside clusters, plus rim structures. */
function pickWeighted(list: [DecorKind, number][], r: number): DecorKind {
  let acc = 0;
  for (const [k, w] of list) {
    acc += w;
    if (r <= acc) return k;
  }
  return list[list.length - 1][0];
}

interface Placement { x: number; y: number; z: number; s: number; r: number; t: number }

function nearPlayable(x: number, z: number) {
  for (const s of STRUCTURES) if (Math.hypot(s.x - x, s.z - z) < 4) return true;
  for (const s of SITES) if (Math.abs(s.x - x) < 5.5 && Math.abs(s.z - z) < 3.5) return true;
  for (const n of NODES) if (Math.abs(n.z - z) < 1.3 && Math.hypot(n.x - x, n.z - z) < 1.3) return true;
  for (const [ax, az, bx, bz] of ALL_ROADS) {
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    if (Math.hypot(x - (ax + dx * t), z - (az + dz * t)) < 1.8) return true;
  }
  return false;
}

function generateLayout() {
  const rand = mulberry32(1337);
  const out = Object.fromEntries(Object.keys(PARTS).map((k) => [k, []])) as unknown as Record<DecorKind, Placement[]>;
  const push = (k: DecorKind, x: number, z: number, s: number, r = rand() * Math.PI * 2) =>
    out[k].push({ x, z, y: heightAt(x, z), s, r, t: rand() });
  const tangentYaw = (x: number, z: number) => {
    const gx = regionDistance(x + 0.5, z) - regionDistance(x - 0.5, z);
    const gz = regionDistance(x, z + 0.5) - regionDistance(x, z - 0.5);
    return Math.atan2(-gx, -gz);
  };

  for (let gx = -76; gx <= 76; gx += 2.6) {
    for (let gz = -282; gz <= 58; gz += 2.6) {
      const x = gx + (rand() - 0.5) * 2.2;
      const z = gz + (rand() - 0.5) * 2.2;
      const d = regionDistance(x, z);
      const riverGap = WATERWAYS.some((w) => Math.abs(z - w.z) < w.halfWidth + 1.4);
      if (riverGap) continue;
      const t = territoryAt(z);
      const flavor = TERRITORY[t].scenery;
      const { rockBias, oakShare } = flavor;
      if (d > 0.2 && d < 1.6 && rand() < flavor.rimChance) {
        push(flavor.rim, x, z, 0.9 + rand() * 0.25, tangentYaw(x, z));
      } else if (d > 0.9 && d < 18) {
        const roll = rand();
        if (d < 3 && roll < 0.12) push(flavor.debris, x, z, 0.9 + rand() * 0.4);
        else if (roll < rockBias || (d < 2.2 && roll < 0.25)) push('rock', x, z, 0.6 + rand() * (rockBias ? 1.6 : 0.9));
        else if (roll < 0.86 - oakShare) push('pine', x, z, 0.85 + rand() * 0.7);
        else if (roll < 0.86) push('oak', x, z, 0.8 + rand() * 0.5);
        else if (roll < 0.95) push('bush', x, z, 0.8 + rand() * 0.6);
        else push('rock', x, z, 0.8 + rand() * 1.2);
      } else if (d < -1 && !nearPlayable(x, z)) {
        // Low-frequency noise groups props into thickets along the edges and leaves open clearings in the middle.
        const cluster = fbm(x * 0.11 + 40, z * 0.11 - 13) + (d > -6 ? 0.12 : -0.08);
        const roll = rand();
        if (cluster > 0.56) {
          for (let k = 0; k < 2; k++) {
            const px = x + (rand() - 0.5) * 2;
            const pz = z + (rand() - 0.5) * 2;
            if (!nearPlayable(px, pz)) push(pickWeighted(flavor.cluster, rand()), px, pz, 0.75 + rand() * 0.5);
          }
        } else if (roll < 0.4) push('tuft', x, z, 0.8 + rand() * 0.6);
        else if (roll < 0.52) push('flower', x, z, 1);
        else if (roll < 0.56) push('bush', x, z, 0.6 + rand() * 0.4);
      }
    }
  }
  return out;
}

function InstancedPart({ part, items }: { part: Part; items: Placement[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const c = new THREE.Color();
    const a = part.tint ? new THREE.Color(part.tint[0]) : null;
    const b = part.tint ? new THREE.Color(part.tint[1]) : null;
    const base = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(part.rot ?? [0, 0, 0])));
    const yaw = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    items.forEach((p, i) => {
      yaw.setFromAxisAngle(up, p.r);
      q.copy(yaw).multiply(base);
      e.set(0, p.r, 0);
      const pos = new THREE.Vector3(part.offset[0] * p.s, part.offset[1] * p.s, part.offset[2] * p.s).applyEuler(e).add(new THREE.Vector3(p.x, p.y, p.z));
      m.compose(pos, q, new THREE.Vector3(part.scale[0] * p.s, part.scale[1] * p.s, part.scale[2] * p.s));
      mesh.setMatrixAt(i, m);
      if (a && b) mesh.setColorAt(i, c.copy(a).lerp(b, p.t));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items, part]);

  const material = useMemo(() => {
    if (!part.tint) return part.mat;
    const m = (part.mat as THREE.MeshLambertMaterial).clone();
    m.color.set('#ffffff');
    return m;
  }, [part]);

  return <instancedMesh ref={ref} args={[part.geo, material, items.length]} castShadow={part.shadow} receiveShadow={false} />;
}

export function Decorations() {
  const layout = useMemo(generateLayout, []);
  return (
    <group>
      {(Object.keys(PARTS) as DecorKind[]).map((kind) =>
        layout[kind].length > 0
          ? PARTS[kind].map((part, i) => <InstancedPart key={`${kind}-${i}`} part={part} items={layout[kind]} />)
          : null,
      )}
    </group>
  );
}

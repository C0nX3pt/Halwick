import { useMemo } from 'react';
import * as THREE from 'three';
import { PATHS, POND, WATERWAYS } from '@/game/config/world';
import { TERRITORIES } from '@/game/config/territories';
import { TERRAIN_GRID, heightAt, regionDistance } from '@/game/core/terrain';
import { fbm } from '@/game/core/noise';
import { MAT } from '@/game/render/assets';

const { sizeX: SIZE_X, sizeZ: SIZE_Z, centerZ: CENTER_Z, segX: SEG_X, segZ: SEG_Z } = TERRAIN_GRID;

const GROUNDS = TERRITORIES.map((t) => ({
  cz: t.cz,
  grass: new THREE.Color(t.ground.grass),
  alt: new THREE.Color(t.ground.grassAlt),
  hill: new THREE.Color(t.ground.hill),
}));

const tmpA = new THREE.Color();
const tmpB = new THREE.Color();

/** Territory ground palette blended smoothly across the valleys between territories. */
function groundAt(z: number, key: 'grass' | 'alt' | 'hill', out: THREE.Color) {
  if (z >= GROUNDS[0].cz) return out.copy(GROUNDS[0][key]);
  for (let i = 0; i < GROUNDS.length - 1; i++) {
    const a = GROUNDS[i];
    const b = GROUNDS[i + 1];
    if (z <= a.cz && z >= b.cz) {
      const t = Math.max(0, Math.min(1, ((a.cz - z) / (a.cz - b.cz) - 0.35) / 0.3));
      return out.copy(a[key]).lerp(b[key], t);
    }
  }
  return out.copy(GROUNDS[GROUNDS.length - 1][key]);
}

function pathDistance(x: number, z: number) {
  let best = Infinity;
  for (const [ax, az, bx, bz] of PATHS) {
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < best) best = d;
  }
  return best;
}

const C = {
  hillTop: new THREE.Color('#8b9a6a'),
  dirt: new THREE.Color('#c7a476'),
  sand: new THREE.Color('#dccb98'),
  bed: new THREE.Color('#8a7a5a'),
};

export function Terrain() {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(SIZE_X, SIZE_Z, SEG_X, SEG_Z);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, CENTER_Z);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = heightAt(x, z);
      pos.setY(i, h);
      const n = fbm(x * 0.15, z * 0.15);
      groundAt(z, 'grass', c);
      c.lerp(groundAt(z, 'alt', tmpA), Math.min(1, Math.max(0, (n - 0.35) * 2)));
      const out = regionDistance(x, z);
      if (out > 0.5) c.lerp(groundAt(z, 'hill', tmpB), Math.min(1, out / 6));
      if (h > 4.5) c.lerp(C.hillTop, Math.min(1, (h - 4.5) / 4));
      const pd = pathDistance(x, z);
      if (pd < 1.6 && out < 0.5) c.lerp(C.dirt, 1 - Math.max(0, (pd - 0.9) / 0.7));
      const water = Math.min(Math.hypot(x - POND.x, z - POND.z) - POND.r, ...WATERWAYS.map((w) => Math.abs(z - w.z) - w.halfWidth));
      if (water < 1.2) c.lerp(C.sand, Math.min(1, (1.2 - water) / 1.2));
      if (h < -0.4) c.copy(C.bed);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);

  const material = useMemo(() => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), []);

  return (
    <group>
      <mesh geometry={geometry} material={material} receiveShadow />
      {WATERWAYS.map((w) => (
        <mesh key={w.z} material={MAT.water} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.38, w.z]}>
          <planeGeometry args={[SIZE_X, w.halfWidth * 2 + 3]} />
        </mesh>
      ))}
      <mesh material={MAT.water} rotation={[-Math.PI / 2, 0, 0]} position={[POND.x, -0.36, POND.z]}>
        <circleGeometry args={[POND.r + 0.6, 28]} />
      </mesh>
    </group>
  );
}

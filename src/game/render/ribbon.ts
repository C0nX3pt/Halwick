import * as THREE from 'three';
import { heightAt } from '@/game/core/terrain';
import type { Seg } from '@/game/config/world';

const STEP = 0.6;

/** Flat strip hugging the terrain along road pieces. */
export function ribbon(segs: Seg[], halfWidth: number, lift = 0.06) {
  const pos: number[] = [];
  const idx: number[] = [];
  for (const [ax, az, bx, bz] of segs) {
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.01) continue;
    const ux = (bx - ax) / len;
    const uz = (bz - az) / len;
    // Extend each piece slightly so consecutive pieces overlap without gaps at bends.
    const from = -0.35;
    const to = len + 0.35;
    const steps = Math.max(1, Math.ceil((to - from) / STEP));
    const base = pos.length / 3;
    for (let i = 0; i <= steps; i++) {
      const t = from + ((to - from) * i) / steps;
      const cx = ax + ux * t;
      const cz = az + uz * t;
      for (const side of [-1, 1]) {
        const x = cx - uz * halfWidth * side;
        const z = cz + ux * halfWidth * side;
        pos.push(x, heightAt(x, z) + lift, z);
      }
      if (i < steps) {
        const a = base + i * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

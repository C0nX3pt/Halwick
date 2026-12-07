export type Collider =
  | { kind: 'circle'; x: number; z: number; r: number }
  | { kind: 'rect'; x: number; z: number; hx: number; hz: number };

/** Pushes a circle at (x, z) out of every collider. Returns the corrected position. */
export function resolveColliders(x: number, z: number, r: number, colliders: Collider[]) {
  let px = x;
  let pz = z;
  for (let pass = 0; pass < 2; pass++) {
    for (const c of colliders) {
      if (c.kind === 'circle') {
        const dx = px - c.x;
        const dz = pz - c.z;
        const min = c.r + r;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min) {
          const d = Math.sqrt(d2) || 0.0001;
          px = c.x + (dx / d) * min;
          pz = c.z + (dz / d) * min;
        }
      } else {
        const cx = Math.max(c.x - c.hx, Math.min(px, c.x + c.hx));
        const cz = Math.max(c.z - c.hz, Math.min(pz, c.z + c.hz));
        const dx = px - cx;
        const dz = pz - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < r * r) {
          if (d2 > 1e-8) {
            const d = Math.sqrt(d2);
            px = cx + (dx / d) * r;
            pz = cz + (dz / d) * r;
          } else {
            const ox = c.hx - Math.abs(px - c.x);
            const oz = c.hz - Math.abs(pz - c.z);
            if (ox < oz) px = c.x + Math.sign(px - c.x || 1) * (c.hx + r);
            else pz = c.z + Math.sign(pz - c.z || 1) * (c.hz + r);
          }
        }
      }
    }
  }
  return { x: px, z: pz };
}

export function circleIntersectsRect(x: number, z: number, r: number, rx: number, rz: number, hx: number, hz: number) {
  const cx = Math.max(rx - hx, Math.min(x, rx + hx));
  const cz = Math.max(rz - hz, Math.min(z, rz + hz));
  return (x - cx) ** 2 + (z - cz) ** 2 < r * r;
}

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { heightAt } from '@/game/core/terrain';
import { useGame } from '@/game/GameContext';

const MAX = 220;
const AXIS = new THREE.Vector3(1, 1, 0).normalize();

interface Particle { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; s: number }

export function Particles() {
  const { engine } = useGame();
  const mesh = useRef<THREE.InstancedMesh>(null);
  const pool = useRef<Particle[]>([]);
  const geo = useMemo(() => new THREE.BoxGeometry(0.14, 0.14, 0.14), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff' }), []);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), c: new THREE.Color(), q: new THREE.Quaternion(), v: new THREE.Vector3(), s: new THREE.Vector3() }), []);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const white = new THREE.Color('#ffffff');
    for (let i = 0; i < MAX; i++) m.setColorAt(i, white);
    m.count = 0;
  }, []);

  useEffect(() => {
    return engine.onEvent((e) => {
      if (e.type !== 'burst' || !mesh.current) return;
      const base = heightAt(e.x, e.z) + (e.y ?? 0.8);
      for (let i = 0; i < e.count; i++) {
        let idx = pool.current.findIndex((p) => p.life <= 0);
        if (idx < 0) {
          if (pool.current.length >= MAX) idx = Math.floor(Math.random() * MAX);
          else idx = pool.current.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, s: 1 }) - 1;
        }
        const a = Math.random() * Math.PI * 2;
        const sp = 1.5 + Math.random() * 2.5;
        const max = 0.6 + Math.random() * 0.5;
        Object.assign(pool.current[idx], {
          x: e.x + Math.cos(a) * 0.3, y: base, z: e.z + Math.sin(a) * 0.3,
          vx: Math.cos(a) * sp, vy: 2.5 + Math.random() * 3, vz: Math.sin(a) * sp,
          life: max, max, s: 0.6 + Math.random() * 0.8,
        });
        mesh.current.setColorAt(idx, tmp.c.set(e.color).offsetHSL(0, 0, (Math.random() - 0.5) * 0.15));
      }
      if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    });
  }, [engine, tmp]);

  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m) return;
    let count = 0;
    const list = pool.current;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.life > 0) {
        p.life -= dt;
        p.vy -= 12 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        count = i + 1;
      }
      const k = Math.max(0, p.life / p.max) * p.s;
      tmp.v.set(p.x, p.y, p.z);
      tmp.s.setScalar(k);
      tmp.q.setFromAxisAngle(AXIS, p.life * 6);
      tmp.m.compose(tmp.v, tmp.q, tmp.s);
      m.setMatrixAt(i, tmp.m);
    }
    m.count = count;
    m.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[geo, mat, MAX]} frustumCulled={false} />;
}

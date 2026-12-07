import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DISCOVERY_BY_ID } from '@/game/config/discoveries';
import { heightAt } from '@/game/core/terrain';
import { useGame } from '@/game/GameContext';

const SLOTS = 4;
const LIFE = 2.2;

interface Burst { x: number; z: number; r: number; t: number }

/** A golden ring sweeping outward and a soft light column marking each newly found place. */
export function DiscoveryEffects() {
  const { engine } = useGame();
  const groups = useRef<(THREE.Group | null)[]>([]);
  const active = useRef<(Burst | null)[]>(Array(SLOTS).fill(null));
  const parts = useMemo(() => {
    const ring = new THREE.RingGeometry(0.82, 1, 56);
    ring.rotateX(-Math.PI / 2);
    const beam = new THREE.CylinderGeometry(0.55, 0.9, 7, 20, 1, true);
    beam.translate(0, 3.5, 0);
    const mats = Array.from({ length: SLOTS }, () => ({
      ring: new THREE.MeshBasicMaterial({ color: '#f2c94c', transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      beam: new THREE.MeshBasicMaterial({ color: '#ffe8a3', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
    }));
    return { ring, beam, mats };
  }, []);

  useEffect(() => engine.onEvent((e) => {
    if (e.type !== 'discover') return;
    const rect = DISCOVERY_BY_ID[e.id]?.rects[0];
    const r = rect ? Math.max(rect.hx, rect.hz) + 1.2 : 3.2;
    const list = active.current;
    let i = list.findIndex((b) => !b);
    if (i < 0) i = 0;
    list[i] = { x: e.x, z: e.z, r, t: engine.state.worldTime };
  }), [engine]);

  useFrame(() => {
    const now = engine.state.worldTime;
    active.current.forEach((b, i) => {
      const g = groups.current[i];
      if (!g) return;
      const k = b ? (now - b.t) / LIFE : 1;
      if (!b || k >= 1) {
        active.current[i] = null;
        g.visible = false;
        return;
      }
      g.visible = true;
      g.position.set(b.x, heightAt(b.x, b.z) + 0.15, b.z);
      const ringK = Math.min(1, k * 1.6);
      const ring = g.children[0];
      ring.scale.setScalar(b.r * (0.25 + 0.95 * (1 - Math.pow(1 - ringK, 3))));
      parts.mats[i].ring.opacity = 0.9 * (1 - ringK);
      const beam = g.children[1];
      beam.scale.set(1, 0.3 + 0.7 * Math.min(1, k * 3), 1);
      parts.mats[i].beam.opacity = 0.45 * Math.sin(Math.PI * Math.min(1, k * 1.15));
    });
  });

  return (
    <group>
      {parts.mats.map((m, i) => (
        <group key={i} ref={(el) => { groups.current[i] = el; }} visible={false}>
          <mesh geometry={parts.ring} material={m.ring} renderOrder={5} />
          <mesh geometry={parts.beam} material={m.beam} renderOrder={6} />
        </group>
      ))}
    </group>
  );
}

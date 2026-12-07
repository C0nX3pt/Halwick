import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { farmProgress } from '@/game/core/rules';
import { useGame } from '@/game/GameContext';
import { GEO, MAT } from '@/game/render/assets';

const ROWS = 5;
const PER_ROW = 8;

/** Wheat field with fence. Used for the home farm and restored farmland. */
export function Farm({ farmId, hx, hz }: { farmId: string; hx: number; hz: number }) {
  const { engine } = useGame();
  const plants = useRef<THREE.Group>(null);
  const marker = useRef<THREE.Group>(null);
  const fence = useMemo(() => {
    const posts: [number, number][] = [];
    for (let x = -hx - 0.3; x <= hx + 0.31; x += 1.05) {
      posts.push([x, -hz - 0.3]);
      if (Math.abs(x) > 0.75) posts.push([x, hz + 0.3]);
    }
    posts.push([-0.75, hz + 0.3], [0.75, hz + 0.3]);
    for (let z = -hz + 0.75; z <= hz; z += 1.05) posts.push([-hx - 0.3, z], [hx + 0.3, z]);
    return posts;
  }, [hx, hz]);

  useFrame(({ clock }) => {
    const g = plants.current;
    if (!g) return;
    const p = farmProgress(engine.state, farmId);
    const stage = engine.state.farms[farmId]?.stage ?? 'empty';
    g.visible = stage !== 'empty';
    const t = clock.elapsedTime;
    g.children.forEach((plant, i) => {
      const [stalk, head] = plant.children as THREE.Mesh[];
      stalk.scale.set(1, 0.15 + 0.85 * p, 1);
      stalk.position.y = 0.35 * (0.15 + 0.85 * p);
      head.visible = p > 0.55;
      head.position.y = 0.7 * (0.15 + 0.85 * p);
      stalk.material = p >= 1 ? MAT.wheat : MAT.sprout;
      plant.rotation.z = stage === 'ready' ? Math.sin(t * 2 + i) * 0.08 : 0;
    });
    if (marker.current) {
      marker.current.visible = stage === 'ready';
      marker.current.position.y = 2.4 + Math.sin(t * 3) * 0.2;
      marker.current.rotation.y = t * 1.5;
    }
  });

  return (
    <group>
      <mesh geometry={GEO.box} material={MAT.soilDark} position={[0, 0.02, 0]} scale={[hx * 2, 0.3, hz * 2]} receiveShadow />
      {Array.from({ length: ROWS }).map((_, r) => (
        <mesh key={r} geometry={GEO.box} material={MAT.soil} position={[0, 0.2, -hz + 0.5 + r * ((hz * 2 - 1) / (ROWS - 1))]} scale={[hx * 2 - 0.4, 0.14, 0.42]} receiveShadow />
      ))}
      <group ref={plants}>
        {Array.from({ length: ROWS * PER_ROW }).map((_, i) => {
          const r = Math.floor(i / PER_ROW);
          const c = i % PER_ROW;
          const x = -hx + 0.55 + c * ((hx * 2 - 1.1) / (PER_ROW - 1));
          const z = -hz + 0.5 + r * ((hz * 2 - 1) / (ROWS - 1));
          return (
            <group key={i} position={[x, 0.25, z]}>
              <mesh geometry={GEO.stalk} material={MAT.sprout} castShadow />
              <mesh geometry={GEO.oakBlob} material={MAT.wheat} scale={[0.09, 0.2, 0.09]} />
            </group>
          );
        })}
      </group>
      {fence.map(([x, z], i) => (
        <mesh key={i} geometry={GEO.box} material={MAT.timberRough} position={[x, 0.35, z]} scale={[0.13, 0.7, 0.13]} rotation={[0, 0, ((i % 3) - 1) * 0.05]} castShadow />
      ))}
      {[0.32, 0.56].map((y) => (
        <group key={y}>
          <mesh geometry={GEO.box} material={MAT.plank} position={[0, y, -hz - 0.3]} scale={[hx * 2 + 0.6, 0.07, 0.05]} />
          {[-1, 1].map((sx) => (
            <mesh key={sx} geometry={GEO.box} material={MAT.plank} position={[sx * (hx + 1.05) / 2, y, hz + 0.3]} scale={[hx - 0.45, 0.07, 0.05]} />
          ))}
        </group>
      ))}
      {[-1, 1].map((sx) => [0.32, 0.56].map((y) => (
        <mesh key={`s${sx}${y}`} geometry={GEO.box} material={MAT.plank} position={[sx * (hx + 0.3), y, 0]} scale={[0.05, 0.07, hz * 2 + 0.6]} />
      )))}
      <group ref={marker} visible={false}>
        <mesh geometry={GEO.oakBlob} material={MAT.gold} scale={[0.3, 0.45, 0.3]} />
      </group>
    </group>
  );
}

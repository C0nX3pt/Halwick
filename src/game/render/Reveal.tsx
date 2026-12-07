import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { useGame } from '@/game/GameContext';

const DURATION = 0.7;
const SINK = 0.5;
const START = 0.45;

/** Settles features into place (visible from the first frame) out of the ground when their discovery was made this session; anything loaded from a save just appears. */
export function Reveal({ id, children }: { id?: string; children: ReactNode }) {
  const { engine } = useGame();
  const ref = useRef<THREE.Group>(null);
  const done = useRef(!id || !engine.revealTimes.has(id));

  useFrame(() => {
    const g = ref.current;
    if (!g || done.current || !id) return;
    const k = Math.min(1, (engine.state.worldTime - (engine.revealTimes.get(id) ?? 0)) / DURATION);
    const e = 1 - Math.pow(1 - k, 3);
    g.position.y = -SINK * (1 - e);
    g.scale.set(1, START + (1 - START) * e, 1);
    if (k >= 1) done.current = true;
  });

  return (
    <group ref={ref} position-y={done.current ? 0 : -SINK} scale={done.current ? 1 : [1, START, 1]}>
      {children}
    </group>
  );
}

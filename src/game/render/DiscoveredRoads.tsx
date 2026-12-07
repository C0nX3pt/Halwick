import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DISCOVERIES, type DiscoveryDef } from '@/game/config/discoveries';
import { isDiscovered } from '@/game/core/discovery';
import { ribbon } from './ribbon';
import { useEngineSelector, useGame } from '@/game/GameContext';

const HALF_WIDTH = 1.05;
const GROW_SECONDS = 0.8;

const material = new THREE.MeshLambertMaterial({ color: '#c4a173', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });


function Road({ def }: { def: DiscoveryDef }) {
  const { engine } = useGame();
  const geo = useMemo(() => ribbon(def.roads, HALF_WIDTH), [def]);
  const mesh = useRef<THREE.Mesh>(null);
  const total = geo.index?.count ?? 0;
  const growing = useRef(engine.revealTimes.has(def.id));
  if (growing.current) geo.setDrawRange(0, 0);

  useFrame(() => {
    if (!growing.current) return;
    const k = Math.min(1, (engine.state.worldTime - (engine.revealTimes.get(def.id) ?? 0)) / GROW_SECONDS);
    geo.setDrawRange(0, Math.floor((total * k) / 6) * 6);
    if (k >= 1) growing.current = false;
  });

  return <mesh ref={mesh} geometry={geo} material={material} receiveShadow />;
}

const WITH_ROADS = DISCOVERIES.filter((d) => d.roads.length > 0);

/** Road sections that were buried under growth appear once their discovery is made. */
export function DiscoveredRoads() {
  const key = useEngineSelector((e) => WITH_ROADS.map((d) => (isDiscovered(e.state, d.id) ? 1 : 0)).join(''));
  const shown = useMemo(() => WITH_ROADS.filter((_, i) => key[i] === '1'), [key]);
  return (
    <group>
      {shown.map((d) => <Road key={d.id} def={d} />)}
    </group>
  );
}

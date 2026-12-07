import { useLayoutEffect, useMemo, useRef } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type * as THREE from 'three';
import type { Appearance } from '@/game/config/appearance';
import { CharacterModel, useRig } from './models/Character';

type Framing = 'full' | 'bust';

const FRAMES: Record<Framing, { pos: [number, number, number]; target: [number, number, number] }> = {
  full: { pos: [0, 1.5, 5.4], target: [0, 1.08, 0] },
  bust: { pos: [0.35, 1.95, 1.75], target: [0, 1.62, 0] },
};

function Aim({ framing }: { framing: Framing }) {
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    camera.lookAt(...FRAMES[framing].target);
  }, [camera, framing]);
  return null;
}

function Figure({ appearance, spin, animate }: { appearance: Appearance; spin: React.MutableRefObject<number>; animate: boolean }) {
  const root = useRef<THREE.Group>(null);
  const rig = useRig();
  const t = useRef(0);
  useFrame((_, dt) => {
    const g = root.current;
    if (!g) return;
    g.rotation.y += (spin.current - g.rotation.y) * Math.min(1, dt * 12);
    if (!animate) return;
    t.current += dt;
    const r = rig.current;
    if (r.body) r.body.position.y = Math.sin(t.current * 2) * 0.015;
    if (r.armL) r.armL.rotation.x = Math.sin(t.current * 1.6) * 0.05;
    if (r.armR) r.armR.rotation.x = -Math.sin(t.current * 1.6) * 0.05;
  });
  return (
    <group ref={root} rotation={[0, spin.current, 0]}>
      <CharacterModel rig={rig} appearance={appearance} />
    </group>
  );
}

/** Lightweight stage for the player's hero. Interactive previews can be dragged to rotate. */
export function CharacterPreview({ appearance, framing = 'full', interactive = false }: { appearance: Appearance; framing?: Framing; interactive?: boolean }) {
  const spin = useRef(framing === 'bust' ? -0.35 : -0.4);
  const f = FRAMES[framing];
  const last = useRef(0);
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .enabled(interactive)
        .onBegin(() => (last.current = 0))
        .onUpdate((e) => {
          spin.current += (e.translationX - last.current) * 0.012;
          last.current = e.translationX;
        }),
    [interactive],
  );

  const canvas = (
      <Canvas
        frameloop={interactive ? 'always' : 'demand'}
        dpr={[1, interactive ? 1.75 : 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
        camera={{ fov: 30, near: 0.1, far: 30, position: f.pos }}
      >
        <Aim framing={framing} />
        <hemisphereLight args={['#fff4dc', '#3a4b6e', 1.1]} />
        <directionalLight position={[2.5, 4, 3]} intensity={1.6} color="#fff1d6" />
        <directionalLight position={[-3, 2, -2]} intensity={0.45} color="#9fb6ff" />
        <directionalLight position={[0, 0.6, 4]} intensity={0.7} color="#ffe9cc" />
        <Figure appearance={appearance} spin={spin} animate={interactive} />
      </Canvas>
  );
  return (
    <GestureDetector gesture={pan}>
      <View style={{ flex: 1, width: '100%', height: '100%' }} collapsable={false} pointerEvents={interactive ? 'box-only' : 'none'}>
        {canvas}
      </View>
    </GestureDetector>
  );
}

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BALANCE } from '@/game/config/balance';
import { walkHeightAt } from '@/game/core/terrain';
import { GameContext, useGame, type GameServices } from '@/game/GameContext';
import { ConstructionSites } from './ConstructionSites';
import { Decorations } from './Decorations';
import { DiscoveredRoads } from './DiscoveredRoads';
import { PathProjects } from './PathProjects';
import { DiscoveryEffects } from './DiscoveryEffects';
import { Particles } from './Particles';
import { Player } from './Player';
import { ResourceNodes } from './ResourceNodes';
import { Terrain } from './Terrain';
import { WorldStructures } from './WorldStructures';

function GameLoop() {
  const { engine } = useGame();
  useFrame((_, dt) => engine.update(dt));
  return null;
}

function CameraRig() {
  const { engine, cameraRef } = useGame();
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const focus = useRef(new THREE.Vector3());
  const ready = useRef(false);

  useEffect(() => {
    cameraRef.current = camera;
  }, [camera, cameraRef]);

  useEffect(() => engine.onEvent((e) => {
    if (e.type === 'teleport') ready.current = false;
  }), [engine]);

  useFrame((_, dt) => {
    const p = engine.state.player;
    const { height, distance, lookAhead, followSharpness, fov, minHalfWidth, maxFit } = BALANCE.camera;
    const halfH = Math.tan(((fov / 2) * Math.PI) / 180);
    const aspect = size.width / Math.max(1, size.height);
    const fit = Math.min(maxFit, Math.max(1, minHalfWidth / (Math.hypot(height, distance) * halfH * aspect)));
    const zoom = engine.state.settings.zoom * fit;
    const target = new THREE.Vector3(p.x, walkHeightAt(p.x, p.z) * 0.5, p.z - lookAhead * fit);
    if (!ready.current) {
      focus.current.copy(target);
      ready.current = true;
    } else {
      focus.current.lerp(target, 1 - Math.exp(-followSharpness * Math.min(dt, 0.1)));
    }
    camera.position.set(focus.current.x, focus.current.y + height * zoom, focus.current.z + distance * zoom);
    camera.lookAt(focus.current);
  });
  return null;
}

function Lighting() {
  const { engine } = useGame();
  const light = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (light.current) light.current.target = target;
  }, [target]);

  useFrame(() => {
    const p = engine.state.player;
    const l = light.current;
    if (!l) return;
    const sx = Math.round(p.x);
    const sz = Math.round(p.z - 4);
    l.position.set(sx + 14, 26, sz + 10);
    target.position.set(sx, 0, sz);
    target.updateMatrixWorld();
  });

  return (
    <>
      <hemisphereLight args={['#fff4dc', '#6f9a52', 1.05]} />
      <ambientLight intensity={0.25} color="#ffe9c9" />
      <directionalLight
        ref={light}
        color="#ffe0b0"
        intensity={1.7}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-near={1}
        shadow-camera-far={70}
        shadow-bias={-0.0008}
        shadow-normalBias={0.03}
      />
      <primitive object={target} />
    </>
  );
}

/** Reports once the world has actually drawn, so the loading screen can lift. */
function ReadySignal({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 2) onReady();
  });
  return null;
}

export function GameCanvas({ services, onReady }: { services: GameServices; onReady: () => void }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ fov: BALANCE.camera.fov, near: 0.5, far: 160, position: [0, 20, 20] }}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
    >
      <GameContext.Provider value={services}>
        <color attach="background" args={['#bfe2ee']} />
        <fog attach="fog" args={['#cfe6e8', 48, 105]} />
        <GameLoop />
        <CameraRig />
        <Lighting />
        <Terrain />
        <Decorations />
        <DiscoveredRoads />
        <PathProjects />
        <WorldStructures />
        <ConstructionSites />
        <ResourceNodes />
        <Player />
        <Particles />
        <DiscoveryEffects />
        <ReadySignal onReady={onReady} />
      </GameContext.Provider>
    </Canvas>
  );
}

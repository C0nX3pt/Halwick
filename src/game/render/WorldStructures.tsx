import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BANNER, BANNER_DISCOVERY, HIDDEN_EXIT } from '@/game/config/discoveries';
import { BANNER_DISPLAY, BRIDGE, OLD_COTTAGE, OLD_MAN_SPOT } from '@/game/config/world';
import { exitHidden, isDiscovered } from '@/game/core/discovery';
import { bannerDisplayed } from '@/game/core/story';
import { heightAt } from '@/game/core/terrain';
import { useEngineSelector, useGame } from '@/game/GameContext';
import { GEO, MAT, tint } from './assets';
import { CharacterModel, useRig } from './models/Character';
import { House } from './models/Architecture';
import { Landmarks } from './Landmarks';
import { Reveal } from './Reveal';

function Bridge() {
  const unlocked = useEngineSelector((e) => e.state.territories.northMeadow.unlocked);
  const hidden = useEngineSelector((e) => exitHidden(e.state, 'northMeadow'));
  const half = BRIDGE.length / 2;
  const w = BRIDGE.width;
  if (hidden) return null;
  return (
    <Reveal id={HIDDEN_EXIT.northMeadow}>
    <group position={[BRIDGE.x, 0, BRIDGE.z]}>
      {[-1, 1].map((sz) => (
        <mesh key={sz} geometry={GEO.box} material={MAT.stone} position={[0, -0.4, sz * (half - 0.6)]} scale={[w + 0.8, 1.2, 1.4]} castShadow receiveShadow />
      ))}
      <mesh geometry={GEO.box} material={MAT.stoneDark} position={[0, -0.75, 0]} scale={[w - 0.6, 0.9, 1.6]} />
      {unlocked ? (
        <mesh geometry={GEO.box} material={MAT.woodLight} position={[0, 0, 0]} scale={[w, 0.36, BRIDGE.length]} receiveShadow castShadow />
      ) : (
        <>
          <mesh geometry={GEO.box} material={MAT.woodLight} position={[0, 0, -half + 1.6]} scale={[w, 0.36, 3.2]} receiveShadow castShadow />
          <mesh geometry={GEO.box} material={MAT.woodLight} position={[0, -0.05, half - 1.3]} scale={[w, 0.36, 2.6]} receiveShadow castShadow />
          <mesh geometry={GEO.box} material={MAT.wood} position={[0.5, -0.3, 0.2]} rotation={[0.5, 0.3, 0.2]} scale={[1.2, 0.12, 0.5]} />
        </>
      )}
      {[-1, 1].map((sx) => (
        <group key={`rail${sx}`}>
          <mesh geometry={GEO.box} material={MAT.stone} position={[sx * (w / 2 + 0.1), 0.35, -half / 2 - 0.4]} scale={[0.3, 0.5, unlocked ? half + 0.6 : half - 0.8]} castShadow />
          <mesh geometry={GEO.box} material={MAT.stone} position={[sx * (w / 2 + 0.1), 0.35, half / 2 + 0.4]} scale={[0.3, 0.5, unlocked ? half + 0.6 : half - 1.2]} castShadow />
        </group>
      ))}
      {!unlocked && (
        <group position={[0, heightAt(0, -25.1) - 0, 4.0]}>
          {[-1.4, 0, 1.4].map((x) => (
            <mesh key={x} geometry={GEO.box} material={MAT.timber} position={[x, 0.6, 0]} scale={[0.14, 1.2, 0.14]} castShadow />
          ))}
          <mesh geometry={GEO.box} material={MAT.wood} position={[0, 0.75, 0.08]} rotation={[0, 0, 0.35]} scale={[3.6, 0.18, 0.06]} castShadow />
          <mesh geometry={GEO.box} material={MAT.wood} position={[0, 0.75, 0.1]} rotation={[0, 0, -0.35]} scale={[3.6, 0.18, 0.06]} castShadow />
          <mesh geometry={GEO.box} material={MAT.awningA} position={[0, 1.35, 0.1]} scale={[1, 0.4, 0.05]} />
        </group>
      )}
      {unlocked &&
        [-1, 1].map((sx) => (
          <group key={`b${sx}`} position={[sx * (w / 2 + 0.1), 0, half - 0.3]}>
            <mesh geometry={GEO.cylinder} material={MAT.timber} position={[0, 1.2, 0]} scale={[0.06, 2, 0.06]} />
            <mesh geometry={GEO.box} material={MAT.roofGreen} position={[0, 1.7, 0.03]} scale={[0.04, 0.8, 0.5]} />
          </group>
        ))}
    </group>
    </Reveal>
  );
}

function InteractionMarker() {
  const { engine } = useGame();
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    const it = engine.interaction;
    m.visible = !!it && it.kind !== 'site' && it.kind !== 'npc' && !engine.dialogue;
    if (!it) return;
    const pulse = 1 + Math.sin(clock.elapsedTime * 4) * 0.06;
    m.position.set(it.x, heightAt(it.x, it.z) + 0.08, it.z);
    m.scale.setScalar((it.kind === 'area' ? 1.4 : 2.4) * pulse);
  });
  return <mesh ref={ref} geometry={GEO.ring} material={MAT.ring} rotation={[-Math.PI / 2, 0, 0]} visible={false} />;
}

/** The weathered home the Old Man kept standing: mossy roof, patched walls, a woodpile and his garden path. */
function OldCottage() {
  const { x, z, rot } = OLD_COTTAGE;
  return (
    <group position={[x, heightAt(x, z), z]} rotation={[0, rot, 0]}>
      <House w={3} d={2.6} h={1.7} stage={0} variant={1} roof={MAT.thatchDark} />
      {[[-0.9, 0.2], [0.6, -0.5], [0.1, 0.7]].map(([dx, dz], i) => (
        <mesh key={i} geometry={GEO.oakBlob} material={MAT.moss} position={[dx, 2.75 - Math.abs(dz) * 0.7, dz]} scale={[0.5, 0.14, 0.4]} />
      ))}
      <mesh geometry={GEO.box} material={MAT.rubbleWood} position={[-0.4, 1.3, 1.32]} rotation={[0, 0, 0.2]} scale={[0.5, 0.3, 0.04]} />
      <group position={[-2.1, 0, 0.4]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} geometry={GEO.cylinder} material={MAT.wood} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.18 + i * 0.28, (i % 2) * 0.12]} scale={[0.15, 1, 0.15]} castShadow />
        ))}
      </group>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={`p${i}`} geometry={GEO.cylinder} material={MAT.stone} position={[0.15 * Math.sin(i), 0.04, 1.9 + i * 0.75]} scale={[0.34, 0.08, 0.3]} receiveShadow />
      ))}
    </group>
  );
}

function SpeakMarker() {
  const { engine } = useGame();
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    g.visible = engine.oldManWishesToSpeak() && !engine.dialogue;
    g.position.y = 2.35 + Math.sin(clock.elapsedTime * 3) * 0.08;
    g.rotation.y = clock.elapsedTime * 1.5;
  });
  return (
    <group ref={ref} visible={false}>
      <mesh geometry={GEO.box} material={MAT.gold} position={[0, 0.18, 0]} scale={[0.1, 0.3, 0.1]} />
      <mesh geometry={GEO.sphere} material={MAT.gold} position={[0, -0.08, 0]} scale={0.065} />
    </group>
  );
}

/** A stooped, white-haired elder with a walking staff who turns to greet anyone nearby. */
function OldMan() {
  const { engine } = useGame();
  const rig = useRig();
  const root = useRef<THREE.Group>(null);
  const robe = useMemo(() => tint('#6f5a45'), []);
  const hair = useMemo(() => tint('#e4e0d6'), []);
  const { x, z, rot } = OLD_MAN_SPOT;
  useFrame(({ clock }, dt) => {
    const r = rig.current;
    const g = root.current;
    if (!r.body || !g) return;
    const t = clock.elapsedTime;
    const p = engine.state.player;
    const near = Math.hypot(p.x - x, p.z - z) < 7;
    const want = near ? Math.atan2(p.x - x, p.z - z) : rot;
    let d = want - g.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    g.rotation.y += d * (1 - Math.exp(-4 * dt));
    r.body.position.y = Math.sin(t * 1.3) * 0.01;
    if (r.torso) r.torso.rotation.x = 0.16;
    if (r.armL) r.armL.rotation.x = -0.5;
    if (r.armR) r.armR.rotation.x = engine.dialogue && engine.dialogue.id !== 'merchant' ? -0.6 + Math.sin(t * 3) * 0.25 : Math.sin(t * 0.8) * 0.05;
  });
  return (
    <group position={[x, heightAt(x, z), z]}>
      <group ref={root} rotation={[0, rot, 0]} scale={0.94}>
        <CharacterModel rig={rig} tunic={robe} hat={hair} backpack={false} />
        <mesh geometry={GEO.cylinder} material={MAT.trunk} position={[-0.42, 0.75, 0.32]} rotation={[0.12, 0, 0.05]} scale={[0.04, 1.5, 0.04]} castShadow />
        <mesh geometry={GEO.box} material={hair} position={[0, 1.38, 0.2]} scale={[0.22, 0.16, 0.08]} />
      </group>
      <SpeakMarker />
    </group>
  );
}

/** The travelling merchant: walks in along the trail, then keeps his stall at the marketplace. */
function Merchant() {
  const { engine } = useGame();
  const rig = useRig();
  const root = useRef<THREE.Group>(null);
  const coat = useMemo(() => new THREE.MeshLambertMaterial({ color: '#b5674a', flatShading: true }), []);
  const last = useRef({ x: 0, z: 0 });
  useFrame(({ clock }) => {
    const g = root.current;
    const r = rig.current;
    if (!g) return;
    const at = engine.merchantPosition();
    g.visible = !!at && engine.currentTerritory === 'home';
    if (!at || !r.body) return;
    const moving = Math.hypot(at.x - last.current.x, at.z - last.current.z) > 0.001;
    last.current = { x: at.x, z: at.z };
    g.position.set(at.x, heightAt(at.x, at.z), at.z);
    g.rotation.y = at.rot;
    const t = clock.elapsedTime;
    const swing = moving ? Math.sin(t * 9) * 0.6 : 0;
    if (r.legL) r.legL.rotation.x = swing;
    if (r.legR) r.legR.rotation.x = -swing;
    if (r.armL) r.armL.rotation.x = -swing * 0.6;
    if (r.armR) r.armR.rotation.x = moving ? swing * 0.6 : -0.3 + Math.sin(t * 1.6) * 0.15;
    r.body.position.y = moving ? Math.abs(Math.sin(t * 9)) * 0.05 : Math.sin(t * 2) * 0.015;
  });
  return (
    <group ref={root} visible={false}>
      <CharacterModel rig={rig} tunic={coat} hat={MAT.awningA} backpack />
    </group>
  );
}

/** The tattered royal banner: lies where it was found until the Old Man explains it, then flies by his cottage. */
function RoyalBanner() {
  const found = useEngineSelector((e) => isDiscovered(e.state, BANNER_DISCOVERY));
  const displayed = useEngineSelector((e) => bannerDisplayed(e.state));
  if (!found) return null;
  const spot = displayed ? BANNER_DISPLAY : BANNER;
  return (
    <Reveal id={displayed ? undefined : BANNER_DISCOVERY}>
      <group position={[spot.x, heightAt(spot.x, spot.z), spot.z]} rotation={[0, spot.rot, displayed ? 0 : 0.28]}>
        {displayed && <mesh geometry={GEO.cylinder} material={MAT.stoneDark} position={[0, 0.12, 0]} scale={[0.4, 0.24, 0.4]} receiveShadow />}
        <mesh geometry={GEO.cylinder} material={MAT.timber} position={[0, 1.4, 0]} scale={[0.06, 2.8, 0.06]} castShadow />
        <mesh geometry={GEO.box} material={MAT.timber} position={[0.45, 2.7, 0]} scale={[1, 0.06, 0.06]} />
        <group position={[0.45, 2.05, 0.02]}>
          <mesh geometry={GEO.box} material={MAT.royalBlue} scale={[0.86, 1.2, 0.03]} castShadow />
          {[-0.3, 0, 0.3].map((dx, i) => (
            <mesh key={dx} geometry={GEO.box} material={MAT.royalBlueDark} position={[dx, -0.66 - (i % 2) * 0.05, 0]} rotation={[0, 0, Math.PI / 4]} scale={[0.18, 0.18, 0.028]} />
          ))}
          <mesh geometry={GEO.box} material={MAT.gold} position={[0, -0.12, 0.025]} scale={[0.07, 0.42, 0.01]} />
          <mesh geometry={GEO.sphere} material={MAT.gold} position={[0, 0.2, 0.025]} scale={[0.26, 0.2, 0.01]} />
          {[-0.12, 0.12].map((dx) => (
            <mesh key={dx} geometry={GEO.box} material={MAT.gold} position={[dx, -0.32, 0.025]} rotation={[0, 0, dx > 0 ? -0.7 : 0.7]} scale={[0.16, 0.035, 0.01]} />
          ))}
        </group>
      </group>
    </Reveal>
  );
}

export function WorldStructures() {
  return (
    <group>
      <OldCottage />
      <OldMan />
      <Merchant />
      <RoyalBanner />
      <Bridge />
      <Landmarks />
      <InteractionMarker />
    </group>
  );
}

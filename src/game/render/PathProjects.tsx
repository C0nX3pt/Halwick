import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mulberry32 } from '@/game/core/noise';
import { PATH_PROJECTS, pathHalfWidth, pathSite, type PathProjectDef, type PathStyle } from '@/game/config/paths';
import type { Seg } from '@/game/config/world';
import { isDiscovered } from '@/game/core/discovery';
import type { GameState } from '@/game/core/types';
import { heightAt } from '@/game/core/terrain';
import { useEngineSelector, useGame } from '@/game/GameContext';
import { ribbon } from './ribbon';
import { GEO, MAT } from './assets';

const overlay = (color: string, factor: number, extra: THREE.MeshLambertMaterialParameters = {}) =>
  new THREE.MeshLambertMaterial({ color, polygonOffset: true, polygonOffsetFactor: factor, polygonOffsetUnits: factor, ...extra });

const TRACE = overlay('#8d7350', -3, { transparent: true, opacity: 0.45, depthWrite: false });
// Main roads draw over the lanes that join them, so junctions read as one surface.
const BASE: Record<PathStyle, THREE.Material> = {
  cobble: overlay('#8f8b82', -4),
  rustic: overlay('#a08f74', -4),
  timber: overlay('#6f5136', -4),
};
const MAIN_BASE = overlay('#8f8b82', -5);
const ROPE = new THREE.MeshLambertMaterial({ color: '#e8dcc0' });
const PIECE: Record<PathStyle, THREE.Material> = {
  cobble: new THREE.MeshLambertMaterial({ color: '#b4aea2', flatShading: true }),
  rustic: new THREE.MeshLambertMaterial({ color: '#c2b49a', flatShading: true }),
  timber: new THREE.MeshLambertMaterial({ color: '#9a7148', flatShading: true }),
};

/** Stones or planks laid along the strip, seeded per path so they never shuffle between visits. */
function pieces(p: PathProjectDef, segs: Seg[]) {
  const hw = pathHalfWidth(p);
  const rand = mulberry32(p.id.length * 7919 + p.id.charCodeAt(5) * 131);
  const out: { x: number; z: number; rot: number; sx: number; sz: number }[] = [];
  const along = p.style === 'timber' ? 0.42 : p.style === 'cobble' ? 0.5 : 0.85;
  for (const [ax, az, bx, bz] of segs) {
    const len = Math.hypot(bx - ax, bz - az);
    const ux = (bx - ax) / len;
    const uz = (bz - az) / len;
    const ang = Math.atan2(ux, uz);
    for (let t = 0; t < len; t += along) {
      const cx = ax + ux * t;
      const cz = az + uz * t;
      if (p.style === 'timber') {
        out.push({ x: cx, z: cz, rot: ang, sx: hw * 1.9, sz: 0.32 });
        continue;
      }
      const across = (p.style === 'cobble' ? [-0.5, 0, 0.5] : [-0.3, 0.32]).map((k) => (k * hw) / 0.75);
      for (const k of across) {
        const off = k + (rand() - 0.5) * 0.14;
        const size = p.style === 'cobble' ? 0.36 + rand() * 0.08 : 0.5 + rand() * 0.22;
        out.push({ x: cx - uz * off, z: cz + ux * off, rot: rand() * Math.PI, sx: size, sz: size * (0.75 + rand() * 0.3) });
      }
    }
  }
  return out;
}

/** Stretches whose overgrown road is uncovered; on a migrated save a paved project may still reach under growth. */
const visibleSegs = (s: GameState, def: PathProjectDef) => def.parts.filter((x) => !x.requires || isDiscovered(s, x.requires)).flatMap((x) => x.segs);

/** Remounted (by key) whenever another of its stretches is uncovered. */
function BuiltPath({ def }: { def: PathProjectDef }) {
  const { engine } = useGame();
  const segs = useMemo(() => visibleSegs(engine.state, def), [engine, def]);
  const hw = pathHalfWidth(def);
  const base = useMemo(() => ribbon(segs, hw, def.main ? 0.08 : 0.075), [segs, hw, def.main]);
  const list = useMemo(() => pieces(def, segs), [def, segs]);
  const inst = useRef<THREE.InstancedMesh>(null);
  const group = useRef<THREE.Group>(null);
  const bornAt = engine.revealTimes.get(`${def.id}:built`);

  useLayoutEffect(() => {
    const m = inst.current;
    if (!m) return;
    const o = new THREE.Object3D();
    list.forEach((s, i) => {
      o.position.set(s.x, heightAt(s.x, s.z) + 0.07, s.z);
      o.rotation.set(0, s.rot, 0);
      o.scale.set(s.sx, 0.06, s.sz);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [list]);

  useFrame(() => {
    if (bornAt === undefined || !group.current) return;
    const k = Math.min(1, (engine.state.worldTime - bornAt) / 0.6);
    group.current.position.y = -0.08 * (1 - k);
  });

  return (
    <group ref={group}>
      <mesh geometry={base} material={def.main ? MAIN_BASE : BASE[def.style]} receiveShadow />
      <instancedMesh ref={inst} args={[GEO.box, PIECE[def.style], list.length]} receiveShadow />
    </group>
  );
}

/** Work site: a low stack of the paving material beside a short stake tied with a pale cord, kept small next to building signs. */
function PavingMarker({ def }: { def: PathProjectDef }) {
  const at = pathSite(def);
  const pulse = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (pulse.current) (pulse.current.material as THREE.MeshBasicMaterial).opacity = 0.14 + Math.sin(clock.elapsedTime * 2) * 0.06;
  });
  const m = PIECE[def.style];
  return (
    <group position={[at.x, heightAt(at.x, at.z), at.z]}>
      <mesh geometry={GEO.box} material={m} position={[-0.12, 0.07, 0]} scale={[0.42, 0.12, 0.32]} rotation={[0, 0.3, 0]} castShadow />
      <mesh geometry={GEO.box} material={m} position={[0.22, 0.07, 0.12]} scale={[0.36, 0.12, 0.3]} rotation={[0, -0.4, 0]} castShadow />
      <mesh geometry={GEO.box} material={m} position={[0.04, 0.19, 0.04]} scale={[0.34, 0.11, 0.28]} rotation={[0, 0.9, 0]} castShadow />
      <mesh geometry={GEO.box} material={MAT.timberRough} position={[0.5, 0.3, -0.25]} scale={[0.07, 0.6, 0.07]} castShadow />
      <mesh geometry={GEO.box} material={ROPE} position={[0.5, 0.5, -0.25]} scale={[0.11, 0.06, 0.11]} />
      <mesh ref={pulse} geometry={GEO.cylinder} position={[0, 0.03, 0]} scale={[1.1, 0.01, 1.1]}>
        <meshBasicMaterial color="#f3e3b5" transparent opacity={0.15} depthWrite={false} />
      </mesh>
    </group>
  );
}

function FoundPath({ def }: { def: PathProjectDef }) {
  const { engine } = useGame();
  const hw = pathHalfWidth(def);
  const trace = useMemo(() => ribbon(visibleSegs(engine.state, def), hw * 0.8, 0.065), [engine, def, hw]);
  return (
    <group>
      <mesh geometry={trace} material={TRACE} />
      <PavingMarker def={def} />
    </group>
  );
}

/** Optional paving: a faint worn trace once uncovered, a finished path once paved. */
export function PathProjects() {
  const key = useEngineSelector((e) =>
    PATH_PROJECTS.map((p) => `${e.state.paths[p.id]?.built ? 2 : e.state.paths[p.id]?.found ? 1 : 0}${p.parts.filter((x) => !x.requires || isDiscovered(e.state, x.requires)).length}`).join('|'),
  );
  const states = key.split('|');
  return (
    <group>
      {PATH_PROJECTS.map((p, i) =>
        states[i][0] === '2' ? <BuiltPath key={`${p.id}${states[i]}`} def={p} /> : states[i][0] === '1' ? <FoundPath key={`${p.id}${states[i]}`} def={p} /> : null,
      )}
    </group>
  );
}

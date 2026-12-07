import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { walkHeightAt } from '@/game/core/terrain';
import { useGame } from '@/game/GameContext';
import { CharacterModel, useRig } from './models/Character';

const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function Player() {
  const { engine } = useGame();
  const root = useRef<THREE.Group>(null);
  const rig = useRig();
  const walkPhase = useRef(0);
  const time = useRef(0);

  useFrame((_, dt) => {
    const g = root.current;
    const r = rig.current;
    if (!g || !r.body || !r.torso || !r.legL || !r.legR || !r.armL || !r.armR) return;
    const p = engine.state.player;
    const pr = engine.player;
    time.current += dt;
    g.position.set(p.x, walkHeightAt(p.x, p.z), p.z);
    g.rotation.y = p.rot;

    const moving = pr.speed > 0.4;
    walkPhase.current += dt * pr.speed * 2.1;
    const w = Math.sin(walkPhase.current);
    const k = Math.min(1, dt * 14);

    let legL = 0, legR = 0, armL = 0, armR = 0, armRz = 0, torsoX = 0, bob = 0;
    if (moving) {
      legL = w * 0.75;
      legR = -w * 0.75;
      armL = -w * 0.6;
      armR = w * 0.6;
      bob = Math.abs(Math.cos(walkPhase.current)) * 0.07;
    } else {
      bob = Math.sin(time.current * 2) * 0.015;
    }

    const phase = pr.strikePhase;
    if (pr.action === 'chop' || pr.action === 'mine') {
      const windEnd = 0.72;
      const swing = phase < windEnd ? lerp(-0.6, -2.8, ease(phase / windEnd)) : lerp(-2.8, -0.4, (phase - windEnd) / (1 - windEnd));
      armR = swing;
      armL = moving ? armL : swing * 0.6;
      armRz = pr.action === 'chop' ? 0.25 : 0.05;
      torsoX = phase < windEnd ? -0.08 : 0.25 * ((phase - windEnd) / (1 - windEnd));
    } else if (pr.action === 'pick') {
      armR = -0.9 + Math.sin(time.current * 10) * 0.25;
      armL = -0.8 - Math.sin(time.current * 10) * 0.25;
      torsoX = 0.4;
    }

    r.legL.rotation.x = lerp(r.legL.rotation.x, legL, k);
    r.legR.rotation.x = lerp(r.legR.rotation.x, legR, k);
    const armK = pr.action === 'chop' || pr.action === 'mine' ? 1 : k;
    r.armL.rotation.x = lerp(r.armL.rotation.x, armL, armK);
    r.armR.rotation.x = lerp(r.armR.rotation.x, armR, armK);
    r.armR.rotation.z = lerp(r.armR.rotation.z, armRz, k);
    r.torso.rotation.x = lerp(r.torso.rotation.x, torsoX, k);
    r.body.position.y = bob;

    if (r.axe) r.axe.visible = pr.tool === 'axe';
    if (r.pickaxe) r.pickaxe.visible = pr.tool === 'pickaxe';
  });

  return (
    <group ref={root}>
      <CharacterModel rig={rig} appearance={engine.state.character.appearance} />
    </group>
  );
}

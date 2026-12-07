import { useRef, type MutableRefObject } from 'react';
import type * as THREE from 'three';
import { EYE_COLORS, HAIR_COLORS, SKIN_TONES, type Appearance } from '@/game/config/appearance';
import { GEO, MAT, tint } from '@/game/render/assets';
import { Eyes, Face, Hair } from './CharacterParts';

export interface Rig {
  body: THREE.Group | null;
  torso: THREE.Group | null;
  legL: THREE.Group | null;
  legR: THREE.Group | null;
  armL: THREE.Group | null;
  armR: THREE.Group | null;
  axe: THREE.Group | null;
  pickaxe: THREE.Group | null;
}

export function useRig() {
  return useRef<Rig>({ body: null, torso: null, legL: null, legR: null, armL: null, armR: null, axe: null, pickaxe: null });
}

interface Props {
  rig: MutableRefObject<Rig>;
  tunic?: THREE.Material;
  hat?: THREE.Material;
  backpack?: boolean;
  /** Player look; villagers omit it and keep their simple capped head. */
  appearance?: Appearance;
}

/** Original low-poly villager built from shared primitives. Faces +z. Appearance only swaps head pieces and colours. */
export function CharacterModel({ rig, tunic = MAT.tunic, hat = MAT.hair, backpack = true, appearance }: Props) {
  const r = rig.current;
  const skin = appearance ? tint(SKIN_TONES[appearance.skin].color) : MAT.skin;
  const hair = appearance ? tint(HAIR_COLORS[appearance.hairColor].color) : hat;
  const eye = appearance ? tint(EYE_COLORS[appearance.eyeColor].color) : MAT.boot;
  const female = appearance?.body === 'female';
  const shoulder = female ? 0.36 : 0.39;
  return (
    <group ref={(g) => (r.body = g)}>
      {([-1, 1] as const).map((side) => (
        <group key={side} ref={(g) => (side < 0 ? (r.legL = g) : (r.legR = g))} position={[side * 0.15, 0.72, 0]}>
          <mesh geometry={GEO.box} material={MAT.trousers} position={[0, -0.3, 0]} scale={[0.2, 0.6, 0.22]} castShadow />
          <mesh geometry={GEO.box} material={MAT.boot} position={[0, -0.65, 0.04]} scale={[0.22, 0.16, 0.3]} castShadow />
        </group>
      ))}
      <group ref={(g) => (r.torso = g)} position={[0, 0.75, 0]}>
        <mesh geometry={GEO.box} material={tunic} position={[0, 0.36, 0]} scale={[female ? 0.54 : 0.6, 0.72, 0.38]} castShadow />
        {female && <mesh geometry={GEO.box} material={tunic} position={[0, -0.12, 0]} scale={[0.62, 0.34, 0.42]} castShadow />}
        <mesh geometry={GEO.box} material={MAT.leather} position={[0, 0.06, 0]} scale={[0.63, 0.1, 0.41]} />
        <mesh geometry={GEO.box} material={MAT.gold} position={[0, 0.06, 0.21]} scale={[0.1, 0.08, 0.02]} />
        <mesh geometry={GEO.sphere} material={skin} position={[0, 0.98, 0]} scale={0.27} castShadow />
        <Eyes style={appearance?.eyes ?? 0} mat={eye} skin={skin} />
        <Hair body={appearance?.body ?? 'male'} style={appearance?.hair ?? 0} mat={hair} />
        {appearance && <Face body={appearance.body} style={appearance.face} hair={hair} />}
        {backpack && (
          <group position={[0, 0.42, -0.28]}>
            <mesh geometry={GEO.box} material={MAT.leather} scale={[0.46, 0.52, 0.2]} castShadow />
            <mesh geometry={GEO.box} material={MAT.wood} position={[0, 0.3, 0]} scale={[0.5, 0.08, 0.22]} />
            <mesh geometry={GEO.cylinder} material={MAT.cloth} position={[0, 0.36, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.09, 0.5, 0.09]} />
          </group>
        )}
        {([-1, 1] as const).map((side) => (
          <group key={side} ref={(g) => (side < 0 ? (r.armL = g) : (r.armR = g))} position={[side * shoulder, 0.66, 0]}>
            <mesh geometry={GEO.box} material={tunic} position={[0, -0.24, 0]} scale={[0.16, 0.5, 0.18]} castShadow />
            <mesh geometry={GEO.sphere} material={skin} position={[0, -0.54, 0]} scale={0.09} />
            {side > 0 && (
              <group position={[0, -0.56, 0.02]} rotation={[0.6, 0, 0]}>
                <group ref={(g) => (r.axe = g)} visible={false}>
                  <mesh geometry={GEO.cylinder} material={MAT.wood} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.3]} scale={[0.035, 0.75, 0.035]} />
                  <mesh geometry={GEO.box} material={MAT.stoneDark} position={[0, 0.1, 0.62]} scale={[0.06, 0.26, 0.18]} />
                </group>
                <group ref={(g) => (r.pickaxe = g)} visible={false}>
                  <mesh geometry={GEO.cylinder} material={MAT.wood} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.3]} scale={[0.035, 0.75, 0.035]} />
                  <mesh geometry={GEO.box} material={MAT.stone} position={[0, 0, 0.66]} scale={[0.06, 0.5, 0.08]} rotation={[0.25, 0, 0]} />
                </group>
              </group>
            )}
          </group>
        ))}
      </group>
    </group>
  );
}

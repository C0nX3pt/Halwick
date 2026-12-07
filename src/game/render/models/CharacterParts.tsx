import type * as THREE from 'three';
import type { BodyType } from '@/game/config/appearance';
import { GEO, tint } from '@/game/render/assets';

/** Modular head pieces in torso space. The head is a 0.27 sphere centred at y 0.98. */

const glint = tint('#fdf9f0');
const freckle = tint('#b9774f');
const blush = tint('#e08a7a');
const mark = tint('#3e2b1e');

function Cap({ mat }: { mat: THREE.Material }) {
  return <mesh geometry={GEO.sphere} material={mat} position={[0, 1.12, -0.03]} scale={[0.29, 0.18, 0.29]} castShadow />;
}

export function Hair({ body, style, mat }: { body: BodyType; style: number; mat: THREE.Material }) {
  const key = `${body}-${style}`;
  return (
    <group>
      <Cap mat={mat} />
      {key === 'male-0' && <mesh geometry={GEO.cone} material={mat} position={[0, 1.3, -0.06]} scale={[0.14, 0.22, 0.14]} rotation={[-0.4, 0, 0]} />}
      {key === 'male-2' && (
        <>
          <mesh geometry={GEO.box} material={mat} position={[0.06, 1.18, 0.15]} scale={[0.34, 0.09, 0.16]} rotation={[0.3, 0, -0.22]} />
          <mesh geometry={GEO.box} material={mat} position={[0, 1.02, -0.2]} scale={[0.46, 0.2, 0.12]} />
        </>
      )}
      {key === 'male-3' && (
        <>
          <mesh geometry={GEO.sphere} material={mat} position={[0, 1.32, -0.1]} scale={0.1} />
          <mesh geometry={GEO.cylinder} material={tint('#7c5533')} position={[0, 1.25, -0.08]} scale={[0.06, 0.04, 0.06]} />
        </>
      )}
      {key === 'male-4' && (
        <>
          <mesh geometry={GEO.box} material={mat} position={[0, 0.96, -0.19]} scale={[0.5, 0.32, 0.14]} />
          {([-1, 1] as const).map((s) => (
            <mesh key={s} geometry={GEO.box} material={mat} position={[s * 0.25, 1.0, -0.04]} scale={[0.08, 0.24, 0.24]} />
          ))}
          <mesh geometry={GEO.box} material={mat} position={[0, 1.2, 0.16]} scale={[0.36, 0.08, 0.12]} rotation={[0.35, 0, 0]} />
        </>
      )}
      {key === 'female-0' && (
        <>
          <mesh geometry={GEO.box} material={mat} position={[0, 0.82, -0.17]} scale={[0.5, 0.62, 0.14]} castShadow />
          {([-1, 1] as const).map((s) => (
            <mesh key={s} geometry={GEO.box} material={mat} position={[s * 0.25, 0.9, -0.02]} scale={[0.08, 0.42, 0.22]} />
          ))}
        </>
      )}
      {key === 'female-1' && (
        <>
          {[0.86, 0.73, 0.61].map((y, i) => (
            <mesh key={y} geometry={GEO.sphere} material={mat} position={[0, y, -0.27 - i * 0.015]} scale={0.085 - i * 0.008} />
          ))}
          <mesh geometry={GEO.cylinder} material={tint('#c4553c')} position={[0, 0.54, -0.3]} scale={[0.05, 0.035, 0.05]} />
        </>
      )}
      {key === 'female-2' && <mesh geometry={GEO.sphere} material={mat} position={[0, 1.2, -0.23]} scale={0.14} castShadow />}
      {key === 'female-3' && (
        <>
          <mesh geometry={GEO.sphere} material={tint('#c4553c')} position={[0, 1.1, -0.28]} scale={0.055} />
          <mesh geometry={GEO.cone} material={mat} position={[0, 0.88, -0.33]} scale={[0.09, 0.42, 0.09]} rotation={[Math.PI - 0.25, 0, 0]} />
        </>
      )}
      {key === 'female-4' && <mesh geometry={GEO.box} material={mat} position={[0, 0.94, -0.1]} scale={[0.6, 0.3, 0.38]} castShadow />}
    </group>
  );
}

export function Eyes({ style, mat, skin }: { style: number; mat: THREE.Material; skin: THREE.Material }) {
  const size: [number, number, number] = style === 1 ? [0.07, 0.08, 0.02] : style === 2 ? [0.07, 0.035, 0.02] : style === 4 ? [0.06, 0.045, 0.02] : [0.05, 0.07, 0.02];
  return (
    <>
      {([-1, 1] as const).map((s) => (
        <group key={s}>
          <mesh geometry={GEO.box} material={mat} position={[s * 0.09, style === 4 ? 0.99 : 1.0, 0.25]} scale={size} />
          {(style === 1 || style === 3) && <mesh geometry={GEO.box} material={glint} position={[s * 0.09 + 0.012, 1.018, 0.262]} scale={0.018} />}
          {style === 4 && <mesh geometry={GEO.box} material={skin} position={[s * 0.09, 1.025, 0.252]} scale={[0.075, 0.03, 0.025]} />}
        </group>
      ))}
    </>
  );
}

export function Face({ body, style, hair }: { body: BodyType; style: number; hair: THREE.Material }) {
  const key = style <= 2 ? style : `${body}-${style}`;
  return (
    <>
      {key === 1 &&
        ([-1, 1] as const).flatMap((s) =>
          [[0.13, 0.93], [0.09, 0.91], [0.15, 0.89]].map(([x, y]) => (
            <mesh key={`${s}${x}`} geometry={GEO.box} material={freckle} position={[s * x, y, Math.sqrt(0.0729 - x * x - (y - 0.98) ** 2) + 0.004]} scale={0.022} />
          )),
        )}
      {key === 2 &&
        ([-1, 1] as const).map((s) => (
          <mesh key={s} geometry={GEO.box} material={blush} position={[s * 0.14, 0.92, 0.215]} rotation={[0, s * 0.55, 0]} scale={[0.07, 0.035, 0.02]} />
        ))}
      {(key === 'male-3' || key === 'male-4') && <mesh geometry={GEO.box} material={hair} position={[0, 0.89, 0.262]} scale={[0.15, 0.035, 0.03]} />}
      {key === 'male-4' && <mesh geometry={GEO.sphere} material={hair} position={[0, 0.83, 0.12]} scale={[0.24, 0.15, 0.17]} castShadow />}
      {key === 'female-3' && <mesh geometry={GEO.box} material={mark} position={[0.12, 0.905, 0.24]} scale={0.022} />}
      {key === 'female-4' &&
        ([-1, 1] as const).map((s) => (
          <mesh key={s} geometry={GEO.box} material={hair} position={[s * 0.09, 1.07, 0.245]} rotation={[0, 0, s * -0.15]} scale={[0.085, 0.025, 0.02]} />
        ))}
    </>
  );
}

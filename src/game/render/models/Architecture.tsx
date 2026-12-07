import type * as THREE from 'three';
import { GEO, MAT } from '@/game/render/assets';
import { plinthHeight, roofFor, timberFor } from '@/game/render/archStyle';

/**
 * Shared medieval building parts. Every building is assembled from these, driven by a
 * development stage (0 restored .. 4 masterwork) and a cosmetic variant (0-3).
 */

type V3 = [number, number, number];

export function Box({ m, p, s, r, shadow = true }: { m: THREE.Material; p: V3; s: V3; r?: V3; shadow?: boolean }) {
  return <mesh geometry={GEO.box} material={m} position={p} scale={s} rotation={r} castShadow={shadow} receiveShadow={shadow} />;
}

export function Cyl({ m, p, s, r }: { m: THREE.Material; p: V3; s: V3; r?: V3 }) {
  return <mesh geometry={GEO.cylinder} material={m} position={p} scale={s} rotation={r} castShadow />;
}

/** Stone footing: rough fieldstone at first, dressed stone with corner quoins later. */
export function Foundation({ w, d, stage }: { w: number; d: number; stage: number }) {
  const h = plinthHeight(stage);
  const mat = stage >= 2 ? MAT.dressedStone : MAT.fieldstone;
  return (
    <group>
      <Box m={mat} p={[0, h / 2, 0]} s={[w + 0.24, h, d + 0.24]} />
      {stage < 2 &&
        [[-0.4, 0.3], [0.35, 0.45], [0.1, -0.4]].map(([fx, fz], i) => (
          <mesh key={i} geometry={GEO.rock} material={MAT.stoneDark} position={[fx * w, h * 0.55, (fz > 0 ? 1 : -1) * (d / 2 + 0.12)]} scale={[0.2, 0.12, 0.09]} />
        ))}
      {stage >= 3 &&
        [-1, 1].map((sx) => [-1, 1].map((sz) => (
          <Box key={`${sx}${sz}`} m={MAT.stone} p={[sx * (w / 2 + 0.1), h + 0.2, sz * (d / 2 + 0.06)]} s={[0.3, 0.4, 0.3]} />
        )))}
    </group>
  );
}

/** Steep gable roof with overhanging eaves; ridge along x. Adds rafter tails, bargeboards and gable horns as the stage rises. */
export function GableRoof({ w, d, h, mat, stage, gable = MAT.plasterWarm, over = 0.32 }: {
  w: number; d: number; h: number; mat: THREE.Material; stage: number; gable?: THREE.Material; over?: number;
}) {
  const s = d / 2;
  const a = Math.atan2(h, s);
  const t = stage === 0 ? 0.2 : 0.13;
  const len = (s + over) / Math.cos(a);
  const W = w + 0.5;
  const timber = timberFor(stage);
  const rafters = Math.max(3, Math.floor(w / 0.55));
  return (
    <group>
      <group rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={GEO.prism} material={gable} rotation={[-Math.PI / 2, 0, 0]} position={[0, h / 3, 0]} scale={[d / 1.732, w, h / 1.5]} castShadow />
      </group>
      {[-1, 1].map((sz) => (
        <group
          key={sz}
          position={[0, h - (len / 2) * Math.sin(a) + (t / 2) * Math.cos(a), sz * ((len / 2) * Math.cos(a) + (t / 2) * Math.sin(a))]}
          rotation={[sz * a, 0, 0]}
        >
          <Box m={mat} p={[0, 0, 0]} s={[W, t, len]} />
          {stage === 0 && (
            <>
              <Box m={sz > 0 ? MAT.shingleDark : MAT.thatchDark} p={[-W * 0.22, t / 2 + 0.01, 0.1]} s={[0.55, 0.04, 0.45]} shadow={false} />
              <Box m={MAT.plank} p={[W * 0.28, t / 2 + 0.01, -0.2]} s={[0.4, 0.04, 0.5]} r={[0, 0.3, 0]} shadow={false} />
              <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[W * 0.05, t / 2, len * 0.3]} scale={[0.3, 0.06, 0.22]} />
            </>
          )}
          {stage >= 1 &&
            Array.from({ length: rafters }, (_, i) => (
              <Box key={i} m={timber} p={[-w / 2 + (i + 0.5) * (w / rafters), -t / 2 - 0.04, len / 2 - over * 0.45]} s={[0.08, 0.08, over * 0.9]} shadow={false} />
            ))}
          {stage >= 3 && [-1, 1].map((sx) => <Box key={sx} m={MAT.timberDark} p={[sx * (W / 2), 0.02, 0]} s={[0.07, t + 0.1, len]} shadow={false} />)}
        </group>
      ))}
      <Box m={timber} p={[0, h + t * 0.75, 0]} s={[W + 0.08, 0.12, 0.16]} />
      {stage >= 4 &&
        [-1, 1].map((sx) => (
          <group key={sx} position={[sx * (W / 2), h + 0.25, 0]}>
            {[-1, 1].map((k) => <Box key={k} m={MAT.timberDark} p={[0, 0, 0]} s={[0.07, 0.6, 0.1]} r={[k * 0.55, 0, 0]} shadow={false} />)}
          </group>
        ))}
    </group>
  );
}

export function Chimney({ x, z, top, stage }: { x: number; z: number; top: number; stage: number }) {
  const h = stage === 0 ? 0.7 : stage >= 3 ? 1.2 : 1;
  return (
    <group position={[x, top - 0.4, z]}>
      <Box m={MAT.fieldstone} p={[0, h / 2, 0]} s={[0.36, h, 0.36]} />
      {stage >= 2 && <Box m={MAT.brick} p={[0, h + 0.1, 0]} s={[0.42, 0.2, 0.42]} />}
      {stage >= 4 && [-1, 1].map((k) => <Box key={k} m={MAT.brick} p={[k * 0.08, h + 0.3, 0]} s={[0.12, 0.2, 0.12]} />)}
    </group>
  );
}

/** Plank door. Gains a frame, iron straps, a hood and lanterns as the building develops. */
export function Door({ stage, wide = 1, accent }: { stage: number; wide?: number; accent?: THREE.Material }) {
  const dw = 0.6 * wide;
  return (
    <group>
      {stage >= 1 && <Box m={timberFor(stage)} p={[0, 0.66, -0.01]} s={[dw + 0.18, 1.32, 0.06]} shadow={false} />}
      <Box m={accent ?? (stage === 0 ? MAT.plankGrey : MAT.plank)} p={[0, 0.6, 0.02]} s={[dw, 1.2, 0.05]} shadow={false} />
      {stage === 0 && <Box m={MAT.timberRough} p={[0, 0.55, 0.05]} s={[dw, 0.08, 0.02]} r={[0, 0, 0.5]} shadow={false} />}
      {stage >= 2 && [0.35, 0.85].map((y) => <Box key={y} m={MAT.ironDark} p={[0, y, 0.05]} s={[dw * 0.9, 0.05, 0.02]} shadow={false} />)}
      {stage >= 1 && <Box m={MAT.ironDark} p={[dw * 0.32, 0.62, 0.06]} s={[0.05, 0.05, 0.04]} shadow={false} />}
      {stage >= 3 && (
        <group position={[0, 1.42, 0.2]}>
          <Box m={timberFor(stage)} p={[0, 0, 0]} s={[dw + 0.4, 0.07, 0.44]} r={[0.35, 0, 0]} />
          {[-1, 1].map((k) => <Box key={k} m={timberFor(stage)} p={[k * (dw / 2 + 0.12), -0.2, -0.12]} s={[0.06, 0.35, 0.06]} r={[0.7, 0, 0]} shadow={false} />)}
        </group>
      )}
      {stage >= 4 && [-1, 1].map((k) => <Lantern key={k} p={[k * (dw / 2 + 0.28), 1.15, 0.1]} />)}
      <Box m={stage >= 2 ? MAT.dressedStone : MAT.fieldstone} p={[0, -0.04, 0.24]} s={[dw + 0.3, 0.12, 0.36]} />
    </group>
  );
}

/** Window: boarded shutters when freshly restored, then glazing, mullions and a flower box. */
export function Window({ stage, shutter = MAT.shutter, scale = 1 }: { stage: number; shutter?: THREE.Material; scale?: number }) {
  const frame = timberFor(stage);
  return (
    <group scale={scale}>
      <Box m={frame} p={[0, 0, 0]} s={[0.5, 0.48, 0.05]} shadow={false} />
      {stage === 0 ? (
        <>
          <Box m={MAT.plankGrey} p={[0, 0, 0.02]} s={[0.4, 0.4, 0.04]} shadow={false} />
          <Box m={MAT.timberRough} p={[0, 0, 0.05]} s={[0.46, 0.06, 0.02]} r={[0, 0, -0.4]} shadow={false} />
        </>
      ) : (
        <>
          <Box m={MAT.glass} p={[0, 0, 0.02]} s={[0.38, 0.36, 0.04]} shadow={false} />
          {stage >= 2 && <Box m={frame} p={[0, 0, 0.045]} s={[0.04, 0.36, 0.02]} shadow={false} />}
          {stage >= 2 && <Box m={frame} p={[0, 0, 0.045]} s={[0.38, 0.04, 0.02]} shadow={false} />}
          {[-1, 1].map((k) => <Box key={k} m={shutter} p={[k * 0.35, 0, 0.03]} s={[0.18, 0.48, 0.04]} r={[0, k * 0.25, 0]} shadow={false} />)}
          {stage >= 3 && (
            <>
              <Box m={MAT.plank} p={[0, -0.3, 0.09]} s={[0.54, 0.1, 0.16]} shadow={false} />
              {[-0.15, 0, 0.15].map((x) => <mesh key={x} geometry={GEO.sphere} material={x === 0 ? MAT.oakLight : MAT.flower} position={[x, -0.21, 0.09]} scale={0.07} />)}
            </>
          )}
          {stage >= 4 && <Box m={MAT.dressedStone} p={[0, 0.3, 0.03]} s={[0.62, 0.08, 0.1]} shadow={false} />}
        </>
      )}
    </group>
  );
}

/** Timber framing on one wall face (local x along the wall). Pattern by variant once braces appear. */
export function FrameFace({ w, h, stage, variant }: { w: number; h: number; stage: number; variant: number }) {
  const m = timberFor(stage);
  const t = 0.1;
  const out: React.ReactNode[] = [
    <Box key="top" m={m} p={[0, h - t / 2, 0]} s={[w, t, t]} shadow={false} />,
    <Box key="sill" m={m} p={[0, t / 2, 0]} s={[w, t, t]} shadow={false} />,
  ];
  if (stage >= 1) out.push(<Box key="mid" m={m} p={[0, h * 0.52, 0]} s={[w, t, t]} shadow={false} />);
  if (stage >= 2) {
    const q = w / 4;
    const pattern = variant % 3;
    for (const k of [-1, 1]) {
      const cx = k * (w / 2 - q * 0.55);
      if (pattern === 0) out.push(<Box key={`b${k}`} m={m} p={[cx, h * 0.76, 0]} s={[t, h * 0.5, t]} r={[0, 0, k * 0.6]} shadow={false} />);
      else if (pattern === 1) for (const r of [-0.6, 0.6]) out.push(<Box key={`x${k}${r}`} m={m} p={[cx, h * 0.26, 0]} s={[t, h * 0.55, t]} r={[0, 0, r]} shadow={false} />);
      else out.push(<Box key={`s${k}`} m={m} p={[k * q * 0.5, h * 0.26, 0]} s={[t, h * 0.42, t]} shadow={false} />);
    }
  }
  if (stage >= 3) for (const k of [-1, 1]) out.push(<Box key={`c${k}`} m={m} p={[k * (w / 2 - 0.25), h * 0.26, 0]} s={[t, h * 0.48, t]} r={[0, 0, k * -0.6]} shadow={false} />);
  return <group>{out}</group>;
}

/**
 * A timber-framed house body on a stone footing with a steep roof: the backbone of cottages,
 * workshops and the hall. `front` replaces the default door and windows when a building needs its own.
 */
export function House({ w, d, h, stage, variant, roof, wall, chimney = true, shutter, front, roofH, doorAccent }: {
  w: number; d: number; h: number; stage: number; variant: number;
  roof?: THREE.Material; wall?: THREE.Material; chimney?: boolean; shutter?: THREE.Material;
  front?: React.ReactNode; roofH?: number; doorAccent?: THREE.Material;
}) {
  const ph = plinthHeight(stage);
  const walls = wall ?? (stage === 0 ? MAT.plasterWorn : stage >= 3 ? MAT.plaster : MAT.plasterWarm);
  const rh = roofH ?? d * 0.74;
  const fz = d / 2 + 0.03;
  const side = variant % 2 ? -1 : 1;
  const winX = variant === 2 ? [-w * 0.3, w * 0.3] : [side * w * 0.3];
  if (stage >= 3 && winX.length === 1 && w > 2.4) winX.push(-side * w * 0.3);
  const posts = timberFor(stage);
  return (
    <group>
      <Foundation w={w} d={d} stage={stage} />
      <group position={[0, ph, 0]}>
        <Box m={walls} p={[0, h / 2, 0]} s={[w, h, d]} />
        {[-1, 1].map((sx) => [-1, 1].map((sz) => (
          <Box key={`${sx}${sz}`} m={posts} p={[(sx * w) / 2, h / 2, (sz * d) / 2]} s={[0.16, h, 0.16]} shadow={false} />
        )))}
        {[-1, 1].map((sz) => (
          <group key={sz} position={[0, 0, sz * fz]} rotation={[0, sz > 0 ? 0 : Math.PI, 0]}>
            <FrameFace w={w} h={h} stage={stage} variant={variant} />
          </group>
        ))}
        {stage >= 3 && [-1, 1].map((sx) => (
          <group key={`sf${sx}`} position={[sx * (w / 2 + 0.03), 0, 0]} rotation={[0, (sx * Math.PI) / 2, 0]}>
            <FrameFace w={d} h={h} stage={Math.min(stage, 2)} variant={variant} />
          </group>
        ))}
        <group position={[0, 0, fz]}>
          {front ?? (
            <>
              <group position={[variant === 2 ? 0 : -side * w * 0.12, 0, 0]}><Door stage={stage} accent={doorAccent} /></group>
              {winX.map((x) => <group key={x} position={[x + (variant === 2 ? 0 : side * 0.05), h * 0.55, 0.01]}><Window stage={stage} shutter={shutter} /></group>)}
            </>
          )}
        </group>
        {(stage >= 1 || variant % 2 === 0) &&
          [-1, 1].map((sx) => (
            <group key={`sw${sx}`} position={[sx * (w / 2 + 0.03), h * 0.55, 0]} rotation={[0, (sx * Math.PI) / 2, 0]}>
              <Window stage={stage} shutter={shutter} scale={0.85} />
            </group>
          ))}
        <group position={[0, h, 0]}>
          <GableRoof w={w} d={d} h={rh} mat={roof ?? roofFor(stage, variant)} stage={stage} gable={walls} />
        </group>
        {chimney && <Chimney x={side * w * 0.3} z={variant >= 2 ? d * 0.18 : -d * 0.18} top={h + rh * 0.72} stage={stage} />}
      </group>
    </group>
  );
}

/* ---- Props ---- */

export function Lantern({ p }: { p: V3 }) {
  return (
    <group position={p}>
      <Box m={MAT.ironDark} p={[0, 0.16, -0.06]} s={[0.04, 0.04, 0.14]} shadow={false} />
      <Box m={MAT.glass} p={[0, 0, 0]} s={[0.12, 0.16, 0.12]} shadow={false} />
      <Box m={MAT.ironDark} p={[0, 0.1, 0]} s={[0.16, 0.04, 0.16]} shadow={false} />
    </group>
  );
}

export function Crate({ p, s = 0.5, r = 0 }: { p: V3; s?: number; r?: number }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <Box m={MAT.plank} p={[0, s / 2, 0]} s={[s, s, s]} />
      <Box m={MAT.timberRough} p={[0, s / 2, s / 2 + 0.01]} s={[s * 1.02, 0.06, 0.02]} r={[0, 0, 0.78]} shadow={false} />
    </group>
  );
}

export function Barrel({ p, s = 1 }: { p: V3; s?: number }) {
  return (
    <group position={p} scale={s}>
      <Cyl m={MAT.wood} p={[0, 0.32, 0]} s={[0.24, 0.64, 0.24]} />
      {[0.12, 0.52].map((y) => <Cyl key={y} m={MAT.ironDark} p={[0, y, 0]} s={[0.255, 0.05, 0.255]} />)}
    </group>
  );
}

export function Sack({ p, r = 0 }: { p: V3; r?: number }) {
  return <mesh geometry={GEO.oakBlob} material={MAT.canvas} position={[p[0], p[1] + 0.2, p[2]]} rotation={[0, r, 0]} scale={[0.24, 0.22, 0.2]} castShadow />;
}

export function LogPile({ p, n, r = 0 }: { p: V3; n: number; r?: number }) {
  const logs: React.ReactNode[] = [];
  let k = 0;
  for (let row = 0; k < n; row++) {
    for (let i = 0; i < 3 - row && k < n; i++, k++) {
      logs.push(<Cyl key={k} m={k % 2 ? MAT.woodLight : MAT.wood} p={[0, 0.13 + row * 0.22, (i - (2 - row) / 2) * 0.25]} s={[0.12, 1.1, 0.12]} r={[0, 0, Math.PI / 2]} />);
    }
  }
  return <group position={p} rotation={[0, r, 0]}>{logs}</group>;
}

export function StoneBlocks({ p, n, r = 0 }: { p: V3; n: number; r?: number }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      {Array.from({ length: n }, (_, i) => (
        <Box key={i} m={i % 2 ? MAT.dressedStone : MAT.stone} p={[(i % 2) * 0.42 - 0.2, 0.15 + Math.floor(i / 2) * 0.3, (i % 3) * 0.04]} s={[0.4, 0.28, 0.34]} />
      ))}
    </group>
  );
}

export function ChoppingBlock({ p }: { p: V3 }) {
  return (
    <group position={p}>
      <Cyl m={MAT.wood} p={[0, 0.2, 0]} s={[0.24, 0.4, 0.24]} />
      <Box m={MAT.timberRough} p={[0.04, 0.55, 0]} s={[0.05, 0.4, 0.05]} r={[0, 0, -0.5]} shadow={false} />
      <Box m={MAT.metal} p={[-0.06, 0.4, 0]} s={[0.14, 0.1, 0.03]} r={[0, 0, -0.5]} shadow={false} />
    </group>
  );
}

export function Bench({ p, r = 0, w = 0.9 }: { p: V3; r?: number; w?: number }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <Box m={MAT.plank} p={[0, 0.34, 0]} s={[w, 0.07, 0.3]} />
      {[-1, 1].map((k) => <Box key={k} m={MAT.timberRough} p={[k * (w / 2 - 0.1), 0.16, 0]} s={[0.08, 0.32, 0.26]} shadow={false} />)}
    </group>
  );
}

export function Workbench({ p, r = 0, top = MAT.plank }: { p: V3; r?: number; top?: THREE.Material }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <Box m={top} p={[0, 0.62, 0]} s={[0.95, 0.09, 0.5]} />
      {[-1, 1].map((k) => [-1, 1].map((j) => <Box key={`${k}${j}`} m={MAT.timberRough} p={[k * 0.4, 0.3, j * 0.18]} s={[0.08, 0.6, 0.08]} shadow={false} />))}
    </group>
  );
}

/** Open timber lean-to roof on posts, used for work areas and covered storage. */
export function LeanTo({ w, d, h, stage, mat }: { w: number; d: number; h: number; stage: number; mat?: THREE.Material }) {
  const m = timberFor(stage);
  return (
    <group>
      {[-1, 1].map((sx) => <Box key={sx} m={m} p={[sx * (w / 2 - 0.08), (h - 0.25) / 2, d / 2 - 0.08]} s={[0.16, h - 0.25, 0.16]} />)}
      {stage >= 2 && [-1, 1].map((sx) => <Box key={`k${sx}`} m={m} p={[sx * (w / 2 - 0.3), h - 0.45, d / 2 - 0.08]} s={[0.08, 0.5, 0.08]} r={[0, 0, sx * 0.75]} shadow={false} />)}
      <Box m={mat ?? roofFor(stage, 1)} p={[0, h - 0.1, 0]} s={[w + 0.2, 0.1, d + 0.25]} r={[-0.2, 0, 0]} />
    </group>
  );
}

/** Hanging painted sign on a bracket. */
export function Sign({ p, m, r = 0 }: { p: V3; m: THREE.Material; r?: number }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <Box m={MAT.ironDark} p={[0, 0.22, 0.2]} s={[0.04, 0.04, 0.44]} shadow={false} />
      <Box m={MAT.plank} p={[0, 0, 0.32]} s={[0.04, 0.32, 0.36]} shadow={false} />
      <Box m={m} p={[0.025, 0, 0.32]} s={[0.02, 0.18, 0.2]} shadow={false} />
    </group>
  );
}

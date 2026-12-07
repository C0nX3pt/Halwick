import { ARCH_SIZE, type ArchLook } from '@/game/config/architecture';
import { GEO, MAT } from '@/game/render/assets';
import {
  Barrel, Bench, Box, ChoppingBlock, Crate, Cyl, Foundation, GableRoof, House, Lantern, LeanTo, LogPile,
  Sack, Sign, StoneBlocks, Window, Workbench,
} from './Architecture';
import { plinthHeight, roofFor, timberFor } from '@/game/render/archStyle';

/** Level flag: a gold banner per 5 levels (milestones 5/10/15/20), small pennants for the rest, plus a stone plinth at 10 and a finial at 20. */
export function LevelPennants({ level, x, z }: { level: number; x: number; z: number }) {
  const milestones = Math.min(4, Math.floor(level / 5));
  const small = level - milestones * 5;
  const flags = [...Array(milestones).fill('big'), ...Array(small).fill('small')] as ('big' | 'small')[];
  return (
    <group position={[x, 0, z]}>
      {level >= 10 && <mesh geometry={GEO.box} material={MAT.stoneDark} position={[0, 0.12, 0]} scale={[0.4, 0.24, 0.4]} castShadow />}
      <mesh geometry={GEO.cylinder} material={MAT.timber} position={[0, 1.2, 0]} scale={[0.05, 2.4, 0.05]} castShadow />
      {level >= 20 && <mesh geometry={GEO.sphere} material={MAT.gold} position={[0, 2.5, 0]} scale={0.11} />}
      {flags.map((f, i) => (
        <mesh
          key={i}
          geometry={GEO.box}
          material={f === 'big' ? MAT.gold : MAT.canvasRed}
          position={[f === 'big' ? 0.28 : 0.2, 2.25 - i * 0.26, 0]}
          scale={f === 'big' ? [0.52, 0.22, 0.03] : [0.36, 0.16, 0.03]}
        />
      ))}
    </group>
  );
}

type Props = { look: ArchLook; level: number };

const flowers = (xs: number[], z: number) =>
  xs.map((x, i) => <mesh key={x} geometry={GEO.sphere} material={i % 2 ? MAT.oakLight : MAT.flower} position={[x, 0.14, z]} scale={0.09} />);

export function CottageModel({ look: { stage, variant }, level }: Props) {
  const { w, d, h } = ARCH_SIZE.cottage;
  const side = variant % 2 ? 1 : -1;
  return (
    <group>
      <House w={w} d={d} h={h} stage={stage} variant={variant} shutter={variant === 3 ? MAT.shutterRed : stage >= 2 ? MAT.shutterBlue : MAT.shutter} />
      {stage >= 1 && <LogPile p={[side * 1.65, 0, -0.3]} n={stage >= 3 ? 6 : 3} r={Math.PI / 2} />}
      {stage >= 2 && <Bench p={[-side * 0.75, 0, 1.45]} w={0.8} />}
      {stage >= 3 && <Barrel p={[-side * 1.65, 0, 1.05]} s={0.8} />}
      {stage >= 3 && flowers([-0.9, -0.6, 0.6, 0.9], 1.5)}
      {stage >= 4 && (
        <group position={[side * 1.7, 0, 1.3]}>
          <Box m={MAT.timberDark} p={[0, 0.7, 0]} s={[0.08, 1.4, 0.08]} />
          <Lantern p={[0, 1.28, 0.12]} />
        </group>
      )}
      <LevelPennants level={level} x={-side * 1.6} z={-1.25} />
    </group>
  );
}

/** The player's own cottage: kept distinctive with its blue-grey roof, blue shutters and door, and flower boxes. */
export function HomesteadModel({ look: { stage, variant }, level }: Props) {
  const { w, d, h } = ARCH_SIZE.homestead;
  const ph = plinthHeight(stage);
  return (
    <group>
      <House w={w} d={d} h={h} stage={stage} variant={variant === 2 ? 0 : variant} roof={MAT.roofBlue} shutter={MAT.shutterBlue} doorAccent={stage >= 2 ? MAT.royalBlueDark : undefined} />
      {[-0.95, 0.95].map((x) => (
        <group key={x} position={[x, ph + 0.55, d / 2 + 0.15]}>
          <Box m={MAT.plank} p={[0, 0, 0]} s={[0.7, 0.16, 0.2]} shadow={false} />
          {[-0.2, 0, 0.2].map((dx) => <mesh key={dx} geometry={GEO.sphere} material={MAT.flower} position={[dx, 0.14, 0]} scale={0.08} />)}
        </group>
      ))}
      {stage >= 1 && <LogPile p={[-1.85, 0, -0.2]} n={stage >= 3 ? 6 : 3} r={Math.PI / 2} />}
      {stage >= 2 && <Bench p={[1.85, 0, 0.6]} r={Math.PI / 2} w={0.8} />}
      {stage >= 4 && flowers([-1.4, -1.1, 1.1, 1.4], 1.75)}
      <LevelPennants level={level} x={2} z={1.5} />
    </group>
  );
}

/** Covered storage: a heavy-timbered open shed with a sign over the entrance, filling with goods as it grows. */
export function DepotModel({ look: { stage, variant }, level }: Props) {
  const { w, d, h } = ARCH_SIZE.depot;
  const timber = timberFor(stage);
  const ph = stage >= 2 ? 0.25 : 0.16;
  const goods: React.ReactNode[] = [
    <Crate key="c1" p={[-0.85, ph, -0.4]} s={0.6} />,
    <Barrel key="b1" p={[0.75, ph, -0.5]} />,
    <Sack key="s1" p={[0.15, ph, -0.6]} />,
  ];
  if (stage >= 1) goods.push(<Crate key="c2" p={[-0.8, ph + 0.6, -0.4]} s={0.45} r={0.4} />, <Sack key="s2" p={[0.4, ph, -0.25]} r={1} />);
  if (stage >= 2) goods.push(<Barrel key="b2" p={[1.1, ph, -0.15]} s={0.9} />, <Crate key="c3" p={[-0.25, ph, -0.6]} s={0.5} r={0.2} />);
  if (stage >= 3) goods.push(<Crate key="c4" p={[-0.25, ph + 0.5, -0.6]} s={0.4} r={-0.3} />, <Sack key="s3" p={[0.95, ph + 0.62, -0.5]} />);
  const posts = [-1, 0, 1].flatMap((k) => [-1, 1].map((sz) => [k * (w / 2 - 0.1), sz * (d / 2 - 0.1)] as const));
  return (
    <group>
      {stage >= 2 ? <Foundation w={w - 0.2} d={d - 0.2} stage={1} /> : <Box m={MAT.plank} p={[0, 0.08, 0]} s={[w, 0.16, d]} />}
      {posts.map(([x, z]) => <Box key={`${x}${z}`} m={timber} p={[x, h / 2, z]} s={[0.2, h, 0.2]} />)}
      {[-1, 1].map((sz) => <Box key={sz} m={timber} p={[0, h - 0.08, sz * (d / 2 - 0.1)]} s={[w, 0.16, 0.18]} shadow={false} />)}
      {stage >= 1 && <Box m={MAT.plank} p={[0, h / 2, -d / 2 + 0.06]} s={[w - 0.2, h - 0.2, 0.08]} />}
      {stage >= 2 && [-1, 1].map((sx) => <Box key={sx} m={MAT.plank} p={[sx * (w / 2 - 0.06), 0.5, 0]} s={[0.08, 0.8, d - 0.2]} />)}
      {stage >= 1 && [-1, 1].map((sx) => <Box key={`br${sx}`} m={timber} p={[sx * (w / 2 - 0.4), h - 0.35, d / 2 - 0.1]} s={[0.08, 0.6, 0.08]} r={[0, 0, sx * 0.75]} shadow={false} />)}
      {goods}
      <group position={[0, h, 0]}>
        <GableRoof w={w} d={d} h={1.05} mat={roofFor(stage, variant)} stage={stage} gable={MAT.plank} />
      </group>
      <group position={[0, h + 0.05, d / 2 + 0.02]}>
        <Box m={stage >= 3 ? MAT.timberDark : MAT.plank} p={[0, 0.22, 0]} s={[1.3, 0.4, 0.06]} shadow={false} />
        <Box m={MAT.wood} p={[-0.25, 0.22, 0.04]} s={[0.3, 0.22, 0.02]} shadow={false} />
        <Box m={MAT.canvas} p={[0.25, 0.22, 0.04]} s={[0.3, 0.22, 0.02]} shadow={false} />
      </group>
      {stage >= 3 && (
        <group position={[variant % 2 ? -0.9 : 0.9, h + 0.55, d / 2 + 0.25]}>
          <Box m={timber} p={[0, 0, -0.2]} s={[0.12, 0.12, 0.6]} shadow={false} />
          <Box m={MAT.canvas} p={[0, -0.45, 0.05]} s={[0.02, 0.8, 0.02]} shadow={false} />
          <Sack p={[0, -1.2, 0.05]} />
        </group>
      )}
      {stage >= 4 && [-1, 1].map((k) => <Lantern key={k} p={[k * (w / 2 - 0.1), h - 0.45, d / 2 + 0.06]} />)}
      <LevelPennants level={level} x={1.75} z={1.3} />
    </group>
  );
}

/** Tall single-lot barn store: plank walls rising on an ever-taller stone base, great braced doors, goods stacked at the ends. */
export function WarehouseModel({ look: { stage, variant }, level }: Props) {
  const { w, d, h } = ARCH_SIZE.warehouse;
  const ph = plinthHeight(stage);
  const stoneH = [0.3, 0.5, 0.8, 1, 1.2][stage];
  const timber = timberFor(stage);
  const fz = d / 2 + 0.03;
  const boards = stage === 0 ? MAT.plankGrey : MAT.plank;
  return (
    <group>
      <Foundation w={w} d={d} stage={stage} />
      <group position={[0, ph, 0]}>
        <Box m={stage >= 2 ? MAT.dressedStone : MAT.fieldstone} p={[0, stoneH / 2, 0]} s={[w + 0.04, stoneH, d + 0.04]} />
        <Box m={boards} p={[0, stoneH + (h - stoneH) / 2, 0]} s={[w, h - stoneH, d]} />
        {[-1, 1].map((k) => (
          <Box key={k} m={timber} p={[k * (w / 2 - 0.3), h / 2, fz]} s={[0.16, h, 0.06]} shadow={false} />
        ))}
        {[-1, 1].map((sx) => [-1, 1].map((sz) => <Box key={`${sx}${sz}`} m={timber} p={[(sx * w) / 2, h / 2, (sz * d) / 2]} s={[0.22, h, 0.22]} shadow={false} />))}
        <Box m={timber} p={[0, h - 0.06, fz]} s={[w, 0.14, 0.06]} shadow={false} />
        <group position={[0, 0, fz + 0.01]}>
          <Box m={timber} p={[0, 0.85, 0]} s={[1.5, 1.75, 0.05]} shadow={false} />
          {[-1, 1].map((k) => (
            <group key={k} position={[k * 0.34, 0, 0.03]}>
              <Box m={boards} p={[0, 0.78, 0]} s={[0.64, 1.56, 0.05]} shadow={false} />
              <Box m={timber} p={[0, 0.78, 0.03]} s={[0.07, 1.6, 0.03]} r={[0, 0, k * 0.4]} shadow={false} />
              {stage >= 2 && [0.35, 1.2].map((y) => <Box key={y} m={MAT.ironDark} p={[0, y, 0.04]} s={[0.58, 0.06, 0.02]} shadow={false} />)}
            </group>
          ))}
        </group>
        {stage >= 1 && [-1, 1].map((k) => <group key={k} position={[k * (w / 2 - 0.3), h * 0.86, fz]}><Window stage={stage} scale={0.45} /></group>)}
        {stage >= 3 && [-1, 1].map((k) => k * (w / 2 - 0.05)).map((x) => (
          <Box key={`bt${x}`} m={MAT.dressedStone} p={[x, stoneH * 0.5, fz + 0.12]} s={[0.3, stoneH, 0.24]} />
        ))}
        <group position={[0, h, 0]}>
          <GableRoof w={w} d={d} h={1.2} mat={roofFor(stage, variant)} stage={stage} gable={boards} />
        </group>
        {stage >= 3 && (
          <group position={[0, h + 0.5, fz - 0.35]}>
            <Box m={timber} p={[0, 0, 0]} s={[0.55, 0.45, 0.06]} shadow={false} />
            <Box m={timber} p={[0, 0.4, 0.16]} s={[0.12, 0.12, 0.4]} shadow={false} />
          </group>
        )}
        {stage >= 4 && [-0.9, 0.9].map((x) => <Lantern key={x} p={[x, 1.55, fz + 0.06]} />)}
      </group>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * (w / 2 + 0.28), 0, 0]}>
          <Crate p={[0, 0, -0.5]} s={0.42} r={sx * 0.2} />
          {stage >= 1 && <Barrel p={[0, 0, 0.3]} s={0.7} />}
          {stage >= 2 && <Crate p={[0, 0.42, -0.5]} s={0.34} r={-0.3} />}
          {stage >= 3 && <Sack p={[0.02, 0, 0.9]} />}
        </group>
      ))}
      <LevelPennants level={level} x={1.55} z={1.45} />
    </group>
  );
}

/** Small timber workshop beside an open woodworking shelter with sawhorse, chopping block and log stacks. */
export function WorkshopModel({ look: { stage, variant }, level }: Props) {
  const { w, d, h } = ARCH_SIZE.lumberWorkshop;
  return (
    <group>
      <group position={[-0.72, 0, 0]}>
        <House w={w} d={d} h={h} stage={stage} variant={variant} chimney={variant !== 1} />
      </group>
      <group position={[1.22, 0, 0]}>
        <LeanTo w={1.35} d={2.1} h={1.8} stage={stage} />
        <group position={[0, 0, 0.25]}>
          {[-0.35, 0.35].map((x) => (
            <group key={x} position={[x, 0, 0]}>
              {[-1, 1].map((k) => <Box key={k} m={MAT.timberRough} p={[0, 0.25, k * 0.14]} s={[0.07, 0.55, 0.07]} r={[k * 0.35, 0, 0]} shadow={false} />)}
            </group>
          ))}
          <Cyl m={MAT.woodLight} p={[0, 0.52, 0]} s={[0.13, 1.05, 0.13]} r={[0, 0, Math.PI / 2]} />
          {stage >= 2 && <Box m={MAT.metal} p={[0.1, 0.72, 0.02]} s={[0.04, 0.28, 0.5]} r={[0.2, 0, 0]} shadow={false} />}
        </group>
        <LogPile p={[0, 0, -0.75]} n={2 + stage} />
        {stage >= 3 && (
          <group position={[0.55, 0, -0.1]}>
            <Box m={MAT.timberRough} p={[0, 0.65, 0]} s={[0.06, 1.3, 0.6]} shadow={false} />
            {[-0.18, 0.18].map((z) => <Box key={z} m={MAT.metal} p={[0.05, 0.95, z]} s={[0.03, 0.12, 0.08]} shadow={false} />)}
          </group>
        )}
      </group>
      <ChoppingBlock p={[0.6, 0, 1.4]} />
      {stage >= 1 && <LogPile p={[-1.65, 0, -0.1]} n={stage >= 2 ? 4 : 2} r={Math.PI / 2} />}
      {stage >= 4 && <Sign p={[-0.72 + 1.15, 1.35, 0.95]} m={MAT.metal} r={Math.PI / 2} />}
      {stage >= 4 && <Lantern p={[0.6, 1.5, 1.08]} />}
      <LevelPennants level={level} x={-1.75} z={1.35} />
    </group>
  );
}

/** Stone-built masonry workshop with a yard of cut blocks, a mason's bench and, later, a lifting tripod and grindstone. */
export function MiningWorkshopModel({ look: { stage, variant }, level }: Props) {
  const { w, d, h } = ARCH_SIZE.miningWorkshop;
  return (
    <group>
      <group position={[-0.62, 0, 0]}>
        <House w={w} d={d} h={h} stage={stage} variant={variant} wall={stage >= 2 ? MAT.dressedStone : MAT.fieldstone} roof={roofFor(stage, variant, 'slate')} />
      </group>
      <group position={[1.6, 0, 0]}>
        <StoneBlocks p={[0, 0, -0.85]} n={2 + stage} />
        <Workbench p={[0.05, 0, 0.45]} r={Math.PI / 2} top={stage >= 2 ? MAT.dressedStone : MAT.plank} />
        <Box m={MAT.stone} p={[0.05, 0.78, 0.35]} s={[0.3, 0.2, 0.26]} />
        <Box m={MAT.ironDark} p={[0.1, 0.72, 0.75]} s={[0.05, 0.05, 0.3]} r={[0, 0.4, 0]} shadow={false} />
        {stage >= 2 && (
          <group position={[0.1, 0, -0.85]}>
            {[0, 2.1, 4.2].map((a) => (
              <Box key={a} m={timberFor(stage)} p={[Math.sin(a) * 0.32, 1.05, Math.cos(a) * 0.32]} s={[0.08, 2.15, 0.08]} r={[Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3]} shadow={false} />
            ))}
            <Box m={MAT.canvas} p={[0, 1.55, 0]} s={[0.02, 0.7, 0.02]} shadow={false} />
            <Box m={MAT.dressedStone} p={[0, 1.1, 0]} s={[0.3, 0.26, 0.3]} />
          </group>
        )}
      </group>
      {stage >= 3 && (
        <group position={[-0.6, 0, 1.6]}>
          <Cyl m={MAT.fieldstone} p={[0, 0.42, 0]} s={[0.36, 0.12, 0.36]} r={[0, 0, Math.PI / 2]} />
          {[-1, 1].map((k) => <Box key={k} m={MAT.timberRough} p={[k * 0.12, 0.22, 0]} s={[0.06, 0.44, 0.1]} shadow={false} />)}
        </group>
      )}
      {stage >= 4 && <Lantern p={[0.66, 1.5, d / 2 + 0.12]} />}
      <LevelPennants level={level} x={-1.95} z={1.4} />
    </group>
  );
}

/** Leatherworker and tailor: canvas awning, drying rack of hides and cloth, bench with bolts of fabric. */
export function TailorModel({ look: { stage, variant }, level }: Props) {
  const { w, d, h } = ARCH_SIZE.tailor;
  const ph = plinthHeight(stage);
  const hides = [MAT.hide, MAT.canvasRed, MAT.canvasOchre, MAT.leather, MAT.canvasGreen].slice(0, 2 + Math.min(3, stage));
  return (
    <group>
      <group position={[-0.52, 0, 0]}>
        <House w={w} d={d} h={h} stage={stage} variant={variant} shutter={MAT.shutterRed} />
        <group position={[0, ph + 1.25, d / 2 + 0.45]}>
          <Box m={stage === 0 ? MAT.canvas : variant % 2 ? MAT.canvasGreen : MAT.canvasRed} p={[0, 0, 0]} s={[stage === 0 ? 1.3 : 1.9, 0.05, 0.8]} r={[0.42, 0, 0]} />
          {stage >= 2 && <Box m={MAT.canvas} p={[0, -0.16, 0.37]} s={[1.9, 0.12, 0.03]} shadow={false} />}
        </group>
      </group>
      <group position={[1.72, 0, -0.1]}>
        {[-0.75, 0.75].map((z) => <Box key={z} m={timberFor(stage)} p={[0, 0.8, z]} s={[0.1, 1.6, 0.1]} />)}
        <Box m={timberFor(stage)} p={[0, 1.55, 0]} s={[0.06, 0.06, 1.6]} shadow={false} />
        {hides.map((m, i) => <Box key={i} m={m} p={[0, 1.2, -0.55 + i * (1.1 / Math.max(1, hides.length - 1))]} s={[0.04, 0.6, 0.3]} shadow={false} />)}
      </group>
      <Workbench p={[0.35, 0, 1.35]} />
      {[-0.1, 0.25, 0.6].slice(0, 1 + Math.min(2, stage)).map((x, i) => (
        <Cyl key={x} m={[MAT.canvasOchre, MAT.canvas, MAT.canvasRed][i]} p={[x, 0.78, 1.35]} s={[0.12, 0.42, 0.12]} r={[Math.PI / 2, 0, 0]} />
      ))}
      {stage >= 2 && <Box m={MAT.leather} p={[0.75, 0.82, 1.35]} s={[0.24, 0.28, 0.16]} />}
      {stage >= 3 && (
        <group position={[-1.95, 0, 1.25]}>
          <Cyl m={MAT.wood} p={[0, 0.55, 0]} s={[0.3, 0.05, 0.3]} r={[0, 0, Math.PI / 2]} />
          <Box m={MAT.timberRough} p={[0, 0.27, 0]} s={[0.06, 0.55, 0.06]} shadow={false} />
        </group>
      )}
      {stage >= 4 && <Sign p={[-0.52 + 1.32, 1.3, 0.95]} m={MAT.leather} r={Math.PI / 2} />}
      <LevelPennants level={level} x={1.95} z={1.45} />
    </group>
  );
}

/** One market stall: plank counter, rough posts, a weathered striped canvas awning and goods. */
function Stall({ stage, a, b }: { stage: number; a: import('three').Material; b: import('three').Material }) {
  const stripes = 5;
  return (
    <group>
      <Box m={MAT.plank} p={[0, 0.5, 0.3]} s={[2.4, 0.9, 0.8]} />
      <Box m={MAT.timberRough} p={[0, 0.97, 0.3]} s={[2.5, 0.06, 0.88]} shadow={false} />
      {[-1.2, 1.2].map((x) => <Box key={x} m={timberFor(stage)} p={[x, 1.25, -0.35]} s={[0.12, 2.5, 0.12]} />)}
      {[-1.2, 1.2].map((x) => <Box key={`f${x}`} m={timberFor(stage)} p={[x, 1.05, 0.72]} s={[0.1, 2.1, 0.1]} />)}
      {Array.from({ length: stripes }, (_, i) => (
        <Box key={i} m={i % 2 ? b : a} p={[-1.04 + i * 0.52, 2.25, 0.15]} s={[0.52, 0.05, 1.7]} r={[0.33, 0, 0]} />
      ))}
      {stage === 0 && <Box m={MAT.canvas} p={[0.5, 2.27, 0.3]} s={[0.4, 0.06, 0.4]} r={[0.33, 0, 0.1]} shadow={false} />}
      {stage >= 2 && <Box m={a} p={[0, 1.86, 0.98]} s={[2.6, 0.18, 0.03]} shadow={false} />}
      <Box m={MAT.wheat} p={[-0.75, 1.12, 0.3]} s={[0.46, 0.24, 0.46]} shadow={false} />
      <mesh geometry={GEO.sphere} material={MAT.awningA} position={[-0.05, 1.14, 0.3]} scale={0.17} />
      <mesh geometry={GEO.sphere} material={MAT.oakLight} position={[0.25, 1.12, 0.42]} scale={0.14} />
      <Cyl m={MAT.gold} p={[0.8, 1.06, 0.3]} s={[0.2, 0.12, 0.2]} />
    </group>
  );
}

export function MarketModel({ look: { stage, variant }, level }: Props) {
  const pairs = [[MAT.canvasRed, MAT.canvas], [MAT.canvasOchre, MAT.canvas], [MAT.canvasGreen, MAT.canvas], [MAT.canvasRed, MAT.canvasOchre]];
  const [a, b] = pairs[variant];
  const [a2, b2] = pairs[(variant + 1) % 4];
  const [a3, b3] = pairs[(variant + 2) % 4];
  return (
    <group>
      <Box m={stage >= 2 ? MAT.dressedStone : MAT.fieldstone} p={[0, 0.05, 0]} s={[4.1, 0.1, 3.1]} />
      <Stall stage={stage} a={a} b={b} />
      <Crate p={[1.6, 0, 0.95]} s={0.45} r={0.3} />
      <Sack p={[-1.55, 0, 1.0]} />
      {stage >= 1 && <Barrel p={[1.55, 0, -1.15]} s={0.85} />}
      {stage >= 2 && (
        <group position={[-1.5, 0, -0.95]} rotation={[0, 0.6, 0]} scale={0.6}>
          <Stall stage={stage} a={a2} b={b2} />
        </group>
      )}
      {stage >= 3 && <Barrel p={[1.85, 0, -0.7]} s={0.75} />}
      {stage >= 3 && [-1.2, 1.2].map((x) => <Lantern key={x} p={[x, 2.05, 0.78]} />)}
      {stage >= 4 && (
        <group position={[1.35, 0, -0.95]} rotation={[0, -0.6, 0]} scale={0.55}>
          <Stall stage={stage} a={a3} b={b3} />
        </group>
      )}
      <LevelPennants level={level} x={2} z={1.2} />
    </group>
  );
}

/** Rebuilt waystation: directional signposts, a hanging lantern, a small covered bench and royal blue and gold. */
export function TravelPostModel({ built }: { built: boolean }) {
  if (!built) {
    return (
      <group>
        <Cyl m={MAT.stoneDark} p={[0, 0.12, 0]} s={[0.9, 0.24, 0.9]} />
        <Box m={MAT.rubbleWood} p={[0, 0.65, 0]} s={[0.16, 1.2, 0.16]} r={[0.05, 0, 0.2]} />
        <Box m={MAT.rubbleWood} p={[0.5, 0.1, 0.3]} s={[0.7, 0.08, 0.18]} r={[0, 0.6, 0]} />
        <Box m={MAT.plankGrey} p={[-0.45, 0.06, -0.3]} s={[0.6, 0.06, 0.2]} r={[0, -0.4, 0]} />
        <Box m={MAT.charred} p={[-0.3, 0.08, 0.45]} s={[0.5, 0.06, 0.4]} r={[0, -0.3, 0]} />
        <Box m={MAT.ironDark} p={[0.55, 0.08, -0.45]} s={[0.14, 0.12, 0.14]} r={[0.6, 0.3, 0.8]} />
        <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[-0.6, 0.15, 0.1]} scale={[0.3, 0.18, 0.28]} />
      </group>
    );
  }
  return (
    <group>
      <Cyl m={MAT.dressedStone} p={[0, 0.12, 0]} s={[0.9, 0.24, 0.9]} />
      <Box m={MAT.timberDark} p={[0, 1.4, 0]} s={[0.16, 2.6, 0.16]} />
      {[[1.6, 0.2, 1], [1.25, -0.5, -1], [0.95, 1.4, 1]].map(([y, r, k], i) => (
        <group key={i} position={[0, y, 0]} rotation={[0, r, 0]}>
          <Box m={MAT.plank} p={[k * 0.36, 0, 0]} s={[0.62, 0.18, 0.05]} shadow={false} />
          <Box m={MAT.plank} p={[k * 0.7, 0, 0]} s={[0.13, 0.13, 0.05]} r={[0, 0, Math.PI / 4]} shadow={false} />
        </group>
      ))}
      <Box m={MAT.ironDark} p={[0.3, 2.35, 0]} s={[0.6, 0.05, 0.05]} shadow={false} />
      <Lantern p={[0.55, 2.12, 0]} />
      <Box m={MAT.royalBlue} p={[-0.13, 2.05, 0]} s={[0.04, 0.6, 0.36]} shadow={false} />
      <Box m={MAT.gold} p={[-0.16, 2.08, 0]} s={[0.02, 0.18, 0.16]} shadow={false} />
      <mesh geometry={GEO.sphere} material={MAT.gold} position={[0, 2.78, 0]} scale={0.1} />
      <group position={[0, 0, -0.6]}>
        {[-0.55, 0.55].map((x) => <Box key={x} m={MAT.timber} p={[x, 0.7, -0.12]} s={[0.1, 1.4, 0.1]} />)}
        <Box m={MAT.shingle} p={[0, 1.45, 0]} s={[1.4, 0.07, 0.62]} r={[-0.28, 0, 0]} />
        <Box m={MAT.royalBlueDark} p={[0, 1.36, 0.3]} s={[1.3, 0.1, 0.02]} shadow={false} />
        <Bench p={[0, 0, 0]} w={0.95} />
      </group>
    </group>
  );
}


/** A stack of sawn planks, `n` boards high. */
function PlankStack({ p, n, r = 0 }: { p: [number, number, number]; n: number; r?: number }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      {[-0.22, 0.22].map((x) => <Box key={x} m={MAT.timberRough} p={[x, 0.04, 0]} s={[0.08, 0.08, 0.7]} shadow={false} />)}
      {Array.from({ length: n }, (_, i) => (
        <Box key={i} m={i % 2 ? MAT.woodLight : MAT.plank} p={[(i % 3) * 0.02 - 0.02, 0.12 + i * 0.075, 0]} s={[0.62, 0.07, 1.25]} />
      ))}
    </group>
  );
}

/**
 * Timber sawmill: a heavy-timbered covered work floor on a stone base, a framed pit saw over a log carriage,
 * logs waiting on one side and plank stacks on the other. Grows in five stages without leaving its footprint.
 */
export function SawmillModel({ look: { stage, variant }, level }: Props) {
  const { w, d, h } = ARCH_SIZE.sawmill;
  const timber = timberFor(stage);
  const baseH = [0.18, 0.24, 0.32, 0.38, 0.44][stage];
  const posts = [-1, 0, 1].flatMap((k) => [-1, 1].map((sz) => [k * (w / 2 - 0.12), sz * (d / 2 - 0.12)] as const));
  const side = variant % 2 ? 1 : -1;
  return (
    <group>
      <Foundation w={w} d={d} stage={stage} />
      <Box m={stage >= 2 ? MAT.dressedStone : MAT.fieldstone} p={[0, baseH / 2, 0]} s={[w, baseH, d]} />
      <group position={[0, baseH, 0]}>
        {posts.map(([x, z]) => <Box key={`${x}${z}`} m={timber} p={[x, h / 2, z]} s={[0.24, h, 0.24]} />)}
        {[-1, 1].map((sz) => <Box key={sz} m={timber} p={[0, h - 0.1, sz * (d / 2 - 0.12)]} s={[w, 0.2, 0.22]} shadow={false} />)}
        {[-1, 1].map((sx) => <Box key={`tb${sx}`} m={timber} p={[sx * (w / 2 - 0.12), h - 0.1, 0]} s={[0.22, 0.2, d]} shadow={false} />)}
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
          <Box key={`br${sx}${sz}`} m={timber} p={[sx * (w / 2 - 0.42), h - 0.38, sz * (d / 2 - 0.12)]} s={[0.09, 0.62, 0.09]} r={[0, 0, sx * 0.75]} shadow={false} />
        )))}
        {stage >= 1 && <Box m={MAT.plank} p={[0, h / 2, -d / 2 + 0.06]} s={[w - 0.24, h - 0.2, 0.08]} />}
        {stage >= 2 && [-1, 1].map((sx) => <Box key={`hw${sx}`} m={MAT.plank} p={[sx * (w / 2 - 0.06), 0.4, 0]} s={[0.08, 0.7, d - 0.24]} />)}

        {/* Log carriage running the length of the floor, with a framed saw standing over it. */}
        {[-0.28, 0.28].map((z) => <Box key={z} m={MAT.timberRough} p={[0, 0.2, z + 0.15]} s={[w - 0.6, 0.12, 0.1]} shadow={false} />)}
        <Cyl m={MAT.woodLight} p={[-0.3, 0.42, 0.15]} s={[0.2, 1.3, 0.2]} r={[0, 0, Math.PI / 2]} />
        <group position={[0.5, 0, 0.15]}>
          {[-0.42, 0.42].map((z) => <Box key={z} m={timber} p={[0, 0.85, z]} s={[0.12, 1.7, 0.12]} />)}
          <Box m={timber} p={[0, 1.62, 0]} s={[0.12, 0.12, 0.98]} shadow={false} />
          <Box m={timber} p={[0, 1.02, 0]} s={[0.1, 0.1, 0.84]} shadow={false} />
          <Box m={MAT.metal} p={[0, 0.72, 0]} s={[0.02, 0.6, 0.06]} shadow={false} />
          {stage >= 2 && <Box m={MAT.ironDark} p={[0, 1.02, 0]} s={[0.04, 0.04, 0.74]} shadow={false} />}
        </group>
        {stage >= 3 && (
          <group position={[1.1, 0, -0.55]}>
            <Cyl m={MAT.wood} p={[0, 0.6, 0]} s={[0.42, 0.08, 0.42]} r={[Math.PI / 2, 0, 0]} />
            <Box m={MAT.timberRough} p={[0, 0.3, 0]} s={[0.08, 0.6, 0.08]} shadow={false} />
          </group>
        )}
        {stage >= 4 && [-1, 1].map((k) => <Lantern key={k} p={[k * (w / 2 - 0.12), h - 0.5, d / 2 - 0.02]} />)}
        <group position={[0, h, 0]}>
          <GableRoof w={w} d={d} h={1.05} mat={roofFor(stage, variant)} stage={stage} gable={MAT.plank} />
        </group>
        {stage >= 3 && (
          <group position={[0, h + 0.05, d / 2 + 0.02]}>
            <Box m={MAT.timberDark} p={[0, 0.22, 0]} s={[1.2, 0.36, 0.06]} shadow={false} />
            <Box m={MAT.woodLight} p={[0, 0.22, 0.04]} s={[0.7, 0.1, 0.02]} shadow={false} />
          </group>
        )}
      </group>
      <LogPile p={[side * (w / 2 + 0.15), 0, -0.3]} n={2 + stage} r={0} />
      {stage >= 2 && <LogPile p={[side * (w / 2 + 0.15), 0, 0.6]} n={stage} r={0} />}
      <PlankStack p={[-side * (w / 2 + 0.2), 0, -0.35]} n={2 + stage * 2} r={0} />
      {stage >= 1 && <PlankStack p={[-side * (w / 2 + 0.2), 0, 0.6]} n={1 + stage} r={0.05} />}
      {stage >= 3 && <Crate p={[-side * (w / 2 + 0.15), 0, 1.3]} s={0.35} r={0.3} />}
      <LevelPennants level={level} x={side * 1.75} z={1.5} />
    </group>
  );
}

/** A heap of ore lumps; `copper` tints most of them. */
function OrePile({ p, n }: { p: [number, number, number]; n: number }) {
  return (
    <group position={p}>
      {Array.from({ length: n }, (_, i) => (
        <mesh
          key={i}
          geometry={GEO.rock}
          material={i % 3 === 2 ? MAT.stoneDark : MAT.copper}
          position={[Math.sin(i * 2.4) * 0.22 * Math.min(1, i / 2), 0.08 + (i > 3 ? 0.1 : 0), Math.cos(i * 2.4) * 0.2 * Math.min(1, i / 2)]}
          scale={0.13 + (i % 2) * 0.04}
          castShadow
        />
      ))}
    </group>
  );
}

/** Racked copper ingots, `n` bars. */
function IngotRack({ p, n }: { p: [number, number, number]; n: number }) {
  return (
    <group position={p}>
      <Box m={MAT.timberRough} p={[0, 0.06, 0]} s={[0.6, 0.12, 0.42]} shadow={false} />
      {Array.from({ length: n }, (_, i) => (
        <Box key={i} m={MAT.copper} p={[((i % 3) - 1) * 0.18, 0.17 + Math.floor(i / 3) * 0.07, (Math.floor(i / 3) % 2) * 0.06 - 0.03]} s={[0.15, 0.06, 0.32]} shadow={false} />
      ))}
    </group>
  );
}

/**
 * Copper smelter: a stone furnace with a tall chimney under an open timber shelter on a stone footing, ore heaped
 * on one side and racked ingots on the other. Grows in five stages without leaving its footprint.
 */
export function SmelterModel({ look: { stage, variant }, level }: Props) {
  const { w, d, h } = ARCH_SIZE.smelter;
  const timber = timberFor(stage);
  const side = variant % 2 ? 1 : -1;
  const fx = side * 0.55;
  const chimneyH = [2.6, 2.75, 2.9, 3.05, 3.2][stage];
  return (
    <group>
      <Foundation w={w} d={d} stage={stage} />
      <group position={[0, plinthHeight(stage), 0]}>
        {/* Furnace: a squat masonry block with a dark stoke hole and the chimney rising behind it. */}
        <Box m={stage >= 2 ? MAT.dressedStone : MAT.fieldstone} p={[fx, 0.45, -0.15]} s={[1, 0.9, 1]} />
        <Box m={MAT.charred} p={[fx, 0.32, 0.36]} s={[0.38, 0.32, 0.04]} shadow={false} />
        {stage >= 1 && <Box m={MAT.brick} p={[fx, 0.92, -0.15]} s={[1.06, 0.08, 1.06]} shadow={false} />}
        <Box m={stage >= 3 ? MAT.brick : MAT.fieldstone} p={[fx, chimneyH / 2, -0.5]} s={[0.42, chimneyH, 0.42]} />
        {stage >= 2 && <Box m={MAT.stoneDark} p={[fx, chimneyH + 0.06, -0.5]} s={[0.5, 0.12, 0.5]} shadow={false} />}
        {stage >= 4 && [-1, 1].map((k) => <Box key={k} m={MAT.brick} p={[fx + k * 0.1, chimneyH + 0.22, -0.5]} s={[0.12, 0.2, 0.12]} shadow={false} />)}
        {/* Open timber shelter over the working floor. */}
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Box key={`${sx}${sz}`} m={timber} p={[sx * (w / 2 - 0.12), h / 2, sz * (d / 2 - 0.12)]} s={[0.22, h, 0.22]} />))}
        {[-1, 1].map((sz) => <Box key={sz} m={timber} p={[0, h - 0.1, sz * (d / 2 - 0.12)]} s={[w, 0.2, 0.2]} shadow={false} />)}
        {stage >= 1 && <Box m={MAT.plank} p={[-side * (w / 2 - 0.06), 0.45, 0]} s={[0.08, 0.8, d - 0.24]} />}
        {stage >= 2 && <Box m={MAT.plank} p={[0, h / 2, -d / 2 + 0.06]} s={[w - 0.24, h - 0.2, 0.08]} />}
        <group position={[-fx * 0.9, 0, 0.25]}>
          <Box m={MAT.stone} p={[0, 0.3, 0]} s={[0.5, 0.6, 0.4]} />
          <Box m={MAT.ironDark} p={[0, 0.63, 0]} s={[0.4, 0.06, 0.26]} shadow={false} />
        </group>
        {stage >= 3 && <Box m={MAT.ironDark} p={[-fx * 0.9, 0.95, -0.4]} s={[0.05, 0.6, 0.05]} r={[0, 0, 0.3]} shadow={false} />}
        {stage >= 4 && [-1, 1].map((k) => <Lantern key={k} p={[k * (w / 2 - 0.12), h - 0.5, d / 2 - 0.02]} />)}
        <group position={[0, h, 0]}>
          <GableRoof w={w} d={d} h={0.85} mat={roofFor(stage, variant, 'slate')} stage={stage} gable={MAT.plank} />
        </group>
      </group>
      <OrePile p={[side * (w / 2 + 0.25), 0, -0.35]} n={3 + stage} />
      {stage >= 2 && <OrePile p={[side * (w / 2 + 0.25), 0, 0.45]} n={stage + 1} />}
      <IngotRack p={[-side * (w / 2 + 0.25), 0, -0.3]} n={2 + stage * 2} />
      {stage >= 3 && <Crate p={[-side * (w / 2 + 0.2), 0, 0.6]} s={0.35} r={0.3} />}
      <LevelPennants level={level} x={side * 1.7} z={1.45} />
    </group>
  );
}

/** Anvil on a sawn stump: iron horn and face over a narrow waist. */
function Anvil({ p, r = 0 }: { p: [number, number, number]; r?: number }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <Cyl m={MAT.timberRough} p={[0, 0.2, 0]} s={[0.2, 0.4, 0.2]} />
      <Box m={MAT.ironDark} p={[0, 0.46, 0]} s={[0.16, 0.12, 0.14]} />
      <Box m={MAT.iron} p={[0, 0.56, 0]} s={[0.4, 0.09, 0.17]} />
      <Box m={MAT.iron} p={[0.24, 0.57, 0]} s={[0.12, 0.06, 0.1]} r={[0, 0, -0.25]} shadow={false} />
    </group>
  );
}

/** Wall rack of hanging tools: tongs, hammers and a finished axe head. */
function ToolRack({ p, n }: { p: [number, number, number]; n: number }) {
  return (
    <group position={p}>
      <Box m={MAT.timber} p={[0, 0.95, 0]} s={[0.9, 0.06, 0.06]} shadow={false} />
      {Array.from({ length: n }, (_, i) => (
        <group key={i} position={[-0.32 + i * 0.16, 0.92, 0.03]}>
          <Box m={i % 2 ? MAT.timberDark : MAT.ironDark} p={[0, -0.18, 0]} s={[0.03, 0.36, 0.03]} shadow={false} />
          <Box m={i % 3 === 2 ? MAT.copper : MAT.iron} p={[0, -0.36, 0]} s={[0.1, 0.06, 0.04]} shadow={false} />
        </group>
      ))}
    </group>
  );
}

/**
 * Blacksmith: an open-fronted smithy on a stone footing. A raised brick forge with glowing coals and a hood
 * feeds a stone chimney; bellows sit beside it, the anvil stands in front on a stump, a quench trough and
 * tool rack line the walls. Grows in five stages within its fixed one-lot footprint.
 */
export function BlacksmithModel({ look: { stage, variant }, level }: Props) {
  const { w, d, h } = ARCH_SIZE.blacksmith;
  const timber = timberFor(stage);
  const side = variant % 2 ? 1 : -1;
  const fx = side * 0.6;
  const chimneyH = [2.4, 2.55, 2.7, 2.85, 3][stage];
  return (
    <group>
      <Foundation w={w} d={d} stage={stage} />
      <group position={[0, plinthHeight(stage), 0]}>
        {/* Forge hearth: a waist-high masonry block with a coal bed and a hood leading to the chimney. */}
        <Box m={stage >= 2 ? MAT.brick : MAT.fieldstone} p={[fx, 0.32, -0.45]} s={[0.9, 0.64, 0.7]} />
        <Box m={MAT.charred} p={[fx, 0.65, -0.42]} s={[0.66, 0.04, 0.5]} shadow={false} />
        <Box m={MAT.glass} p={[fx, 0.68, -0.42]} s={[0.4, 0.04, 0.28]} shadow={false} />
        <Box m={stage >= 3 ? MAT.brick : MAT.fieldstone} p={[fx, 1.15, -0.62]} s={[0.7, 0.5, 0.36]} />
        <Box m={stage >= 3 ? MAT.brick : MAT.fieldstone} p={[fx, chimneyH / 2, -0.72]} s={[0.4, chimneyH, 0.36]} />
        {stage >= 2 && <Box m={MAT.stoneDark} p={[fx, chimneyH + 0.05, -0.72]} s={[0.48, 0.1, 0.44]} shadow={false} />}
        {stage >= 4 && <Box m={MAT.ironDark} p={[fx, chimneyH + 0.2, -0.72]} s={[0.28, 0.06, 0.28]} shadow={false} />}
        {/* Leather bellows on a frame beside the hearth. */}
        {stage >= 1 && (
          <group position={[fx - side * 0.68, 0, -0.45]}>
            <Box m={MAT.timberRough} p={[0, 0.25, 0]} s={[0.3, 0.5, 0.3]} />
            <Box m={MAT.hide} p={[0, 0.56, 0]} s={[0.34, 0.12, 0.48]} r={[0.12, 0, 0]} shadow={false} />
            <Box m={MAT.ironDark} p={[side * 0.2, 0.58, 0]} s={[0.12, 0.04, 0.04]} shadow={false} />
          </group>
        )}
        <Anvil p={[fx * 0.2, 0, 0.35]} r={side * 0.4} />
        {/* Quench trough of planks with a skin of water. */}
        <group position={[-side * (w / 2 - 0.4), 0, 0.42]}>
          <Box m={MAT.timberDark} p={[0, 0.17, 0]} s={[0.36, 0.34, 0.62]} />
          {stage >= 1 && <Box m={MAT.water} p={[0, 0.33, 0]} s={[0.28, 0.02, 0.54]} shadow={false} />}
        </group>
        {/* Timber frame: corner posts, tie beams and planked back and side walls as it grows. */}
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Box key={`${sx}${sz}`} m={timber} p={[sx * (w / 2 - 0.12), h / 2, sz * (d / 2 - 0.12)]} s={[0.22, h, 0.22]} />))}
        {[-1, 1].map((sz) => <Box key={sz} m={timber} p={[0, h - 0.1, sz * (d / 2 - 0.12)]} s={[w, 0.2, 0.2]} shadow={false} />)}
        {stage >= 1 && <Box m={MAT.plank} p={[0, h / 2, -d / 2 + 0.06]} s={[w - 0.24, h - 0.2, 0.08]} />}
        {stage >= 2 && <Box m={MAT.plank} p={[-side * (w / 2 - 0.06), h / 2, -0.2]} s={[0.08, h - 0.2, d * 0.55]} />}
        {stage >= 2 && <ToolRack p={[-side * 0.3, 0, -d / 2 + 0.12]} n={Math.min(5, stage + 1)} />}
        {stage >= 3 && <Box m={MAT.ironDark} p={[0, h - 0.24, d / 2 - 0.12]} s={[0.04, 0.3, 0.04]} shadow={false} />}
        {stage >= 3 && <Box m={MAT.iron} p={[0, h - 0.44, d / 2 - 0.12]} s={[0.3, 0.12, 0.04]} shadow={false} />}
        {stage >= 4 && [-1, 1].map((k) => <Lantern key={k} p={[k * (w / 2 - 0.12), h - 0.5, d / 2 - 0.02]} />)}
        <group position={[0, h, 0]}>
          <GableRoof w={w} d={d} h={0.8} mat={roofFor(stage, variant, 'slate')} stage={stage} gable={MAT.plank} />
        </group>
      </group>
      <LogPile p={[side * (w / 2 + 0.2), 0, -0.4]} n={2 + Math.min(stage, 3)} r={0} />
      {stage >= 1 && <OrePile p={[side * (w / 2 + 0.25), 0, 0.5]} n={2 + stage} />}
      {stage >= 3 && <Barrel p={[-side * (w / 2 + 0.2), 0, -0.4]} s={0.8} />}
      {stage >= 2 && <Crate p={[-side * (w / 2 + 0.2), 0, 0.45]} s={0.32} r={0.4} />}
      <LevelPennants level={level} x={side * 1.7} z={1.45} />
    </group>
  );
}

import type { RuinDef, RuinKind } from '@/game/config/ruins';
import { ARCH_SIZE, RUIN_ARCH, archFit, archLook, variantOf, type ArchKind } from '@/game/config/architecture';
import { GEO, MAT } from '@/game/render/assets';
import { plinthHeight } from '@/game/render/archStyle';
import { Barrel, Box, Crate, Cyl, GableRoof, House, Lantern, LogPile, StoneBlocks } from './Architecture';
import {
  CottageModel, DepotModel, HomesteadModel, LevelPennants, MarketModel, MiningWorkshopModel, SawmillModel, SmelterModel, BlacksmithModel, TailorModel, WorkshopModel,
} from './Structures';

/** What each ruin still shows of its old trade, so a player can guess what it once was. */
function TradeRemains({ kind, w, d }: { kind: ArchKind; w: number; d: number }) {
  switch (kind) {
    case 'depot':
      return (
        <group>
          <Crate p={[w * 0.25, 0, d * 0.05]} s={0.5} r={0.5} />
          <Box m={MAT.plankGrey} p={[-w * 0.05, 0.08, d * 0.3]} s={[0.5, 0.06, 0.5]} r={[0.2, 0.7, 0]} />
          <group position={[-w * 0.3, 0.25, d * 0.2]} rotation={[0, 0.4, Math.PI / 2]}><Barrel p={[0, -0.3, 0]} s={0.85} /></group>
        </group>
      );
    case 'sawmill':
    case 'lumberWorkshop':
      return (
        <group>
          <LogPile p={[w * 0.32, 0, d * 0.15]} n={3} r={0.4} />
          <Box m={MAT.timberRough} p={[-w * 0.1, 0.18, d * 0.35]} s={[0.9, 0.1, 0.1]} r={[0.3, 0.5, 0.2]} />
        </group>
      );
    case 'blacksmith':
      return (
        <group>
          <Box m={MAT.fieldstone} p={[w * 0.25, 0.25, -d * 0.2]} s={[0.8, 0.5, 0.6]} r={[0, 0.15, 0.05]} />
          <Box m={MAT.charred} p={[w * 0.25, 0.52, -d * 0.2]} s={[0.55, 0.04, 0.4]} shadow={false} />
          <Box m={MAT.fieldstone} p={[w * 0.3, 0.7, -d * 0.36]} s={[0.36, 0.9, 0.32]} r={[0, 0, -0.18]} />
          <group position={[-w * 0.18, 0, d * 0.3]} rotation={[0, 0.6, 1.25]}>
            <Box m={MAT.ironRust} p={[0, 0.1, 0]} s={[0.36, 0.09, 0.16]} />
            <Box m={MAT.ironRust} p={[0, 0.02, 0]} s={[0.14, 0.1, 0.12]} />
          </group>
          <Box m={MAT.timberRough} p={[-w * 0.05, 0.12, d * 0.38]} s={[0.36, 0.24, 0.36]} r={[0, 0.3, 0]} />
          <Box m={MAT.plankGrey} p={[-w * 0.35, 0.1, -d * 0.05]} s={[0.32, 0.2, 0.56]} r={[0.25, 0.3, 0]} />
        </group>
      );
    case 'smelter':
      return (
        <group>
          <Box m={MAT.fieldstone} p={[w * 0.28, 0.35, -d * 0.15]} s={[0.7, 0.7, 0.7]} r={[0, 0.2, 0.04]} />
          <Box m={MAT.charred} p={[w * 0.28, 0.85, -d * 0.25]} s={[0.32, 0.6, 0.32]} r={[0, 0, 0.15]} />
          {[[0.3, 0.3], [0.1, 0.4], [0.45, 0.42]].map(([fx, fz], i) => (
            <mesh key={i} geometry={GEO.rock} material={MAT.copper} position={[-w * fx, 0.1, d * fz]} scale={0.14} castShadow />
          ))}
        </group>
      );
    case 'miningWorkshop':
      return <StoneBlocks p={[w * 0.3, 0, d * 0.25]} n={3} r={0.6} />;
    case 'tailor':
      return (
        <group position={[w * 0.32, 0, d * 0.2]}>
          <Box m={MAT.timberRough} p={[0, 0.5, 0]} s={[0.09, 1, 0.09]} r={[0, 0, 0.35]} />
          <Box m={MAT.canvasRed} p={[0.2, 0.12, 0.2]} s={[0.6, 0.03, 0.45]} r={[0, 0.5, 0.1]} shadow={false} />
          <Box m={MAT.hide} p={[-0.25, 0.1, 0.35]} s={[0.45, 0.03, 0.35]} r={[0, -0.3, 0]} shadow={false} />
        </group>
      );
    case 'market':
      return (
        <group>
          <Box m={MAT.plankGrey} p={[0, 0.35, d * 0.15]} s={[w * 0.6, 0.6, 0.6]} r={[0, 0.1, 0.12]} />
          <Box m={MAT.canvasRed} p={[0.2, 0.7, d * 0.05]} s={[w * 0.5, 0.04, 0.9]} r={[0.5, 0.2, 0.25]} />
        </group>
      );
    case 'hall':
      return (
        <group position={[w * 0.15, 0, -d * 0.1]}>
          <Box m={MAT.fieldstone} p={[0, 0.55, 0]} s={[0.9, 1.1, 0.9]} />
          <mesh geometry={GEO.sphere} material={MAT.ironDark} position={[0.75, 0.2, 0.5]} scale={[0.2, 0.18, 0.2]} castShadow />
          <Box m={MAT.royalBlueDark} p={[-0.7, 0.05, 0.6]} s={[0.5, 0.03, 0.7]} r={[0, 0.4, 0]} shadow={false} />
        </group>
      );
    default:
      return <Box m={MAT.fieldstone} p={[w * 0.28, 0.4, -d * 0.18]} s={[0.36, 0.8, 0.36]} />;
  }
}

/** Ruin of a building: crumbling footing, snapped posts, a torn wall, a collapsed roof and moss, plus a hint of its trade. */
export function DamagedModel({ kind, id }: { kind: ArchKind; id: string }) {
  const { w, d } = ARCH_SIZE[kind];
  const v = variantOf(id);
  const flip = v % 2 ? -1 : 1;
  const posts: [number, number, number][] = [[-1, -1, 1.5], [1, -1, 0.7 + v * 0.15], [-1, 1, 0.5], [1, 1, 1.1 - v * 0.1]];
  return (
    <group scale={[flip, 1, 1]}>
      <Box m={MAT.fieldstone} p={[0, 0.1, 0]} s={[w + 0.2, 0.2, d + 0.2]} />
      {[[-0.35, -0.5, 0.3], [0.45, 0.5, 0.25], [0.5, -0.45, 0.22]].map(([fx, fz, s], i) => (
        <mesh key={i} geometry={GEO.rock} material={i % 2 ? MAT.stone : MAT.stoneDark} position={[fx * w, s * 0.5, fz * d + (fz > 0 ? 0.25 : -0.25)]} scale={s} castShadow />
      ))}
      {posts.map(([sx, sz, h], i) => (
        <Box key={i} m={i === 2 ? MAT.charred : MAT.timberRough} p={[(sx * w) / 2, h / 2 + 0.2, (sz * d) / 2]} s={[0.16, h, 0.16]} r={[0, 0, i === 1 ? 0.12 : 0]} />
      ))}
      <Box m={MAT.plasterWorn} p={[-w * 0.22, 0.75, -d / 2 + 0.08]} s={[w * 0.5, 1.1, 0.14]} />
      <Box m={MAT.timberRough} p={[-w * 0.22, 1.32, -d / 2 + 0.14]} s={[w * 0.52, 0.1, 0.08]} r={[0, 0, 0.08]} shadow={false} />
      <Box m={MAT.plasterWorn} p={[-w / 2 + 0.08, 0.5, -d * 0.1]} s={[0.14, 0.6, d * 0.6]} />
      <group position={[w * 0.05, 0.55, -d * 0.05]} rotation={[0.5, 0.15, 0.22]}>
        <Box m={v > 1 ? MAT.shingleDark : MAT.thatchDark} p={[0, 0, 0]} s={[w * 0.75, 0.14, d * 0.55]} />
        <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[w * 0.12, 0.1, 0]} scale={[0.35, 0.08, 0.3]} />
      </group>
      <Box m={MAT.timberRough} p={[0.1, 0.42, d * 0.22]} s={[w * 0.85, 0.12, 0.12]} r={[0.15, 0.45, 0.35]} />
      <Box m={MAT.plankGrey} p={[-w * 0.08, 0.24, d / 2 + 0.25]} s={[0.6, 0.05, 1.1]} r={[0, 0.35, 0]} />
      <Box m={MAT.shutter} p={[w * 0.4, 0.22, d / 2 + 0.2]} s={[0.2, 0.04, 0.46]} r={[0, -0.6, 0.1]} shadow={false} />
      <TradeRemains kind={kind} w={w} d={d} />
      {[[-0.45, 0.45], [0.5, 0.4], [-0.2, -0.45], [0.05, 0.5], [0.45, -0.3]].map(([fx, fz], i) => (
        <mesh key={`w${i}`} geometry={GEO.oakBlob} material={i % 2 ? MAT.moss : MAT.oak} position={[fx * w, 0.2, fz * d]} scale={[0.42, 0.3, 0.38]} />
      ))}
      {[[0.15, -0.3], [-0.35, 0.1]].map(([fx, fz], i) => (
        <mesh key={`t${i}`} geometry={GEO.tuft} material={MAT.sprout} position={[fx * w, 0.3, fz * d]} scale={1.5} />
      ))}
    </group>
  );
}

function DamagedFarmland({ hx, hz }: { hx: number; hz: number }) {
  return (
    <group>
      <mesh geometry={GEO.box} material={MAT.soilDark} position={[0, 0.02, 0]} scale={[hx * 2, 0.25, hz * 2]} receiveShadow />
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh
          key={i}
          geometry={GEO.oakBlob}
          material={i % 3 ? MAT.moss : MAT.oak}
          position={[((i * 1.37) % (hx * 2)) - hx + 0.4, 0.25, ((i * 0.91) % (hz * 2)) - hz + 0.4]}
          scale={[0.45, 0.35, 0.45]}
        />
      ))}
      {[-hx, -hx + 1.1, hx - 0.4, hx].map((x, i) => (
        <mesh key={`p${i}`} geometry={GEO.box} material={MAT.rubbleWood} position={[x, 0.3, -hz - 0.3]} rotation={[0, 0, i % 2 ? 0.5 : -0.3]} scale={[0.12, 0.6, 0.12]} />
      ))}
      <mesh geometry={GEO.box} material={MAT.rubbleWood} position={[0, 0.15, hz + 0.3]} rotation={[0, 0.2, 0.1]} scale={[hx * 1.4, 0.08, 0.08]} />
    </group>
  );
}

/** King post, collar and raking struts across a gable triangle of base `d` and height `h` (local x across the gable). */
function GableFrame({ d, h }: { d: number; h: number }) {
  const rake = Math.atan2(h, d / 2);
  const len = Math.hypot(h, d / 2) * 0.86;
  return (
    <group>
      <Box m={MAT.timberDark} p={[0, h * 0.45, 0]} s={[0.1, h * 0.88, 0.06]} shadow={false} />
      <Box m={MAT.timberDark} p={[0, h * 0.42, 0]} s={[d * 0.6, 0.09, 0.06]} shadow={false} />
      {[-1, 1].map((k) => (
        <Box key={k} m={MAT.timberDark} p={[k * d * 0.22, h * 0.4, 0.01]} s={[0.08, len * 0.5, 0.05]} r={[0, 0, -k * (Math.PI / 2 - rake)]} shadow={false} />
      ))}
    </group>
  );
}

function RoyalBanner({ x, y, z }: { x: number; y: number; z: number }) {
  return (
    <group position={[x, y, z]}>
      <Box m={MAT.ironDark} p={[0, 0.06, 0.08]} s={[0.62, 0.05, 0.05]} shadow={false} />
      <Box m={MAT.royalBlue} p={[0, -0.55, 0.1]} s={[0.5, 1.15, 0.03]} />
      <Box m={MAT.gold} p={[0, -0.02, 0.12]} s={[0.5, 0.07, 0.02]} shadow={false} />
      <Box m={MAT.gold} p={[0, -0.5, 0.12]} s={[0.18, 0.18, 0.02]} r={[0, 0, Math.PI / 4]} shadow={false} />
      {[-1, 1].map((k) => <Box key={k} m={MAT.royalBlue} p={[k * 0.12, -1.18, 0.1]} s={[0.25, 0.18, 0.03]} r={[0, 0, k * 0.5]} />)}
    </group>
  );
}

/**
 * Rustic civic hall: heavy fieldstone and dressed-stone footing, a timber-framed hall under a steep slate roof with
 * framed gables, a projecting stone entrance with an arched doorway and iron-strapped double doors, royal banners and
 * a modest square stone tower. Deliberately restrained so a Grand Town Hall can read as the larger civic seat.
 */
function VillageHall({ level }: { level: number }) {
  const { w: hallW, d: hallD, h: hallH } = ARCH_SIZE.hall;
  const w = hallW - 0.4, d = hallD - 0.2, h = hallH - 0.2, roofH = 2;
  const ph = plinthHeight(3), base = 0.32, floor = base + ph, hz = -0.35;
  const front = hz + d / 2 + 0.03;
  const porch = { w: 1.6, d: 0.85, h: 2.05 };
  const pz = front + porch.d / 2 - 0.08;
  const tower = { x: -1.9, z: -1.45, s: 1.15, top: 5.3 };
  return (
    <group>
      <Box m={MAT.fieldstone} p={[0, 0.16, -0.05]} s={[5, 0.32, 4.1]} />
      <Box m={MAT.stoneDark} p={[0, 0.02, 2.05]} s={[5, 0.04, 0.06]} shadow={false} />
      <group position={[0, base, hz]}>
        <House w={w} d={d} h={h} stage={3} variant={1} roof={MAT.slate} roofH={roofH} chimney={false} shutter={MAT.shutterBlue} front={<></>} />
        {[-1, 1].map((sx) => (
          <group key={sx} position={[sx * (w / 2 + 0.07), ph + h, 0]} rotation={[0, (sx * Math.PI) / 2, 0]}>
            <GableFrame d={d} h={roofH} />
          </group>
        ))}
      </group>
      {[-1, 1].map((sx) => <RoyalBanner key={sx} x={sx * 1.3} y={floor + h - 0.15} z={front} />)}
      <group position={[0, floor, pz]}>
        <Box m={MAT.dressedStone} p={[0, porch.h / 2, 0]} s={[porch.w, porch.h, porch.d]} />
        {[-1, 1].map((sx) => <Box key={sx} m={MAT.stone} p={[sx * (porch.w / 2 + 0.04), porch.h / 2 - 0.1, porch.d / 2 - 0.1]} s={[0.18, porch.h - 0.2, 0.22]} />)}
        <group position={[0, 0, porch.d / 2]}>
          <Box m={MAT.stone} p={[0, 0.66, 0.02]} s={[1.18, 1.32, 0.04]} shadow={false} />
          <Cyl m={MAT.stone} p={[0, 1.32, 0.02]} s={[0.59, 0.04, 0.59]} r={[Math.PI / 2, 0, 0]} />
          <Box m={MAT.timberDark} p={[0, 0.64, 0.03]} s={[0.98, 1.28, 0.04]} shadow={false} />
          <Cyl m={MAT.timberDark} p={[0, 1.28, 0.03]} s={[0.49, 0.045, 0.49]} r={[Math.PI / 2, 0, 0]} />
          {[-1, 1].map((k) => (
            <group key={k} position={[k * 0.235, 0, 0.06]}>
              <Box m={MAT.plank} p={[0, 0.63, 0]} s={[0.44, 1.24, 0.04]} shadow={false} />
              {[0.25, 0.65, 1.05].map((y) => <Box key={y} m={MAT.ironDark} p={[k * -0.02, y, 0.025]} s={[0.4, 0.05, 0.02]} shadow={false} />)}
              <mesh geometry={GEO.ring} material={MAT.ironDark} position={[-k * 0.13, 0.66, 0.04]} scale={0.06} />
            </group>
          ))}
          {[-1, 1].map((k) => <Lantern key={k} p={[k * 0.68, 1.55, 0.08]} />)}
        </group>
        <group position={[0, porch.h, 0]} rotation={[0, Math.PI / 2, 0]}>
          <GableRoof w={porch.d + 0.15} d={porch.w} h={0.95} mat={MAT.slate} stage={3} gable={MAT.plaster} over={0.18} />
          <group position={[-(porch.d / 2 + 0.11), 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <GableFrame d={porch.w} h={0.95} />
          </group>
        </group>
      </group>
      {[0, 1].map((i) => {
        const top = floor - 0.02 - i * 0.22;
        return <Box key={i} m={MAT.dressedStone} p={[0, top / 2, pz + porch.d / 2 + 0.16 + i * 0.2]} s={[1.5 + i * 0.3, top, 0.32]} />;
      })}
      <group position={[tower.x, 0, tower.z]}>
        <Box m={MAT.fieldstone} p={[0, 0.3, 0]} s={[tower.s + 0.2, 0.6, tower.s + 0.2]} />
        <Box m={MAT.dressedStone} p={[0, tower.top / 2, 0]} s={[tower.s, tower.top, tower.s]} />
        {[-1, 1].map((sx) => [-1, 1].map((sz) => (
          <Box key={`${sx}${sz}`} m={MAT.stone} p={[(sx * tower.s) / 2, tower.top / 2, (sz * tower.s) / 2]} s={[0.16, tower.top, 0.16]} shadow={false} />
        )))}
        <Box m={MAT.stone} p={[0, tower.top - 0.05, 0]} s={[tower.s + 0.16, 0.12, tower.s + 0.16]} />
        {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((r) => (
          <group key={r} rotation={[0, r, 0]}>
            <Box m={MAT.timberDark} p={[0, tower.top - 0.5, tower.s / 2 + 0.01]} s={[0.36, 0.55, 0.03]} shadow={false} />
            <Cyl m={MAT.timberDark} p={[0, tower.top - 0.22, tower.s / 2 + 0.01]} s={[0.18, 0.03, 0.18]} r={[Math.PI / 2, 0, 0]} />
          </group>
        ))}
        <Box m={MAT.timberDark} p={[0, tower.top - 1.6, tower.s / 2 + 0.01]} s={[0.2, 0.36, 0.03]} shadow={false} />
        <mesh material={MAT.slate} position={[0, tower.top + 0.42, 0]} rotation={[0, Math.PI / 4, 0]} scale={[0.92, 0.85, 0.92]} castShadow>
          <coneGeometry args={[1, 1, 4]} />
        </mesh>
        <Cyl m={MAT.ironDark} p={[0, tower.top + 1.15, 0]} s={[0.025, 0.7, 0.025]} />
        <Box m={MAT.royalBlue} p={[0.2, tower.top + 1.3, 0]} s={[0.36, 0.22, 0.02]} />
        <mesh geometry={GEO.sphere} material={MAT.gold} position={[0, tower.top + 1.52, 0]} scale={0.06} />
      </group>
      <LevelPennants level={level} x={2.4} z={-1.9} />
    </group>
  );
}

export function RestoredModel({ def, level }: { def: RuinDef; level: number }) {
  if (def.kind === 'farmland') return null;
  return <group scale={archFit(RUIN_ARCH[def.kind], def.collider)}><RestoredBody def={def} kind={def.kind} level={level} /></group>;
}

function RestoredBody({ def, kind, level }: { def: RuinDef; kind: Exclude<RuinKind, 'farmland'>; level: number }) {
  const look = archLook(RUIN_ARCH[kind], def.id, level, def.maxLevel);
  switch (kind) {
    case 'homestead': return <HomesteadModel look={look} level={level} />;
    case 'market': return <MarketModel look={look} level={level} />;
    case 'cottage': return <CottageModel look={look} level={level} />;
    case 'depot': return <DepotModel look={look} level={level} />;
    case 'lumberWorkshop': return <WorkshopModel look={look} level={level} />;
    case 'miningWorkshop': return <MiningWorkshopModel look={look} level={level} />;
    case 'hall': return <VillageHall level={level} />;
    case 'tailor': return <TailorModel look={look} level={level} />;
    case 'sawmill': return <SawmillModel look={look} level={level} />;
    case 'smelter': return <SmelterModel look={look} level={level} />;
    case 'blacksmith': return <BlacksmithModel look={look} level={level} />;
  }
}

export function DamagedRuinModel({ def }: { def: RuinDef }) {
  if (def.kind === 'farmland') return <DamagedFarmland hx={def.collider.hx} hz={def.collider.hz} />;
  const kind = RUIN_ARCH[def.kind];
  return <group scale={archFit(kind, def.collider)}><DamagedModel kind={kind} id={def.id} /></group>;
}

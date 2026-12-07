import { GEO, MAT } from '@/game/render/assets';

export function PineTree({ big = true }: { big?: boolean }) {
  const s = big ? 1 : 0.75;
  return (
    <group scale={s}>
      <mesh geometry={GEO.trunk} material={MAT.trunk} position={[0, 0.5, 0]} castShadow />
      <mesh geometry={GEO.cone} material={MAT.pineDark} position={[0, 1.55, 0]} scale={[1.15, 1.6, 1.15]} castShadow />
      <mesh geometry={GEO.cone} material={MAT.pine} position={[0, 2.45, 0]} scale={[0.85, 1.3, 0.85]} castShadow />
      <mesh geometry={GEO.cone} material={MAT.pine} position={[0, 3.2, 0]} scale={[0.5, 0.9, 0.5]} castShadow />
    </group>
  );
}

export function Boulder() {
  return (
    <group>
      <mesh geometry={GEO.rock} material={MAT.rock} position={[0, 0.45, 0]} scale={[1, 0.8, 0.9]} castShadow receiveShadow />
      <mesh geometry={GEO.rock} material={MAT.rockDark} position={[0.55, 0.25, 0.35]} scale={0.5} rotation={[0.4, 0.8, 0]} castShadow />
      <mesh geometry={GEO.rock} material={MAT.moss} position={[-0.15, 0.95, 0.05]} scale={[0.55, 0.18, 0.5]} />
    </group>
  );
}

export function QuarryRock() {
  return (
    <group>
      <mesh geometry={GEO.rock} material={MAT.rockDark} position={[0, 0.35, 0]} scale={[0.75, 0.6, 0.7]} rotation={[0, 0.6, 0.2]} castShadow />
      <mesh geometry={GEO.rock} material={MAT.rock} position={[0.35, 0.65, -0.1]} scale={0.35} castShadow />
    </group>
  );
}

export function LargePine() {
  return (
    <group scale={1.25}>
      <mesh geometry={GEO.trunk} material={MAT.trunk} position={[0, 0.55, 0]} scale={[1.3, 1.1, 1.3]} castShadow />
      <mesh geometry={GEO.cone} material={MAT.pineDark} position={[0, 1.6, 0]} scale={[1.3, 1.7, 1.3]} castShadow />
      <mesh geometry={GEO.cone} material={MAT.pineDark} position={[0, 2.5, 0]} scale={[1.0, 1.4, 1.0]} castShadow />
      <mesh geometry={GEO.cone} material={MAT.pine} position={[0, 3.3, 0]} scale={[0.7, 1.1, 0.7]} castShadow />
      <mesh geometry={GEO.cone} material={MAT.pine} position={[0, 3.95, 0]} scale={[0.38, 0.8, 0.38]} castShadow />
    </group>
  );
}

export function BroadOak({ autumn = false }: { autumn?: boolean }) {
  const leaf = autumn ? MAT.oakAutumn : MAT.oak;
  return (
    <group>
      <mesh geometry={GEO.trunk} material={MAT.trunk} position={[0, 0.8, 0]} scale={[1.8, 1.6, 1.8]} castShadow />
      <mesh geometry={GEO.trunk} material={MAT.trunk} position={[0.45, 1.6, 0]} rotation={[0, 0, -0.8]} scale={[0.7, 0.9, 0.7]} />
      <mesh geometry={GEO.oakBlob} material={leaf} position={[0, 2.5, 0]} scale={[1.6, 1.15, 1.5]} castShadow />
      <mesh geometry={GEO.oakBlob} material={MAT.oakLight} position={[0.9, 2.8, 0.4]} scale={0.85} castShadow />
      <mesh geometry={GEO.oakBlob} material={leaf} position={[-0.8, 2.7, -0.4]} scale={0.85} castShadow />
    </group>
  );
}

export function HardwoodTree() {
  return (
    <group>
      <mesh geometry={GEO.trunk} material={MAT.hardwoodTrunk} position={[0, 1.1, 0]} scale={[1.9, 2.2, 1.9]} castShadow />
      <mesh geometry={GEO.oakBlob} material={MAT.hardwoodLeafDark} position={[0, 3, 0]} scale={[1.7, 1.0, 1.7]} castShadow />
      <mesh geometry={GEO.oakBlob} material={MAT.hardwoodLeaf} position={[0.2, 3.7, 0.1]} scale={[1.2, 0.8, 1.2]} castShadow />
      <mesh geometry={GEO.oakBlob} material={MAT.hardwoodLeaf} position={[-0.9, 2.8, 0.5]} scale={0.7} castShadow />
    </group>
  );
}

export function LimestoneRock() {
  return (
    <group>
      <mesh geometry={GEO.box} material={MAT.limestone} position={[0, 0.45, 0]} scale={[1.3, 0.9, 1.0]} rotation={[0, 0.3, 0.05]} castShadow />
      <mesh geometry={GEO.box} material={MAT.limestoneDark} position={[0.45, 0.95, 0.1]} scale={[0.7, 0.4, 0.6]} rotation={[0, -0.4, 0]} castShadow />
      <mesh geometry={GEO.rock} material={MAT.limestone} position={[-0.6, 0.3, 0.35]} scale={0.4} castShadow />
    </group>
  );
}

function OreRock({ vein, accent }: { vein: typeof MAT.copper; accent?: typeof MAT.copper }) {
  return (
    <group>
      <mesh geometry={GEO.rock} material={MAT.slate} position={[0, 0.5, 0]} scale={[0.95, 0.85, 0.85]} castShadow />
      <mesh geometry={GEO.rock} material={vein} position={[0.42, 0.75, 0.35]} scale={0.3} />
      <mesh geometry={GEO.rock} material={vein} position={[-0.35, 0.55, 0.5]} scale={0.24} />
      <mesh geometry={GEO.rock} material={accent ?? vein} position={[0.1, 1.15, -0.2]} scale={0.22} />
    </group>
  );
}

export const CopperRock = () => <OreRock vein={MAT.copper} accent={MAT.copperGreen} />;
export const IronRock = () => <OreRock vein={MAT.iron} accent={MAT.ironRust} />;

const WHEAT_STALKS: [number, number, number][] = [
  [0, 0, 0], [0.18, 0.1, 0.4], [-0.18, -0.1, -0.3], [0.12, 0.2, -0.5], [-0.2, 0.15, 0.6], [0.05, -0.2, 0.2],
];

export function WildWheat() {
  return (
    <group>
      {WHEAT_STALKS.map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, 0, r * 0.4]}>
          <mesh geometry={GEO.stalk} material={MAT.sprout} position={[0, 0.35, 0]} />
          <mesh geometry={GEO.oakBlob} material={MAT.wheat} position={[0, 0.72, 0]} scale={[0.06, 0.14, 0.06]} />
        </group>
      ))}
    </group>
  );
}

const BERRY_SPOTS: [number, number, number][] = [
  [0.42, 0.62, 0.3], [-0.38, 0.7, 0.25], [0.1, 0.92, -0.4], [-0.2, 0.48, -0.45], [0.48, 0.42, -0.2], [-0.5, 0.4, 0.05], [0.05, 0.98, 0.32], [0.3, 0.8, -0.1],
];

/** A low, rounded bramble studded with ripe berries; picked by hand. */
export function BerryBush() {
  return (
    <group>
      <mesh geometry={GEO.oakBlob} material={MAT.bushLeafDark} position={[0, 0.45, 0]} scale={[0.68, 0.48, 0.62]} castShadow />
      <mesh geometry={GEO.oakBlob} material={MAT.bushLeaf} position={[0.18, 0.66, 0.08]} scale={[0.48, 0.38, 0.46]} castShadow />
      <mesh geometry={GEO.oakBlob} material={MAT.bushLeaf} position={[-0.22, 0.6, -0.12]} scale={[0.42, 0.34, 0.4]} castShadow />
      {BERRY_SPOTS.map(([x, y, z], i) => <mesh key={i} geometry={GEO.sphere} material={MAT.berry} position={[x, y, z]} scale={0.075} />)}
    </group>
  );
}

export function Stump({ wide = 1 }: { wide?: number }) {
  return <mesh geometry={GEO.cylinder} material={MAT.stump} position={[0, 0.15, 0]} scale={[0.28 * wide, 0.3, 0.28 * wide]} castShadow />;
}

/** What grows back where a permanent node was cleared for good: low grass and a few wildflowers. */
export function Regrowth() {
  return (
    <group>
      <mesh geometry={GEO.tuft} material={MAT.sprout} position={[0.25, 0.1, 0.1]} scale={0.9} />
      <mesh geometry={GEO.tuft} material={MAT.sprout} position={[-0.3, 0.08, -0.2]} scale={0.7} />
      <mesh geometry={GEO.sphere} material={MAT.gold} position={[-0.05, 0.14, 0.32]} scale={0.07} />
      <mesh geometry={GEO.sphere} material={MAT.plaster} position={[0.4, 0.12, -0.25]} scale={0.06} />
    </group>
  );
}

export function Rubble() {
  return (
    <group>
      <mesh geometry={GEO.rock} material={MAT.rockDark} position={[0.2, 0.08, 0]} scale={0.16} />
      <mesh geometry={GEO.rock} material={MAT.rock} position={[-0.2, 0.07, 0.15]} scale={0.13} />
    </group>
  );
}

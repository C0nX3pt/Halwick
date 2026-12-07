import { useMemo } from 'react';
import { AREAS, type AreaDef } from '@/game/config/areas';
import { RUINS, type RuinDef } from '@/game/config/ruins';
import { CONNECTIONS, type ConnectionDef } from '@/game/config/connections';
import { FUTURE_PATH, TERRITORIES, type TerritoryDef } from '@/game/config/territories';
import { INNER_BRIDGES, RIDGES, STONE_BRIDGES, TIMBER_BRIDGE } from '@/game/config/world';
import { mulberry32 } from '@/game/core/noise';
import { heightAt } from '@/game/core/terrain';
import { HIDDEN_AREA, HIDDEN_CONNECTION, HIDDEN_EXIT, HIDDEN_POST, HIDDEN_RUIN, LANDMARKS } from '@/game/config/discoveries';
import { areaHidden, connectionHidden, exitHidden, postHidden, ruinHidden } from '@/game/core/discovery';
import { useEngineSelector } from '@/game/GameContext';
import { Reveal } from './Reveal';
import { GEO, MAT } from './assets';
import { Farm } from './models/Farm';
import { DamagedRuinModel, RestoredModel } from './models/Ruins';
import { TravelPostModel } from './models/Structures';

function Ruin({ def }: { def: RuinDef }) {
  const level = useEngineSelector((e) => e.state.ruins[def.id]?.level ?? 0);
  const hidden = useEngineSelector((e) => ruinHidden(e.state, def.id));
  const y = heightAt(def.x, def.z);
  if (hidden) return null;
  return (
    <Reveal id={HIDDEN_RUIN[def.id]}>
    <group position={[def.x, def.kind === 'farmland' ? y - 0.1 : y, def.z]} rotation={[0, def.rot, 0]}>
      {level === 0 && <DamagedRuinModel def={def} />}
      {level > 0 && def.kind === 'farmland' && <Farm farmId={def.id} hx={def.collider.hx} hz={def.collider.hz} />}
      {level > 0 && def.kind !== 'farmland' && <RestoredModel def={def} level={level} />}
    </group>
    </Reveal>
  );
}

function TravelPost({ t }: { t: TerritoryDef }) {
  const built = useEngineSelector((e) => e.state.travelPosts[t.id]);
  const hidden = useEngineSelector((e) => postHidden(e.state, t.id));
  const { x, z } = t.travelPost;
  if (hidden) return null;
  return (
    <Reveal id={HIDDEN_POST[t.id]}>
    <group position={[x, heightAt(x, z), z]}>
      <TravelPostModel built={built} />
    </group>
    </Reveal>
  );
}

function Barricade({ x, z, sign }: { x: number; z: number; sign?: boolean }) {
  return (
    <group position={[x, heightAt(x, z), z]}>
      {[-2, -0.7, 0.7, 2].map((px) => (
        <mesh key={px} geometry={GEO.box} material={MAT.timber} position={[px, 0.7, 0]} scale={[0.18, 1.4, 0.18]} castShadow />
      ))}
      <mesh geometry={GEO.box} material={MAT.wood} position={[0, 0.85, 0.1]} rotation={[0, 0, 0.3]} scale={[4.6, 0.2, 0.08]} castShadow />
      <mesh geometry={GEO.box} material={MAT.wood} position={[0, 0.85, 0.12]} rotation={[0, 0, -0.3]} scale={[4.6, 0.2, 0.08]} castShadow />
      <mesh geometry={GEO.box} material={MAT.woodLight} position={[0, 0.4, 0.1]} scale={[4.4, 0.16, 0.08]} />
      {sign && <mesh geometry={GEO.box} material={MAT.awningA} position={[0, 1.6, 0.12]} scale={[1.2, 0.45, 0.06]} />}
    </group>
  );
}

function OpenGatePosts({ x, z }: { x: number; z: number }) {
  return (
    <group>
      {[-2.6, 2.6].map((dx) => (
        <group key={dx} position={[x + dx, heightAt(x + dx, z), z]}>
          <mesh geometry={GEO.cylinder} material={MAT.timber} position={[0, 1.2, 0]} scale={[0.14, 2.4, 0.14]} castShadow />
          <mesh geometry={GEO.box} material={MAT.roofGreen} position={[0, 1.8, 0.05]} scale={[0.05, 0.9, 0.55]} />
        </group>
      ))}
    </group>
  );
}

/** Rockfall blocking a narrow pass; cleared, it leaves boulders lining the road. */
function RockyPass({ x, z, open, pale = false }: { x: number; z: number; open: boolean; pale?: boolean }) {
  const rocks: [number, number, number, number][] = open
    ? [[-3.2, 0, 1.1, 0], [3.3, 0.6, 1.3, 1], [-3.6, -2.4, 0.9, 1], [3.5, -2.8, 0.8, 0], [-2.9, 2.4, 0.7, 1]]
    : [[-1.2, 0, 1.1, 0], [0.6, 0.2, 1.25, 1], [1.9, -0.3, 0.8, 0], [-0.3, -0.9, 0.7, 1], [-2.2, 0.5, 0.75, 1], [0.9, 0.9, 0.55, 0], [-3.2, 0, 1.1, 0], [3.3, 0.6, 1.3, 1]];
  return (
    <group position={[x, heightAt(x, z), z]}>
      {rocks.map(([rx, rz, sc, m], i) => (
        <mesh key={i} geometry={GEO.rock} material={pale ? (m ? MAT.limestoneDark : MAT.limestone) : m ? MAT.rockDark : MAT.rock} position={[rx, sc * 0.45, rz]} rotation={[i, i * 1.7, 0]} scale={[sc, sc * 0.8, sc * 0.9]} castShadow />
      ))}
      {!open && <mesh geometry={GEO.box} material={MAT.awningA} position={[2.4, 1.1, 1.2]} rotation={[0, -0.3, 0.1]} scale={[0.8, 0.35, 0.05]} />}
      {open && <mesh geometry={GEO.cylinder} material={MAT.timber} position={[2.6, 0.7, 1.6]} scale={[0.07, 1.4, 0.07]} castShadow />}
    </group>
  );
}

/** Timber bridge over Mossbrook: collapsed planks while locked, a railed footbridge once restored. */
function TimberBridge({ open, at = TIMBER_BRIDGE }: { open: boolean; at?: typeof TIMBER_BRIDGE }) {
  const { x, z, length, width } = at;
  const half = length / 2;
  return (
    <group position={[x, 0, z]}>
      {[-1, 1].map((sz) => (
        <group key={sz}>
          {[-1, 1].map((sx) => (
            <mesh key={sx} geometry={GEO.cylinder} material={MAT.timber} position={[sx * (width / 2), -0.3, sz * (half - 0.8)]} scale={[0.16, 1.4, 0.16]} castShadow />
          ))}
        </group>
      ))}
      {open ? (
        <>
          {Array.from({ length: 9 }).map((_, i) => (
            <mesh key={i} geometry={GEO.box} material={i % 2 ? MAT.wood : MAT.woodLight} position={[0, 0.06, -half + 0.36 + i * ((length - 0.7) / 8)]} scale={[width, 0.16, 0.66]} receiveShadow castShadow />
          ))}
          {[-1, 1].map((sx) => (
            <group key={sx}>
              <mesh geometry={GEO.box} material={MAT.timber} position={[sx * (width / 2 + 0.05), 0.75, 0]} scale={[0.1, 0.1, length]} castShadow />
              {[-half + 0.3, 0, half - 0.3].map((pz) => (
                <mesh key={pz} geometry={GEO.box} material={MAT.timber} position={[sx * (width / 2 + 0.05), 0.42, pz]} scale={[0.1, 0.7, 0.1]} />
              ))}
            </group>
          ))}
        </>
      ) : (
        <>
          <mesh geometry={GEO.box} material={MAT.wood} position={[0, 0.04, -half + 1]} scale={[width, 0.16, 2]} receiveShadow castShadow />
          <mesh geometry={GEO.box} material={MAT.rubbleWood} position={[0.3, -0.45, 0.4]} rotation={[0.5, 0.2, 0.15]} scale={[width * 0.8, 0.12, 1.6]} />
          <mesh geometry={GEO.box} material={MAT.rubbleWood} position={[-0.6, -0.55, 1.2]} rotation={[-0.3, -0.4, 0.2]} scale={[0.2, 0.15, 2]} />
          <mesh geometry={GEO.box} material={MAT.wood} position={[0, 0.04, half - 0.8]} scale={[width, 0.16, 1.6]} receiveShadow castShadow />
        </>
      )}
    </group>
  );
}

/** Arched stone bridge: two river arches on a cutwater pier, parapets and moss. Damaged, its middle span has fallen into the river. */
function StoneBridge({ open, at }: { open: boolean; at: typeof TIMBER_BRIDGE }) {
  const { x, z, length, width } = at;
  const half = length / 2;
  const deck = open ? [[0, length]] : [[-half + 1.4, 2.8], [half - 1.3, 2.6]];
  return (
    <group position={[x, 0, z]}>
      {[-1, 1].map((sz) => (
        <mesh key={sz} geometry={GEO.box} material={MAT.fieldstone} position={[0, -0.45, sz * (half - 0.7)]} scale={[width + 0.4, 1.1, 1.4]} castShadow receiveShadow />
      ))}
      <mesh geometry={GEO.box} material={MAT.fieldstone} position={[0, -0.6, 0]} scale={[width + 0.2, 1, 0.9]} castShadow />
      {[-1, 1].map((sx) => (
        <mesh key={sx} geometry={GEO.box} material={MAT.stoneDark} position={[sx * (width / 2 + 0.25), -0.75, 0]} rotation={[0, Math.PI / 4, 0]} scale={[0.5, 0.8, 0.5]} />
      ))}
      {[-1, 1].map((k) => (
        <group key={k} position={[0, 0, k * half * 0.45]}>
          {[-0.75, -0.4, 0, 0.4, 0.75].map((dz, i) => (
            <mesh key={i} geometry={GEO.box} material={MAT.dressedStone} position={[0, -0.16 - Math.abs(dz) * 0.35, dz * 1.35]} rotation={[dz * -0.55, 0, 0]} scale={[width - 0.1, 0.22, 0.42]} castShadow />
          ))}
        </group>
      ))}
      {deck.map(([cz, len]) => (
        <group key={cz} position={[0, 0, cz]}>
          <mesh geometry={GEO.box} material={MAT.dressedStone} position={[0, 0.06, 0]} scale={[width, 0.2, len]} receiveShadow castShadow />
          {[-1, 1].map((sx) => (
            <mesh key={sx} geometry={GEO.box} material={open ? MAT.stone : MAT.stoneDark} position={[sx * (width / 2 + 0.06), 0.42, 0]} scale={[0.2, 0.55, len]} castShadow />
          ))}
        </group>
      ))}
      {open ? (
        <>
          {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
            <mesh key={`${sx}${sz}`} geometry={GEO.box} material={MAT.dressedStone} position={[sx * (width / 2 + 0.06), 0.8, sz * (half - 0.2)]} scale={[0.3, 0.3, 0.3]} castShadow />
          )))}
          <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[width / 2 + 0.1, 0.72, -1.2]} scale={[0.18, 0.08, 0.5]} />
        </>
      ) : (
        <>
          <mesh geometry={GEO.box} material={MAT.dressedStone} position={[0.4, -0.55, 0.2]} rotation={[0.4, 0.3, 0.2]} scale={[width * 0.7, 0.2, 1.4]} />
          <mesh geometry={GEO.rock} material={MAT.stoneDark} position={[-0.8, -0.5, -0.4]} scale={[0.5, 0.35, 0.45]} />
          <mesh geometry={GEO.rock} material={MAT.fieldstone} position={[1, -0.45, 0.9]} scale={[0.4, 0.3, 0.4]} />
          <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[-width / 2, 0.2, -half + 1]} scale={[0.4, 0.18, 0.6]} />
          <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[width / 2 - 0.2, 0.2, half - 1.1]} scale={[0.35, 0.16, 0.5]} />
        </>
      )}
    </group>
  );
}

function Gate({ t }: { t: TerritoryDef }) {
  const unlocked = useEngineSelector((e) => e.state.territories[t.id].unlocked);
  const hidden = useEngineSelector((e) => exitHidden(e.state, t.id));
  const g = t.gate;
  if (!g || g.style === 'bridge' || hidden) return null;
  if (g.style === 'pass') return <Reveal id={HIDDEN_EXIT[t.id]}><RockyPass x={g.x} z={g.barrierZ} open={unlocked} /></Reveal>;
  return (
    <Reveal id={HIDDEN_EXIT[t.id]}>
      {g.style === 'woodBridge' && <TimberBridge open={unlocked} at={g.bridge ? { ...TIMBER_BRIDGE, ...g.bridge } : TIMBER_BRIDGE} />}
      {unlocked ? <OpenGatePosts x={g.x} z={g.barrierZ} /> : <Barricade x={g.x} z={g.barrierZ} sign />}
    </Reveal>
  );
}

function InnerBridge({ def }: { def: ConnectionDef }) {
  const restored = useEngineSelector((e) => e.state.connections[def.id]?.restored ?? false);
  const visible = useEngineSelector((e) => e.state.territories[def.between[0]].unlocked && !connectionHidden(e.state, def.id));
  if (!visible) return null;
  return <Reveal id={HIDDEN_CONNECTION[def.id]}>{STONE_BRIDGES.has(def.id) ? <StoneBridge open={restored} at={INNER_BRIDGES[def.id]} /> : <TimberBridge open={restored} at={INNER_BRIDGES[def.id]} />}</Reveal>;
}

/** A ridge: a full-width wall of weathered outcrops, broken only where its old path crosses. */
function Ridge({ def, seed }: { def: (typeof RIDGES)[number]; seed: number }) {
  const pathShown = useEngineSelector((e) => !connectionHidden(e.state, def.connection));
  const rocks = useMemo(() => {
    const path = CONNECTIONS.find((c) => c.id === def.connection)!.corridor;
    const rand = mulberry32(seed);
    const out: { x: number; z: number; s: number; r: number; dark: boolean; gap: boolean }[] = [];
    for (let x = def.minX; x <= def.maxX; x += 1.35) {
      for (const row of [-0.9, 0.9]) {
        const px = x + (rand() - 0.5) * 0.8;
        const gap = px > path.minX - 0.6 && px < path.maxX + 0.6;
        out.push({ x: px, z: def.z + row + (rand() - 0.5) * 0.5, s: 0.85 + rand() * 0.75, r: rand() * 6, dark: rand() < 0.45, gap });
      }
    }
    return out;
  }, [def, seed]);
  const [light, dark] = def.pale ? [MAT.limestone, MAT.limestoneDark] : [MAT.rock, MAT.rockDark];
  return (
    <group>
      {rocks.filter((k) => !k.gap || !pathShown).map((k, i) => (
        <mesh key={i} geometry={GEO.rock} material={k.dark ? dark : light} position={[k.x, heightAt(k.x, k.z) + k.s * 0.45, k.z]} rotation={[k.r, k.r * 1.7, 0]} scale={[k.s, k.s * 1.1, k.s * 0.9]} castShadow receiveShadow />
      ))}
    </group>
  );
}

/** The damaged quarry path through the ridge: rockfall until repaired, then a cleared cut lined with boulders. */
function QuarryPath({ def }: { def: ConnectionDef }) {
  const restored = useEngineSelector((e) => e.state.connections[def.id]?.restored ?? false);
  const visible = useEngineSelector((e) => e.state.territories[def.between[0]].unlocked && !connectionHidden(e.state, def.id));
  if (!visible) return null;
  const c = def.corridor;
  const ridge = RIDGES.find((r) => r.connection === def.id)!;
  return <Reveal id={HIDDEN_CONNECTION[def.id]}><RockyPass x={(c.minX + c.maxX) / 2} z={ridge.z} open={restored} pale={ridge.pale} /></Reveal>;
}

/** Fallen trunks and brush choke the trail until it is cleared; afterwards a rutted road with marker posts remains. */
function Trail({ def }: { def: ConnectionDef }) {
  const restored = useEngineSelector((e) => e.state.connections[def.id]?.restored ?? false);
  const visible = useEngineSelector((e) => def.between.some((t) => e.state.territories[t].unlocked));
  const { corridor: c } = def;
  const cx = (c.minX + c.maxX) / 2;
  const markers = useMemo(() => {
    const out: { x: number; z: number }[] = [];
    for (let z = c.maxZ - 2; z > c.minZ + 1; z -= 5) out.push({ x: z % 2 ? c.minX - 0.4 : c.maxX + 0.4, z });
    return out;
  }, [c]);
  if (!visible) return null;
  if (restored) {
    return (
      <group>
        {markers.map((m) => (
          <group key={m.z} position={[m.x, heightAt(m.x, m.z), m.z]}>
            <mesh geometry={GEO.cylinder} material={MAT.timber} position={[0, 0.45, 0]} scale={[0.07, 0.9, 0.07]} castShadow />
            <mesh geometry={GEO.box} material={MAT.gold} position={[0, 0.92, 0]} scale={[0.14, 0.08, 0.14]} />
          </group>
        ))}
      </group>
    );
  }
  return (
    <group>
      {def.ends.map((e, i) => (
        <group key={i} position={[cx, heightAt(cx, e.z), e.z + (i === 0 ? -1.8 : 1.8)]}>
          <mesh geometry={GEO.cylinder} material={MAT.trunk} rotation={[0.1, 0.25, Math.PI / 2]} position={[0, 0.32, 0]} scale={[0.34, 4.6, 0.34]} castShadow />
          <mesh geometry={GEO.cylinder} material={MAT.trunk} rotation={[-0.1, -0.4, Math.PI / 2]} position={[0.3, 0.78, 0.25]} scale={[0.26, 3.6, 0.26]} castShadow />
          <mesh geometry={GEO.oakBlob} material={MAT.oak} position={[-1.9, 0.5, 0.2]} scale={[0.9, 0.6, 0.8]} castShadow />
          <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[1.7, 0.35, -0.3]} scale={[0.6, 0.4, 0.6]} />
        </group>
      ))}
      {markers.map((m, i) => (
        <mesh key={m.z} geometry={GEO.cylinder} material={MAT.trunk} rotation={[0, i * 1.3, Math.PI / 2]} position={[cx, heightAt(cx, m.z) + 0.28, m.z]} scale={[0.28, 3.2, 0.28]} castShadow />
      ))}
    </group>
  );
}

function FutureBarrier() {
  return (
    <group>
      <Barricade x={FUTURE_PATH.x} z={FUTURE_PATH.barrierZ} />
      <group position={[FUTURE_PATH.x - 1, heightAt(FUTURE_PATH.x - 1, FUTURE_PATH.barrierZ + 1.4), FUTURE_PATH.barrierZ + 1.4]}>
        <mesh geometry={GEO.cylinder} material={MAT.timber} position={[0, 0.8, 0]} scale={[0.08, 1.6, 0.08]} castShadow />
        <mesh geometry={GEO.box} material={MAT.cloth} position={[0, 1.4, 0]} scale={[1.1, 0.5, 0.06]} castShadow />
        <mesh geometry={GEO.box} material={MAT.timber} position={[0, 1.4, 0.04]} scale={[0.8, 0.06, 0.02]} />
      </group>
    </group>
  );
}

function AreaSign({ a }: { a: AreaDef }) {
  const level = useEngineSelector((e) => e.state.areas[a.id] ?? 1);
  const patch = useMemo(() => (a.ground === 'woodland' || a.ground === 'berry' ? MAT.moss : MAT.dirt), [a.ground]);
  const hidden = useEngineSelector((e) => areaHidden(e.state, a.id));
  if (hidden) return null;
  return (
    <Reveal id={HIDDEN_AREA[a.id]}>
      <mesh geometry={GEO.disc} material={patch} rotation={[-Math.PI / 2, 0, 0]} position={[a.x, heightAt(a.x, a.z) + 0.03, a.z]} scale={a.r + 0.6} receiveShadow />
      <group position={[a.sign.x, heightAt(a.sign.x, a.sign.z), a.sign.z]}>
        <mesh geometry={GEO.cylinder} material={MAT.timber} position={[0, 0.7, 0]} scale={[0.08, 1.4, 0.08]} castShadow />
        <mesh geometry={GEO.box} material={MAT.woodLight} position={[0, 1.25, 0]} scale={[0.9, 0.42, 0.06]} castShadow />
        <mesh geometry={GEO.box} material={a.ground === 'woodland' ? MAT.pine : a.ground === 'berry' ? MAT.berry : MAT.rock} position={[-0.22, 1.25, 0.04]} scale={[0.26, 0.26, 0.02]} />
        {Array.from({ length: Math.min(level, 5) }).map((_, i) => (
          <mesh key={i} geometry={GEO.box} material={MAT.gold} position={[0.06 + i * 0.08, 1.25, 0.04]} scale={[0.05, 0.2, 0.02]} />
        ))}
      </group>
    </Reveal>
  );
}

/** Damaged landmarks stay damaged: a broken well, a mossy shrine, a weathered memorial, a toppled monument, an old waterwheel, a felled oak's stump, a cold lime kiln or a rusted ore cart. */
function Landmark({ def }: { def: (typeof LANDMARKS)[number] }) {
  const found = useEngineSelector((e) => e.state.discoveries[def.id] === true);
  if (!found) return null;
  return (
    <Reveal id={def.id}>
      <group position={[def.x, heightAt(def.x, def.z), def.z]} rotation={[0, def.rot, 0]}>
        {def.model === 'well' ? (
          <>
            {Array.from({ length: 7 }).map((_, i) => {
              const a = (i / 8) * Math.PI * 2;
              return <mesh key={i} geometry={GEO.box} material={i % 2 ? MAT.rock : MAT.stoneDark} position={[Math.cos(a) * 0.85, 0.3 - (i === 6 ? 0.15 : 0), Math.sin(a) * 0.85]} rotation={[0, -a, 0]} scale={[0.4, i === 6 ? 0.3 : 0.6, 0.7]} castShadow />;
            })}
            <mesh geometry={GEO.rock} material={MAT.rock} position={[1.2, 0.15, 0.9]} scale={[0.35, 0.25, 0.3]} castShadow />
            <mesh geometry={GEO.cylinder} material={MAT.rubbleWood} position={[-0.8, 0.8, 0]} rotation={[0, 0, 0.12]} scale={[0.09, 1.6, 0.09]} castShadow />
            <mesh geometry={GEO.box} material={MAT.rubbleWood} position={[0.4, 0.62, 0.5]} rotation={[0.2, 0.5, 0.5]} scale={[1.4, 0.08, 0.12]} castShadow />
            <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[0.7, 0.62, -0.4]} scale={[0.35, 0.18, 0.3]} />
          </>
        ) : def.model === 'monument' ? (
          <>
            <mesh geometry={GEO.box} material={MAT.stoneDark} position={[0, 0.15, 0]} scale={[2, 0.3, 2]} receiveShadow castShadow />
            <mesh geometry={GEO.box} material={MAT.rock} position={[0, 0.45, 0]} scale={[1.3, 0.3, 1.3]} castShadow />
            <mesh geometry={GEO.box} material={MAT.rock} position={[0, 0.95, 0]} scale={[0.6, 0.75, 0.6]} castShadow />
            <mesh geometry={GEO.box} material={MAT.stoneDark} position={[0.15, 1.36, 0.05]} rotation={[0.1, 0.3, 0.3]} scale={[0.5, 0.14, 0.5]} castShadow />
            <mesh geometry={GEO.box} material={MAT.rock} position={[-0.4, 0.3, 1.5]} rotation={[0, 0.5, Math.PI / 2 - 0.1]} scale={[0.48, 1.7, 0.48]} castShadow />
            <mesh geometry={GEO.rock} material={MAT.rockDark} position={[1.1, 0.16, -0.8]} rotation={[0.4, 1, 0]} scale={[0.3, 0.24, 0.28]} castShadow />
            <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[0.4, 0.64, 0.4]} scale={[0.35, 0.14, 0.3]} />
            <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[-0.7, 0.5, 1.3]} scale={[0.3, 0.14, 0.3]} />
          </>
        ) : def.model === 'memorial' ? (
          <>
            <mesh geometry={GEO.box} material={MAT.stoneDark} position={[0, 0.12, 0]} scale={[1.7, 0.24, 1.2]} receiveShadow castShadow />
            <mesh geometry={GEO.box} material={MAT.rock} position={[0, 0.34, 0]} scale={[1.2, 0.2, 0.8]} castShadow />
            <mesh geometry={GEO.box} material={MAT.rock} position={[0, 1.05, -0.05]} rotation={[0.06, 0, 0.05]} scale={[0.55, 1.3, 0.32]} castShadow />
            <mesh geometry={GEO.box} material={MAT.stoneDark} position={[0.08, 1.55, -0.05]} rotation={[0.06, 0, 0.35]} scale={[0.32, 0.22, 0.3]} castShadow />
            <mesh geometry={GEO.box} material={MAT.stoneDark} position={[0, 1.0, 0.12]} scale={[0.32, 0.05, 0.02]} />
            <mesh geometry={GEO.box} material={MAT.stoneDark} position={[0, 0.86, 0.12]} scale={[0.26, 0.05, 0.02]} />
            <mesh geometry={GEO.rock} material={MAT.rockDark} position={[0.85, 0.18, 0.55]} rotation={[0.4, 1, 0]} scale={[0.34, 0.26, 0.3]} castShadow />
            <mesh geometry={GEO.rock} material={MAT.rock} position={[-0.9, 0.14, 0.4]} rotation={[1, 0.3, 0]} scale={[0.26, 0.2, 0.24]} castShadow />
            <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[-0.35, 0.46, 0.3]} scale={[0.3, 0.12, 0.22]} />
          </>
        ) : def.model === 'stump' ? (
          <>
            <mesh geometry={GEO.cylinder} material={MAT.trunk} position={[0, 0.35, 0]} scale={[1.05, 0.7, 1.05]} castShadow receiveShadow />
            <mesh geometry={GEO.cylinder} material={MAT.woodLight} position={[0, 0.71, 0]} rotation={[0.04, 0, 0.03]} scale={[0.95, 0.03, 0.95]} />
            <mesh geometry={GEO.box} material={MAT.trunk} position={[0.35, 0.92, 0.1]} rotation={[0, 0.4, 0.2]} scale={[0.35, 0.45, 0.3]} castShadow />
            {[0, 1.7, 3.3, 4.8].map((a) => (
              <mesh key={a} geometry={GEO.cylinder} material={MAT.trunk} position={[Math.cos(a) * 1.05, 0.12, Math.sin(a) * 1.05]} rotation={[Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2]} scale={[0.22, 0.9, 0.22]} castShadow />
            ))}
            <mesh geometry={GEO.cylinder} material={MAT.trunk} position={[-1.9, 0.3, 1.2]} rotation={[0, 0.5, Math.PI / 2]} scale={[0.32, 2.6, 0.32]} castShadow />
            <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[-0.45, 0.72, -0.35]} scale={[0.45, 0.14, 0.35]} />
            <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[-1.4, 0.55, 1.1]} scale={[0.4, 0.16, 0.3]} />
          </>
        ) : def.model === 'kiln' ? (
          <>
            <mesh geometry={GEO.box} material={MAT.limestoneDark} position={[0, 0.15, 0]} scale={[2.2, 0.3, 2]} receiveShadow castShadow />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const a = (i / 8) * Math.PI * 2;
              const h = i === 2 || i === 3 ? 0.5 : 1.1 + (i % 3) * 0.2;
              return <mesh key={i} geometry={GEO.box} material={i % 2 ? MAT.limestone : MAT.stoneDark} position={[Math.cos(a) * 0.72, 0.3 + h / 2, Math.sin(a) * 0.72]} rotation={[0, -a, 0]} scale={[0.36, h, 0.62]} castShadow />;
            })}
            <mesh geometry={GEO.box} material={MAT.soilDark} position={[0, 0.34, 0]} scale={[0.9, 0.08, 0.9]} />
            <mesh geometry={GEO.box} material={MAT.stoneDark} position={[0, 0.5, 1.02]} scale={[0.5, 0.4, 0.1]} />
            <mesh geometry={GEO.rock} material={MAT.limestone} position={[1.2, 0.2, 0.6]} rotation={[0.4, 1, 0]} scale={[0.34, 0.24, 0.3]} castShadow />
            <mesh geometry={GEO.rock} material={MAT.limestoneDark} position={[-1.1, 0.16, -0.7]} rotation={[1, 0.3, 0]} scale={[0.28, 0.2, 0.26]} castShadow />
            <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[-0.6, 1.25, 0.3]} scale={[0.25, 0.12, 0.22]} />
          </>
        ) : def.model === 'cart' ? (
          <>
            {[-0.5, 0.5].map((x) => <mesh key={x} geometry={GEO.box} material={MAT.ironRust} position={[x, 0.04, 0]} scale={[0.08, 0.08, 3.4]} receiveShadow />)}
            {[-1.3, -0.6, 0.1, 0.8, 1.5].map((z) => <mesh key={z} geometry={GEO.box} material={MAT.rubbleWood} position={[0, 0.02, z]} rotation={[0, z === 0.8 ? 0.3 : 0, 0]} scale={[1.4, 0.06, 0.22]} receiveShadow />)}
            <group position={[0, 0, 0.2]} rotation={[0, 0, 0.12]}>
              <mesh geometry={GEO.box} material={MAT.timberDark} position={[0, 0.55, 0]} scale={[1.1, 0.5, 1.4]} castShadow />
              <mesh geometry={GEO.box} material={MAT.ironRust} position={[0, 0.82, 0]} scale={[1.16, 0.06, 1.46]} />
              {[-0.45, 0.45].map((z) => <mesh key={z} geometry={GEO.box} material={MAT.ironDark} position={[0, 0.55, z]} scale={[1.14, 0.08, 0.06]} />)}
              {[0.3, -0.2].map((x, i) => <mesh key={x} geometry={GEO.rock} material={i ? MAT.copperGreen : MAT.copper} position={[x, 0.9, i * 0.3 - 0.1]} rotation={[i, 0.6, 0]} scale={[0.26, 0.18, 0.24]} castShadow />)}
              {[-0.55, 0.55].map((x) => [-0.45, 0.45].map((z) => (
                <mesh key={`${x}${z}`} geometry={GEO.cylinder} material={MAT.ironDark} position={[x, 0.2, z]} rotation={[0, 0, Math.PI / 2]} scale={[0.2, 0.08, 0.2]} castShadow />
              )))}
            </group>
            <mesh geometry={GEO.rock} material={MAT.copper} position={[0.95, 0.12, -1]} rotation={[0.4, 1, 0]} scale={[0.22, 0.16, 0.2]} castShadow />
            <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[-0.8, 0.12, 1.2]} scale={[0.34, 0.12, 0.26]} />
          </>
        ) : def.model === 'waterwheel' ? (
          <>
            {[-0.42, 0.42].map((z) => <mesh key={z} geometry={GEO.box} material={MAT.stoneDark} position={[0, 0.2, z]} scale={[2.2, 0.4, 0.22]} castShadow receiveShadow />)}
            <mesh geometry={GEO.box} material={MAT.soilDark} position={[0, 0.03, 0]} scale={[2.2, 0.06, 0.62]} receiveShadow />
            <group position={[0, 1.05, 0]} rotation={[0, 0, 0.18]}>
              {[-0.22, 0.22].map((z) => (
                <group key={z} position={[0, 0, z]}>
                  {Array.from({ length: 8 }).map((_, i) => {
                    const a = (i / 8) * Math.PI * 2;
                    return i === 5 ? null : <mesh key={i} geometry={GEO.box} material={MAT.rubbleWood} position={[Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0]} rotation={[0, 0, a + Math.PI / 2]} scale={[0.7, 0.1, 0.08]} castShadow />;
                  })}
                  {[0, 1, 2, 3].map((i) => <mesh key={i} geometry={GEO.box} material={MAT.timberRough} rotation={[0, 0, (i / 4) * Math.PI]} scale={[1.7, 0.07, 0.06]} />)}
                </group>
              ))}
              {Array.from({ length: 8 }).map((_, i) => {
                const a = (i / 8) * Math.PI * 2 + 0.2;
                return i === 3 ? null : <mesh key={i} geometry={GEO.box} material={MAT.wood} position={[Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0]} rotation={[0, 0, a]} scale={[0.3, 0.06, 0.5]} castShadow />;
              })}
              <mesh geometry={GEO.cylinder} material={MAT.timberDark} rotation={[Math.PI / 2, 0, 0]} scale={[0.12, 0.8, 0.12]} />
            </group>
            <mesh geometry={GEO.box} material={MAT.wood} position={[0.95, 0.12, 0.75]} rotation={[0.1, 0.6, 0.2]} scale={[0.3, 0.06, 0.5]} castShadow />
            <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[-0.8, 0.42, -0.45]} scale={[0.32, 0.14, 0.2]} />
            <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[0.6, 0.42, 0.45]} scale={[0.26, 0.12, 0.18]} />
          </>
        ) : def.model === 'cross' ? (
          <>
            {[[2, 0.2, 0.1], [1.5, 0.2, 0.3], [1, 0.2, 0.5]].map(([s, h, y], i) => (
              <mesh key={i} geometry={GEO.box} material={i % 2 ? MAT.stone : MAT.stoneDark} position={[0, y, 0]} scale={[s, h, s]} rotation={[0, i === 2 ? 0.06 : 0, 0]} receiveShadow castShadow />
            ))}
            <mesh geometry={GEO.box} material={MAT.rock} position={[0, 1.4, 0]} rotation={[0.04, 0, 0.03]} scale={[0.26, 1.6, 0.26]} castShadow />
            <mesh geometry={GEO.box} material={MAT.rock} position={[0, 1.95, 0]} rotation={[0, 0, 0.03]} scale={[0.85, 0.2, 0.22]} castShadow />
            <mesh geometry={GEO.box} material={MAT.stoneDark} position={[0.02, 2.3, 0]} scale={[0.22, 0.32, 0.2]} castShadow />
            <mesh geometry={GEO.box} material={MAT.gold} position={[0, 1.15, 0.14]} scale={[0.14, 0.14, 0.02]} />
            <mesh geometry={GEO.rock} material={MAT.rockDark} position={[0.9, 0.3, 0.75]} scale={[0.25, 0.2, 0.22]} castShadow />
            <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[-0.6, 0.42, 0.4]} scale={[0.3, 0.12, 0.25]} />
            <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[0.12, 1.0, -0.1]} scale={[0.16, 0.2, 0.16]} />
          </>
        ) : (
          <>
            <mesh geometry={GEO.box} material={MAT.stoneDark} position={[0, 0.15, 0]} scale={[1.8, 0.3, 1.3]} receiveShadow castShadow />
            {[-0.6, 0.6].map((dx, i) => (
              <mesh key={dx} geometry={GEO.box} material={MAT.rock} position={[dx, i ? 0.55 : 0.9, -0.3]} rotation={[0, 0, i ? 0.25 : 0]} scale={[0.32, i ? 0.8 : 1.5, 0.32]} castShadow />
            ))}
            <mesh geometry={GEO.cylinder} material={MAT.rock} position={[0, 0.42, 0.25]} scale={[0.35, 0.25, 0.35]} castShadow />
            <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[-0.5, 0.36, 0.3]} scale={[0.45, 0.2, 0.35]} />
            <mesh geometry={GEO.oakBlob} material={MAT.moss} position={[0.6, 1.0, -0.3]} scale={[0.25, 0.15, 0.25]} />
          </>
        )}
      </group>
    </Reveal>
  );
}

export function Landmarks() {
  return (
    <group>
      {RUINS.map((r) => <Ruin key={r.id} def={r} />)}
      {LANDMARKS.map((l) => <Landmark key={l.id} def={l} />)}
      {TERRITORIES.map((t) => <TravelPost key={`p${t.id}`} t={t} />)}
      {TERRITORIES.map((t) => <Gate key={`g${t.id}`} t={t} />)}
      {CONNECTIONS.map((c) => (c.style === 'bridge' ? <InnerBridge key={c.id} def={c} /> : c.between[0] === c.between[1] ? <QuarryPath key={c.id} def={c} /> : <Trail key={c.id} def={c} />))}
      {RIDGES.map((r, i) => <Ridge key={r.connection} def={r} seed={4177 + i * 977} />)}
      {AREAS.map((a) => <AreaSign key={a.id} a={a} />)}
      <FutureBarrier />
    </group>
  );
}

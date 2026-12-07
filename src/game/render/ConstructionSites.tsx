import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { LOT, SITES, lotCenter, siteLots, type SitePlacement } from '@/game/config/world';
import { lotStatus, type LotStatus } from '@/game/core/rules';
import type { BuildingState } from '@/game/core/types';
import { heightAt } from '@/game/core/terrain';
import { HIDDEN_SITE } from '@/game/config/discoveries';
import { siteHidden } from '@/game/core/discovery';
import { Reveal } from './Reveal';
import { useEngineSelector, useGame } from '@/game/GameContext';
import { GEO, MAT } from './assets';
import { BlacksmithModel, CottageModel, SawmillModel, SmelterModel, WarehouseModel, WorkshopModel } from './models/Structures';
import { BUILDING_ARCH, archLook, plotBuildingKey } from '@/game/config/architecture';
import { BUILDINGS } from '@/game/config/buildings';

function BuildingModel({ b }: { b: BuildingState }) {
  const kind = BUILDING_ARCH[b.defId];
  const look = archLook(kind, plotBuildingKey(b.siteId, b.lots), b.level, BUILDINGS[b.defId].maxLevel);
  if (kind === 'cottage') return <CottageModel look={look} level={b.level} />;
  if (kind === 'lumberWorkshop') return <WorkshopModel look={look} level={b.level} />;
  if (kind === 'sawmill') return <SawmillModel look={look} level={b.level} />;
  if (kind === 'smelter') return <SmelterModel look={look} level={b.level} />;
  if (kind === 'blacksmith') return <BlacksmithModel look={look} level={b.level} />;
  return <WarehouseModel look={look} level={b.level} />;
}

function Pop({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    if (!ref.current || t.current >= 1) return;
    t.current = Math.min(1, t.current + dt * 2.2);
    const x = t.current;
    const s = 1 + Math.sin(x * Math.PI) * 0.12 * (1 - x) - (1 - x) * (1 - x) * 0.9;
    ref.current.scale.setScalar(Math.max(0.05, s));
  });
  return <group ref={ref}>{children}</group>;
}

function Overgrowth() {
  const h = LOT.size / 2 - 0.5;
  return (
    <group>
      {[[-h, -h * 0.4], [h * 0.6, h], [h, -h * 0.8], [-h * 0.3, h * 0.7], [0.2, -0.3]].map(([x, z], i) => (
        <mesh key={i} geometry={GEO.oakBlob} material={i % 2 ? MAT.moss : MAT.oak} position={[x, 0.3, z]} scale={[0.6, 0.45, 0.55]} castShadow />
      ))}
      {[[h * 0.2, -h], [-h * 0.8, h * 0.2]].map(([x, z], i) => (
        <mesh key={`t${i}`} geometry={GEO.tuft} material={MAT.sprout} position={[x, 0.18, z]} scale={1.6} />
      ))}
    </group>
  );
}

function EmptyLot({ x, z, status }: { x: number; z: number; status: LotStatus }) {
  const glow = useRef<THREE.Mesh>(null);
  const ready = status === 'prepared';
  useFrame(({ clock }) => {
    if (glow.current) (glow.current.material as THREE.MeshBasicMaterial).opacity = ready ? 0.12 + Math.sin(clock.elapsedTime * 2.4) * 0.06 : 0;
  });
  const y = heightAt(x, z);
  const h = LOT.size / 2 - 0.15;
  return (
    <group position={[x, y, z]}>
      <mesh geometry={GEO.box} material={ready ? MAT.dirt : MAT.soil} position={[0, -0.1, 0]} scale={[LOT.size - 0.2, 0.3, LOT.size - 0.2]} receiveShadow />
      {ready && [-0.9, 0, 0.9].map((px) => (
        <mesh key={px} geometry={GEO.box} material={MAT.woodLight} position={[px, 0.12, 1.2]} scale={[0.7, 0.14, 0.22]} castShadow />
      ))}
      {status === 'overgrown' && <Overgrowth />}
      {[[-h, -h], [h, -h], [-h, h], [h, h]].map(([sx, sz]) => (
        <mesh key={`${sx}${sz}`} geometry={GEO.box} material={MAT.wood} position={[sx, 0.3, sz]} scale={[0.12, 0.6, 0.12]} castShadow />
      ))}
      {[-h, h].map((sz) => (
        <mesh key={`r${sz}`} geometry={GEO.box} material={MAT.cloth} position={[0, 0.5, sz]} scale={[LOT.size - 0.3, 0.03, 0.03]} />
      ))}
      {[-h, h].map((sx) => (
        <mesh key={`c${sx}`} geometry={GEO.box} material={MAT.cloth} position={[sx, 0.5, 0]} scale={[0.03, 0.03, LOT.size - 0.3]} />
      ))}
      <mesh ref={glow} geometry={GEO.box} position={[0, 0.07, 0]} scale={[LOT.size - 0.6, 0.02, LOT.size - 0.6]}>
        <meshBasicMaterial color="#f6dc8a" transparent opacity={0.15} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Site({ site }: { site: SitePlacement }) {
  const { engine } = useGame();
  const hidden = useEngineSelector((e) => siteHidden(e.state, site.id));
  const key = useEngineSelector((e) => {
    const s = e.state.sites[site.id];
    if (!s) return '';
    return s.lots
      .map((uid, i) => (uid ? `${uid}:${e.state.buildings[uid]?.level}` : lotStatus(e.state, site.id, i)))
      .join('|');
  });
  void key;
  const state = engine.state.sites[site.id];
  if (hidden || !state) return null;
  const out: React.ReactNode[] = [];
  siteLots(site).forEach((i) => {
    const uid = state.lots[i];
    if (!uid) {
      const c = lotCenter(site, i);
      out.push(<EmptyLot key={`lot${i}`} x={c.x} z={c.z} status={lotStatus(engine.state, site.id, i)} />);
      return;
    }
    const b = engine.state.buildings[uid];
    if (!b) return;
    const c = lotCenter(site, b.lots[0]);
    out.push(
      <group key={`${uid}-${b.level}`} position={[c.x, heightAt(c.x, c.z), c.z]}>
        <Pop>
          <BuildingModel b={b} />
        </Pop>
      </group>,
    );
  });
  return <Reveal id={HIDDEN_SITE[site.id]}>{out}</Reveal>;
}

export function ConstructionSites() {
  return (
    <group>
      {SITES.map((s) => (
        <Site key={s.id} site={s} />
      ))}
    </group>
  );
}

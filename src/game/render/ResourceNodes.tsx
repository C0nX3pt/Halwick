import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { NODE_TYPES, type NodeModel } from '@/game/config/nodeTypes';
import { LOT, SITES, lotCenter, siteLots, type NodePlacement } from '@/game/config/world';
import { NODES, NODE_DISCOVERIES } from '@/game/config/worldgen';
import { isNodePresent } from '@/game/core/rules';
import { guidedDiscovery } from '@/game/core/story';
import { heightAt } from '@/game/core/terrain';
import { useGame } from '@/game/GameContext';
import {
  BerryBush, Boulder, BroadOak, CopperRock, HardwoodTree, IronRock, LargePine, LimestoneRock, PineTree, QuarryRock, Regrowth, Rubble, Stump, WildWheat,
} from './models/Nature';

function Model({ model, renewable }: { model: NodeModel; renewable: boolean }) {
  switch (model) {
    case 'pine': return <PineTree big={!renewable} />;
    case 'largePine': return <LargePine />;
    case 'oak': return <BroadOak autumn={renewable} />;
    case 'hardwood': return <HardwoodTree />;
    case 'rock': return renewable ? <QuarryRock /> : <Boulder />;
    case 'limestone': return <LimestoneRock />;
    case 'copper': return <CopperRock />;
    case 'iron': return <IronRock />;
    case 'wildWheat': return <WildWheat />;
    case 'berryBush': return <BerryBush />;
  }
}

const onLot = (x: number, z: number) =>
  SITES.some((site) => siteLots(site).some((lot) => {
    const c = lotCenter(site, lot);
    return Math.abs(x - c.x) < LOT.size / 2 + 0.5 && Math.abs(z - c.z) < LOT.size / 2 + 0.5;
  }));

const GUIDE_GEO = new THREE.RingGeometry(0.8, 1.05, 28);
const GUIDE_MAT = new THREE.MeshBasicMaterial({ color: '#f2c94c', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false });

const TREE_MODELS = new Set<NodeModel>(['pine', 'largePine', 'oak', 'hardwood']);

function NodeView({ placement }: { placement: NodePlacement }) {
  const { engine } = useGame();
  const def = NODE_TYPES[placement.type];
  const body = useRef<THREE.Group>(null);
  const remnant = useRef<THREE.Group>(null);
  const regrowth = useRef<THREE.Group>(null);
  const guide = useRef<THREE.Mesh>(null);
  const covers = NODE_DISCOVERIES[placement.id];
  const showRegrowth = useMemo(() => !def.renewable && !NODE_DISCOVERIES[placement.id] && !onLot(placement.x, placement.z), [def, placement]);
  const initial = engine.state.nodes[placement.id];
  const scale = useRef(initial && isNodePresent(engine.state, initial) ? 1 : 0);
  const y = heightAt(placement.x, placement.z);
  const isTree = TREE_MODELS.has(def.model);
  const renewScale = def.renewable ? 0.85 : 1;

  useFrame((_, dt) => {
    const n = engine.state.nodes[placement.id];
    if (!n || !body.current) return;
    const present = isNodePresent(engine.state, n);
    const target = present ? 0.8 + 0.2 * (n.remaining / Math.max(1, n.total)) : 0;
    scale.current += (target - scale.current) * Math.min(1, dt * (present ? 4 : 10));
    const s = scale.current * placement.scale * renewScale;
    body.current.visible = scale.current > 0.02;
    body.current.scale.setScalar(Math.max(0.001, s));

    const since = engine.state.worldTime - (engine.hitTimes.get(placement.id) ?? -10);
    const shake = since < 0.3 ? Math.sin(since * 60) * (0.3 - since) * 0.35 : 0;
    body.current.rotation.z = shake;
    body.current.rotation.x = shake * 0.5;
    if (remnant.current) remnant.current.visible = n.depleted && def.renewable;
    if (regrowth.current) regrowth.current.visible = n.depleted && scale.current < 0.05;
    if (guide.current) {
      const target = covers && present ? guidedDiscovery(engine.state) : null;
      const on = !!target && covers.includes(target);
      guide.current.visible = on;
      if (on) guide.current.scale.setScalar(placement.scale * (1 + 0.06 * Math.sin(engine.state.worldTime * 3)));
    }
  });

  return (
    <group position={[placement.x, y, placement.z]} rotation={[0, placement.rot, 0]}>
      <group ref={body}>
        <Model model={def.model} renewable={def.renewable} />
      </group>
      <group ref={remnant} visible={false}>
        {isTree ? <Stump wide={def.model === 'hardwood' ? 1.8 : 1.2} /> : def.model === 'wildWheat' || def.model === 'berryBush' ? null : <Rubble />}
      </group>
      {covers && <mesh ref={guide} geometry={GUIDE_GEO} material={GUIDE_MAT} rotation-x={-Math.PI / 2} position-y={0.06} visible={false} />}
      {showRegrowth && (
        <group ref={regrowth} visible={false}>
          <Regrowth />
        </group>
      )}
    </group>
  );
}

const CELL = 8;
const VIEW_RADIUS = 50;

/**
 * Only nodes near the player are mounted. The set is refreshed when the player crosses an 8-unit cell,
 * so the world state (and gathering) is untouched while draw calls stay bounded.
 */
export function ResourceNodes() {
  const { engine } = useGame();
  const cellOf = () => `${Math.round(engine.state.player.x / CELL)},${Math.round(engine.state.player.z / CELL)}`;
  const [cell, setCell] = useState(cellOf);
  useFrame(() => {
    const next = cellOf();
    if (next !== cell) setCell(next);
  });
  const visible = useMemo(() => {
    const [cx, cz] = cell.split(',').map((v) => Number(v) * CELL);
    return NODES.filter((n) => Math.abs(n.x - cx) < VIEW_RADIUS && Math.abs(n.z - cz) < VIEW_RADIUS && Math.hypot(n.x - cx, n.z - cz) < VIEW_RADIUS);
  }, [cell]);
  return (
    <group>
      {visible.map((p) => (
        <NodeView key={p.id} placement={p} />
      ))}
    </group>
  );
}

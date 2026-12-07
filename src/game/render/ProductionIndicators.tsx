import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import * as THREE from 'three';
import type { Camera } from 'three';
import { ARCH_SIZE, BUILDING_ARCH, RUIN_ARCH, stageIndex } from '@/game/config/architecture';
import { RUIN } from '@/game/config/ruins';
import type { ResourceId } from '@/game/config/resources';
import type { GameEngine } from '@/game/core/engine';
import { farmIndicator, indicatorKey, indicatorSources, manufactoryIndicator, type Indicator } from '@/game/core/indicators';
import { manufactoryLevel, manufactorySpot } from '@/game/core/manufacturing';
import { heightAt } from '@/game/core/terrain';
import { useEngineSelector, useGame } from '@/game/GameContext';

const W = 256;
const H = 112;
const REFRESH_MS = 250;
const MAX_DIST = 105;
/** World-space size of a marker, as the sprite had. */
const WORLD_W = 1.9;

function Glyph({ item, cx, cy }: { item: ResourceId; cx: number; cy: number }) {
  const ink = { stroke: '#5b4128', strokeWidth: 3 };
  if (item === 'planks' || item === 'oakPlanks') {
    const fill = item === 'planks' ? '#c99357' : '#8f5f35';
    return (
      <G>
        {[0, 1, 2].map((k) => <Rect key={k} x={cx - 22 + k * 3} y={cy - 17 + k * 12} width={40} height={9} rx={2} fill={fill} {...ink} />)}
      </G>
    );
  }
  if (item === 'copperIngot') {
    return (
      <G>
        <Path d={`M${cx - 14} ${cy - 10} L${cx + 14} ${cy - 10} L${cx + 22} ${cy + 12} L${cx - 22} ${cy + 12} Z`} fill="#c8733a" {...ink} />
        <Rect x={cx - 10} y={cy - 6} width={20} height={4} fill="#e9a26a" />
      </G>
    );
  }
  if (item === 'wheat') {
    const kernels = [];
    for (let k = 0; k < 4; k++) {
      for (const side of [-1, 1]) {
        const ex = cx + side * 7;
        const ey = cy - 14 + k * 9;
        kernels.push(
          <Ellipse key={`${k}${side}`} cx={ex} cy={ey} rx={4.5} ry={7.5} fill="#e0b03e" stroke="#7a5a1e" strokeWidth={3} transform={`rotate(${side * 28.65} ${ex} ${ey})`} />,
        );
      }
    }
    return (
      <G>
        <Line x1={cx} y1={cy + 22} x2={cx} y2={cy - 20} stroke="#7a5a1e" strokeWidth={3} />
        {kernels}
      </G>
    );
  }
  return <Circle cx={cx} cy={cy} r={16} fill="#b08454" {...ink} />;
}

/** The same picture the web build painted onto a canvas texture, as vector graphics. */
const Badge = memo(function Badge({ ind, crop }: { ind: Indicator; crop: boolean }) {
  const left = 104;
  const right = W - 22;
  const hasBar = ind.progress !== null;
  const cy = hasBar ? 38 : H / 2;
  const by = ind.ready > 0 ? 66 : H / 2 - 9;
  const barW = Math.max(0, (right - left) * (ind.progress ?? 0));
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
      <Rect x={6} y={6} width={W - 12} height={H - 12} rx={26} fill={ind.full ? 'rgba(253,238,206,0.96)' : 'rgba(250,243,224,0.94)'} stroke={ind.full ? '#d9891c' : '#7a5733'} strokeWidth={5} />
      <Circle cx={56} cy={H / 2} r={36} fill={crop ? '#dfe8c4' : '#f0dcb4'} />
      <Glyph item={ind.item} cx={56} cy={H / 2} />
      {ind.ready > 0 && (
        <G>
          <Circle cx={left + 14} cy={cy} r={15} fill={ind.full ? '#d9891c' : '#4f8a3a'} />
          <Path
            d={ind.full
              ? `M${left + 14} ${cy - 8} L${left + 14} ${cy + 2} M${left + 14} ${cy + 7} L${left + 14} ${cy + 8}`
              : `M${left + 7} ${cy} L${left + 12} ${cy + 6} L${left + 21} ${cy - 6}`}
            stroke="#fff"
            strokeWidth={4}
            fill="none"
          />
          <SvgText x={left + 36} y={cy + 2} fill="#4a3220" fontFamily="Nunito_800ExtraBold" fontSize={34} alignmentBaseline="middle">
            {ind.ready > 999 ? '999+' : String(ind.ready)}
          </SvgText>
        </G>
      )}
      {hasBar && (
        <G>
          <Rect x={left} y={by} width={right - left} height={18} rx={9} fill="#dccba4" />
          {barW > 4 && <Rect x={left} y={by} width={barW} height={18} rx={9} fill={crop ? '#5d9a45' : '#c9962e'} />}
          <Rect x={left} y={by} width={right - left} height={18} rx={9} fill="none" stroke="#7a5733" strokeWidth={3} />
        </G>
      )}
    </Svg>
  );
});

type MarkerDef = { id: string; x: number; y: number; z: number; crop: boolean; read: (e: GameEngine) => Indicator | null };
type Size = { w: number; h: number };

/** One camera-facing marker; reads existing state a few times a second and redraws only when the picture changes. */
function Marker({ m, cameraRef, size }: { m: MarkerDef; cameraRef: MutableRefObject<Camera | null>; size: MutableRefObject<Size> }) {
  const { engine } = useGame();
  const [ind, setInd] = useState<Indicator | null>(null);
  const last = useRef<string | null>(null);
  const near = useRef(false);
  const left = useSharedValue(-999);
  const top = useSharedValue(-999);
  const width = useSharedValue(0);
  const shown = useSharedValue(0);

  useEffect(() => {
    const refresh = () => {
      if (!near.current) return;
      const next = m.read(engine);
      const key = indicatorKey(next);
      if (key === last.current) return;
      last.current = key;
      setInd(next);
    };
    const id = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(id);
  }, [engine, m]);

  useEffect(() => {
    let raf = 0;
    const pos = new THREE.Vector3(m.x, m.y, m.z);
    const v = new THREE.Vector3();
    const side = new THREE.Vector3();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const cam = cameraRef.current;
      const { w, h } = size.current;
      if (!cam || !w) return;
      const wasNear = near.current;
      near.current = cam.position.distanceTo(pos) <= MAX_DIST;
      if (near.current && !wasNear) last.current = null;
      v.copy(pos).project(cam);
      if (!near.current || v.z > 1) {
        shown.value = 0;
        return;
      }
      side.setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(WORLD_W / 2).add(pos).project(cam);
      const px = (v.x * 0.5 + 0.5) * w;
      const py = (-v.y * 0.5 + 0.5) * h;
      const sw = Math.abs((side.x * 0.5 + 0.5) * w - px) * 2;
      left.value = px - sw / 2;
      top.value = py - (sw * H) / W / 2;
      width.value = sw;
      shown.value = 1;
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [m, cameraRef, size, left, top, width, shown]);

  const style = useAnimatedStyle(() => ({
    left: left.value,
    top: top.value,
    width: width.value,
    height: (width.value * H) / W,
    opacity: shown.value,
  }));

  if (!ind) return null;
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute' }, style]}>
      <Badge ind={ind} crop={m.crop} />
    </Animated.View>
  );
}

function makerHeight(e: GameEngine, id: string) {
  const ruin = RUIN[id];
  const b = e.state.buildings[id];
  const kind = ruin && ruin.kind !== 'farmland' ? RUIN_ARCH[ruin.kind] : b ? BUILDING_ARCH[b.defId] : 'sawmill';
  return ARCH_SIZE[kind].h * 2 + 0.6 + stageIndex(manufactoryLevel(e.state, id)) * 0.15;
}

/**
 * Floating markers over restored Sawmills, Smelters and farmland. Informational only: never tappable.
 * Drawn as a screen overlay (outside the 3D canvas) and projected from each marker's world position every frame.
 */
export function ProductionIndicators() {
  const { engine, cameraRef } = useGame();
  const size = useRef<Size>({ w: 0, h: 0 });
  const key = useEngineSelector((e) => {
    const { makers, farms } = indicatorSources(e.state);
    return `${makers.map((id) => `${id}@${stageIndex(manufactoryLevel(e.state, id))}`).join(',')}|${farms.join(',')}`;
  });
  const markers = useMemo(() => {
    const { makers, farms } = indicatorSources(engine.state);
    const list: MarkerDef[] = [];
    for (const id of makers) {
      const spot = manufactorySpot(engine.state, id);
      if (!spot) continue;
      list.push({ id, ...spot, y: heightAt(spot.x, spot.z) + makerHeight(engine, id), crop: false, read: (e) => manufactoryIndicator(e.state, id) });
    }
    for (const id of farms) {
      const r = RUIN[id];
      list.push({ id, x: r.x, z: r.z, y: heightAt(r.x, r.z) + 1.5, crop: true, read: (e) => farmIndicator(e.state, id, e.harvestAmount(id)) });
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, key]);

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 5, overflow: 'hidden' }}
      onLayout={(e) => (size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {markers.map((m) => <Marker key={m.id} m={m} cameraRef={cameraRef} size={size} />)}
    </View>
  );
}

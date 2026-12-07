import { memo, useEffect, useMemo, useState, type ReactNode } from 'react';
import { View as RNView, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, cancelAnimation, useAnimatedProps, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Pattern, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { Compass, LocateFixed, Map as MapIcon, Minus, Plus } from '@/ui/lucide';
import { COMMUNITIES, MAP_BOUNDS, MAP_TERRITORIES, type Biome } from '@/game/config/atlas';
import { CONNECTION, CONNECTIONS } from '@/game/config/connections';
import { NODE_TYPES } from '@/game/config/nodeTypes';
import { DISCOVERIES, HIDDEN_CONNECTION, HIDDEN_EXIT, HIDDEN_RUIN } from '@/game/config/discoveries';
import { RUINS } from '@/game/config/ruins';
import { CORRIDORS, FUTURE_PATH, REGIONS, TERRITORIES, TERRITORY, previousTerritory, territoryAt, type TerritoryId } from '@/game/config/territories';
import { BRIDGE, INNER_BRIDGES, MOUNDS, PATHS, POND, RIDGES, STONE_BRIDGES, TIMBER_BRIDGE, WATERWAYS } from '@/game/config/world';
import { NODES } from '@/game/config/worldgen';
import { mulberry32 } from '@/game/core/noise';
import { regionDistance } from '@/game/core/terrain';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { Panel } from '@/game/ui/Panel';
import { Btn, Div, P, Span } from '@/ui/web';

type Glyph = { x: number; z: number; s: number; kind: 'pine' | 'oak' | 'peak' | 'hill' | 'rock'; t: TerritoryId };

const BIOME: Record<TerritoryId, Biome> = Object.fromEntries(MAP_TERRITORIES.map((m) => [m.territory, m.biome])) as Record<TerritoryId, Biome>;
const INK = '#5b4128';
const LAND = '#efe0bb';
const WATER = '#8fb6c4';

/** Bands of the map each territory owns, split at the waterways and midpoints between territories. */
const BANDS: { t: TerritoryId; top: number; bottom: number }[] = TERRITORIES.map((t, i) => {
  const prev = TERRITORIES[i - 1];
  const next = TERRITORIES[i + 1];
  const water = (a: number, b: number) => WATERWAYS.find((w) => w.z < a && w.z > b)?.z;
  const bottom = prev ? water(prev.cz, t.cz) ?? (prev.cz + t.cz) / 2 : MAP_BOUNDS.maxZ;
  const top = next ? water(t.cz, next.cz) ?? (t.cz + next.cz) / 2 : FUTURE_PATH.barrierZ;
  return { t: t.id, top, bottom };
});

function wildGlyphs(): Glyph[] {
  const rand = mulberry32(77);
  const out: Glyph[] = [];
  for (let x = MAP_BOUNDS.minX; x <= MAP_BOUNDS.maxX; x += 4.2) {
    for (let z = MAP_BOUNDS.maxZ; z >= FUTURE_PATH.barrierZ; z -= 4.2) {
      const px = x + (rand() - 0.5) * 3;
      const pz = z + (rand() - 0.5) * 3;
      const d = regionDistance(px, pz);
      if (d < 1.5 || WATERWAYS.some((w) => Math.abs(pz - w.z) < w.halfWidth + 2)) continue;
      const t = territoryAt(pz);
      const b = BIOME[t];
      const r = rand();
      let kind: Glyph['kind'] = r < 0.55 ? 'pine' : 'oak';
      if (b === 'mountains' && d > 5 && r < 0.6) kind = 'peak';
      else if (b === 'hills' && d > 4 && r < 0.45) kind = 'hill';
      else if (b === 'forest' && r < 0.7) kind = 'oak';
      if ((b === 'meadow' || b === 'farmland') && d > 9 && r < 0.25) kind = 'hill';
      out.push({ x: px, z: pz, s: kind === 'peak' ? 3.4 + rand() * 1.6 : 1.6 + rand() * 0.8, kind, t });
    }
  }
  return out.sort((a, b) => a.z - b.z);
}

function nodeGlyphs(): Glyph[] {
  return NODES.map((n): Glyph => {
    const m = NODE_TYPES[n.type].model;
    const kind: Glyph['kind'] = m === 'pine' || m === 'largePine' ? 'pine' : m === 'oak' || m === 'hardwood' ? 'oak' : 'rock';
    return { x: n.x, z: n.z, s: kind === 'rock' ? 0.8 : 1.15, kind, t: n.territory };
  }).sort((a, b) => a.z - b.z);
}

const FIELDS = RUINS.filter((r) => r.kind === 'farmland').map((r) => ({ x: r.x, z: r.z, t: r.territory, rot: r.rot, hiddenBy: HIDDEN_RUIN[r.id] }));

function GlyphMark({ g }: { g: Glyph }) {
  const { x, z, s } = g;
  switch (g.kind) {
    case 'pine':
      return <Path d={`M${x} ${z - s * 1.3} L${x + s * 0.7} ${z + s * 0.4} L${x - s * 0.7} ${z + s * 0.4} Z`} fill="#6f8f52" stroke={INK} strokeWidth={0.18} strokeLinejoin="round" />;
    case 'oak':
      return (
        <G>
          <Line x1={x} y1={z} x2={x} y2={z + s * 0.55} stroke={INK} strokeWidth={0.2} />
          <Circle cx={x} cy={z - s * 0.35} r={s * 0.6} fill="#7d9a55" stroke={INK} strokeWidth={0.18} />
        </G>
      );
    case 'peak':
      return (
        <G>
          <Path d={`M${x - s} ${z + s * 0.4} L${x - s * 0.1} ${z - s * 0.9} L${x + s} ${z + s * 0.4} Z`} fill="#b9ab90" stroke={INK} strokeWidth={0.22} strokeLinejoin="round" />
          <Path d={`M${x - s * 0.1} ${z - s * 0.9} L${x + s * 0.1} ${z + s * 0.4}`} stroke={INK} strokeWidth={0.12} opacity={0.6} />
          <Path d={`M${x - s * 0.36} ${z - s * 0.4} L${x - s * 0.1} ${z - s * 0.9} L${x + s * 0.22} ${z - s * 0.45}`} fill="#f4ecd8" stroke="none" />
        </G>
      );
    case 'hill':
      return <Path d={`M${x - s * 1.2} ${z + s * 0.3} Q${x} ${z - s * 1.1} ${x + s * 1.2} ${z + s * 0.3}`} fill="#cdbd8f" stroke={INK} strokeWidth={0.2} />;
    case 'rock':
      return <Path d={`M${x - s} ${z + s * 0.4} L${x - s * 0.5} ${z - s * 0.5} L${x + s * 0.6} ${z - s * 0.4} L${x + s} ${z + s * 0.4} Z`} fill="#a8a294" stroke={INK} strokeWidth={0.15} />;
  }
}

function wavePath(z: number, half: number) {
  const pts: string[] = [];
  for (let x = MAP_BOUNDS.minX - 4; x <= MAP_BOUNDS.maxX + 4; x += 4) pts.push(`${x} ${z - half + Math.sin(x * 0.35) * 0.6}`);
  const back: string[] = [];
  for (let x = MAP_BOUNDS.maxX + 4; x >= MAP_BOUNDS.minX - 4; x -= 4) back.push(`${x} ${z + half + Math.sin(x * 0.35 + 1) * 0.6}`);
  return `M${pts.join(' L')} L${back.join(' L')} Z`;
}

interface View { x: number; z: number; w: number }
const MIN_W = 28;
const MAX_W = MAP_BOUNDS.maxX - MAP_BOUNDS.minX;

function clampView(v: View, aspect: number): View {
  const w = Math.max(MIN_W, Math.min(MAX_W, v.w));
  const h = w * aspect;
  const hw = w / 2;
  const hh = Math.min(h / 2, (MAP_BOUNDS.maxZ - FUTURE_PATH.minZ) / 2);
  return {
    w,
    x: Math.max(MAP_BOUNDS.minX + hw, Math.min(MAP_BOUNDS.maxX - hw, v.x)),
    z: Math.max(FUTURE_PATH.minZ + hh, Math.min(MAP_BOUNDS.maxZ - hh, v.z)),
  };
}

function usePlayerPosition() {
  const { engine } = useGame();
  const [pos, setPos] = useState(() => ({ x: engine.state.player.x, z: engine.state.player.z }));
  useEffect(() => {
    const id = setInterval(() => setPos({ x: engine.state.player.x, z: engine.state.player.z }), 300);
    return () => clearInterval(id);
  }, [engine]);
  return pos;
}

/** Static ink-and-parchment layers; memoised so panning only moves the viewBox. */
const Geography = memo(function Geography({ unlockedKey, restoredKey, foundKey }: { unlockedKey: string; restoredKey: string; foundKey: string }) {
  const open = new Set(unlockedKey.split(','));
  const found = new Set(foundKey.split(','));
  const revealed = (id: string | undefined) => !id || found.has(id);
  const unlocked = (t: TerritoryId) => open.has(t);
  const foundRoads = DISCOVERIES.filter((d) => found.has(d.id) && unlocked(d.territory)).flatMap((d) => d.roads);
  const restored = new Set(restoredKey.split(','));
  const wild = useMemo(wildGlyphs, []);
  const nodes = useMemo(nodeGlyphs, []);
  const futureFog = { top: FUTURE_PATH.minZ - 6, bottom: FUTURE_PATH.barrierZ + 2 };
  return (
    <>
          {BANDS.filter((b) => unlocked(b.t)).map((b) => (
            <Rect key={`wild${b.t}`} x={MAP_BOUNDS.minX - 10} y={b.top} width={MAX_W + 20} height={b.bottom - b.top} fill={BIOME[b.t] === 'mountains' ? '#cfc4a2' : '#d5d09c'} />
          ))}
          {/* Land: a thick ink pass then a fill pass gives one merged coastline around all clearings. */}
          <G fill={LAND}>
            {REGIONS.filter((r) => unlocked(r.territory)).map((r, i) => (
              <Ellipse key={`o${i}`} cx={r.cx} cy={r.cz} rx={r.rx + 0.5} ry={r.rz + 0.5} fill={INK} opacity={0.55} />
            ))}
            {[...CORRIDORS, ...CONNECTIONS.map((c) => c.corridor)].filter((c) => unlocked(c.territory)).map((c, i) => (
              <Rect key={`oc${i}`} x={c.minX - 0.5} y={c.minZ - 0.5} width={c.maxX - c.minX + 1} height={c.maxZ - c.minZ + 1} fill={INK} opacity={0.55} />
            ))}
            {REGIONS.filter((r) => unlocked(r.territory)).map((r, i) => (
              <Ellipse key={`f${i}`} cx={r.cx} cy={r.cz} rx={r.rx} ry={r.rz} fill={BIOME[r.territory] === 'forest' ? '#e3dcab' : BIOME[r.territory] === 'mountains' ? '#ddd3b6' : LAND} />
            ))}
            {[...CORRIDORS, ...CONNECTIONS.map((c) => c.corridor)].filter((c) => unlocked(c.territory)).map((c, i) => (
              <Rect key={`fc${i}`} x={c.minX} y={c.minZ} width={c.maxX - c.minX} height={c.maxZ - c.minZ} />
            ))}
          </G>

          {FIELDS.filter((f) => unlocked(f.t) && revealed(f.hiddenBy)).map((f, i) => (
            <G key={i} transform={`translate(${f.x} ${f.z}) rotate(${(-f.rot * 180) / Math.PI})`}>
              <Rect x={-3.4} y={-2.8} width={6.8} height={5.6} fill="#dcc27a" stroke={INK} strokeWidth={0.2} />
              <Rect x={-3.4} y={-2.8} width={6.8} height={5.6} fill="url(#furrows)" />
            </G>
          ))}

          {MOUNDS.filter((m) => unlocked(territoryAt(m.z))).map((m, i) => (
            <G key={i} fill="#d9c58e" stroke={INK} strokeWidth={0.2} opacity={0.85}>
              {[[-1.6, 0.6, 1.3], [0.4, -0.4, 1.7], [1.9, 0.8, 1.1]].map(([dx, dz, r], k) => (
                <Path key={k} d={`M${m.x + dx - r * 1.2} ${m.z + dz} Q${m.x + dx} ${m.z + dz - r * 1.3} ${m.x + dx + r * 1.2} ${m.z + dz} Z`} />
              ))}
            </G>
          ))}

          {WATERWAYS.map((w) => (
            <Path key={w.z} d={wavePath(w.z, w.halfWidth)} fill={WATER} stroke="#4f7d8e" strokeWidth={0.3} />
          ))}
          <Circle cx={POND.x} cy={POND.z} r={POND.r} fill={WATER} stroke="#4f7d8e" strokeWidth={0.3} />

          {PATHS.filter(([ax, az, bx, bz]) => unlocked(territoryAt((az + bz) / 2)) && !CONNECTIONS.some((c) => Math.abs(ax - (c.corridor.minX + c.corridor.maxX) / 2) < 0.5 && Math.abs(bx - ax) < 0.5)).map(([ax, az, bx, bz], i) => (
            <Line key={i} x1={ax} y1={az} x2={bx} y2={bz} stroke="#9a6b3c" strokeWidth={0.9} strokeLinecap="round" strokeDasharray="1.6 0.9" />
          ))}
          {foundRoads.map(([ax, az, bx, bz], i) => (
            <Line key={`f${i}`} x1={ax} y1={az} x2={bx} y2={bz} stroke="#9a6b3c" strokeWidth={0.9} strokeLinecap="round" strokeDasharray="1.6 0.9" />
          ))}

          {CONNECTIONS.filter((c) => c.between[0] !== c.between[1] && c.between.every(unlocked)).map((c) => {
            const isOpen = restored.has(c.id);
            return (
              <Line
                key={c.id}
                x1={c.ends[0].x} y1={c.ends[0].z} x2={c.ends[1].x} y2={c.ends[1].z}
                stroke={isOpen ? '#9a6b3c' : INK} strokeWidth={isOpen ? 0.9 : 0.5} strokeDasharray={isOpen ? '1.6 0.9' : '0.4 0.9'} strokeLinecap="round" opacity={isOpen ? 1 : 0.6}
              />
            );
          })}

          {nodes.filter((g) => unlocked(g.t)).map((g, i) => <GlyphMark key={`n${i}`} g={g} />)}
          {wild.filter((g) => unlocked(g.t)).map((g, i) => <GlyphMark key={`w${i}`} g={g} />)}

          {unlocked('home') && revealed(HIDDEN_EXIT.northMeadow) && <Rect x={BRIDGE.x - 2} y={BRIDGE.z - 3.6} width={4} height={7.2} rx={0.6} fill="#c9bfae" stroke={INK} strokeWidth={0.3} />}
          {TERRITORIES.filter((t) => t.gate?.style === 'woodBridge' && unlocked(previousTerritory(t.id)!.id) && revealed(HIDDEN_EXIT[t.id])).map((t) => {
            const b = t.gate!.bridge ?? TIMBER_BRIDGE;
            return <Rect key={t.id} x={b.x - 1.7} y={b.z - 2.4} width={3.4} height={4.8} rx={0.3} fill="#b08454" stroke={INK} strokeWidth={0.3} />;
          })}
          {Object.entries(INNER_BRIDGES).filter(([id]) => unlocked(CONNECTION[id].corridor.territory) && revealed(HIDDEN_CONNECTION[id])).map(([id, b]) => (
            <Rect key={id} x={b.x - b.width / 2 - 0.2} y={b.z - b.length / 2} width={b.width + 0.4} height={b.length} rx={0.3} fill={STONE_BRIDGES.has(id) ? (restored.has(id) ? '#c9bfae' : '#9a9184') : restored.has(id) ? '#b08454' : '#8a7a62'} stroke={INK} strokeWidth={0.3} strokeDasharray={restored.has(id) ? undefined : '0.6 0.4'} />
          ))}
          {RIDGES.filter((r) => unlocked(r.territory)).map((r) => {
            const c = CONNECTION[r.connection].corridor;
            const px = (c.minX + c.maxX) / 2;
            const shown = revealed(HIDDEN_CONNECTION[r.connection]);
            const done = restored.has(r.connection);
            const count = Math.floor((r.maxX - r.minX) / 3.05) + 1;
            return (
              <G key={r.connection}>
                {Array.from({ length: count }, (_, i) => r.minX + 1 + i * 3.05).filter((x) => !(shown && Math.abs(x - px) < 2.6)).map((x, i) => (
                  <GlyphMark key={`r${i}`} g={{ x, z: r.z + (i % 2 ? 0.5 : -0.4), s: 1.25 + (i % 3) * 0.2, kind: 'rock', t: r.territory }} />
                ))}
                {shown && (
                  <Line x1={px} y1={r.z - 3.4} x2={px} y2={r.z + 3.4} stroke={done ? '#9a6b3c' : INK} strokeWidth={done ? 0.9 : 0.5} strokeDasharray={done ? '1.6 0.9' : '0.4 0.9'} strokeLinecap="round" opacity={done ? 1 : 0.7} />
                )}
              </G>
            );
          })}
          {TERRITORIES.filter((t) => t.gate?.style === 'pass' && unlocked(t.id) && revealed(HIDDEN_EXIT[t.id])).map((t) => (
            <G key={t.id}>
              {[-3, 3].map((dx) => <GlyphMark key={dx} g={{ x: t.gate!.x + dx, z: t.gate!.barrierZ, s: 1.4, kind: 'rock', t: t.id }} />)}
            </G>
          ))}

          {MAP_TERRITORIES.filter((m) => unlocked(m.territory)).map((m) => (
            <G key={m.territory}>
              <SvgText x={m.label.x} y={m.label.z} textAnchor="middle" fontFamily="Cinzel_700Bold" fontSize={3.4} fill="#f3e6c4" stroke="#f3e6c4" strokeWidth={0.8} strokeLinejoin="round">
                {TERRITORY[m.territory].name}
              </SvgText>
              <SvgText x={m.label.x} y={m.label.z} textAnchor="middle" fontFamily="Cinzel_700Bold" fontSize={3.4} fill={INK}>
                {TERRITORY[m.territory].name}
              </SvgText>
            </G>
          ))}

          {BANDS.filter((b) => !unlocked(b.t)).map((b) => (
            <G key={b.t}>
              <Rect x={MAP_BOUNDS.minX - 10} y={b.top - 6} width={MAX_W + 20} height={b.bottom - b.top + 12} fill="url(#fog)" />
              <SvgText x={0} y={(b.top + b.bottom) / 2} textAnchor="middle" fontFamily="Cinzel_700Bold" fontSize={3.2} fill={INK} opacity={0.55} fontStyle="italic">
                Uncharted lands
              </SvgText>
            </G>
          ))}
          <Rect x={MAP_BOUNDS.minX - 10} y={futureFog.top} width={MAX_W + 20} height={futureFog.bottom - futureFog.top} fill="url(#fog)" />

    </>
  );
});

export function MapPanel({ onClose }: { onClose: () => void }) {
  const { engine } = useGame();
  useEngineVersion();
  const s = engine.state;
  const player = usePlayerPosition();
  const unlocked = (t: TerritoryId) => s.territories[t].unlocked;
  const unlockedKey = TERRITORIES.filter((t) => unlocked(t.id)).map((t) => t.id).join(',');
  const foundKey = Object.keys(s.discoveries).sort().join(',');
  const restoredKey = CONNECTIONS.filter((c) => s.connections[c.id]?.restored).map((c) => c.id).join(',');
  const { height: screenH } = useWindowDimensions();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const aspect = box.w > 0 ? box.h / box.w : 1.1;
  const [view, setView] = useState<View>(() => clampView({ x: player.x, z: player.z - 6, w: 70 }, 1.1));

  const v = clampView(view, aspect);
  const h = v.w * aspect;

  const gesture = useMemo(() => {
    let lastX = 0;
    let lastY = 0;
    let lastScale = 1;
    const pan = Gesture.Pan()
      .runOnJS(true)
      .maxPointers(1)
      .onBegin(() => {
        lastX = 0;
        lastY = 0;
      })
      .onUpdate((e) => {
        const dx = e.translationX - lastX;
        const dy = e.translationY - lastY;
        lastX = e.translationX;
        lastY = e.translationY;
        setView((cur) => {
          const k = clampView(cur, aspect).w / Math.max(1, box.w);
          return clampView({ ...cur, x: cur.x - dx * k, z: cur.z - dy * k }, aspect);
        });
      });
    const pinch = Gesture.Pinch()
      .runOnJS(true)
      .onBegin(() => (lastScale = 1))
      .onUpdate((e) => {
        const ratio = lastScale / Math.max(0.01, e.scale);
        lastScale = e.scale;
        setView((cur) => clampView({ ...cur, w: cur.w * ratio }, aspect));
      });
    return Gesture.Simultaneous(pan, pinch);
  }, [aspect, box.w]);
  const zoom = (f: number) => setView((cur) => clampView({ ...cur, w: cur.w * f }, aspect));

  const here = territoryAt(player.z);

  return (
    <Panel title="Map of the Hearthvale" subtitle={`${COMMUNITIES[0].name} · ${TERRITORY[here].name}`} icon={MapIcon} onClose={onClose}>
      <Div
        className="relative min-h-[240px] rounded-xl overflow-hidden border-2 border-wood-500/60 bg-[radial-gradient(#f6ebcf,#ead7aa,#d9bf88)]"
        style={{ height: Math.max(240, screenH * 0.4) }}
      >
        <GestureDetector gesture={gesture}>
        <RNView className="absolute inset-0" collapsable={false} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {box.w > 0 && (
        <Svg width={box.w} height={box.h} viewBox={`${v.x - v.w / 2} ${v.z - h / 2} ${v.w} ${h}`} preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id="fog" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#e4d2a8" stopOpacity="0" />
              <Stop offset="0.12" stopColor="#e4d2a8" stopOpacity="0.97" />
              <Stop offset="0.88" stopColor="#e4d2a8" stopOpacity="0.97" />
              <Stop offset="1" stopColor="#e4d2a8" stopOpacity="0" />
            </LinearGradient>
            <Pattern id="furrows" width="1.2" height="1.2" patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
              <Line x1="0" y1="0" x2="0" y2="1.2" stroke="#a88a3e" strokeWidth={0.35} />
            </Pattern>
          </Defs>

          <Geography unlockedKey={unlockedKey} restoredKey={restoredKey} foundKey={foundKey} />
          <G transform={`translate(${player.x} ${player.z})`}>
            <PlayerPulse />
            <Circle r={1.1} fill="#c0492f" stroke="#fff7e6" strokeWidth={0.45} />
          </G>
        </Svg>
        )}
        </RNView>
        </GestureDetector>

        <Div className="absolute top-2 left-2 rounded-lg bg-parchment-100/85 border border-wood-500/40 px-2 py-1 pointer-events-none">
          <P className="font-display font-bold text-[11px] text-wood-800 leading-tight">{COMMUNITIES[0].name}</P>
          <P className="text-[9px] font-bold text-wood-500 leading-tight">{TERRITORIES.filter((t) => unlocked(t.id)).length} of {COMMUNITIES[0].slots} lands charted</P>
        </Div>
        <Compass className="absolute top-2 right-2 text-wood-600/70 pointer-events-none" size={30} strokeWidth={1.5} />
        <Div className="absolute bottom-2 right-2 flex flex-col gap-1.5">
          <MapButton label="Zoom in" onClick={() => zoom(0.75)}><Plus size={16} /></MapButton>
          <MapButton label="Zoom out" onClick={() => zoom(1.33)}><Minus size={16} /></MapButton>
          <MapButton label="Find me" onClick={() => setView((cur) => clampView({ ...cur, x: player.x, z: player.z }, aspect))}><LocateFixed size={16} /></MapButton>
        </Div>
      </Div>
      <Div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-[11px] font-bold text-wood-600">
        <Legend color="#6f8f52">Forest</Legend>
        <Legend color="#dcc27a">Farmland</Legend>
        <Legend color="#b9ab90">Hills and peaks</Legend>
        <Legend color={WATER}>Rivers and lakes</Legend>
        <Legend color="#9a6b3c">Roads</Legend>
        <Legend color="#c0492f">You</Legend>
      </Div>
      <P className="text-[11px] font-semibold text-wood-500 mt-1">Drag to pan. Pinch to zoom. Fog lifts as new lands are opened.</P>
    </Panel>
  );
}

function MapButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <Btn aria-label={label} onClick={onClick} className="w-8 h-8 rounded-lg bg-wood-600 text-parchment-50 flex items-center justify-center shadow-chip active:scale-90 transition hover:bg-wood-700">
      {children}
    </Btn>
  );
}

function Legend({ color, children }: { color: string; children: ReactNode }) {
  return (
    <Span className="inline-flex items-center gap-1">
      <Span className="w-2.5 h-2.5 rounded-sm border border-wood-600/50" style={{ background: color }} /> {children}
    </Span>
  );
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** The soft "you are here" ring, breathing between radius 1.6 and 3.2 every two seconds. */
function PlayerPulse() {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(t);
  }, [t]);
  const props = useAnimatedProps(() => ({ r: 1.6 + t.value * 1.6 }));
  return <AnimatedCircle animatedProps={props} fill="#c0492f" opacity={0.25} />;
}

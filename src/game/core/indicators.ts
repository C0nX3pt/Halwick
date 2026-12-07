import { RECIPES } from '@/game/config/manufacturing';
import { RESOURCES, type ResourceId } from '@/game/config/resources';
import { RUINS } from '@/game/config/ruins';
import { outputCapacity } from '@/game/config/manufacturing';
import { farmProgress, isRestored } from './rules';
import { manufactoryLevel, outputUsed, productionState } from './manufacturing';
import type { GameState } from './types';

/** What a floating production marker shows; purely informational, derived from existing production and growth state. */
export interface Indicator {
  item: ResourceId;
  /** 0..1 toward the next item or harvest; null when nothing is progressing. */
  progress: number | null;
  /** Units waiting to be collected or harvested. */
  ready: number;
  full: boolean;
}

export function manufactoryIndicator(s: GameState, id: string): Indicator | null {
  const m = s.manufacturing[id];
  const level = manufactoryLevel(s, id);
  if (!m || level <= 0) return null;
  const r = RECIPES[m.recipe];
  const ready = Object.values(m.output).reduce((a, n) => a + (n ?? 0), 0);
  const full = outputUsed(m) + r.outputQty * RESOURCES[r.output].weight > outputCapacity(m.kind, level);
  const st = productionState(m, level);
  const progress = !full && (st === 'working' || st === 'stopping') ? Math.max(0, Math.min(1, m.progress)) : null;
  if (progress === null && ready <= 0) return null;
  return { item: r.output, progress, ready, full: full && ready > 0 };
}

export function farmIndicator(s: GameState, farmId: string, harvestAmount: number): Indicator | null {
  const f = s.farms[farmId];
  if (!f || !isRestored(s, farmId) || f.stage === 'empty') return null;
  const p = farmProgress(s, farmId);
  if (f.stage === 'ready' || p >= 1) return { item: 'wheat', progress: null, ready: harvestAmount, full: false };
  return { item: 'wheat', progress: p, ready: 0, full: false };
}

/** Restored production buildings and farmland that can carry a marker; ruins never do. */
export function indicatorSources(s: GameState) {
  const makers = Object.keys(s.manufacturing).filter((id) => manufactoryLevel(s, id) > 0).sort();
  const farms = RUINS.filter((r) => r.kind === 'farmland' && isRestored(s, r.id) && s.farms[r.id]).map((r) => r.id);
  return { makers, farms };
}

/** Changes only when the drawn picture would change, so markers redraw rarely. */
export const indicatorKey = (i: Indicator | null, steps = 20) =>
  i ? `${i.item}|${i.ready}|${i.full ? 1 : 0}|${i.progress === null ? '-' : Math.floor(i.progress * steps)}` : '';

import { useEffect, useState } from 'react';
import { Sprout, Wheat } from '@/ui/lucide';
import { BALANCE } from '@/game/config/balance';
import { RUIN } from '@/game/config/ruins';
import { available } from '@/game/core/economy';
import { farmProgress } from '@/game/core/rules';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { ResourceBadge } from '@/game/ui/icons';
import { ActionButton, Meter, Panel } from '@/game/ui/Panel';
import { RuinUpgradeSection } from './RuinPanel';
import { Div, P, Span } from '@/ui/web';

const STAGES = ['Seedlings', 'Sprouting', 'Growing tall', 'Ripening'];

export function FarmPanel({ farmId, title, onClose }: { farmId: string; title: string; onClose: () => void }) {
  const { engine } = useGame();
  useEngineVersion();
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 250);
    return () => clearInterval(id);
  }, []);

  const s = engine.state;
  const f = s.farms[farmId];
  const p = farmProgress(s, farmId);
  const seeds = available(s, 'wheatSeeds');
  const { seedCost, growSeconds } = BALANCE.farming;
  const left = Math.max(0, Math.ceil(growSeconds * (1 - p)));
  if (!f) return null;

  return (
    <Panel title={title} subtitle={`Farming level ${s.skills.farming.level}`} icon={Sprout} onClose={onClose}>
      {f.stage === 'empty' && (
        <Div className="text-center">
          <P className="text-sm mb-3">Sow {seedCost} wheat seeds and return in {growSeconds} seconds to harvest {engine.harvestAmount(farmId)} wheat.</P>
          <Div className="flex items-center justify-center gap-2 mb-3 font-extrabold">
            <ResourceBadge id="wheatSeeds" />
            <Span className={seeds >= seedCost ? 'text-moss-600' : 'text-ember-500'}>{seeds} seeds available</Span>
          </Div>
          <ActionButton className="w-full" variant="moss" disabled={seeds < seedCost} onClick={() => engine.plant(farmId)}>
            <Sprout size={18} strokeWidth={2.6} /> Plant {seedCost} seeds
          </ActionButton>
          {seeds < seedCost && <P className="text-xs font-bold text-wood-500 mt-2">Gather wild wheat or buy seeds at the market.</P>}
        </Div>
      )}
      {f.stage === 'growing' && (
        <Div>
          <Div className="flex justify-between text-sm font-extrabold mb-1.5">
            <Span>{STAGES[Math.min(3, Math.floor(p * 4))]}</Span>
            <Span className="tabular-nums text-wood-500">{left}s</Span>
          </Div>
          <Meter value={p} max={1} tone="moss" />
          <P className="text-xs font-bold text-wood-500 mt-3 text-center">Feel free to explore. Your crops keep growing.</P>
        </Div>
      )}
      {f.stage === 'ready' && (
        <Div className="text-center">
          <P className="font-display font-bold text-lg text-gold-600 mb-1">Ready to harvest!</P>
          <P className="text-sm mb-3">Golden wheat sways in the breeze.</P>
          <ActionButton className="w-full" onClick={() => engine.harvest(farmId)}>
            <Wheat size={18} strokeWidth={2.6} /> Harvest {engine.harvestAmount(farmId)} wheat
          </ActionButton>
        </Div>
      )}
      {RUIN[farmId] && s.ruins[farmId]?.level > 0 && (
        <details className="mt-3 rounded-xl bg-white/40 p-2">
          <summary className="text-xs font-extrabold text-wood-600 cursor-pointer">Field level {s.ruins[farmId].level} of {RUIN[farmId].maxLevel} · Improve the field</summary>
          <Div className="mt-2">
            <RuinUpgradeSection ruinId={farmId} />
          </Div>
        </details>
      )}
    </Panel>
  );
}

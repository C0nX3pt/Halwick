import { CheckCircle2, CircleDashed, Route } from '@/ui/lucide';
import { CONNECTION } from '@/game/config/connections';
import { TERRITORY } from '@/game/config/territories';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { Panel } from '@/game/ui/Panel';
import { ProjectFunding } from './Contribution';
import { Div, P, Span } from '@/ui/web';

export function ConnectionPanel({ connectionId, onClose }: { connectionId: string; onClose: () => void }) {
  const { engine } = useGame();
  useEngineVersion();
  const s = engine.state;
  const def = CONNECTION[connectionId];
  const cs = s.connections[connectionId];
  if (!def || !cs) return null;
  const [a, b] = def.between.map((t) => TERRITORY[t]);
  if (def.between[0] === def.between[1]) {
    const bridge = def.style === 'bridge';
    return (
      <Panel title={def.name} subtitle={`${bridge ? 'River crossing' : 'Ridge crossing'} · ${a.name}`} icon={Route} onClose={onClose}>
        <P className="text-sm mb-3">
          {bridge
            ? 'The old footbridge has fallen into the river. Rebuild it to cross.'
            : 'Rockfall has buried the old quarry path through the ridge. Clear and shore it up to reach the far side.'}{' '}
          It must be repaired before the way onward can be opened.
        </P>
        <ProjectFunding s={s} cost={def.cost} contributed={cs.contributed} variant="moss" onDeliver={(p) => engine.restoreConnection(connectionId, p)} />
      </Panel>
    );
  }

  return (
    <Panel title={def.name} subtitle={`Overgrown shortcut · ${a.name} to ${b.name}`} icon={Route} onClose={onClose}>
      <P className="text-sm mb-3">
        An old side road, choked with fallen trunks. Clearing it makes a permanent shortcut you can walk in both directions. It is optional.
      </P>
      <Div className="rounded-xl bg-white/55 p-2.5 mb-3">
        {def.between.map((t) => {
          const ok = s.territories[t].unlocked;
          return (
            <Div key={t} className="flex items-center gap-2 text-xs font-bold py-0.5">
              {ok ? <CheckCircle2 size={14} className="text-moss-600" /> : <CircleDashed size={14} className="text-wood-400" />}
              <Span className={ok ? 'text-moss-700' : 'text-wood-600'}>{TERRITORY[t].name} unlocked</Span>
            </Div>
          );
        })}
      </Div>
      <ProjectFunding s={s} cost={def.cost} contributed={cs.contributed} variant="moss" onDeliver={(p) => engine.restoreConnection(connectionId, p)} />
    </Panel>
  );
}

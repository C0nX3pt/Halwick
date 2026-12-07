import { CheckCircle2, CircleDashed, Construction, Lock, Sprout } from '@/ui/lucide';
import { GATE_LABEL, TERRITORY, type TerritoryId } from '@/game/config/territories';
import { ruinHidden } from '@/game/core/discovery';
import { POST_REQUIRED, gateStatus } from '@/game/core/rules';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { Panel } from '@/game/ui/Panel';
import { ContributionList, ProjectFunding } from './Contribution';
import { Div, P, Span } from '@/ui/web';

export function GatePanel({ territory, onClose }: { territory: TerritoryId; onClose: () => void }) {
  const { engine } = useGame();
  useEngineVersion();
  const s = engine.state;
  const def = TERRITORY[territory];
  const g = gateStatus(s, territory);
  const contributed = s.territories[territory].contributed;
  const postRequired = POST_REQUIRED.includes(g.previous);
  const total = g.required.length + (postRequired ? 1 : 0) + g.connections.length;
  const done = total - g.missing.length - (g.postMissing ? 1 : 0) - g.connectionsMissing.length;
  const title = { bridge: 'Broken Bridge', woodBridge: 'Collapsed Timber Bridge', barricade: 'Barricaded Road', pass: 'Rockfall in the Pass' }[def.gate?.style ?? 'barricade'];

  return (
    <Panel
      title={title}
      subtitle={`${GATE_LABEL[def.gate?.style ?? 'barricade'].noun} to ${def.name}`}
      icon={Construction}
      onClose={onClose}
    >
      <P className="text-sm italic text-wood-600 mb-3">{def.tagline}</P>
      <Div className="rounded-xl bg-white/55 p-2.5 mb-3">
        <Div className="flex items-center justify-between mb-1.5">
          <Span className="font-extrabold text-sm">Required Buildings Restored</Span>
          <Span className={`font-extrabold text-sm tabular-nums ${g.restorationsDone ? 'text-moss-600' : 'text-ember-500'}`}>{done}/{total}</Span>
        </Div>
        {g.required.map((r) => {
          const ok = !g.missing.includes(r);
          const hidden = ruinHidden(s, r.id);
          return (
            <Div key={r.id} className="flex items-center gap-2 text-xs font-bold py-0.5">
              {ok ? <CheckCircle2 size={14} className="text-moss-600" /> : hidden ? <Sprout size={14} className="text-moss-500" /> : <CircleDashed size={14} className="text-wood-400" />}
              <Span className={ok ? 'text-moss-700' : hidden ? 'text-wood-500 italic' : 'text-wood-600'}>
                {hidden ? 'Undiscovered: lost beneath the overgrowth' : r.name}
              </Span>
            </Div>
          );
        })}
        {postRequired && (
          <Div className="flex items-center gap-2 text-xs font-bold py-0.5">
            {g.postMissing ? <CircleDashed size={14} className="text-wood-400" /> : <CheckCircle2 size={14} className="text-moss-600" />}
            <Span className={g.postMissing ? 'text-wood-600' : 'text-moss-700'}>Travel Post</Span>
          </Div>
        )}
        {g.connections.map((c) => {
          const ok = !g.connectionsMissing.includes(c);
          return (
            <Div key={c.id} className="flex items-center gap-2 text-xs font-bold py-0.5">
              {ok ? <CheckCircle2 size={14} className="text-moss-600" /> : <CircleDashed size={14} className="text-wood-400" />}
              <Span className={ok ? 'text-moss-700' : 'text-wood-600'}>{c.name}</Span>
            </Div>
          );
        })}
      </Div>
      {g.restorationsDone ? (
        <ProjectFunding s={s} cost={g.cost} contributed={contributed} onDeliver={(p) => engine.contribute(territory, p)} />
      ) : (
        <>
          <Div className="flex items-center gap-2 mb-2 text-sm">
            <Lock size={15} className="text-wood-500 shrink-0" />
            <Span>Restore the required buildings first. Then materials can be delivered over many trips.</Span>
          </Div>
          <ContributionList s={s} cost={g.cost} contributed={contributed} />
        </>
      )}
    </Panel>
  );
}

import { CheckCircle2, Circle, Signpost } from '@/ui/lucide';
import { futureRequirements } from '@/game/core/rules';
import { LAST_TERRITORY, TERRITORY } from '@/game/config/territories';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { Panel } from '@/game/ui/Panel';
import { Div, P } from '@/ui/web';

export function FuturePanel({ onClose }: { onClose: () => void }) {
  const { engine } = useGame();
  useEngineVersion();
  const reqs = futureRequirements(engine.state);
  const last = TERRITORY[LAST_TERRITORY].name;
  return (
    <Panel title="The Road Onward" subtitle={`Beyond ${last} · Coming Soon`} icon={Signpost} onClose={onClose}>
      <P className="text-sm mb-3">
        A weathered sign marks the old ferry road winding on past the valley. Fallen timber blocks the way for now.
      </P>
      <Div className="rounded-xl bg-white/50 p-3 mb-3">
        <P className="text-[11px] font-extrabold uppercase tracking-wider text-wood-500 mb-1.5">{last} will need</P>
        {reqs.map((r) => (
          <P key={r.label} className={`flex items-center gap-1.5 text-sm font-bold ${r.done ? 'text-moss-700' : 'text-wood-700'}`}>
            {r.done ? <CheckCircle2 size={15} /> : <Circle size={15} />}
            {r.label}
          </P>
        ))}
      </Div>
      <P className="text-sm font-bold text-wood-600">Coming Soon: new territories will open here in a future update.</P>
    </Panel>
  );
}

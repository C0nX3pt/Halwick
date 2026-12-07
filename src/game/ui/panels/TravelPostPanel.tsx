import { CheckCircle2, Lock, MapPin, Milestone, Navigation } from '@/ui/lucide';
import { TERRITORIES, TERRITORY, type TerritoryId } from '@/game/config/territories';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { projectKey } from '@/game/core/projects';
import { ActionButton, Panel } from '@/game/ui/Panel';
import { ProjectFunding } from './Contribution';
import { Div, P, Span } from '@/ui/web';

export function TravelPostPanel({ territory, onClose }: { territory: TerritoryId; onClose: () => void }) {
  const { engine } = useGame();
  useEngineVersion();
  const s = engine.state;
  const def = TERRITORY[territory];
  const built = s.travelPosts[territory];

  if (!built) {
    return (
      <Panel title="Broken Travel Post" subtitle={def.name} icon={Milestone} onClose={onClose}>
        <P className="text-sm mb-3">
          Restore this post to travel instantly between any restored Travel Posts. Travel is free and your backpack comes with you.
        </P>
        <ProjectFunding
          s={s}
          cost={def.travelPost.cost}
          contributed={s.projects[projectKey.post(territory)] ?? {}}
          variant="moss"
          onDeliver={(p) => engine.restorePost(territory, p)}
        />
      </Panel>
    );
  }

  return (
    <Panel title="Travel Post" subtitle={`You are at ${def.name}`} icon={Milestone} onClose={onClose}>
      <Div className="flex flex-col gap-2">
        {TERRITORIES.map((t) => {
          const here = t.id === territory;
          const unlocked = s.territories[t.id].unlocked;
          const ready = engine.canTravelTo(t.id);
          const note = here ? 'You are here' : !unlocked ? 'Territory locked' : !ready ? 'Travel Post not restored' : 'Ready to travel';
          return (
            <Div key={t.id} className={`rounded-xl p-2.5 flex items-center gap-3 ${here ? 'bg-gold-200/70 border border-gold-400' : 'bg-white/55'}`}>
              <Span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${ready || here ? 'bg-river-500 text-parchment-50' : 'bg-wood-600/15 text-wood-500'}`}>
                {here ? <MapPin size={18} /> : unlocked ? <Navigation size={17} /> : <Lock size={16} />}
              </Span>
              <Div className="flex-1 min-w-0">
                <P className="font-extrabold text-sm text-wood-800 leading-tight">{t.index}. {t.name}</P>
                <P className="text-xs font-bold text-wood-500">{note}</P>
              </Div>
              {here ? (
                <CheckCircle2 size={18} className="text-gold-600" />
              ) : (
                <ActionButton className="px-3" variant="moss" disabled={!ready} onClick={() => { if (engine.travel(t.id)) onClose(); }}>
                  Travel
                </ActionButton>
              )}
            </Div>
          );
        })}
      </Div>
    </Panel>
  );
}

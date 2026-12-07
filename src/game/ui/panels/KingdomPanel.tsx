import { useState } from 'react';
import { CheckCircle2, Compass, Crown, Hammer, Landmark, Lock, MapPin, Milestone, Mountain, Route, Sparkles, TrendingUp, type LucideIcon } from '@/ui/lucide';
import { CONNECTIONS } from '@/game/config/connections';
import { NODE_TYPES } from '@/game/config/nodeTypes';
import { RUINS } from '@/game/config/ruins';
import { NODES } from '@/game/config/worldgen';
import type { GameState } from '@/game/core/types';
import type { BonusStat } from '@/game/config/bonuses';
import { RESOURCES, RESOURCE_IDS, type ResourceId } from '@/game/config/resources';
import { TERRITORIES, type TerritoryId } from '@/game/config/territories';
import { activeBonuses, scopeLabel } from '@/game/core/bonuses';
import { scopedStats, territoryCompletion } from '@/game/core/realmStats';
import { gateStatus, territoriesWithResource, territoryProgress } from '@/game/core/rules';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { ResourceBadge } from '@/game/ui/icons';
import { Meter, Panel } from '@/game/ui/Panel';
import { Btn, Div, P, Span } from '@/ui/web';

const STAT_LABEL: Record<BonusStat, (v: number) => string> = {
  gatherPower: (v) => `+${v} gathering power`,
  woodSpeed: (v) => `+${Math.round(v * 100)}% woodcutting speed`,
  mineSpeed: (v) => `+${Math.round(v * 100)}% mining speed`,
  yield: (v) => `+${Math.round(v * 100)}% yield`,
  respawnSpeed: (v) => `+${Math.round(v * 100)}% regrowth speed`,
  backpack: (v) => `+${v} backpack capacity`,
  storage: (v) => `+${v} storage capacity`,
};

const FILTERABLE = RESOURCE_IDS.filter((id) => id !== 'wheat');

function TerritoryCard({ id, highlight, here }: { id: TerritoryId; highlight: boolean; here: boolean }) {
  const { engine } = useGame();
  const s = engine.state;
  const t = TERRITORIES.find((x) => x.id === id)!;
  const p = territoryProgress(s, id);
  const gate = t.gate ? gateStatus(s, id) : null;
  const locked = !p.unlocked;
  return (
    <Div
      className={`rounded-xl p-2.5 border-2 transition ${
        highlight ? 'border-gold-500 bg-gold-100/80' : here ? 'border-river-400 bg-white/65' : 'border-transparent bg-white/50'
      } ${locked && !highlight ? 'opacity-75' : ''}`}
    >
      <Div className="flex items-center gap-2">
        <Span className={`w-8 h-8 rounded-lg flex items-center justify-center font-display font-bold shrink-0 ${locked ? 'bg-wood-600/15 text-wood-500' : 'bg-moss-500 text-parchment-50'}`}>
          {locked ? <Lock size={15} /> : t.index}
        </Span>
        <Div className="flex-1 min-w-0">
          <P className="font-extrabold text-sm text-wood-800 leading-tight flex items-center gap-1">
            {t.name} {here && <MapPin size={13} className="text-river-600" />}
          </P>
          <P className="text-[11px] font-bold text-wood-500 leading-tight truncate">{t.tagline}</P>
        </Div>
      </Div>
      <Div className="flex flex-wrap gap-1 mt-2">
        {t.resources.map((r) => (
          <Span key={r} className="inline-flex items-center gap-1 rounded-full bg-parchment-200/80 pl-0.5 pr-2 py-0.5 text-[10px] font-extrabold text-wood-700">
            <ResourceBadge id={r} size={10} /> {RESOURCES[r].name}
          </Span>
        ))}
      </Div>
      <Div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-2 text-[11px] font-bold">
        {locked ? (
          <Span className="text-ember-500">
            Locked{gate && gate.previousUnlocked ? ` · Required buildings ${gate.required.length - gate.missing.length}/${gate.required.length}` : ''}
          </Span>
        ) : (
          <>
            <Span className={p.restored === p.required ? 'text-moss-700' : 'text-wood-600'}>
              {p.restored === p.required ? <CheckCircle2 size={11} className="inline -mt-0.5" /> : null} Restored {p.restored}/{p.required}
            </Span>
            <Span className={p.post ? 'text-river-700' : 'text-wood-500'}>
              <Milestone size={11} className="inline -mt-0.5" /> {p.post ? 'Travel Post ready' : 'Travel Post broken'}
            </Span>
          </>
        )}
      </Div>
    </Div>
  );
}

const PERMANENT_NODES = NODES.filter((n) => !NODE_TYPES[n.type].renewable).length;
const ROUTES = TERRITORIES.filter((t) => t.gate).length + CONNECTIONS.length;

function kingdomStats(s: GameState) {
  const unlocked = TERRITORIES.filter((t) => s.territories[t.id].unlocked).length;
  const routes = TERRITORIES.filter((t) => t.gate && s.territories[t.id].unlocked).length + CONNECTIONS.filter((c) => s.connections[c.id]?.restored).length;
  return {
    unlocked,
    restored: RUINS.filter((r) => (s.ruins[r.id]?.level ?? 0) > 0).length,
    routes,
  };
}

function StatTile({ icon: Icon, label, value, of }: { icon: LucideIcon; label: string; value: number; of?: number }) {
  return (
    <Div className="rounded-xl bg-white/55 p-2.5 flex flex-col gap-1">
      <Span className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-wood-500">
        <Icon size={13} className="text-gold-600" /> {label}
      </Span>
      <Span className="font-display font-bold text-2xl text-wood-800 leading-none tabular-nums">
        {value}
        {of !== undefined && <Span className="text-sm text-wood-500"> / {of}</Span>}
      </Span>
    </Div>
  );
}

const pct = (found: number, total: number) => (total > 0 ? Math.round((found / total) * 100) : 100);

function Discoveries({ s, scope }: { s: GameState; scope: TerritoryId[] }) {
  const rows = TERRITORIES.filter((t) => scope.includes(t.id) && s.territories[t.id].unlocked).map((t) => ({ t, c: territoryCompletion(s, t.id) }));
  const found = rows.reduce((a, r) => a + r.c.done, 0);
  const total = rows.reduce((a, r) => a + r.c.total, 0);
  return (
    <Div>
      <P className="text-[11px] font-extrabold uppercase tracking-wider text-wood-500 mb-1.5">Completion</P>
      <Div className="rounded-xl bg-gold-200/60 border border-gold-300 px-2.5 py-2 mb-2">
        <Div className="flex items-center justify-between text-sm font-extrabold text-wood-800 mb-1">
          <Span className="flex items-center gap-1.5"><Compass size={14} className="text-gold-600" /> All explored lands</Span>
          <Span className="tabular-nums text-xs text-wood-700">{found}/{total} · {pct(found, total)}%</Span>
        </Div>
        <Meter value={found} max={Math.max(1, total)} tone={found === total ? 'moss' : 'gold'} />
      </Div>
      <Div className="flex flex-col gap-2">
        {rows.map(({ t, c: { done: f, total: n, found: df, discoveries: dn, paved, paths } }) => (
          <Div key={t.id} className="rounded-xl bg-white/55 px-2.5 py-2">
            <Div className="flex items-center justify-between text-sm font-extrabold text-wood-800 mb-1">
              <Span>{t.name}</Span>
              <Span className={`tabular-nums text-xs ${f === n ? 'text-moss-700' : 'text-wood-600'}`}>{f}/{n} · {pct(f, n)}%</Span>
            </Div>
            <Meter value={f} max={Math.max(1, n)} tone={f === n ? 'moss' : 'gold'} />
            <P className="text-[11px] font-bold text-wood-500 mt-1">
              {df === dn ? 'Every hidden place found.' : `${dn - df} ${dn - df === 1 ? 'place remains' : 'places remain'} hidden beneath the overgrowth.`}{' '}
              {paths > 0 && `Optional paths paved: ${paved}/${paths}.`}
            </P>
          </Div>
        ))}
      </Div>
    </Div>
  );
}

const ALL_TERRITORIES = TERRITORIES.map((t) => t.id);

/** Statistics for the whole realm, or only `scope` (a Village Hall overseeing its group of five). */
export function Statistics({ s, scope }: { s: GameState; scope?: TerritoryId[] }) {
  const k = kingdomStats(s);
  const shown = scope ?? ALL_TERRITORIES;
  const g = scope ? scopedStats(s, scope) : null;
  return (
    <Div className="flex flex-col gap-3">
      {g ? (
        <Div className="grid grid-cols-2 gap-2">
          <StatTile icon={MapPin} label="Territories" value={g.unlocked} of={g.territories} />
          <StatTile icon={Landmark} label="Restored" value={g.restored} of={g.ruins} />
          <StatTile icon={TrendingUp} label="Upgrades" value={g.upgrades} />
          <StatTile icon={Mountain} label="Nodes cleared" value={g.cleared} of={g.permanent} />
          <StatTile icon={Route} label="Roads & bridges" value={g.routes} of={g.routeTotal} />
          <StatTile icon={Compass} label="Completion" value={pct(g.done, g.total)} />
        </Div>
      ) : (
      <Div className="grid grid-cols-2 gap-2">
        <StatTile icon={MapPin} label="Territories" value={k.unlocked} of={TERRITORIES.length} />
        <StatTile icon={Landmark} label="Restored" value={k.restored} of={RUINS.length} />
        <StatTile icon={Hammer} label="Constructed" value={s.stats.buildingsBuilt} />
        <StatTile icon={TrendingUp} label="Upgrades" value={s.stats.upgradesCompleted} />
        <StatTile icon={Mountain} label="Nodes cleared" value={s.stats.nodesCleared} of={PERMANENT_NODES} />
        <StatTile icon={Route} label="Roads & bridges" value={k.routes} of={ROUTES} />
      </Div>
      )}
      <Discoveries s={s} scope={shown} />
      <Div>
        <P className="text-[11px] font-extrabold uppercase tracking-wider text-wood-500 mb-1.5">Restoration by territory</P>
        <Div className="flex flex-col gap-2">
          {TERRITORIES.filter((t) => shown.includes(t.id)).map((t) => {
            const p = territoryProgress(s, t.id);
            if (!p.unlocked) {
              return (
                <Div key={t.id} className="rounded-xl bg-wood-600/10 px-2.5 py-2 flex items-center gap-2 text-xs font-bold text-wood-500">
                  <Lock size={13} /> Territory {t.index}: not yet reached
                </Div>
              );
            }
            const ruins = RUINS.filter((r) => r.territory === t.id);
            const restored = ruins.filter((r) => (s.ruins[r.id]?.level ?? 0) > 0).length;
            return (
              <Div key={t.id} className="rounded-xl bg-white/55 px-2.5 py-2">
                <Div className="flex items-center justify-between text-sm font-extrabold text-wood-800 mb-1">
                  <Span>{t.name}</Span>
                  <Span className={`tabular-nums text-xs ${restored === ruins.length ? 'text-moss-700' : 'text-wood-600'}`}>
                    {restored}/{ruins.length}
                  </Span>
                </Div>
                <Meter value={restored} max={ruins.length} tone={restored === ruins.length ? 'moss' : 'gold'} />
              </Div>
            );
          })}
        </Div>
      </Div>
    </Div>
  );
}

export function KingdomPanel({ onClose }: { onClose: () => void }) {
  const { engine } = useGame();
  useEngineVersion();
  const s = engine.state;
  const [filter, setFilter] = useState<ResourceId | null>(null);
  const [tab, setTab] = useState<'stats' | 'map' | 'bonuses'>('stats');
  const matches = filter ? new Set(territoriesWithResource(filter)) : null;
  const here = engine.currentTerritory;
  const bonuses = activeBonuses(s);

  return (
    <Panel title="Kingdom" subtitle="Your realm's progress so far" icon={Crown} onClose={onClose}>
      <Div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-wood-600/10 mb-3">
        {(['stats', 'map', 'bonuses'] as const).map((t) => (
          <Btn
            key={t}
            onClick={() => setTab(t)}
            className={`py-1.5 rounded-lg text-sm font-extrabold transition ${tab === t ? 'bg-wood-600 text-parchment-50 shadow-chip' : 'text-wood-600'}`}
          >
            {t === 'stats' ? 'Statistics' : t === 'map' ? 'Territories' : `Bonuses (${bonuses.length})`}
          </Btn>
        ))}
      </Div>
      {tab === 'stats' ? (
        <Statistics s={s} />
      ) : tab === 'map' ? (
        <>
          <P className="text-[11px] font-extrabold uppercase tracking-wider text-wood-500 mb-1.5">Find a resource</P>
          <Div className="flex gap-1.5 overflow-x-auto pb-2 mb-1 -mx-1 px-1">
            {FILTERABLE.map((id) => (
              <Btn
                key={id}
                onClick={() => setFilter((f) => (f === id ? null : id))}
                className={`shrink-0 inline-flex items-center gap-1 rounded-full pl-0.5 pr-2.5 py-0.5 text-xs font-extrabold transition active:scale-95 ${
                  filter === id ? 'bg-gold-400 text-wood-800 shadow-chip' : 'bg-white/60 text-wood-600'
                }`}
              >
                <ResourceBadge id={id} size={12} /> {RESOURCES[id].name}
              </Btn>
            ))}
          </Div>
          {filter && matches && (
            <P className="text-xs font-bold text-wood-600 mb-2">
              {RESOURCES[filter].name} is found in {matches.size} {matches.size === 1 ? 'territory' : 'territories'}.
            </P>
          )}
          <Div className="flex flex-col gap-2">
            {TERRITORIES.map((t) => (
              <TerritoryCard key={t.id} id={t.id} highlight={!!matches?.has(t.id)} here={t.id === here} />
            ))}
            <Div className="rounded-xl p-2.5 bg-wood-600/10 border-2 border-dashed border-wood-300 flex items-center gap-2">
              <Lock size={15} className="text-wood-400" />
              <Span className="text-xs font-bold text-wood-500">Beyond Ironvale: the road continues. Coming in a future update.</Span>
            </Div>
          </Div>
        </>
      ) : (
        <Div className="flex flex-col gap-1.5">
          {bonuses.length === 0 && <P className="text-sm font-bold text-wood-500 text-center py-3">Restore buildings and upgrade areas to earn bonuses.</P>}
          {bonuses.map((b, i) => (
            <Div key={i} className="rounded-xl bg-white/55 px-2.5 py-2 flex items-center gap-2">
              <Sparkles size={15} className="text-gold-600 shrink-0" />
              <Div className="flex-1 min-w-0">
                <P className="text-sm font-extrabold text-wood-800 leading-tight">{STAT_LABEL[b.stat](b.value)}</P>
                <P className="text-[11px] font-bold text-wood-500 leading-tight">{b.source}</P>
              </Div>
              <Span className="text-[10px] font-extrabold uppercase rounded-full px-2 py-0.5 bg-parchment-300 text-wood-600 shrink-0">{scopeLabel(b)}</Span>
            </Div>
          ))}
        </Div>
      )}
    </Panel>
  );
}

import { useState } from 'react';
import { ArrowLeft, Axe, ChevronRight, Flame, Hammer, Home, Anvil, Shovel, Trees, Undo2, Warehouse, Wrench, type LucideIcon } from '@/ui/lucide';
import { BUILDINGS, BUILDING_IDS, buildingCost, type BuildingId } from '@/game/config/buildings';
import { SITES, lotKey, siteLots } from '@/game/config/world';
import { pendingBuildsOnLot, projectKey } from '@/game/core/projects';
import { lotStatus, prepCost, type LotStatus } from '@/game/core/rules';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { CostList } from '@/game/ui/icons';
import { available } from '@/game/core/economy';
import { ActionButton, Panel } from '@/game/ui/Panel';
import { ProjectFunding } from './Contribution';
import { ForgeSection } from './ForgeSection';
import { ManufacturingSection } from './ManufacturingSection';
import { RUIN } from '@/game/config/ruins';
import { ruinHidden } from '@/game/core/discovery';
import { isRestored } from '@/game/core/rules';
import { Btn, Div, P, Span } from '@/ui/web';

const ICONS: Record<BuildingId, LucideIcon> = { cottage: Home, lumberWorkshop: Wrench, warehouse: Warehouse, sawmill: Axe, smelter: Flame, blacksmith: Anvil };

function BuildingDetail({ uid, onBack }: { uid: string; onBack: () => void }) {
  const { engine } = useGame();
  const s = engine.state;
  const b = s.buildings[uid];
  if (!b) return null;
  const def = BUILDINGS[b.defId];
  const Icon = ICONS[b.defId];
  const maxed = b.level >= def.prototypeMaxLevel;
  const cost = buildingCost(b.defId, b.level + 1);
  const next = def.benefits(b.level + 1);

  return (
    <Div>
      <Btn onClick={onBack} className="flex items-center gap-1 text-xs font-extrabold text-wood-500 mb-2 hover:text-wood-700">
        <ArrowLeft size={14} strokeWidth={2.6} /> Back to site
      </Btn>
      <Div className="flex items-center gap-3 mb-3">
        <Span className="w-12 h-12 rounded-2xl bg-moss-500 text-parchment-50 flex items-center justify-center shadow-chip"><Icon size={24} /></Span>
        <Div>
          <P className="font-display font-bold text-wood-800 text-lg leading-tight">{def.name}</P>
          <P className="text-xs font-bold text-wood-500">Level {b.level} of {def.maxLevel} &middot; Lot {b.lots[0] + 1}</P>
        </Div>
      </Div>
      <P className="text-sm mb-3">{def.description}</P>
      {s.manufacturing[uid] && <ManufacturingSection id={uid} />}
      {b.defId === 'blacksmith' && <ForgeSection id={uid} />}
      <Div className="rounded-xl bg-white/50 p-3 mb-3">
        {def.benefits(b.level).map((x, i) => (
          <Div key={x.label} className="flex justify-between text-sm py-0.5">
            <Span className="font-bold">{x.label}</Span>
            <Span className="font-extrabold text-wood-800">
              {x.value}
              {!maxed && next[i].value !== x.value && <Span className="text-moss-600"> &rarr; {next[i].value}</Span>}
            </Span>
          </Div>
        ))}
      </Div>
      {maxed ? (
        <P className="text-sm font-extrabold text-moss-600 text-center py-2">Prototype maximum level reached</P>
      ) : (
        <>
          <P className="text-[11px] font-extrabold uppercase tracking-wider text-wood-500 mb-1.5">Upgrade to level {b.level + 1}</P>
          <ProjectFunding
            s={s}
            cost={cost}
            contributed={s.projects[projectKey.upgrade(uid, b.level + 1)] ?? {}}
            variant="moss"
            onDeliver={(p) => engine.upgrade(uid, p)}
          />
          <P className="text-[11px] font-bold text-wood-500 mt-1 text-center">It keeps working at level {b.level} while you fund the upgrade.</P>
        </>
      )}
    </Div>
  );
}

function PrepareLot({ siteId, lot }: { siteId: string; lot: number }) {
  const { engine } = useGame();
  const s = engine.state;
  const lp = s.lots[lotKey(siteId, lot)];
  const cost = prepCost(siteId);
  return (
    <Div className="rounded-xl bg-white/45 border border-parchment-400/60 p-2.5 mb-3">
      <P className="font-extrabold text-sm text-wood-800 mb-0.5">Prepare Lot {lot + 1}</P>
      <P className="text-xs font-bold text-wood-500 mb-2">Level the ground and lay foundations before building.</P>
      <ProjectFunding s={s} cost={cost} contributed={lp?.contributed ?? {}} onDeliver={(p) => engine.preparePlot(siteId, lot, p)} />
    </Div>
  );
}

interface Plan {
  defId: BuildingId;
  lots: number[];
}

function PlanView({ siteId, plan, onBack }: { siteId: string; plan: Plan; onBack: () => void }) {
  const { engine } = useGame();
  const s = engine.state;
  const def = BUILDINGS[plan.defId];
  const Icon = ICONS[plan.defId];
  const key = projectKey.build(siteId, plan.lots, plan.defId);
  const funds = s.projects[key] ?? {};
  const started = Object.keys(funds).length > 0;
  const deliver = (p?: Parameters<typeof engine.build>[3]) => {
    if (engine.build(siteId, plan.lots, plan.defId, p) && s.sites[siteId].lots[plan.lots[0]]) onBack();
  };

  return (
    <Div>
      <Btn onClick={onBack} className="flex items-center gap-1 text-xs font-extrabold text-wood-500 mb-2 hover:text-wood-700">
        <ArrowLeft size={14} strokeWidth={2.6} /> Back to site
      </Btn>
      <Div className="flex items-center gap-3 mb-3">
        <Span className="w-12 h-12 rounded-2xl bg-wood-500 text-gold-200 flex items-center justify-center shadow-chip"><Icon size={24} /></Span>
        <Div>
          <P className="font-display font-bold text-wood-800 text-lg leading-tight">{def.name}</P>
          <P className="text-xs font-bold text-wood-500">Lot {plan.lots[0] + 1} &middot; {started ? 'Under construction' : 'Planned'}</P>
        </Div>
      </Div>
      <P className="text-sm mb-3">{def.description}</P>
      <ProjectFunding s={s} cost={buildingCost(plan.defId, 1)} contributed={funds} variant="moss" label="Deliver all and build" onDeliver={deliver} />
      {started && (
        <Btn
          onClick={() => engine.cancelBuild(key) && onBack()}
          className="w-full mt-2 flex items-center justify-center gap-1.5 text-xs font-extrabold text-ember-500 py-1.5 rounded-lg hover:bg-ember-500/10 transition"
        >
          <Undo2 size={14} /> Cancel plan and take materials back
        </Btn>
      )}
    </Div>
  );
}

const LOT_LABEL: Record<LotStatus, string> = {
  overgrown: 'Overgrown: clear trees & rocks',
  cleared: 'Cleared: needs preparing',
  prepared: 'Prepared: ready to build',
  occupied: '',
};

export function BuildPanel({ siteId, onClose }: { siteId: string; onClose: () => void }) {
  const { engine } = useGame();
  useEngineVersion();
  const s = engine.state;
  const site = s.sites[siteId];
  const lotIds = siteLots(SITES.find((p) => p.id === siteId)!);
  const single = lotIds.length === 1;
  const status = (i: number) => lotStatus(s, siteId, i);
  const pick = () => {
    const order: LotStatus[] = ['prepared', 'cleared', 'overgrown'];
    for (const st of order) {
      const i = lotIds.find((j) => status(j) === st) ?? -1;
      if (i >= 0) return i;
    }
    return 0;
  };
  const [selected, setSelected] = useState<number>(pick);
  const [detail, setDetail] = useState<string | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const have = (k: Parameters<typeof available>[1]) => available(s, k);

  const lotFree = (i: number) => status(i) === 'prepared';
  const sel = site.lots[selected] ? pick() : selected;
  const pending = pendingBuildsOnLot(s, siteId, sel)[0] ?? null;

  return (
    <Panel title={single ? 'Building Plot' : 'Construction Site'} subtitle={single ? 'Room for one building' : 'Two lots: any building fits on either'} icon={Hammer} onClose={onClose}>
      {detail ? (
        <BuildingDetail uid={detail} onBack={() => setDetail(null)} />
      ) : plan ? (
        <PlanView siteId={siteId} plan={plan} onBack={() => setPlan(null)} />
      ) : (
        <>
          <Div className={`grid ${single ? 'grid-cols-1' : 'grid-cols-2'} gap-2 mb-3`}>
            {lotIds.map((i) => { const uid = site.lots[i];
              if (uid) {
                const b = s.buildings[uid];
                if (!b) return null;
                const def = BUILDINGS[b.defId];
                const Icon = ICONS[b.defId];
                return (
                  <Btn
                    key={i}
                    onClick={() => setDetail(uid)}
                    className={`rounded-xl bg-moss-100 border-2 border-moss-400 p-2.5 flex items-center gap-2 text-left hover:bg-moss-200 active:scale-[0.98] transition`}
                  >
                    <Span className="w-9 h-9 rounded-lg bg-moss-500 text-parchment-50 flex items-center justify-center"><Icon size={18} /></Span>
                    <Span>
                      <Span className="block font-extrabold text-sm text-moss-700 leading-tight">{def.name}</Span>
                      <Span className="block text-xs font-bold text-moss-600">Level {b.level} &middot; Tap to manage</Span>
                    </Span>
                  </Btn>
                );
              }
              const st = status(i);
              const LotIcon = st === 'overgrown' ? Trees : st === 'cleared' ? Shovel : Hammer;
              return (
                <Btn
                  key={i}
                  onClick={() => setSelected(i)}
                  className={`rounded-xl p-2.5 border-2 border-dashed text-left transition ${
                    sel === i
                      ? 'border-gold-500 bg-gold-200/60 text-wood-800'
                      : st === 'overgrown'
                        ? 'border-wood-300 bg-wood-600/5 text-wood-500'
                        : 'border-parchment-500 bg-white/40 text-wood-600 hover:bg-white/60'
                  }`}
                >
                  <Span className="flex items-center gap-1.5 font-extrabold text-sm">
                    <LotIcon size={16} /> Lot {i + 1}
                  </Span>
                  <Span className="block text-[11px] font-bold leading-tight">{LOT_LABEL[st]}</Span>
                </Btn>
              );
            })}
          </Div>

          {!site.lots[sel] && status(sel) === 'overgrown' && (
            <P className="text-sm font-bold text-center text-wood-500 py-2 mb-2">Chop the trees and mine the rocks on Lot {sel + 1} to clear it.</P>
          )}
          {!site.lots[sel] && status(sel) === 'cleared' && <PrepareLot siteId={siteId} lot={sel} />}

          {!site.lots[sel] && pending && (
            <Btn
              onClick={() => setPlan(pending)}
              className="w-full mb-3 rounded-xl bg-gold-200/70 border-2 border-gold-400 p-2.5 flex items-center gap-3 text-left active:scale-[0.98] transition"
            >
              <Span className="w-10 h-10 rounded-xl bg-gold-500 text-wood-800 flex items-center justify-center shrink-0"><Hammer size={20} /></Span>
              <Span className="flex-1">
                <Span className="block font-extrabold text-sm text-wood-800 leading-tight">{BUILDINGS[pending.defId].name} under construction</Span>
                <Span className="block text-xs font-bold text-wood-600">Tap to deliver more materials</Span>
              </Span>
              <ChevronRight size={18} className="text-wood-600" />
            </Btn>
          )}

          {!pending && !site.lots[sel] && lotFree(sel) && (
            <Div className="flex flex-col gap-2">
              {BUILDING_IDS.filter((id) => !BUILDINGS[id].unlockedBy || !ruinHidden(s, BUILDINGS[id].unlockedBy!)).map((id) => {
                const def = BUILDINGS[id];
                const locked = def.unlockedBy && !isRestored(s, def.unlockedBy) ? RUIN[def.unlockedBy].name : null;
                const Icon = ICONS[id];
                const cost = buildingCost(id, 1);
                return (
                  <Div key={id} className="rounded-xl bg-white/55 p-2.5 flex items-center gap-3">
                    <Span className="w-10 h-10 rounded-xl bg-wood-500 text-gold-200 flex items-center justify-center shrink-0"><Icon size={20} /></Span>
                    <Div className="flex-1 min-w-0">
                      <P className="font-extrabold text-sm text-wood-800 leading-tight">
                        {def.name}
                      </P>
                      {locked
                        ? <P className="mt-1 text-[11px] font-bold text-wood-500">Restore the {locked} first</P>
                        : <Div className="mt-1"><CostList cost={cost} have={have} /></Div>}
                    </Div>
                    <ActionButton variant="moss" disabled={!!locked} onClick={() => setPlan({ defId: id, lots: [sel] })} className="px-3">
                      Plan
                    </ActionButton>
                  </Div>
                );
              })}
            </Div>
          )}
        </>
      )}
    </Panel>
  );
}

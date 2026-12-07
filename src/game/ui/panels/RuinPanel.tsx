import { Hammer, Landmark, Warehouse } from '@/ui/lucide';
import { RUIN, ruinUpgradeCost } from '@/game/config/ruins';
import { TERRITORY, type TerritoryId } from '@/game/config/territories';
import type { GameState } from '@/game/core/types';
import { projectKey } from '@/game/core/projects';
import { hallScope } from '@/game/core/realmStats';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { Panel } from '@/game/ui/Panel';
import { ProjectFunding } from './Contribution';
import { Statistics } from './KingdomPanel';
import { historicalFound, historicalTotal } from '@/game/core/journal';
import { MarketSection } from './MerchantPanel';
import { DepotSection } from './StoragePanel';
import { ForgeSection } from './ForgeSection';
import { ManufacturingSection } from './ManufacturingSection';
import { Div, P, Span } from '@/ui/web';

const hallRange = (t: TerritoryId) => {
  const ids = hallScope(t).map((id) => TERRITORY[id].index);
  return `${Math.min(...ids)}\u2013${Math.max(...ids)}`;
};

export function RuinPanel({ ruinId, onClose }: { ruinId: string; onClose: () => void }) {
  const { engine } = useGame();
  useEngineVersion();
  const s = engine.state;
  const def = RUIN[ruinId];
  const rs = s.ruins[ruinId];
  if (!def || !rs) return null;
  const restored = rs.level > 0;
  const where = TERRITORY[def.territory].name;

  if (!restored) {
    return (
      <Panel
        title={def.name}
        subtitle={`${where} · Damaged${def.required ? ' · Required to advance' : ''}`}
        icon={Landmark}
        onClose={onClose}
      >
        <Div className="rounded-xl bg-moss-100 border border-moss-300 p-2.5 mb-3">
          <P className="text-[11px] font-extrabold uppercase tracking-wider text-moss-700">When restored</P>
          <P className="text-sm font-bold text-moss-800">{def.describe(1)}</P>
        </Div>
        <ProjectFunding s={s} cost={def.cost} contributed={rs.contributed} onDeliver={(p) => engine.restoreRuin(ruinId, p)} />
      </Panel>
    );
  }

  const isDepot = def.function === 'depot';
  return (
    <Panel title={def.name} subtitle={`${where} · Level ${rs.level} of ${def.maxLevel}`} icon={isDepot ? Warehouse : Hammer} onClose={onClose}>
      {isDepot && <DepotSection />}
      {def.function === 'market' && def.territory === 'home' && (
        <P className="text-xs font-bold text-wood-600 mb-2">The merchant trades at his stall beside the market. Selling draws from your backpack, storage, or both.</P>
      )}
      {def.function === 'market' && def.territory !== 'home' && <MarketSection />}
      {def.kind === 'hall' && (
        <>
          <P className="text-[11px] font-extrabold uppercase tracking-wider text-wood-500 mb-1.5">
            Records for Territories {hallRange(def.territory)}
          </P>
          <Statistics s={s} scope={hallScope(def.territory)} />
          <HistoricalRecords s={s} scope={hallScope(def.territory)} />
        </>
      )}
      {s.manufacturing[ruinId] && <ManufacturingSection id={ruinId} />}
      {def.kind === 'blacksmith' && <ForgeSection id={ruinId} />}
      <RuinUpgradeSection ruinId={ruinId} />
    </Panel>
  );
}

/** Historical landmark records kept by this hall: a plain count per territory, with nothing about places still hidden. */
function HistoricalRecords({ s, scope }: { s: GameState; scope: TerritoryId[] }) {
  return (
    <Div className="mt-3">
      <P className="text-[11px] font-extrabold uppercase tracking-wider text-wood-500 mb-1.5">Historical records</P>
      <Div className="grid grid-cols-2 gap-1.5">
        {scope.map((id) => (
          <Div key={id} className="rounded-xl bg-white/55 px-2.5 py-1.5 flex items-center justify-between">
            <Span className="text-xs font-extrabold text-wood-700 truncate">{TERRITORY[id].name}</Span>
            <Span className="text-xs font-extrabold tabular-nums text-wood-600">{historicalFound(s, id)}/{historicalTotal(id)}</Span>
          </Div>
        ))}
      </Div>
    </Div>
  );
}

export function RuinUpgradeSection({ ruinId }: { ruinId: string }) {
  const { engine } = useGame();
  const s = engine.state;
  const def = RUIN[ruinId];
  const rs = s.ruins[ruinId];
  const maxed = rs.level >= def.prototypeMaxLevel;
  const cost = ruinUpgradeCost(def, rs.level + 1);
  const funds = s.projects[projectKey.ruinUpgrade(ruinId, rs.level + 1)] ?? {};

  return (
    <>
      <Div className="rounded-xl bg-white/50 p-3 mb-3">
        <P className="text-sm font-bold text-wood-800">{def.describe(rs.level)}</P>
        {!maxed && <P className="text-xs font-bold text-moss-600 mt-1">Next: {def.describe(rs.level + 1)}</P>}
      </Div>
      {maxed ? (
        <P className="text-sm font-extrabold text-moss-600 text-center py-2">
          {def.prototypeMaxLevel === 1 ? 'Fully restored' : 'Prototype maximum level reached'}
        </P>
      ) : (
        <>
          <P className="text-[11px] font-extrabold uppercase tracking-wider text-wood-500 mb-1.5">Upgrade to level {rs.level + 1}</P>
          <ProjectFunding s={s} cost={cost} contributed={funds} variant="moss" onDeliver={(p) => engine.upgradeRuin(ruinId, p)} />
          <P className="text-[11px] font-bold text-wood-500 mt-1 text-center">It keeps working at level {rs.level} while you fund the upgrade.</P>
        </>
      )}
    </>
  );
}

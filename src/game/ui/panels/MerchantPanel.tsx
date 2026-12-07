import { useState } from 'react';
import { Coins, Store } from '@/ui/lucide';
import { BALANCE } from '@/game/config/balance';
import { RESOURCES, RESOURCE_IDS, type ResourceId } from '@/game/config/resources';
import { discoveredResources } from '@/game/core/rules';
import type { SellSource } from '@/game/core/types';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { ResourceBadge } from '@/game/ui/icons';
import { ActionButton, Panel } from '@/game/ui/Panel';
import { QuantityPicker } from '@/game/ui/QuantityPicker';
import { Btn, Div, P, Span } from '@/ui/web';

const SOURCES: { id: SellSource; label: string }[] = [
  { id: 'backpack', label: 'Backpack' },
  { id: 'storage', label: 'Storage' },
  { id: 'both', label: 'Both' },
];

export function SourcePicker({ value, onChange }: { value: SellSource; onChange: (v: SellSource) => void }) {
  return <Segmented value={value} onChange={onChange} options={SOURCES} />;
}

function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <Div className="flex gap-1 p-1 rounded-xl bg-wood-600/10">
      {options.map((o) => (
        <Btn
          key={o.id}
          onClick={() => onChange(o.id)}
          className={`flex-1 py-1.5 rounded-lg text-sm font-extrabold transition ${value === o.id ? 'bg-wood-600 text-parchment-50 shadow-chip' : 'text-wood-600'}`}
        >
          {o.label}
        </Btn>
      ))}
    </Div>
  );
}

function SellRow({ id, source }: { id: ResourceId; source: SellSource }) {
  const { engine } = useGame();
  const s = engine.state;
  const pack = s.backpack[id] ?? 0;
  const stored = s.storage[id] ?? 0;
  const stock = source === 'backpack' ? pack : source === 'storage' ? stored : pack + stored;
  const price = BALANCE.market.sell[id];
  const [amount, setAmount] = useState(10);
  const n = Math.max(1, Math.min(amount, stock));

  return (
    <Div className="rounded-xl bg-white/55 p-2.5">
      <Div className="flex items-center gap-2">
        <ResourceBadge id={id} size={16} />
        <Div className="flex-1 min-w-0">
          <P className="font-extrabold text-sm text-wood-800 leading-tight">{RESOURCES[id].name}</P>
          <P className="text-xs font-bold text-wood-500 flex items-center gap-1">
            {source === 'both' ? `${pack} in pack · ${stored} stored` : `${stock} available`} &middot; <Coins size={11} className="text-gold-500" /> {price} each
          </P>
        </Div>
      </Div>
      {stock > 0 && (
        <Div className="flex items-center justify-between gap-2 mt-2">
          <QuantityPicker max={stock} value={n} onChange={setAmount} />
          <ActionButton className="px-3 py-1.5" onClick={() => engine.sell(id, n, source)}>
            {n * price}g
          </ActionButton>
        </Div>
      )}
    </Div>
  );
}

export function MerchantPanel({ onClose }: { onClose: () => void }) {
  return (
    <Panel title="Marta's Market" subtitle="Sell straight from your backpack or the shared storehouse" icon={Store} onClose={onClose}>
      <MarketSection />
    </Panel>
  );
}

/** Selling and seed trading; the same prices and shared inventory wherever a market stands. */
export function MarketSection() {
  const { engine } = useGame();
  useEngineVersion();
  const [tab, setTab] = useState<'sell' | 'buy'>('sell');
  const [source, setSource] = useState<SellSource>('both');
  const s = engine.state;
  const known = new Set(discoveredResources(engine.state));
  const sellable = RESOURCE_IDS.filter((id) => BALANCE.market.sell[id] > 0 && known.has(id));
  const { seedPrice, seedBundle } = BALANCE.market;
  const bundlePrice = seedPrice * seedBundle;

  return (
    <>
      <Div className="mb-3">
        <Segmented value={tab} onChange={setTab} options={[{ id: 'sell', label: 'Sell goods' }, { id: 'buy', label: 'Buy seeds' }]} />
      </Div>
      {tab === 'sell' ? (
        <Div className="flex flex-col gap-2">
          <P className="text-[11px] font-extrabold uppercase tracking-wider text-wood-500">Sell from</P>
          <SourcePicker value={source} onChange={setSource} />
          {source === 'both' && <P className="text-[11px] font-bold text-wood-500 -mt-1">Takes from your backpack first, then storage.</P>}
          {sellable.map((id) => <SellRow key={id} id={id} source={source} />)}
        </Div>
      ) : (
        <Div className="rounded-xl bg-white/55 p-3">
          <Div className="flex items-center gap-2 mb-3">
            <ResourceBadge id="wheatSeeds" size={18} />
            <Div className="flex-1">
              <P className="font-extrabold text-sm text-wood-800">Wheat seeds</P>
              <P className="text-xs font-bold text-wood-500">{seedBundle} seeds for {bundlePrice} gold</P>
            </Div>
            <Span className="text-xs font-extrabold text-wood-600 flex items-center gap-1"><Coins size={13} className="text-gold-500" />{s.gold}</Span>
          </Div>
          <Div className="grid grid-cols-2 gap-2">
            <ActionButton variant="moss" disabled={s.gold < bundlePrice} onClick={() => engine.buySeeds(1)}>
              Buy {seedBundle} &middot; {bundlePrice}g
            </ActionButton>
            <ActionButton variant="moss" disabled={s.gold < bundlePrice * 4} onClick={() => engine.buySeeds(4)}>
              Buy {seedBundle * 4} &middot; {bundlePrice * 4}g
            </ActionButton>
          </Div>
        </Div>
      )}
    </>
  );
}

import { useState } from 'react';
import { ArrowDownToLine, ChevronDown, Warehouse } from '@/ui/lucide';
import { RESOURCES, type ResourceId } from '@/game/config/resources';
import { backpackCapacity, storageCapacity, storageFree } from '@/game/core/economy';
import { usedCapacity } from '@/game/core/inventory';
import { discoveredResources } from '@/game/core/rules';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { ResourceBadge } from '@/game/ui/icons';
import { ActionButton, Meter, Panel } from '@/game/ui/Panel';
import { QuantityPicker } from '@/game/ui/QuantityPicker';
import { Btn, Div, P, Span } from '@/ui/web';

function DepositRow({ id }: { id: ResourceId }) {
  const { engine } = useGame();
  const s = engine.state;
  const [open, setOpen] = useState(false);
  const pack = s.backpack[id] ?? 0;
  const max = Math.min(pack, Math.floor(storageFree(s) / RESOURCES[id].weight));
  const [amount, setAmount] = useState(max);
  const n = Math.max(1, Math.min(amount, max));

  return (
    <Div className="border-t border-parchment-400/40">
      <Div className="grid grid-cols-[1fr_52px_60px_28px] items-center px-3 py-1.5">
        <Span className="flex items-center gap-2 font-bold text-sm min-w-0"><ResourceBadge id={id} size={14} /><Span className="truncate">{RESOURCES[id].name}</Span></Span>
        <Span className="text-right font-extrabold tabular-nums">{pack}</Span>
        <Span className="text-right font-extrabold tabular-nums text-wood-800">{s.storage[id] ?? 0}</Span>
        <Btn
          disabled={max < 1}
          onClick={() => { setAmount(max); setOpen(!open); }}
          aria-label={`Deposit ${RESOURCES[id].name}`}
          className="justify-self-end w-6 h-6 rounded-md bg-wood-600/10 text-wood-700 flex items-center justify-center disabled:opacity-30 active:scale-90 transition"
        >
          <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </Btn>
      </Div>
      {open && max > 0 && (
        <Div className="flex items-center justify-between gap-2 px-3 pb-2 animate-slideUp">
          <QuantityPicker max={max} value={n} onChange={setAmount} />
          <ActionButton className="px-3 py-1.5" variant="moss" onClick={() => { engine.deposit(id, n); setOpen(false); }}>
            Store {n}
          </ActionButton>
        </Div>
      )}
    </Div>
  );
}

/** The shared village storehouse as seen from any depot: capacities, per-item counts and deposits. */
export function DepotSection() {
  const { engine } = useGame();
  const s = engine.state;
  const packUsed = usedCapacity(s.backpack);
  const packCap = backpackCapacity(s);
  const storeUsed = usedCapacity(s.storage);
  const storeCap = storageCapacity(s);
  const items = discoveredResources(s);

  return (
    <Div className="mb-3">
      <Div className="grid grid-cols-2 gap-3 mb-3">
        <Div className="rounded-xl bg-white/50 p-2.5">
          <P className="text-[11px] font-extrabold uppercase tracking-wider text-wood-500">Backpack</P>
          <P className="font-display font-bold text-wood-800">{packUsed} / {packCap}</P>
          <Meter value={packUsed} max={packCap} tone={packUsed >= packCap ? 'ember' : 'moss'} />
        </Div>
        <Div className="rounded-xl bg-white/50 p-2.5">
          <P className="text-[11px] font-extrabold uppercase tracking-wider text-wood-500">Shared storage</P>
          <P className="font-display font-bold text-wood-800">{storeUsed} / {storeCap}</P>
          <Meter value={storeUsed} max={storeCap} tone={storeUsed >= storeCap ? 'ember' : 'gold'} />
          <P className="text-[11px] font-bold text-wood-500 mt-1">{Math.max(0, storeCap - storeUsed)} free</P>
        </Div>
      </Div>
      <Div className="rounded-xl overflow-hidden border border-parchment-400/60 bg-white/30">
        <Div className="grid grid-cols-[1fr_52px_60px_28px] px-3 py-1.5 bg-wood-600/10 text-[11px] font-extrabold uppercase tracking-wider text-wood-500">
          <Span>Item</Span><Span className="text-right">Pack</Span><Span className="text-right">Stored</Span><Span />
        </Div>
        {items.map((id) => <DepositRow key={id} id={id} />)}
      </Div>
      <ActionButton className="w-full mt-3" onClick={() => engine.depositAll()} disabled={packUsed === 0}>
        <ArrowDownToLine size={18} strokeWidth={2.6} /> {packUsed === 0 ? 'Backpack is empty' : 'Deposit All'}
      </ActionButton>
    </Div>
  );
}

export function StoragePanel({ onClose }: { onClose: () => void }) {
  useEngineVersion();
  return (
    <Panel title="Storage Depot" subtitle="Every depot opens the same shared storehouse" icon={Warehouse} onClose={onClose}>
      <DepotSection />
    </Panel>
  );
}

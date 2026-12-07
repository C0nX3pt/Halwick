import { useState } from 'react';
import { CheckCircle2, ChevronDown, HandCoins } from '@/ui/lucide';
import type { Cost } from '@/game/config/buildings';
import { available, type DeliveryPick } from '@/game/core/economy';
import { costEntries } from '@/game/core/inventory';
import type { GameState } from '@/game/core/types';
import { ResourceBadge, resourceName } from '@/game/ui/icons';
import { ActionButton, Meter } from '@/game/ui/Panel';
import { QuantityPicker } from '@/game/ui/QuantityPicker';
import { Btn, Div, P, Span } from '@/ui/web';

type Key = DeliveryPick['key'];

function Row({ s, k, need, given, onDeliver }: { s: GameState; k: Key; need: number; given: number; onDeliver: (p: DeliveryPick) => void }) {
  const [open, setOpen] = useState(false);
  const left = need - given;
  const have = available(s, k);
  const max = Math.min(left, have);
  const [amount, setAmount] = useState(max);
  const n = Math.max(1, Math.min(amount, max));

  return (
    <Div className="rounded-xl bg-white/55 p-2.5">
      <Div className="flex items-center gap-2 mb-1.5">
        <ResourceBadge id={k} size={14} />
        <Span className="font-extrabold text-sm flex-1">{resourceName(k)}</Span>
        {left === 0 && <CheckCircle2 size={15} className="text-moss-600" />}
        <Span className="font-extrabold text-sm tabular-nums text-wood-800">{given} / {need}</Span>
      </Div>
      <Meter value={given} max={need} tone={left === 0 ? 'moss' : 'gold'} />
      {left > 0 && (
        <Div className="flex items-center justify-between text-[11px] font-bold mt-1.5">
          <Span className={have > 0 ? 'text-moss-700' : 'text-wood-500'}>You have {have}</Span>
          <Span className="text-ember-500">{left} still needed</Span>
          {max > 0 && (
            <Btn
              onClick={() => { setAmount(max); setOpen(!open); }}
              className="ml-2 inline-flex items-center gap-0.5 rounded-full bg-wood-600/10 px-2 py-0.5 font-extrabold text-wood-700 active:scale-95 transition"
            >
              Choose <ChevronDown size={12} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
            </Btn>
          )}
        </Div>
      )}
      {open && max > 0 && (
        <Div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-parchment-400/50 animate-slideUp">
          <QuantityPicker max={max} value={n} onChange={setAmount} />
          <ActionButton className="px-3 py-1.5" variant="moss" onClick={() => { onDeliver({ key: k, amount: n }); setOpen(false); }}>
            Give {n}
          </ActionButton>
        </Div>
      )}
    </Div>
  );
}

/** Per-resource delivery progress with "deliver everything" and custom single-resource amounts. */
export function ContributionList({
  s, cost, contributed, onDeliver,
}: { s: GameState; cost: Cost; contributed: Cost; onDeliver?: (pick: DeliveryPick) => void }) {
  return (
    <Div className="flex flex-col gap-2">
      {costEntries(cost).map(([k, need]) => (
        <Row key={k} s={s} k={k} need={need} given={Math.min(need, contributed[k] ?? 0)} onDeliver={onDeliver ?? (() => undefined)} />
      ))}
    </Div>
  );
}

/** Progress list plus a "deliver all" button; the project completes the moment every line is covered. */
export function ProjectFunding({
  s, cost, contributed, onDeliver, label = 'Deliver all I can', variant = 'gold',
}: {
  s: GameState; cost: Cost; contributed: Cost; onDeliver: (pick?: DeliveryPick) => void; label?: string; variant?: 'gold' | 'moss';
}) {
  return (
    <>
      <ContributionList s={s} cost={cost} contributed={contributed} onDeliver={onDeliver} />
      <ActionButton className="w-full mt-3" variant={variant} disabled={!canDeliver(s, cost, contributed)} onClick={() => onDeliver()}>
        <HandCoins size={18} strokeWidth={2.6} /> {label}
      </ActionButton>
      <P className="text-[11px] font-bold text-wood-500 mt-2 text-center">Deliveries are saved. Bring the rest over as many trips as you need.</P>
    </>
  );
}

export function canDeliver(s: GameState, cost: Cost, contributed: Cost) {
  return costEntries(cost).some(([k, need]) => need - (contributed[k] ?? 0) > 0 && available(s, k) > 0);
}

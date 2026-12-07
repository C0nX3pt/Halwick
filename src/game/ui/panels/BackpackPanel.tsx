import { useState } from 'react';
import { AlertTriangle, Axe, Backpack, ChevronDown, Layers, Pickaxe, Warehouse, type LucideIcon } from '@/ui/lucide';
import { BALANCE } from '@/game/config/balance';
import { EQUIPMENT, equipmentStat, type EquipmentSlot } from '@/game/config/equipment';
import { CATEGORIES, RESOURCES, type ResourceCategory, type ResourceId } from '@/game/config/resources';
import { backpackCapacity, equipped, storageCapacity } from '@/game/core/economy';
import { usedCapacity } from '@/game/core/inventory';
import { discoveredResources } from '@/game/core/rules';
import type { GameState } from '@/game/core/types';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { ResourceBadge } from '@/game/ui/icons';
import { Meter, Panel } from '@/game/ui/Panel';
import { Btn, Div, P, Span } from '@/ui/web';

type View = 'backpack' | 'storage' | 'combined';

const VIEWS: { id: View; label: string; icon: LucideIcon }[] = [
  { id: 'backpack', label: 'Backpack', icon: Backpack },
  { id: 'storage', label: 'Storage', icon: Warehouse },
  { id: 'combined', label: 'Combined', icon: Layers },
];

const SLOT_ICON: Record<EquipmentSlot, LucideIcon> = { axe: Axe, pickaxe: Pickaxe, backpack: Backpack };

function amount(s: GameState, view: View, id: ResourceId) {
  const pack = s.backpack[id] ?? 0;
  const stored = s.storage[id] ?? 0;
  return view === 'backpack' ? pack : view === 'storage' ? stored : pack + stored;
}

function Category({ name, ids, s, view }: { name: string; ids: ResourceId[]; s: GameState; view: View }) {
  const [open, setOpen] = useState(true);
  const total = ids.reduce((a, id) => a + amount(s, view, id), 0);
  return (
    <Div className="rounded-xl border border-parchment-400/60 bg-white/35 overflow-hidden">
      <Btn onClick={() => setOpen(!open)} className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-white/30 transition">
        <Span className="flex-1 font-extrabold text-sm text-wood-800">{name}</Span>
        <Span className="text-xs font-extrabold tabular-nums text-wood-500">{total}</Span>
        <ChevronDown size={16} className={`text-wood-500 transition-transform ${open ? '' : '-rotate-90'}`} />
      </Btn>
      {open && (
        <Div className="grid grid-cols-3 gap-1.5 px-2 pb-2">
          {ids.map((id) => {
            const n = amount(s, view, id);
            return (
              <Div key={id} className={`rounded-lg bg-white/65 p-1.5 flex flex-col items-center ${n === 0 ? 'opacity-50' : ''}`}>
                <ResourceBadge id={id} size={16} />
                <Span className="font-extrabold text-wood-800 tabular-nums text-sm mt-0.5">{n}</Span>
                <Span className="text-[10px] font-bold text-wood-500 leading-tight text-center">{RESOURCES[id].name}</Span>
                {view === 'combined' && n > 0 && (
                  <Span className="text-[9px] font-bold text-wood-400 tabular-nums">{s.backpack[id] ?? 0} pack · {s.storage[id] ?? 0} stored</Span>
                )}
              </Div>
            );
          })}
        </Div>
      )}
    </Div>
  );
}

function Capacity({ s, view }: { s: GameState; view: View }) {
  const packUsed = usedCapacity(s.backpack);
  const packCap = backpackCapacity(s);
  const storeUsed = usedCapacity(s.storage);
  const storeCap = storageCapacity(s);
  const over = packUsed > packCap;
  const nearFull = packUsed >= packCap * BALANCE.backpackWarnRatio;
  return (
    <Div className="flex flex-col gap-2 mb-3">
      {view !== 'storage' && (
        <Div>
          <Div className="flex justify-between text-xs font-extrabold text-wood-600 mb-1">
            <Span>Backpack</Span><Span className="tabular-nums">{packUsed} / {packCap}</Span>
          </Div>
          <Meter value={packUsed} max={packCap} tone={packUsed >= packCap ? 'ember' : nearFull ? 'gold' : 'moss'} />
        </Div>
      )}
      {view !== 'backpack' && (
        <Div>
          <Div className="flex justify-between text-xs font-extrabold text-wood-600 mb-1">
            <Span>Shared storage</Span><Span className="tabular-nums">{storeUsed} / {storeCap}</Span>
          </Div>
          <Meter value={storeUsed} max={storeCap} tone={storeUsed >= storeCap ? 'ember' : 'gold'} />
        </Div>
      )}
      {view !== 'storage' && nearFull && (
        <P className="flex items-center gap-1.5 rounded-lg bg-ember-100 border border-ember-300 px-2.5 py-1.5 text-[11px] font-extrabold text-ember-700">
          <AlertTriangle size={13} className="shrink-0" />
          {over ? 'Over capacity. Nothing is lost, but gathering is paused until you deposit at a depot.' : packUsed >= packCap ? 'Backpack full. Visit a depot to deposit.' : 'Backpack nearly full.'}
        </P>
      )}
    </Div>
  );
}

function EquipmentList({ s }: { s: GameState }) {
  return (
    <>
      <P className="text-[11px] font-extrabold uppercase tracking-wider text-wood-500 mt-4 mb-1.5">Equipment</P>
      <Div className="flex flex-col gap-2">
        {(Object.keys(SLOT_ICON) as EquipmentSlot[]).map((slot) => {
          const inst = equipped(s, slot);
          const def = inst ? EQUIPMENT[inst.defId] : null;
          const Icon = SLOT_ICON[slot];
          const stat = slot === 'backpack' ? `Base capacity ${equipmentStat(inst, 'capacity')}` : `Power ${equipmentStat(inst, 'power')} · Speed ${equipmentStat(inst, 'speed')}x`;
          return (
            <Div key={slot} className="rounded-xl bg-white/55 p-2.5 flex items-center gap-3">
              <Span className="w-10 h-10 rounded-xl bg-wood-500 text-parchment-100 flex items-center justify-center"><Icon size={20} /></Span>
              <Div className="flex-1">
                <P className="font-extrabold text-sm text-wood-800 leading-tight">{def?.name ?? 'Empty'}</P>
                <P className="text-xs font-bold text-wood-500">{stat}</P>
              </Div>
              <Span className="text-[10px] font-extrabold uppercase rounded-full px-2 py-0.5 bg-parchment-300 text-wood-600">{inst?.rarity}</Span>
            </Div>
          );
        })}
      </Div>
    </>
  );
}

/** Read-only inventory viewer, usable anywhere; depositing and withdrawing happen only at depots. */
export function BackpackPanel({ onClose }: { onClose: () => void }) {
  const { engine } = useGame();
  useEngineVersion();
  const s = engine.state;
  const [view, setView] = useState<View>('backpack');
  const discovered = discoveredResources(s);
  const groups = CATEGORIES.map((c) => ({ ...c, ids: discovered.filter((id) => RESOURCES[id].category === (c.id as ResourceCategory)) }))
    .filter((g) => g.ids.some((id) => amount(s, view, id) > 0));

  return (
    <Panel title="Pack" subtitle="View only. Deposit at any storage depot." icon={Backpack} onClose={onClose}>
      <Div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-wood-600/10 mb-3">
        {VIEWS.map(({ id, label, icon: Icon }) => (
          <Btn
            key={id}
            onClick={() => setView(id)}
            className={`py-1.5 rounded-lg text-xs font-extrabold transition flex items-center justify-center gap-1 ${view === id ? 'bg-wood-600 text-parchment-50 shadow-chip' : 'text-wood-600'}`}
          >
            <Icon size={13} /> {label}
          </Btn>
        ))}
      </Div>
      <Capacity s={s} view={view} />
      <Div className="flex flex-col gap-2">
        {groups.length === 0 && (
          <P className="text-sm font-bold text-wood-500 text-center py-3">
            {view === 'storage' ? 'Storage is empty. Deposit at any depot.' : 'Empty. Walk up to trees and rocks to gather.'}
          </P>
        )}
        {groups.map((g) => <Category key={g.id} name={g.name} ids={g.ids} s={s} view={view} />)}
      </Div>
      {view === 'backpack' && <EquipmentList s={s} />}
    </Panel>
  );
}

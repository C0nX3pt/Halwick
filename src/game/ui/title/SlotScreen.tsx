import { useState } from 'react';
import { AlertTriangle, CalendarDays, Hourglass, Map as MapIcon, Plus, Trash2, X } from '@/ui/lucide';
import type { SlotId, SlotSummary } from '@/game/core/slots';
import { CharacterPreview } from '@/game/render/CharacterPreview';
import { Backdrop, RoyalButton, ScreenHeader, formatDate, formatPlaytime } from './theme';
import { Btn, Div, P, Span } from '@/ui/web';

type Mode = 'new' | 'load';

function Occupied({ s, mode, onPick, onDelete }: { s: Extract<SlotSummary, { status: 'occupied' }>; mode: Mode; onPick: () => void; onDelete: () => void }) {
  const loadable = mode === 'load';
  return (
    <Div className={`relative flex items-stretch overflow-hidden rounded-2xl border-2 transition ${loadable ? 'border-gold-500/80 bg-royal-800/90 hover:border-gold-300 hover:bg-royal-700/90' : 'border-royal-600 bg-royal-900/80'}`}>
      <Btn onClick={onPick} disabled={!loadable} className="flex min-w-0 flex-1 items-center gap-3 p-2.5 text-left disabled:cursor-default">
        <Div className={`h-[88px] w-[76px] shrink-0 overflow-hidden rounded-xl border border-gold-500/40 bg-[radial-gradient(circle_at_50%_35%,#3157ad,#0d1a3a)] ${loadable ? '' : 'opacity-70'}`}>
          <CharacterPreview appearance={s.appearance} framing="bust" />
        </Div>
        <Div className="min-w-0 flex-1">
          <Div className="flex items-center gap-2">
            <Span className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-gold-300/80">Slot {s.slot}</Span>
            {!loadable && <Span className="rounded-full bg-royal-700 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-parchment-300">Occupied</Span>}
          </Div>
          <P className="truncate font-display text-lg font-bold leading-tight text-gold-200">{s.name}</P>
          <P className="text-xs font-extrabold text-parchment-200">Level {s.level}</P>
          <Div className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] font-semibold text-parchment-300">
            <Span className="flex items-center gap-1"><MapIcon size={12} className="text-gold-400" /> {s.territoriesUnlocked}/{s.totalTerritories} territories</Span>
            <Span className="flex items-center gap-1"><Hourglass size={12} className="text-gold-400" /> {formatPlaytime(s.playtimeSeconds)}</Span>
            <Span className="col-span-2 flex items-center gap-1"><CalendarDays size={12} className="text-gold-400" /> Last played {formatDate(s.lastPlayed)}</Span>
          </Div>
        </Div>
      </Btn>
      <Btn
        onClick={onDelete}
        aria-label={`Delete ${s.name}'s adventure`}
        className="grid w-11 shrink-0 place-items-center border-l border-royal-600/70 text-parchment-300 transition hover:bg-ember-700/40 hover:text-ember-100"
      >
        <Trash2 size={17} />
      </Btn>
    </Div>
  );
}

function SlotCard({ s, mode, onPick, onDelete }: { s: SlotSummary; mode: Mode; onPick: () => void; onDelete: () => void }) {
  if (s.status === 'occupied') return <Occupied s={s} mode={mode} onPick={onPick} onDelete={onDelete} />;
  if (s.status === 'damaged') {
    return (
      <Div className="flex items-center gap-3 rounded-2xl border-2 border-ember-500/60 bg-royal-900/80 p-3">
        <AlertTriangle size={22} className="shrink-0 text-ember-300" />
        <Div className="min-w-0 flex-1">
          <P className="font-display text-sm font-bold text-parchment-100">Slot {s.slot}: unreadable save</P>
          <P className="text-[11px] font-semibold text-parchment-300">This adventure can't be opened. It is kept until you delete it.</P>
        </Div>
        <Btn onClick={onDelete} aria-label={`Delete slot ${s.slot}`} className="grid h-9 w-9 place-items-center rounded-full text-parchment-300 hover:bg-ember-700/40 hover:text-ember-100">
          <Trash2 size={17} />
        </Btn>
      </Div>
    );
  }
  const open = mode === 'new';
  return (
    <Btn
      onClick={onPick}
      disabled={!open}
      className={`flex h-[108px] w-full items-center gap-3 rounded-2xl border-2 border-dashed p-3 text-left transition ${open ? 'border-gold-400/80 bg-royal-800/50 hover:border-gold-300 hover:bg-royal-700/60 active:scale-[0.99]' : 'border-royal-600 bg-royal-900/40'}`}
    >
      <Span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 ${open ? 'border-gold-400 bg-royal-600 text-gold-200' : 'border-royal-600 text-royal-300'}`}>
        <Plus size={22} />
      </Span>
      <Span>
        <Span className="block font-display text-[10px] font-bold uppercase tracking-[0.18em] text-gold-300/80">Slot {s.slot}</Span>
        <Span className={`block font-display text-base font-bold ${open ? 'text-gold-200' : 'text-parchment-300/70'}`}>Empty Slot</Span>
        <Span className="block text-[11px] font-semibold text-parchment-300">{open ? 'Begin a new adventure here' : 'No adventure saved'}</Span>
      </Span>
    </Btn>
  );
}

function ConfirmDelete({ s, onCancel, onConfirm }: { s: SlotSummary; onCancel: () => void; onConfirm: () => void }) {
  const who = s.status === 'occupied' ? `${s.name}'s adventure` : `the save in slot ${s.slot}`;
  return (
    <Div className="absolute inset-0 z-30 flex items-end justify-center bg-royal-950/75 p-4 backdrop-blur-[2px] sm:items-center" role="dialog" aria-modal="true" aria-labelledby="delete-title">
      <Div className="relative w-full max-w-[380px] animate-slideUp rounded-2xl border-2 border-gold-500 bg-gradient-to-b from-royal-800 to-royal-900 p-5 shadow-panel">
        <Btn onClick={onCancel} aria-label="Close" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-parchment-300 hover:bg-royal-700">
          <X size={16} />
        </Btn>
        <Div className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-ember-700/50 text-ember-100">
          <AlertTriangle size={24} />
        </Div>
        <P id="delete-title" className="font-display text-lg font-bold text-gold-200">Delete adventure?</P>
        <P className="mt-1.5 text-sm font-semibold leading-relaxed text-parchment-200">
          This permanently erases {who}: territories, buildings, resources, discoveries and all progress in slot {s.slot}.
        </P>
        <P className="mt-2 text-xs font-extrabold text-ember-300">This cannot be undone. Your other adventures and settings are not affected.</P>
        <Div className="mt-5 grid grid-cols-2 gap-2.5">
          <RoyalButton variant="secondary" onClick={onCancel} className="px-3 text-xs">Keep it</RoyalButton>
          <RoyalButton variant="danger" onClick={onConfirm} className="px-3 text-xs"><Trash2 size={15} /> Delete</RoyalButton>
        </Div>
      </Div>
    </Div>
  );
}

export function SlotScreen({
  mode, slots, notice, onPick, onDelete, onBack, onSwitchToNew,
}: {
  mode: Mode;
  notice?: string;
  slots: SlotSummary[];
  onPick: (slot: SlotId) => void;
  onDelete: (slot: SlotId) => void;
  onBack: () => void;
  onSwitchToNew: () => void;
}) {
  const [pending, setPending] = useState<SlotSummary | null>(null);
  const full = slots.every((s) => s.status !== 'empty');
  const none = slots.every((s) => s.status !== 'occupied');

  return (
    <Backdrop>
      <ScreenHeader
        title={mode === 'new' ? 'Start Adventure' : 'Load Adventure'}
        subtitle={mode === 'new' ? 'Choose an empty slot for your new hero' : 'Choose an adventure to continue'}
        onBack={onBack}
      />
      <Div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-6 pt-1">
        {notice && (
          <Div className="flex gap-2.5 rounded-xl border border-ember-300/60 bg-ember-700/30 p-3 text-xs font-semibold leading-relaxed text-ember-100" role="alert">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            {notice}
          </Div>
        )}
        {mode === 'new' && full && (
          <Div className="flex gap-2.5 rounded-xl border border-gold-500/60 bg-gold-500/10 p-3 text-xs font-semibold leading-relaxed text-gold-200">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            All three adventure slots are in use. Delete an existing adventure before creating another. Adventures are never overwritten.
          </Div>
        )}
        {slots.map((s) => (
          <SlotCard key={s.slot} s={s} mode={mode} onPick={() => onPick(s.slot)} onDelete={() => setPending(s)} />
        ))}
        {mode === 'load' && none && (
          <Div className="mt-2 flex flex-col items-center gap-3 text-center">
            <P className="text-sm font-semibold text-parchment-300">You have no saved adventures yet.</P>
            <RoyalButton onClick={onSwitchToNew} className="text-sm">Start Adventure</RoyalButton>
          </Div>
        )}
      </Div>
      {pending && (
        <ConfirmDelete
          s={pending}
          onCancel={() => setPending(null)}
          onConfirm={() => {
            onDelete(pending.slot);
            setPending(null);
          }}
        />
      )}
    </Backdrop>
  );
}

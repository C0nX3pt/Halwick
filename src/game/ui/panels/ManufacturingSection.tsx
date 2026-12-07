import { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowRight, Backpack, Pause, Play, Undo2 } from '@/ui/lucide';
import { RECIPES, inputCapacity, itemSeconds, outputCapacity, speedMultiplier, type RecipeId } from '@/game/config/manufacturing';
import { RESOURCES, type ResourceId } from '@/game/config/resources';
import { backpackFree, storageFree } from '@/game/core/economy';
import {
  availableRecipes, canChangeRecipe, inputRoom, inputUsed, manufactoryLevel, outputUsed, productionState, type ProductionState,
} from '@/game/core/manufacturing';
import type { SellSource } from '@/game/core/types';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { ResourceBadge } from '@/game/ui/icons';
import { ActionButton, Meter } from '@/game/ui/Panel';
import { QuantityPicker } from '@/game/ui/QuantityPicker';
import { SourcePicker } from './MerchantPanel';
import { Btn, Div, P, Span } from '@/ui/web';

const STATUS: Record<ProductionState, { label: string; tone: string }> = {
  working: { label: 'Working', tone: 'bg-moss-100 text-moss-700 border-moss-300' },
  stopping: { label: 'Stopping after this item', tone: 'bg-gold-200 text-wood-700 border-gold-300' },
  stopped: { label: 'Stopped', tone: 'bg-wood-600/10 text-wood-700 border-wood-300' },
  noInput: { label: 'Waiting for materials', tone: 'bg-ember-100 text-ember-700 border-ember-300' },
  full: { label: 'Output full: collect goods', tone: 'bg-ember-100 text-ember-700 border-ember-300' },
  idle: { label: 'Not standing', tone: 'bg-wood-600/10 text-wood-700 border-wood-300' },
};

const label = 'text-[11px] font-extrabold uppercase tracking-wider text-wood-500 mb-1.5';

/** Smooth progress between engine updates, which only fire when an item completes. */
function useTicker(ms: number) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
}

/** Production controls for a sawmill (or any manufactory), shown while the player stands at it. */
export function ManufacturingSection({ id }: { id: string }) {
  const { engine } = useGame();
  useEngineVersion();
  useTicker(250);
  const s = engine.state;
  const m = s.manufacturing[id];
  const [source, setSource] = useState<SellSource>('both');
  const [addAmount, setAddAmount] = useState(20);
  const [takeAmount, setTakeAmount] = useState(10);
  if (!m) return null;
  const level = manufactoryLevel(s, id);
  const recipe = RECIPES[m.recipe];
  const status = productionState(m, level);
  const inCap = inputCapacity(m.kind, level);
  const outCap = outputCapacity(m.kind, level);
  const product = recipe.output;
  const made = m.output[product] ?? 0;
  const packRoom = Math.floor(backpackFree(s) / RESOURCES[product].weight);
  const canTake = Math.min(made, packRoom);
  const recipes = availableRecipes(s, m, level);
  const inputs = Object.entries(recipe.inputs) as [ResourceId, number][];
  const unused = inputUsed(m);

  return (
    <Div className="flex flex-col gap-3 mb-3">
      <Div className="rounded-xl bg-white/55 p-3">
        <Div className="flex items-center justify-between mb-2">
          <P className={label + ' mb-0'}>Recipe: {recipe.name}</P>
          <Span className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full border ${STATUS[status].tone}`}>{STATUS[status].label}</Span>
        </Div>
        <Div className="flex items-center gap-2 text-sm font-extrabold text-wood-800">
          {inputs.map(([k, n]) => (
            <Span key={k} className="inline-flex items-center gap-1"><ResourceBadge id={k} size={14} /> {n} {RESOURCES[k].name}</Span>
          ))}
          <ArrowRight size={15} className="text-wood-500" />
          <Span className="inline-flex items-center gap-1"><ResourceBadge id={product} size={14} /> {recipe.outputQty} {RESOURCES[product].name}</Span>
        </Div>
        <Div className="mt-2">
          <Meter value={status === 'working' || status === 'stopping' ? m.progress : 0} max={1} tone="gold" />
        </Div>
        <P className="text-[11px] font-bold text-wood-500 mt-1">
          {itemSeconds(m.recipe, level).toFixed(1)}s per item · speed x{speedMultiplier(level, 1, m.kind).toFixed(2)} · keeps working while you are away
        </P>
        {recipes.length > 1 && (
          <RecipePicker current={m.recipe} options={recipes} locked={!canChangeRecipe(m)} onPick={(r) => engine.manufactureRecipe(id, r)} />
        )}
      </Div>

      <Div className="grid grid-cols-2 gap-2">
        <Store title="Materials" used={inputUsed(m)} cap={inCap} items={inputs.map(([k]) => [k, m.input[k] ?? 0])} />
        <Store title="Finished" used={outputUsed(m)} cap={outCap} items={[[product, made]]} />
      </Div>

      <Div className="flex gap-2">
        {status === 'stopped' || status === 'stopping' ? (
          <ActionButton className="flex-1" variant="moss" onClick={() => engine.manufactureStart(id)}>
            <Play size={16} strokeWidth={2.6} /> {status === 'stopping' ? 'Keep Working' : 'Start Production'}
          </ActionButton>
        ) : (
          <ActionButton className="flex-1" variant="wood" onClick={() => engine.manufactureStop(id)}>
            <Pause size={16} strokeWidth={2.6} /> Stop After Current
          </ActionButton>
        )}
      </Div>
      {status === 'stopped' && <P className="text-[11px] font-bold text-wood-500 -mt-2 text-center">Stopped by you. It will not restart until you start it again.</P>}

      {inputs.map(([k]) => {
        const stock = source === 'backpack' ? s.backpack[k] ?? 0 : source === 'storage' ? s.storage[k] ?? 0 : (s.backpack[k] ?? 0) + (s.storage[k] ?? 0);
        const max = Math.min(stock, inputRoom(m, level, k));
        const n = Math.max(1, Math.min(addAmount, max));
        return (
          <Div key={k} className="rounded-xl bg-white/55 p-3">
            <P className={label}>Add {RESOURCES[k].name}</P>
            <SourcePicker value={source} onChange={setSource} />
            <P className="text-[11px] font-bold text-wood-500 mt-1.5">
              {s.backpack[k] ?? 0} in pack · {s.storage[k] ?? 0} stored · room for {inputRoom(m, level, k)}
            </P>
            {max > 0 ? (
              <Div className="flex items-center justify-between gap-2 mt-2">
                <QuantityPicker max={max} value={n} onChange={setAddAmount} />
                <ActionButton className="px-3 py-1.5" onClick={() => engine.manufactureDeposit(id, k, n, source)}>
                  <ArrowDownToLine size={15} strokeWidth={2.6} /> Add {n}
                </ActionButton>
              </Div>
            ) : (
              <P className="text-xs font-bold text-wood-600 mt-2">{inputRoom(m, level, k) === 0 ? 'The material store is full.' : `No ${RESOURCES[k].name.toLowerCase()} here to add.`}</P>
            )}
          </Div>
        );
      })}

      <Div className="rounded-xl bg-white/55 p-3">
        <P className={label}>Collect {RESOURCES[product].name}</P>
        <P className="text-[11px] font-bold text-wood-500">Goods go into your backpack only. Room for {packRoom}.</P>
        {canTake > 0 ? (
          <>
            <Div className="flex items-center justify-between gap-2 mt-2">
              <QuantityPicker max={canTake} value={Math.max(1, Math.min(takeAmount, canTake))} onChange={setTakeAmount} />
              <ActionButton className="px-3 py-1.5" variant="moss" onClick={() => engine.manufactureCollect(id, product, Math.min(takeAmount, canTake))}>
                Take {Math.max(1, Math.min(takeAmount, canTake))}
              </ActionButton>
            </Div>
            <ActionButton className="w-full mt-2" variant="moss" onClick={() => engine.manufactureCollect(id, product, made)}>
              <Backpack size={16} strokeWidth={2.6} /> Collect All ({canTake})
            </ActionButton>
          </>
        ) : (
          <P className="text-xs font-bold text-wood-600 mt-2">{made === 0 ? 'Nothing finished yet.' : 'Your backpack is full.'}</P>
        )}
      </Div>

      {unused > 0 && (
        <Btn
          onClick={() => engine.manufactureReturn(id)}
          disabled={storageFree(s) <= 0}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-wood-300 bg-white/40 py-2 text-sm font-extrabold text-wood-700 active:scale-[0.98] transition disabled:opacity-40"
        >
          <Undo2 size={15} strokeWidth={2.6} /> Return Unused Materials to Storage
        </Btn>
      )}
    </Div>
  );
}

function Store({ title, used, cap, items }: { title: string; used: number; cap: number; items: [ResourceId, number][] }) {
  return (
    <Div className="rounded-xl bg-white/55 p-2.5">
      <P className={label}>{title}</P>
      {items.map(([k, n]) => (
        <P key={k} className="flex items-center gap-1.5 text-sm font-extrabold text-wood-800">
          <ResourceBadge id={k} size={14} /> <Span className="flex-1">{RESOURCES[k].name}</Span> <Span className="tabular-nums">{n}</Span>
        </P>
      ))}
      <Div className="mt-1.5"><Meter value={used} max={cap} tone={used >= cap ? 'ember' : 'river'} /></Div>
      <P className="text-[11px] font-bold text-wood-500 mt-1 tabular-nums">{used} / {cap}</P>
    </Div>
  );
}

function RecipePicker({ current, options, locked, onPick }: { current: RecipeId; options: RecipeId[]; locked: boolean; onPick: (r: RecipeId) => void }) {
  return (
    <Div className="mt-2 pt-2 border-t border-parchment-400/50">
      <Div className="flex flex-wrap gap-1.5">
        {options.map((r) => (
          <Btn
            key={r}
            disabled={locked && r !== current}
            onClick={() => onPick(r)}
            className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition disabled:opacity-40 ${r === current ? 'bg-wood-600 text-parchment-50' : 'bg-wood-600/10 text-wood-700'}`}
          >
            {RECIPES[r].name}
          </Btn>
        ))}
      </Div>
      {locked && <P className="text-[11px] font-bold text-wood-500 mt-1">Stop production and empty the building to switch recipes.</P>}
    </Div>
  );
}

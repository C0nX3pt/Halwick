import { useState } from 'react';
import { Axe, CheckCircle2, Lock, Pickaxe } from '@/ui/lucide';
import { EQUIPMENT } from '@/game/config/equipment';
import { IRON_SMITHING_LEVEL, SMITH_RECIPES } from '@/game/config/smithing';
import { craftFunds, ownsEquipment, smithLevel } from '@/game/core/smithing';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { ProjectFunding } from './Contribution';
import { Btn, Div, P, Span } from '@/ui/web';

const label = 'text-[11px] font-extrabold uppercase tracking-wider text-wood-500 mb-1.5';

/** Copper tool recipes at a Blacksmith the player is standing at; materials given here count at every Blacksmith. */
export function ForgeSection({ id }: { id: string }) {
  const { engine } = useGame();
  useEngineVersion();
  const s = engine.state;
  const level = smithLevel(s, id);
  const [pick, setPick] = useState(SMITH_RECIPES[0].equipment);
  if (level <= 0) return null;
  const recipe = SMITH_RECIPES.find((r) => r.equipment === pick)!;
  const def = EQUIPMENT[recipe.equipment];
  const equipped = EQUIPMENT[s.equipment.find((e) => e.uid === s.loadout[def.slot])?.defId ?? ''];
  const owned = ownsEquipment(s, recipe.equipment);
  const locked = level < recipe.minLevel;

  return (
    <Div className="rounded-xl bg-white/55 p-3 mb-3">
      <P className={label}>Forge</P>
      <Div className="grid grid-cols-2 gap-1.5 mb-2.5">
        {SMITH_RECIPES.map((r) => {
          const d = EQUIPMENT[r.equipment];
          const Icon = d.slot === 'axe' ? Axe : Pickaxe;
          const done = ownsEquipment(s, r.equipment);
          return (
            <Btn
              key={r.equipment}
              onClick={() => setPick(r.equipment)}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-extrabold transition active:scale-[0.97] ${
                r.equipment === pick ? 'bg-wood-600 text-parchment-50 shadow-chip' : 'bg-wood-600/10 text-wood-700 hover:bg-wood-600/15'
              }`}
            >
              <Icon size={15} strokeWidth={2.4} />
              <Span className="flex-1 text-left">{d.name}</Span>
              {done && <CheckCircle2 size={14} className={r.equipment === pick ? 'text-gold-300' : 'text-moss-600'} />}
            </Btn>
          );
        })}
      </Div>

      <P className="text-xs font-bold text-wood-700 mb-2">
        Power {def.base.power}
        {equipped && !owned && <Span className="text-wood-500"> &middot; your {equipped.name} has {equipped.base.power}</Span>}
        <Span className="text-wood-500"> &middot; never wears out</Span>
      </P>

      {owned ? (
        <P className="flex items-center justify-center gap-1.5 rounded-lg bg-moss-100 border border-moss-300 py-2 text-sm font-extrabold text-moss-700">
          <CheckCircle2 size={16} /> Forged and yours to keep
        </P>
      ) : locked ? (
        <P className="flex items-center justify-center gap-1.5 rounded-lg bg-wood-600/10 py-2 text-sm font-extrabold text-wood-600">
          <Lock size={15} /> Needs a level {recipe.minLevel} Blacksmith
        </P>
      ) : (
        <>
          <ProjectFunding
            s={s}
            cost={recipe.cost}
            contributed={craftFunds(s, recipe.equipment)}
            label="Give all I can"
            onDeliver={(p) => engine.craftEquipment(id, recipe.equipment, p)}
          />
          <P className="text-[11px] font-bold text-wood-500 mt-1.5 text-center">
            Forged the moment everything is in. Materials given count at every Blacksmith.
          </P>
        </>
      )}
      <P className="text-[11px] font-bold text-wood-400 mt-2 text-center">Iron tools will be forged here from level {IRON_SMITHING_LEVEL}. Coming soon.</P>
    </Div>
  );
}

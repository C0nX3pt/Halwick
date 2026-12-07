import { Award, Axe, Fish, Hammer, Leaf, Lock, Pickaxe, Sprout, Target, User, Wrench, type LucideIcon } from '@/ui/lucide';
import { xpToNext } from '@/game/config/balance';
import { SKILLS, SKILL_IDS, type SkillId } from '@/game/config/skills';
import { levelProgress } from '@/game/core/progression';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { Meter, Panel } from '@/game/ui/Panel';
import { Div, P, Span } from '@/ui/web';

const ICON: Record<SkillId, LucideIcon> = {
  character: User, woodcutting: Axe, mining: Pickaxe, farming: Sprout,
  fishing: Fish, hunting: Target, foraging: Leaf, crafting: Wrench, construction: Hammer,
};

function bonusText(id: SkillId, level: number) {
  const def = SKILLS[id];
  if (def.speedBonusPerLevel) return `+${Math.round(def.speedBonusPerLevel * (level - 1) * 100)}% gathering speed`;
  if (def.yieldBonusPerLevel) return `+${Math.round(def.yieldBonusPerLevel * (level - 1) * 100)}% harvest yield`;
  return 'Unlocks future content';
}

export function SkillsPanel({ onClose }: { onClose: () => void }) {
  const { engine } = useGame();
  useEngineVersion();
  const s = engine.state;
  const active = SKILL_IDS.filter((id) => SKILLS[id].enabled);
  const future = SKILL_IDS.filter((id) => !SKILLS[id].enabled);

  return (
    <Panel title="Skills" subtitle="Character and professions" icon={Award} onClose={onClose}>
      <Div className="flex flex-col gap-2">
        {active.map((id) => {
          const p = s.skills[id];
          const Icon = ICON[id];
          return (
            <Div key={id} className={`rounded-xl p-2.5 ${id === 'character' ? 'bg-gold-200/70 border border-gold-400' : 'bg-white/55'}`}>
              <Div className="flex items-center gap-2.5 mb-1.5">
                <Span className="w-9 h-9 rounded-lg bg-wood-600 text-gold-300 flex items-center justify-center"><Icon size={18} /></Span>
                <Div className="flex-1 min-w-0">
                  <P className="font-extrabold text-sm text-wood-800 leading-tight">{SKILLS[id].name}</P>
                  <P className="text-[11px] font-bold text-wood-500">{bonusText(id, p.level)}</P>
                </Div>
                <Span className="font-display font-bold text-xl text-wood-800">{p.level}</Span>
              </Div>
              <Meter value={levelProgress(p)} max={1} tone={id === 'character' ? 'river' : 'moss'} />
              <P className="text-[10px] font-bold text-wood-500 mt-0.5 text-right tabular-nums">{Math.floor(p.xp)} / {xpToNext(p.level)} XP</P>
            </Div>
          );
        })}
      </Div>
      <P className="text-[11px] font-extrabold uppercase tracking-wider text-wood-500 mt-4 mb-1.5">Coming to Halwick</P>
      <Div className="grid grid-cols-5 gap-1.5">
        {future.map((id) => {
          const Icon = ICON[id];
          return (
            <Div key={id} className="rounded-xl bg-wood-600/10 py-2 flex flex-col items-center text-wood-400">
              <Span className="relative"><Icon size={18} /><Lock size={10} className="absolute -right-2 -bottom-1" /></Span>
              <Span className="text-[9px] font-extrabold mt-1">{SKILLS[id].name}</Span>
            </Div>
          );
        })}
      </Div>
    </Panel>
  );
}

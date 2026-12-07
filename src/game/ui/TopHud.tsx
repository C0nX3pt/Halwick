import { Backpack, Coins } from '@/ui/lucide';
import { BALANCE, xpToNext } from '@/game/config/balance';
import { backpackCapacity } from '@/game/core/economy';
import { usedCapacity } from '@/game/core/inventory';
import { levelProgress } from '@/game/core/progression';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { View } from 'react-native';
import { PulseRing } from '@/ui/Pulse';
import { Btn, Div, Span } from '@/ui/web';

export function TopHud({ onOpenSkills, onOpenBackpack }: { onOpenSkills: () => void; onOpenBackpack: () => void }) {
  const { engine } = useGame();
  useEngineVersion();
  const s = engine.state;
  const ch = s.skills.character;
  const used = usedCapacity(s.backpack);
  const cap = backpackCapacity(s);
  const full = used >= cap;
  const near = !full && used / cap >= BALANCE.backpackWarnRatio;
  const pct = Math.min(100, (used / cap) * 100);

  return (
    <Div className="absolute inset-x-0 top-0 z-20 safe-top safe-x pointer-events-none">
      <Div className="flex items-start gap-2">
        <Btn onClick={onOpenSkills} className="pointer-events-auto flex items-center gap-2 chip rounded-2xl pl-1 pr-3 py-1 shadow-chip min-w-0 flex-1 max-w-[56%] active:scale-95 transition">
          <Span className="relative w-10 h-10 shrink-0 rounded-full bg-gradient-to-b from-gold-300 to-gold-500 border-2 border-wood-700 flex items-center justify-center font-display font-bold text-wood-800 text-lg">
            {ch.level}
          </Span>
          <Span className="flex-1 min-w-0 text-left">
            <Span className="block font-display font-bold text-parchment-100 text-[13px] leading-tight truncate">{s.character.name}</Span>
            <Span className="block h-2 mt-1 rounded-full bg-black/40 overflow-hidden">
              <Span className="block h-full bg-gradient-to-r from-river-300 to-river-500 transition-[width] duration-300" style={{ width: `${levelProgress(ch) * 100}%` }} />
            </Span>
            <Span className="block text-[10px] font-semibold text-parchment-300 leading-tight mt-0.5">
              {Math.floor(ch.xp)} / {xpToNext(ch.level)} XP
            </Span>
          </Span>
        </Btn>
        <Div className="flex flex-col gap-1.5 items-end ml-auto">
          <Div className="chip rounded-full pl-1 pr-3 py-1 flex items-center gap-1.5 shadow-chip">
            <Span className="w-6 h-6 rounded-full bg-gradient-to-b from-gold-300 to-gold-500 flex items-center justify-center text-wood-800">
              <Coins size={14} strokeWidth={2.6} />
            </Span>
            <Span key={s.gold} className="font-extrabold text-gold-200 text-sm tabular-nums animate-pop">{s.gold}</Span>
          </Div>
          <View>
          {full && <PulseRing radius={999} />}
          <Btn onClick={onOpenBackpack} className="pointer-events-auto chip rounded-full pl-1 pr-3 py-1 flex items-center gap-1.5 shadow-chip active:scale-95 transition">
            <Span className={`w-6 h-6 rounded-full flex items-center justify-center ${full ? 'bg-ember-500 text-parchment-50' : near ? 'bg-gold-500 text-wood-800' : 'bg-moss-500 text-parchment-50'}`}>
              <Backpack size={14} strokeWidth={2.6} />
            </Span>
            <Span className="flex flex-col items-start">
              <Span className={`font-extrabold text-sm tabular-nums leading-none ${full ? 'text-ember-300' : near ? 'text-gold-300' : 'text-parchment-100'}`}>
                {used}/{cap}
              </Span>
              <Span className="block w-14 h-1 mt-1 rounded-full bg-black/40 overflow-hidden">
                <Span className={`block h-full ${full ? 'bg-ember-300' : near ? 'bg-gold-300' : 'bg-moss-300'}`} style={{ width: `${pct}%` }} />
              </Span>
            </Span>
          </Btn>
          </View>
        </Div>
      </Div>
    </Div>
  );
}

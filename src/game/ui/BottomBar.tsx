import { Award, BookOpen, Footprints, Crown, Backpack, Construction, Hammer, Landmark, Map, MessageCircle, Milestone, Mountain, Route, Settings, Signpost, Sprout, Store, TreePine, Warehouse, Wheat, type LucideIcon } from '@/ui/lucide';
import { journalUnread } from '@/game/core/journal';
import { AREA } from '@/game/config/areas';
import { RUIN } from '@/game/config/ruins';
import { GATE_LABEL, TERRITORY, type TerritoryId } from '@/game/config/territories';
import { useEngineVersion, useGame } from '@/game/GameContext';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { PulseRing } from '@/ui/Pulse';
import type { GameState, Interaction, InteractionKind } from '@/game/core/types';
import { Btn, Div, Span } from '@/ui/web';

export type PanelId = InteractionKind | 'backpack' | 'skills' | 'journal' | 'settings' | 'map' | 'kingdom';

function contextInfo(it: Interaction, s: GameState): { label: string; icon: LucideIcon } {
  switch (it.kind) {
    case 'depot': return { label: 'Storage', icon: Warehouse };
    case 'merchant': return { label: 'Market', icon: Store };
    case 'farm': return s.farms[it.id]?.stage === 'ready' ? { label: 'Harvest', icon: Wheat } : { label: 'Farm', icon: Sprout };
    case 'site': return { label: 'Build', icon: Hammer };
    case 'gate': return { label: GATE_LABEL[TERRITORY[it.id as TerritoryId].gate?.style ?? 'barricade'].action, icon: Construction };
    case 'ruin': {
      const def = RUIN[it.id];
      const restored = (s.ruins[it.id]?.level ?? 0) > 0;
      if (restored && def?.function === 'depot') return { label: 'Depot', icon: Warehouse };
      return restored ? { label: 'Manage', icon: Hammer } : { label: 'Restore', icon: Landmark };
    }
    case 'travelPost': return { label: s.travelPosts[it.id as TerritoryId] ? 'Travel' : 'Repair', icon: Milestone };
    case 'area': return { label: 'Upgrade', icon: AREA[it.id]?.ground === 'quarry' ? Mountain : TreePine };
    case 'future': return { label: 'Road', icon: Signpost };
    case 'connection': return { label: 'Clear', icon: Route };
    case 'path': return { label: 'Pave', icon: Footprints };
    case 'npc': return { label: 'Talk', icon: MessageCircle };
  }
}

function NavButton({ icon: Icon, label, active, badge, onClick }: { icon: LucideIcon; label: string; active: boolean; badge?: boolean; onClick: () => void }) {
  return (
    <Btn
      onClick={onClick}
      className={`relative flex flex-col items-center justify-center gap-0.5 w-[50px] min-[400px]:w-[58px] h-14 rounded-2xl transition active:scale-90 ${
        active ? 'bg-gold-400 text-wood-800' : 'text-parchment-200 hover:bg-white/10'
      }`}
    >
      {badge && (
        <Span className="absolute -top-1 z-10 rounded-full bg-gold-400 text-wood-800 text-[8px] font-extrabold uppercase px-1.5 py-px border border-gold-600 shadow-chip animate-toastIn">
          New
        </Span>
      )}
      <Icon size={21} strokeWidth={2.3} />
      <Span className="text-[10px] font-extrabold tracking-tight">{label}</Span>
    </Btn>
  );
}

export function BottomBar({ open, onToggle }: { open: PanelId | null; onToggle: (p: PanelId) => void }) {
  const { engine } = useGame();
  useEngineVersion();
  const it = engine.dialogue ? null : engine.interaction;
  const ctx = it ? contextInfo(it, engine.state) : null;
  const journalNew = journalUnread(engine.state) > 0;

  return (
    <Div className="absolute inset-x-0 bottom-0 z-40 safe-bottom safe-x pointer-events-none">
      {engine.hint && !engine.dialogue && (
        <Div className="mx-auto mb-2 w-fit max-w-full chip rounded-full px-4 py-1.5 text-xs font-extrabold text-ember-100 shadow-chip animate-toastIn">
          {engine.hint}
        </Div>
      )}
      <Div className="flex items-end gap-2">
        <Div className="pointer-events-auto chip rounded-[22px] p-1 flex gap-0.5 shadow-chip">
          <NavButton icon={Backpack} label="Pack" active={open === 'backpack'} onClick={() => onToggle('backpack')} />
          <NavButton icon={Map} label="Map" active={open === 'map'} onClick={() => onToggle('map')} />
          <NavButton icon={Crown} label="Kingdom" active={open === 'kingdom'} onClick={() => onToggle('kingdom')} />
          <NavButton icon={Award} label="Skills" active={open === 'skills'} onClick={() => onToggle('skills')} />
          <NavButton icon={BookOpen} label="Journal" active={open === 'journal'} badge={journalNew} onClick={() => onToggle('journal')} />
          <NavButton icon={Settings} label="Options" active={open === 'settings'} onClick={() => onToggle('settings')} />
        </Div>
        <Div className="ml-auto">
          {ctx && it && (
            <Animated.View key={`${it.kind}:${it.id}`} entering={FadeInDown.duration(250)}>
              {open !== it.kind && <PulseRing radius={22} />}
              <Btn
                onClick={() => onToggle(it.kind)}
                className="pointer-events-auto btn-gold rounded-[22px] h-[64px] min-w-[84px] px-3 flex flex-col items-center justify-center active:translate-y-[2px]"
              >
                <ctx.icon size={24} strokeWidth={2.4} />
                <Span className="text-xs font-extrabold leading-tight">{ctx.label}</Span>
              </Btn>
            </Animated.View>
          )}
        </Div>
      </Div>
    </Div>
  );
}

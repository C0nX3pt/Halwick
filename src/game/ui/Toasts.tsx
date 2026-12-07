import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Sparkles } from '@/ui/lucide';
import type { GameEvent } from '@/game/core/types';
import { useGame } from '@/game/GameContext';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Div, Span } from '@/ui/web';

type Toast = Extract<GameEvent, { type: 'toast' }> & { key: number };

const STYLE = {
  info: { icon: Info, cls: 'text-parchment-100', iconCls: 'text-river-300' },
  success: { icon: CheckCircle2, cls: 'text-moss-100', iconCls: 'text-moss-300' },
  warning: { icon: AlertCircle, cls: 'text-ember-100', iconCls: 'text-ember-300' },
  level: { icon: Sparkles, cls: 'text-gold-200', iconCls: 'text-gold-300' },
};

export function Toasts() {
  const { engine } = useGame();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const counter = useRef(0);

  useEffect(() => {
    return engine.onEvent((e) => {
      if (e.type !== 'toast') return;
      const key = ++counter.current;
      setToasts((list) => [...list.filter((t) => t.text !== e.text).slice(-2), { ...e, key }]);
      setTimeout(() => setToasts((list) => list.filter((t) => t.key !== key)), e.tone === 'level' ? 3200 : 2400);
    });
  }, [engine]);

  const insets = useSafeAreaInsets();
  return (
    <Div style={{ top: 84 + insets.top }} className="absolute inset-x-0 z-50 flex flex-col items-center gap-1.5 pointer-events-none safe-x">
      {toasts.map((t) => {
        const s = STYLE[t.tone];
        const Icon = s.icon;
        return (
          <Animated.View key={t.key} entering={FadeInDown.duration(250)} exiting={FadeOut.duration(150)} pointerEvents="none">
          <Div
            className="chip rounded-full pl-2.5 pr-4 py-1.5 flex items-center gap-2 shadow-chip"
            style={t.tone === 'level' ? { borderColor: '#efd07a' } : undefined}
          >
            <Icon size={16} strokeWidth={2.6} className={s.iconCls} />
            <Span className={`text-[13px] font-extrabold ${s.cls}`}>{t.text}</Span>
          </Div>
          </Animated.View>
        );
      })}
    </Div>
  );
}

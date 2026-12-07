import type { ReactNode } from 'react';
import { X, type LucideIcon } from '@/ui/lucide';
import { useWindowDimensions } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Div, P, Span } from '@/ui/web';

interface Props {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

/** Dismissible bottom sheet that keeps the world visible above it. */
export function Panel({ title, subtitle, icon: Icon, onClose, children, footer }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <Div className="absolute inset-x-0 bottom-0 z-30 safe-x pointer-events-none" style={{ paddingBottom: 76 + Math.max(10, insets.bottom) }}>
      <Animated.View entering={FadeInDown.duration(250)} style={{ maxHeight: height * 0.58 }}>
      <Div className="parchment wood-frame rounded-2xl pointer-events-auto flex flex-col overflow-hidden" style={{ maxHeight: height * 0.58 }}>
        <Div className="flex items-center gap-3 px-4 pt-3 pb-2 border-b border-parchment-400/50">
          <Span className="w-9 h-9 rounded-xl bg-wood-600 text-gold-300 flex items-center justify-center shadow-chip">
            <Icon size={19} strokeWidth={2.3} />
          </Span>
          <Div className="flex-1 min-w-0">
            <P className="font-display font-bold text-wood-800 text-lg leading-tight truncate">{title}</P>
            {subtitle && <P className="text-xs font-semibold text-wood-500 leading-tight truncate">{subtitle}</P>}
          </Div>
          <Btn
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full bg-wood-600/10 text-wood-600 flex items-center justify-center hover:bg-wood-600/20 active:scale-90 transition"
          >
            <X size={18} strokeWidth={2.6} />
          </Btn>
        </Div>
        <Div className="overflow-y-auto px-4 py-3 text-wood-700">{children}</Div>
        {footer && <Div className="px-4 pb-3 pt-2 border-t border-parchment-400/50">{footer}</Div>}
      </Div>
      </Animated.View>
    </Div>
  );
}

export function Meter({ value, max, tone = 'moss' }: { value: number; max: number; tone?: 'moss' | 'gold' | 'river' | 'ember' }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  const colors = { moss: 'from-moss-300 to-moss-500', gold: 'from-gold-300 to-gold-500', river: 'from-river-300 to-river-500', ember: 'from-ember-300 to-ember-500' };
  return (
    <Div className="h-2.5 rounded-full bg-wood-700/15 overflow-hidden shadow-inner">
      <Div className={`h-full rounded-full bg-gradient-to-r ${colors[tone]} transition-[width] duration-300`} style={{ width: `${pct}%` }} />
    </Div>
  );
}

export function ActionButton({
  children, onClick, disabled, variant = 'gold', className = '',
}: { children: ReactNode; onClick: () => void; disabled?: boolean; variant?: 'gold' | 'moss' | 'wood'; className?: string }) {
  return (
    <Btn
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl px-4 py-2.5 font-extrabold text-sm inline-flex items-center justify-center gap-2 transition active:translate-y-[2px] ${
        disabled ? 'btn-disabled cursor-not-allowed' : `btn-${variant}`
      } ${className}`}
    >
      {children}
    </Btn>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <Btn
      onClick={() => onChange(!on)}
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`flex items-center w-12 h-7 rounded-full p-0.5 transition ${on ? 'bg-moss-500' : 'bg-wood-300'}`}
    >
      <Span className={`block w-6 h-6 rounded-full bg-parchment-50 shadow transition-transform ${on ? 'translate-x-5' : ''}`} />
    </Btn>
  );
}

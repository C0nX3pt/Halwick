import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { ChevronLeft, TreeDeciduous } from '@/ui/lucide';
import { Btn, Div, P, Span } from '@/ui/web';

export function Backdrop({ children }: { children: ReactNode }) {
  return (
    <Div className="relative h-full w-full overflow-hidden bg-royal-900 text-parchment-100">
      <Div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_70%_at_50%_0%,#3157ad_0%,#1c3572_45%,#0d1a3a_80%,#081127_100%)]" />
      <Div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-wood-900/60 to-transparent" />
      <Div className="pointer-events-none absolute inset-2 rounded-[22px] border border-gold-400/25" />
      <Div className="relative h-full w-full flex flex-col safe-top safe-bottom">{children}</Div>
    </Div>
  );
}

type Variant = 'primary' | 'secondary' | 'danger';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-gradient-to-b from-royal-500 to-royal-700 border-gold-400 text-gold-200 hover:from-royal-400 hover:to-royal-600',
  secondary: 'bg-gradient-to-b from-royal-800 to-royal-900 border-gold-500/70 text-parchment-200 hover:border-gold-400 hover:text-gold-200',
  danger: 'bg-gradient-to-b from-ember-500 to-ember-700 border-gold-400 text-parchment-50 hover:from-ember-300 hover:to-ember-500',
};

export function RoyalButton({
  children, onClick, disabled, variant = 'primary', className = '', type = 'button',
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: Variant;
  className?: string;
  type?: 'button' | 'submit';
}) {
  return (
    <Btn
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`group relative flex items-center justify-center gap-2 rounded-xl border-2 px-5 py-3 font-display font-bold uppercase tracking-[0.12em] shadow-[0_4px_0_rgba(8,17,39,0.8),0_10px_24px_-10px_rgba(0,0,0,0.7)] transition duration-150 active:translate-y-[3px] active:shadow-[0_1px_0_rgba(8,17,39,0.8)] disabled:opacity-45 disabled:pointer-events-none ${VARIANTS[variant]} ${className}`}
    >
      <Span className="pointer-events-none absolute inset-[3px] rounded-[9px] border border-gold-200/25" />
      {children}
    </Btn>
  );
}

/** The golden tree on a royal shield, echoing the title artwork's banner. */
export function Crest({ size = 64 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size * 1.15 }}>
      <Svg viewBox="0 0 100 115" width={size} height={size * 1.15} style={{ position: 'absolute' }}>
        <Path d="M50 4 L92 16 V58 C92 84 72 102 50 111 C28 102 8 84 8 58 V16 Z" fill="#1c3572" stroke="#e3b341" strokeWidth={5} />
        <Path d="M50 13 L83 22 V58 C83 79 67 94 50 101 C33 94 17 79 17 58 V22 Z" fill="none" stroke="#efd07a" strokeOpacity={0.35} strokeWidth={1.5} />
      </Svg>
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', paddingBottom: size * 0.14 }}>
        <TreeDeciduous className="text-gold-300" size={size * 0.52} strokeWidth={2.2} />
      </View>
    </View>
  );
}

export function ScreenHeader({ title, subtitle, onBack }: { title: string; subtitle?: string; onBack: () => void }) {
  return (
    <Div className="flex items-center gap-3 px-4 pt-5 pb-3">
      <Btn
        onClick={onBack}
        aria-label="Back"
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-gold-500/70 bg-royal-800 text-gold-200 transition hover:border-gold-400 hover:bg-royal-700 active:scale-95"
      >
        <ChevronLeft size={20} />
      </Btn>
      <Div className="min-w-0 flex-1">
        <P className="font-display text-xl font-bold leading-tight text-gold-200">{title}</P>
        {subtitle && <P className="truncate text-xs font-semibold text-parchment-300">{subtitle}</P>}
      </Div>
      <Crest size={34} />
    </Div>
  );
}

export function formatPlaytime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${m % 60}m`;
  if (m > 0) return `${m}m`;
  return '< 1m';
}

export function formatDate(ms: number | null) {
  if (ms === null) return 'Unknown';
  return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

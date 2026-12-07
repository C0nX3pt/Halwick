import { useEffect, useState } from 'react';
import { Minus, Plus } from '@/ui/lucide';
import { TextInput } from 'react-native';
import { Btn, Div } from '@/ui/web';

/** Compact amount selector clamped to 1..max. */
export function QuantityPicker({
  max, value, onChange,
}: { max: number; value: number; onChange: (n: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const clamp = (n: number) => Math.max(1, Math.min(max, Math.floor(n) || 1));
  const step = (d: number) => onChange(clamp(value + d));
  const btn = 'w-8 h-8 rounded-lg bg-wood-600/10 text-wood-700 flex items-center justify-center active:scale-90 transition disabled:opacity-40';

  return (
    <Div className="flex items-center gap-1">
      <Btn className={btn} disabled={value <= 1} onClick={() => step(value > 10 ? -10 : -1)} aria-label="Less">
        <Minus size={15} strokeWidth={2.8} />
      </Btn>
      <TextInput
        keyboardType="number-pad"
        returnKeyType="done"
        value={text}
        onChangeText={(t) => setText(t.replace(/\D/g, ''))}
        onEndEditing={() => onChange(clamp(Number(text)))}
        className="w-14 h-8 rounded-lg bg-white/80 border border-parchment-400 text-center text-sm text-wood-800"
        style={{ fontFamily: 'Nunito_800ExtraBold', paddingVertical: 0, fontVariant: ['tabular-nums'] }}
        accessibilityLabel="Amount"
      />
      <Btn className={btn} disabled={value >= max} onClick={() => step(value >= 10 ? 10 : 1)} aria-label="More">
        <Plus size={15} strokeWidth={2.8} />
      </Btn>
      <Btn
        className="h-8 px-2 rounded-lg bg-wood-600/10 text-[11px] font-extrabold uppercase text-wood-700 active:scale-90 transition disabled:opacity-40"
        disabled={value >= max}
        onClick={() => onChange(max)}
      >
        Max
      </Btn>
    </Div>
  );
}

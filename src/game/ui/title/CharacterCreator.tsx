import { useState } from 'react';
import { TextInput } from 'react-native';
import { ChevronLeft, ChevronRight, Hand, Shuffle, Swords } from '@/ui/lucide';
import {
  BODY_TYPES, DEFAULT_APPEARANCE, EYE_COLORS, EYE_STYLES, FACES, HAIRSTYLES, HAIR_COLORS, NAME_MAX, OPTION_COUNT, SKIN_TONES,
  cleanName, randomAppearance, type Appearance, type Swatch,
} from '@/game/config/appearance';
import type { SlotId } from '@/game/core/slots';
import type { CharacterInfo } from '@/game/core/types';
import { CharacterPreview } from '@/game/render/CharacterPreview';
import { Backdrop, RoyalButton, ScreenHeader } from './theme';
import { Btn, Div, P, Span } from '@/ui/web';

type OptionKey = Exclude<keyof Appearance, 'body'>;

function Stepper({ label, value, swatch, onStep }: { label: string; value: string; swatch?: string; onStep: (d: number) => void }) {
  const arrow = 'grid h-8 w-8 shrink-0 place-items-center rounded-full border border-gold-500/60 bg-royal-700 text-gold-200 transition hover:bg-royal-600 active:scale-90';
  return (
    <Div className="min-w-0 rounded-xl border border-royal-600 bg-royal-900/70 px-1.5 py-1.5">
      <P className="px-1 text-[9px] font-extrabold uppercase tracking-[0.16em] text-gold-300/80">{label}</P>
      <Div className="mt-0.5 flex items-center gap-1">
        <Btn type="button" onClick={() => onStep(-1)} aria-label={`Previous ${label}`} className={arrow}><ChevronLeft size={16} /></Btn>
        <Span key={value} className="flex min-w-0 flex-1 animate-[toastIn_0.2s_ease-out] items-center justify-center gap-1.5 text-center text-[13px] font-extrabold text-parchment-100">
          {swatch && <Span className="h-3.5 w-3.5 shrink-0 rounded-full border border-parchment-100/70" style={{ background: swatch }} />}
          <Span className="truncate">{value}</Span>
        </Span>
        <Btn type="button" onClick={() => onStep(1)} aria-label={`Next ${label}`} className={arrow}><ChevronRight size={16} /></Btn>
      </Div>
    </Div>
  );
}

export function CharacterCreator({ slot, onBack, onBegin }: { slot: SlotId; onBack: () => void; onBegin: (c: CharacterInfo) => void }) {
  const [name, setName] = useState('');
  const [look, setLook] = useState<Appearance>(DEFAULT_APPEARANCE);
  const [error, setError] = useState<string | null>(null);

  const step = (key: OptionKey, d: number) => setLook((a) => ({ ...a, [key]: (a[key] + d + OPTION_COUNT) % OPTION_COUNT }));
  const swatchRow = (label: string, key: OptionKey, list: Swatch[]) => (
    <Stepper label={label} value={list[look[key]].name} swatch={list[look[key]].color} onStep={(d) => step(key, d)} />
  );

  const submit = () => {
    const clean = cleanName(name);
    if (!clean) {
      setError('Give your hero a name to begin.');
      return;
    }
    onBegin({ name: clean, appearance: look });
  };

  return (
    <Backdrop>
      <ScreenHeader title="Create Your Hero" subtitle={`Adventure slot ${slot}`} onBack={onBack} />
      <Div className="flex min-h-0 flex-1 flex-col px-4 pb-4">
        <Div className="relative min-h-[150px] flex-1 overflow-hidden rounded-2xl border-2 border-gold-500/50 bg-[radial-gradient(ellipse_at_50%_40%,#3157ad_0%,#152856_60%,#0d1a3a_100%)]">
          <Div className="absolute inset-x-[18%] bottom-[7%] h-[9%] rounded-[50%] bg-royal-950/60 blur-[2px]" />
          <CharacterPreview appearance={look} interactive />
          <Span className="pointer-events-none absolute bottom-2 left-2.5 flex items-center gap-1 rounded-full bg-royal-950/60 px-2 py-1 text-[10px] font-bold text-parchment-300">
            <Hand size={11} /> Drag to rotate
          </Span>
          <Btn
            type="button"
            onClick={() => setLook(randomAppearance())}
            className="absolute right-2.5 top-2.5 flex items-center gap-1.5 rounded-full border-2 border-gold-400 bg-royal-600 px-3 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-gold-200 shadow-chip transition hover:bg-royal-500 active:scale-95"
          >
            <Shuffle size={13} /> Randomize
          </Btn>
        </Div>

        <Div className="mt-3 flex flex-col gap-2">
          <Div className="flex gap-2">
            <Div className="min-w-0 flex-1">
              <TextInput
                value={name}
                onChangeText={(t) => {
                  setName(t);
                  setError(null);
                }}
                maxLength={NAME_MAX}
                placeholder="Hero name"
                placeholderTextColor="#9a6f48"
                autoComplete="off"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={submit}
                accessibilityLabel="Hero name"
                className={`h-11 w-full rounded-xl border-2 bg-parchment-100 px-3 text-base text-wood-800 ${error ? 'border-ember-500' : 'border-gold-600'}`}
                style={{ fontFamily: 'Cinzel_700Bold', paddingVertical: 0 }}
              />
            </Div>
            <Div className="flex h-11 shrink-0 rounded-xl border-2 border-gold-600 bg-royal-900 p-0.5" role="radiogroup" aria-label="Base character">
              {BODY_TYPES.map((b) => (
                <Btn
                  key={b.id}
                  type="button"
                  role="radio"
                  aria-checked={look.body === b.id}
                  onClick={() => setLook((a) => ({ ...a, body: b.id }))}
                  className={`rounded-[9px] px-3 text-xs font-extrabold transition ${look.body === b.id ? 'bg-royal-500 text-gold-200 shadow-inner' : 'text-parchment-300 hover:text-parchment-100'}`}
                >
                  {b.name}
                </Btn>
              ))}
            </Div>
          </Div>
          <P className={`-mt-1 h-3.5 px-1 text-[11px] font-bold ${error ? 'text-ember-300' : 'text-transparent'}`} role={error ? 'alert' : undefined}>{error ?? '.'}</P>

          <Div className="grid grid-cols-2 gap-1.5">
            <Stepper label="Hairstyle" value={HAIRSTYLES[look.body][look.hair]} onStep={(d) => step('hair', d)} />
            {swatchRow('Hair Color', 'hairColor', HAIR_COLORS)}
            <Stepper label="Face" value={FACES[look.body][look.face]} onStep={(d) => step('face', d)} />
            {swatchRow('Skin Tone', 'skin', SKIN_TONES)}
            <Stepper label="Eyes" value={EYE_STYLES[look.eyes]} onStep={(d) => step('eyes', d)} />
            {swatchRow('Eye Color', 'eyeColor', EYE_COLORS)}
          </Div>
        </Div>

        <Div className="mt-3 grid grid-cols-[auto_1fr] gap-2.5">
          <RoyalButton variant="secondary" onClick={onBack} className="px-4 text-xs"><ChevronLeft size={15} /> Back</RoyalButton>
          <RoyalButton onClick={submit} className="px-3 text-sm"><Swords size={16} /> Begin Adventure</RoyalButton>
        </Div>
      </Div>
    </Backdrop>
  );
}

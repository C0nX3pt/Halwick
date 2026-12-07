import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { ChevronsRight } from '@/ui/lucide';
import { CONVERSATIONS, SPEAKERS, type SpeakerDef } from '@/game/config/dialogue';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { Div, P, Span } from '@/ui/web';

/** Simple painted bust built from shapes so every speaker has a recognisable face without image assets. */
function Portrait({ p }: { p: SpeakerDef['portrait'] }) {
  return (
    <Svg viewBox="0 0 64 64" width="100%" height="100%">
      <Rect width="64" height="64" fill="#e9d7ae" />
      <Path d="M8 64 Q10 44 32 42 Q54 44 56 64 Z" fill={p.robe} />
      <Rect x="27" y="36" width="10" height="9" fill={p.skin} />
      <Ellipse cx="32" cy="27" rx="13" ry="14" fill={p.skin} />
      <Path d={p.hat ? 'M17 22 Q32 6 47 22 Z' : 'M18 24 Q19 10 32 11 Q45 10 46 24 Q42 17 32 17 Q22 17 18 24 Z'} fill={p.hat ?? p.hair} />
      {p.hat && <Rect x="14" y="20" width="36" height="4" rx="2" fill={p.hat} />}
      <Circle cx="27" cy="27" r="1.6" fill="#3a2a1e" />
      <Circle cx="37" cy="27" r="1.6" fill="#3a2a1e" />
      {p.beard ? (
        <Path d="M21 31 Q32 52 43 31 Q38 36 32 35 Q26 36 21 31 Z" fill={p.beard} />
      ) : (
        <Path d="M28 34 Q32 36.5 36 34" stroke="#8a5a3a" strokeWidth={1.4} fill="none" strokeLinecap="round" />
      )}
    </Svg>
  );
}

export function DialogueBox() {
  const { engine } = useGame();
  useEngineVersion();
  const d = engine.dialogue;

  if (!d) return null;
  const conv = CONVERSATIONS[d.id];
  const line = conv.lines[d.line];
  const speaker = SPEAKERS[line.speaker];
  const name = line.speaker === 'hero' ? engine.state.character.name || speaker.name : speaker.name;
  const last = d.line === conv.lines.length - 1;

  return (
    <Div
      role="dialog"
      aria-label={`Conversation with ${name}`}
      className="absolute inset-0 z-[60] flex items-end bg-gradient-to-t from-wood-900/55 via-wood-900/10 to-transparent safe-bottom safe-x cursor-pointer select-none"
      onClick={() => engine.advanceDialogue()}
    >
      <Animated.View key={`${d.id}-${d.line}`} entering={FadeInDown.duration(250)} style={{ flex: 1 }}>
      <Div className="mb-3 mx-3 rounded-[22px] border-2 border-wood-600 bg-gradient-to-b from-parchment-50 to-parchment-200 shadow-2xl p-3">
        <Div className="flex gap-3 items-start">
          <Div className={`shrink-0 w-[68px] h-[68px] rounded-2xl overflow-hidden border-2 ${line.speaker === 'hero' ? 'border-moss-500' : 'border-gold-500'} shadow-inner`}>
            <Portrait p={speaker.portrait} />
          </Div>
          <Div className="flex-1 min-w-0">
            <P className="font-display font-bold text-[15px] text-wood-800 leading-tight">{name}</P>
            <P className="mt-1 text-[14px] font-semibold text-wood-700 leading-[1.5] min-h-[42px]">{line.text}</P>
          </Div>
        </Div>
        <Div className="flex items-center justify-between mt-2 text-[11px] font-extrabold text-wood-500">
          <Span>{d.line + 1} / {conv.lines.length}</Span>
          <Span className="flex items-center gap-1 text-wood-600">
            {last ? 'Tap to finish' : 'Tap to continue'} <ChevronsRight size={14} />
          </Span>
        </Div>
      </Div>
      </Animated.View>
    </Div>
  );
}

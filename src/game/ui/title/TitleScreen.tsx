import { FolderOpen, Settings, Swords } from '@/ui/lucide';
import { useState } from 'react';
import { Image, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { GAME_TITLE, GAME_VERSION } from '@/game/config/version';
import { Backdrop, RoyalButton } from './theme';
import { Btn, Div, P } from '@/ui/web';

export function TitleScreen({ onStart, onLoad, onSettings, savedCount }: { onStart: () => void; onLoad: () => void; onSettings: () => void; savedCount: number }) {
  const [side, setSide] = useState(0);
  return (
    <Backdrop>
      <Btn
        onClick={onSettings}
        aria-label="Settings"
        className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full border-2 border-gold-500/70 bg-royal-800/90 text-gold-200 hover:border-gold-400 active:scale-95"
      >
        <Settings size={19} />
      </Btn>

      <Div className="flex min-h-0 flex-1 flex-col items-center px-4 pt-14">
        <View
          className="min-h-0 w-full flex-1 items-center justify-center"
          onLayout={(e) => setSide(Math.min(e.nativeEvent.layout.width, e.nativeEvent.layout.height))}
        >
          {side > 0 && (
            <Animated.View entering={FadeInDown.duration(500)} style={{ width: side, height: side }}>
              <View className="absolute -inset-3 bg-gold-400/20" style={{ borderRadius: side * 0.17 }} />
              <View style={{ flex: 1, borderRadius: side * 0.15, boxShadow: '0 0 0 3px #c99a2e, 0 0 0 6px rgba(13,26,58,0.9), 0 24px 40px -12px rgba(0,0,0,0.75)' }}>
                <Image
                  source={require('@/assets/halwick-title.png')}
                  accessibilityLabel={GAME_TITLE}
                  resizeMode="cover"
                  style={{ width: side, height: side, borderRadius: side * 0.15 }}
                />
              </View>
            </Animated.View>
          )}
        </View>

        <Div className="flex w-full max-w-[320px] shrink-0 flex-col gap-3 pt-7 pb-4">
          <RoyalButton onClick={onStart} className="text-base">
            <Swords size={18} /> Start Adventure
          </RoyalButton>
          <RoyalButton onClick={onLoad} variant="secondary" className="text-base">
            <FolderOpen size={18} /> Load Adventure
          </RoyalButton>
          <P className="h-4 text-center text-[11px] font-semibold text-parchment-300/80">
            {savedCount > 0 ? `${savedCount} of 3 adventure slots in use` : 'No saved adventures yet'}
          </P>
        </Div>
      </Div>

      <P className="shrink-0 pb-4 text-center text-[10px] font-bold uppercase tracking-[0.2em] text-gold-300/60">{GAME_VERSION}</P>
    </Backdrop>
  );
}

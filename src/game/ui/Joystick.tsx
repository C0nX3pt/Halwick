import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGame } from '@/game/GameContext';
import { Div, Txt } from '@/ui/web';

const RADIUS = 52;

/** Floating joystick: appears wherever the player touches in the lower part of the screen. */
export function Joystick() {
  const { engine } = useGame();
  const insets = useSafeAreaInsets();
  const [active, setActive] = useState(false);
  const [used, setUsed] = useState(false);
  const baseX = useSharedValue(0);
  const baseY = useSharedValue(0);
  const knobX = useSharedValue(0);
  const knobY = useSharedValue(0);

  useEffect(() => () => {
    engine.input.joystick.x = 0;
    engine.input.joystick.z = 0;
  }, [engine]);

  const pan = useMemo(() => {
    const release = () => {
      setActive(false);
      engine.input.joystick.x = 0;
      engine.input.joystick.z = 0;
    };
    return Gesture.Pan()
      .runOnJS(true)
      .minDistance(0)
      .maxPointers(1)
      .onBegin((e) => {
        baseX.value = e.x;
        baseY.value = e.y;
        knobX.value = 0;
        knobY.value = 0;
        setActive(true);
        setUsed(true);
      })
      .onUpdate((e) => {
        let dx = e.translationX;
        let dy = e.translationY;
        const d = Math.hypot(dx, dy);
        if (d > RADIUS) {
          dx = (dx / d) * RADIUS;
          dy = (dy / d) * RADIUS;
        }
        knobX.value = dx;
        knobY.value = dy;
        engine.input.joystick.x = dx / RADIUS;
        engine.input.joystick.z = dy / RADIUS;
      })
      .onFinalize(release);
  }, [engine, baseX, baseY, knobX, knobY]);

  const baseStyle = useAnimatedStyle(() => ({ transform: [{ translateX: baseX.value }, { translateY: baseY.value }] }));
  const knobStyle = useAnimatedStyle(() => ({ transform: [{ translateX: knobX.value - 28 }, { translateY: knobY.value - 28 }] }));

  return (
    <GestureDetector gesture={pan}>
      <View className="absolute inset-x-0 bottom-0 top-[38%] z-10" collapsable={false}>
        {active ? (
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0 }, baseStyle]}>
            <View
              className="absolute rounded-full border-2 border-parchment-100/60 bg-wood-900/25"
              style={{ width: RADIUS * 2 + 24, height: RADIUS * 2 + 24, left: -(RADIUS + 12), top: -(RADIUS + 12) }}
            />
            <Animated.View
              className="absolute w-14 h-14 rounded-full bg-parchment-200 border-2 border-wood-600"
              style={[{ boxShadow: '0 3px 0 rgba(31,21,13,0.35), 0 6px 14px -6px rgba(31,21,13,0.5)' }, knobStyle]}
            />
          </Animated.View>
        ) : !used ? (
          <Div className="absolute inset-x-0 pointer-events-none flex flex-col items-center gap-1 opacity-70" style={{ bottom: 100 + insets.bottom }}>
            <Div className="w-16 h-16 rounded-full border-2 border-dashed border-parchment-100/70 flex items-center justify-center">
              <Div className="w-7 h-7 rounded-full bg-parchment-100/70" />
            </Div>
            <Txt className="text-[11px] font-extrabold text-parchment-50 tracking-wide" style={{ textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 3 }}>
              Drag anywhere to move
            </Txt>
          </Div>
        ) : null}
      </View>
    </GestureDetector>
  );
}

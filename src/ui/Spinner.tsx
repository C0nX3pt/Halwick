import { useEffect } from 'react';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

/** Continuously rotating ring (Reanimated, runs on the UI thread). */
export function Spinner({ size, duration = 1100, className }: { size: number; duration?: number; className?: string }) {
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.value = withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(turn);
  }, [turn, duration]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 360}deg` }] }));
  return <Animated.View className={className} style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2 }, style]} />;
}

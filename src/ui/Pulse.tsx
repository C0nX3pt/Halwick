import { useEffect } from 'react';
import Animated, { Easing, cancelAnimation, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

/** Expanding golden ring behind an element: the native version of the web `pulseRing` keyframes. */
export function PulseRing({ radius, color = 'rgba(227,179,65,0.7)' }: { radius: number; color?: string }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }), -1, false);
    return () => cancelAnimation(t);
  }, [t]);
  const style = useAnimatedStyle(() => {
    const spread = interpolate(t.value, [0, 1], [0, 14]);
    return { top: -spread, left: -spread, right: -spread, bottom: -spread, borderRadius: radius + spread, opacity: interpolate(t.value, [0, 1], [1, 0]) };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', backgroundColor: color }, style]} />;
}

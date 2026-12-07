import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import * as THREE from 'three';
import type { Camera } from 'three';
import { walkHeightAt } from '@/game/core/terrain';
import type { GameEvent } from '@/game/core/types';
import { useGame } from '@/game/GameContext';
import { Txt } from '@/ui/web';
import { RESOURCE_ICON } from './icons';

type FloatEvent = Extract<GameEvent, { type: 'float' }> & { key: number };
type Size = { w: number; h: number };

function Floater({ it, cameraRef, size }: { it: FloatEvent; cameraRef: MutableRefObject<Camera | null>; size: MutableRefObject<Size> }) {
  const left = useSharedValue(-999);
  const top = useSharedValue(-999);
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) });
    let raf = 0;
    const v = new THREE.Vector3();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const cam = cameraRef.current;
      if (!cam) return;
      v.set(it.x, walkHeightAt(it.x, it.z) + 2.4, it.z).project(cam);
      left.value = (v.x * 0.5 + 0.5) * size.current.w;
      top.value = (-v.y * 0.5 + 0.5) * size.current.h;
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [it, cameraRef, size, left, top, t]);

  // Same keyframes as the web `floatUp`: pop in, rise 70px, fade out.
  const style = useAnimatedStyle(() => ({
    left: left.value,
    top: top.value,
    opacity: interpolate(t.value, [0, 0.15, 1], [0, 1, 0]),
    transform: [
      { translateX: '-50%' },
      { translateY: interpolate(t.value, [0, 0.15, 1], [0, -14, -70]) },
      { scale: interpolate(t.value, [0, 0.15, 1], [0.7, 1.1, 1]) },
    ],
  }));

  const Icon = it.resource ? RESOURCE_ICON[it.resource] : null;
  return (
    <Animated.View style={[{ position: 'absolute' }, style]}>
      <View className="flex-row items-center gap-1 px-2 py-0.5 rounded-full bg-wood-900/70 border border-gold-500/60">
        {Icon && <Icon size={14} strokeWidth={2.6} color={it.color} />}
        <Txt className="font-extrabold text-sm" style={{ color: it.color }} numberOfLines={1}>{it.text}</Txt>
      </View>
    </Animated.View>
  );
}

/** Projects floating "+N" labels from world space onto the screen. */
export function FloatingTexts() {
  const { engine, cameraRef } = useGame();
  const [items, setItems] = useState<FloatEvent[]>([]);
  const counter = useRef(0);
  const size = useRef<Size>({ w: 0, h: 0 });

  useEffect(() => {
    return engine.onEvent((e) => {
      if (e.type !== 'float') return;
      const key = ++counter.current;
      const jitter = (Math.random() - 0.5) * 0.8;
      setItems((list) => [...list.slice(-14), { ...e, x: e.x + jitter, key }]);
      setTimeout(() => setItems((list) => list.filter((i) => i.key !== key)), 1100);
    });
  }, [engine]);

  return (
    <View
      className="absolute inset-0 z-[15] overflow-hidden"
      pointerEvents="none"
      onLayout={(e) => (size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {items.map((it) => <Floater key={it.key} it={it} cameraRef={cameraRef} size={size} />)}
    </View>
  );
}

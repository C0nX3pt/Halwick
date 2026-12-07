import { createContext, useContext, useSyncExternalStore, type MutableRefObject } from 'react';
import type { Camera } from 'three';
import type { AudioManager } from '@/game/audio/AudioManager';
import type { GameEngine } from '@/game/core/engine';

export interface GameServices {
  engine: GameEngine;
  audio: AudioManager;
  cameraRef: MutableRefObject<Camera | null>;
}

export const GameContext = createContext<GameServices | null>(null);

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameContext');
  return ctx;
}

/** Re-renders whenever the engine reports a change. */
export function useEngineVersion() {
  const { engine } = useGame();
  return useSyncExternalStore(engine.subscribe, engine.getVersion);
}

/** Re-renders only when the selected primitive value changes. */
export function useEngineSelector<T extends string | number | boolean | null>(select: (e: GameEngine) => T) {
  const { engine } = useGame();
  return useSyncExternalStore(engine.subscribe, () => select(engine));
}

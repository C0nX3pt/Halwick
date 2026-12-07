import { useEffect, useMemo, useState } from 'react';
import { GameEngine, type SaveTarget } from '@/game/core/engine';
import {
  browserStore, createAdventure, deleteSlot, listSlots, loadAppData, migrateLegacySave, readSlot, saveAppSettings, writeSlot,
  type KeyValueStore, type SlotId,
} from '@/game/core/slots';
import type { CharacterInfo, Settings } from '@/game/core/types';
import { Adventure } from '@/game/ui/GameUI';
import { AppSettingsDialog } from '@/game/ui/title/AppSettingsDialog';
import { CharacterCreator } from '@/game/ui/title/CharacterCreator';
import { LoadingScreen } from '@/game/ui/title/LoadingScreen';
import { SlotScreen } from '@/game/ui/title/SlotScreen';
import { TitleScreen } from '@/game/ui/title/TitleScreen';
import { Div, P } from '@/ui/web';

type Phase =
  | { screen: 'title' }
  | { screen: 'slots'; mode: 'new' | 'load'; notice?: string }
  | { screen: 'create'; slot: SlotId }
  | { screen: 'loading'; slot: SlotId; character?: CharacterInfo }
  | { screen: 'game'; slot: SlotId; engine: GameEngine; ready: boolean };

function saveTarget(store: KeyValueStore, slot: SlotId): SaveTarget {
  return {
    saveGame: (state) => writeSlot(store, slot, state),
    saveSettings: (settings) => void saveAppSettings(store, settings),
  };
}

function useHalwickFlow() {
  const [store] = useState(() => {
    const s = browserStore();
    migrateLegacySave(s);
    return s;
  });
  const [phase, setPhase] = useState<Phase>({ screen: 'title' });
  const [rev, setRev] = useState(0);
  const [settings, setSettings] = useState<Settings>(() => loadAppData(store).settings);
  const slots = useMemo(() => listSlots(store), [store, rev, phase.screen]);

  const loading = phase.screen === 'loading' ? phase : null;
  useEffect(() => {
    if (!loading) return;
    // Wait for the loading screen to paint before the (synchronous) world setup runs.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const raf = requestAnimationFrame(() => {
      timer = setTimeout(() => {
        const state = loading.character ? createAdventure(store, loading.slot, loading.character) : readSlot(store, loading.slot);
        if (!state) {
          setPhase({
            screen: 'slots',
            mode: loading.character ? 'new' : 'load',
            notice: loading.character ? 'That slot is no longer free, or your device storage is full. Nothing was overwritten.' : 'That adventure could not be opened.',
          });
          return;
        }
        setPhase({ screen: 'game', slot: loading.slot, engine: new GameEngine(state, saveTarget(store, loading.slot)), ready: false });
      }, 0);
    });
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [loading, store]);

  return {
    phase, setPhase, slots, settings,
    updateSettings: (patch: Partial<Settings>) => {
      const next = { ...settings, ...patch };
      setSettings(next);
      saveAppSettings(store, next);
    },
    remove: (slot: SlotId) => {
      deleteSlot(store, slot);
      setRev((r) => r + 1);
    },
    leaveGame: () => {
      setSettings(loadAppData(store).settings);
      setPhase({ screen: 'title' });
    },
  };
}

function Screens() {
  const flow = useHalwickFlow();
  const { phase, setPhase, slots } = flow;
  const [settingsOpen, setSettingsOpen] = useState(false);

  switch (phase.screen) {
    case 'title':
      return (
        <>
          <TitleScreen
            savedCount={slots.filter((s) => s.status !== 'empty').length}
            onStart={() => setPhase({ screen: 'slots', mode: 'new' })}
            onLoad={() => setPhase({ screen: 'slots', mode: 'load' })}
            onSettings={() => setSettingsOpen(true)}
          />
          {settingsOpen && <AppSettingsDialog settings={flow.settings} onChange={flow.updateSettings} onClose={() => setSettingsOpen(false)} />}
        </>
      );
    case 'slots':
      return (
        <SlotScreen
          mode={phase.mode}
          slots={slots}
          notice={phase.notice}
          onBack={() => setPhase({ screen: 'title' })}
          onSwitchToNew={() => setPhase({ screen: 'slots', mode: 'new' })}
          onDelete={flow.remove}
          onPick={(slot) => {
            const s = slots.find((x) => x.slot === slot);
            if (phase.mode === 'new' && s?.status === 'empty') setPhase({ screen: 'create', slot });
            if (phase.mode === 'load' && s?.status === 'occupied') setPhase({ screen: 'loading', slot });
          }}
        />
      );
    case 'create':
      return (
        <CharacterCreator
          slot={phase.slot}
          onBack={() => setPhase({ screen: 'slots', mode: 'new' })}
          onBegin={(character) => setPhase({ screen: 'loading', slot: phase.slot, character })}
        />
      );
    case 'loading':
      return <LoadingScreen message={phase.character ? `Preparing ${phase.character.name}'s new adventure...` : 'Loading your adventure...'} />;
    case 'game':
      return (
        <>
          <Adventure
            engine={phase.engine}
            onReady={() => setPhase((p) => (p.screen === 'game' && !p.ready ? { ...p, ready: true } : p))}
            onReturnToTitle={() => {
              if (!phase.engine.save()) return false;
              flow.leaveGame();
              return true;
            }}
          />
          {!phase.ready && <LoadingScreen overlay message={`Entering ${phase.engine.state.character.name}'s settlement...`} />}
        </>
      );
  }
}

/** Portrait-locked frame (orientation is locked natively in app.json); caps the width on tablets. */
export function Shell() {
  return (
    <Div className="flex-1 bg-royal-950 items-center justify-center">
      <Div className="relative h-full w-full max-w-[480px] overflow-hidden">
        <Screens />
      </Div>
    </Div>
  );
}

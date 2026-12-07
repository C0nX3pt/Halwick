import { useEffect, useRef, useState, type JSX, type MutableRefObject } from 'react';
import { AppState, BackHandler } from 'react-native';
import type { Camera } from 'three';
import { AudioManager } from '@/game/audio/AudioManager';
import { RUIN } from '@/game/config/ruins';
import type { TerritoryId } from '@/game/config/territories';
import { GameEngine } from '@/game/core/engine';
import { GameContext, useEngineSelector, type GameServices } from '@/game/GameContext';
import { GameCanvas } from '@/game/render/GameCanvas';
import { ProductionIndicators } from '@/game/render/ProductionIndicators';
import { BottomBar, type PanelId } from '@/game/ui/BottomBar';
import { DialogueBox } from '@/game/ui/DialogueBox';
import { FloatingTexts } from '@/game/ui/FloatingTexts';
import { Joystick } from '@/game/ui/Joystick';
import { Toasts } from '@/game/ui/Toasts';
import { TopHud } from '@/game/ui/TopHud';
import { BackpackPanel } from '@/game/ui/panels/BackpackPanel';
import { BuildPanel } from '@/game/ui/panels/BuildPanel';
import { ConnectionPanel } from '@/game/ui/panels/ConnectionPanel';
import { PathPanel } from '@/game/ui/panels/PathPanel';
import { FarmPanel } from '@/game/ui/panels/FarmPanel';
import { GatePanel } from '@/game/ui/panels/GatePanel';
import { AreaPanel } from '@/game/ui/panels/AreaPanel';
import { FuturePanel } from '@/game/ui/panels/FuturePanel';
import { MerchantPanel } from '@/game/ui/panels/MerchantPanel';
import { RuinPanel } from '@/game/ui/panels/RuinPanel';
import { TravelPostPanel } from '@/game/ui/panels/TravelPostPanel';
import { KingdomPanel } from '@/game/ui/panels/KingdomPanel';
import { MapPanel } from '@/game/ui/panels/MapPanel';
import { SettingsPanel } from '@/game/ui/panels/SettingsPanel';
import { SkillsPanel } from '@/game/ui/panels/SkillsPanel';
import { JournalPanel } from '@/game/ui/panels/JournalPanel';
import { StoragePanel } from '@/game/ui/panels/StoragePanel';
import { Div } from '@/ui/web';

const CONTEXT_PANELS: PanelId[] = ['depot', 'merchant', 'farm', 'site', 'gate', 'ruin', 'travelPost', 'area', 'future', 'connection', 'path'];

function useServices(engine: GameEngine): GameServices {
  const ref = useRef<GameServices | null>(null);
  const cameraRef = useRef<Camera | null>(null) as MutableRefObject<Camera | null>;
  if (!ref.current) ref.current = { engine, audio: new AudioManager(), cameraRef };
  const audio = ref.current.audio;
  useEffect(() => () => audio.dispose(), [audio]);
  return ref.current;
}

function useSystemWiring({ engine, audio }: GameServices) {
  useEffect(() => {
    // Native audio does not need a user gesture to start; open it as soon as the adventure loads.
    audio.unlock();
    const off = engine.onEvent((ev) => {
      if (ev.type === 'sfx') audio.play(ev.name);
    });
    const sub = AppState.addEventListener('change', (state) => {
      const hidden = state !== 'active';
      if (hidden) {
        engine.input.clear();
        engine.save();
      }
      audio.suspend(hidden);
    });
    return () => {
      off();
      sub.remove();
    };
  }, [engine, audio]);

  const settingsKey = useEngineSelector((e) => JSON.stringify(e.state.settings));
  useEffect(() => {
    audio.configure(engine.state.settings);
  }, [settingsKey, audio, engine]);
}

interface AdventureProps {
  engine: GameEngine;
  /** Saves, then leaves the adventure. Returns false (and stays) when saving failed. */
  onReturnToTitle: () => boolean;
  onReady: () => void;
}

/** One running adventure. Mount a fresh instance per adventure so nothing carries over between saves. */
export function Adventure({ engine, onReturnToTitle, onReady }: AdventureProps) {
  const services = useServices(engine);
  return (
    <GameContext.Provider value={services}>
      <GameScreen services={services} onReturnToTitle={onReturnToTitle} onReady={onReady} />
    </GameContext.Provider>
  );
}

function GameScreen({ services, onReturnToTitle, onReady }: { services: GameServices } & Omit<AdventureProps, 'engine'>) {
  const { engine } = services;
  useSystemWiring(services);
  const [open, setOpen] = useState<PanelId | null>(null);
  const itKey = useEngineSelector((e) => (e.interaction ? `${e.interaction.kind}:${e.interaction.id}` : null));
  const interaction = engine.interaction;
  const talking = useEngineSelector((e) => e.dialogue !== null);

  useEffect(() => {
    if (talking) {
      setOpen(null);
      engine.input.clear();
    }
  }, [talking, engine]);

  useEffect(() => {
    setOpen((cur) => (cur && CONTEXT_PANELS.includes(cur) && (!itKey || !itKey.startsWith(`${cur}:`)) ? null : cur));
  }, [itKey]);

  // Android back button closes the open panel instead of leaving the app.
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpen(null);
      return true;
    });
    return () => sub.remove();
  }, [open]);

  const close = () => setOpen(null);
  const toggle = (p: PanelId) => {
    if (p === 'npc') {
      if (engine.interaction?.kind === 'npc') engine.talk(engine.interaction.id);
      return;
    }
    setOpen((cur) => (cur === p ? null : p));
  };

  let panel: JSX.Element | null = null;
  const id = interaction?.id ?? '';
  switch (open) {
    case 'depot': panel = <StoragePanel onClose={close} />; break;
    case 'merchant': panel = <MerchantPanel onClose={close} />; break;
    case 'farm': panel = interaction ? <FarmPanel key={id} farmId={id} title={RUIN[id]?.name ?? 'Wheat Field'} onClose={close} /> : null; break;
    case 'gate': panel = interaction ? <GatePanel key={id} territory={id as TerritoryId} onClose={close} /> : null; break;
    case 'site': panel = interaction ? <BuildPanel key={id} siteId={id} onClose={close} /> : null; break;
    case 'ruin': panel = interaction ? <RuinPanel key={id} ruinId={id} onClose={close} /> : null; break;
    case 'travelPost': panel = interaction ? <TravelPostPanel key={id} territory={id as TerritoryId} onClose={close} /> : null; break;
    case 'area': panel = interaction ? <AreaPanel key={id} areaId={id} onClose={close} /> : null; break;
    case 'future': panel = <FuturePanel onClose={close} />; break;
    case 'connection': panel = interaction ? <ConnectionPanel key={id} connectionId={id} onClose={close} /> : null; break;
    case 'path': panel = interaction ? <PathPanel key={id} pathId={id} onClose={close} /> : null; break;
    case 'kingdom': panel = <KingdomPanel onClose={close} />; break;
    case 'map': panel = <MapPanel onClose={close} />; break;
    case 'backpack': panel = <BackpackPanel onClose={close} />; break;
    case 'skills': panel = <SkillsPanel onClose={close} />; break;
    case 'journal': panel = <JournalPanel onClose={close} />; break;
    case 'settings': panel = <SettingsPanel onClose={close} onReturnToTitle={onReturnToTitle} />; break;
  }

  return (
    <Div className="relative w-full h-full overflow-hidden bg-moss-200">
      <GameCanvas services={services} onReady={onReady} />
      <ProductionIndicators />
      {!talking && <Joystick />}
      <FloatingTexts />
      <TopHud onOpenSkills={() => toggle('skills')} onOpenBackpack={() => toggle('backpack')} />
      <Toasts />
      {panel}
      <BottomBar open={open} onToggle={toggle} />
      <DialogueBox />
    </Div>
  );
}

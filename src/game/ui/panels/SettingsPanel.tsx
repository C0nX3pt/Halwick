import { useState } from 'react';
import { Home, LifeBuoy, Music, Save, Settings, Volume2, ZoomIn } from '@/ui/lucide';
import { BALANCE } from '@/game/config/balance';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { ActionButton, Panel, Toggle } from '@/game/ui/Panel';
import { Range } from '@/ui/Range';
import { Div, P, Span } from '@/ui/web';

function Row({ icon: Icon, label, children }: { icon: typeof Music; label: string; children: React.ReactNode }) {
  return (
    <Div className="rounded-xl bg-white/55 p-2.5 flex items-center gap-3">
      <Icon size={18} className="text-wood-500 shrink-0" />
      <Span className="font-extrabold text-sm flex-1">{label}</Span>
      {children}
    </Div>
  );
}

export function SettingsPanel({ onClose, onReturnToTitle }: { onClose: () => void; onReturnToTitle: () => boolean }) {
  const { engine } = useGame();
  useEngineVersion();
  const st = engine.state.settings;
  const [saved, setSaved] = useState<'idle' | 'saved' | 'failed'>('idle');
  const [exitFailed, setExitFailed] = useState(false);
  const [confirmStuck, setConfirmStuck] = useState(false);
  const { min, max } = BALANCE.camera.zoom;

  return (
    <Panel title="Options" subtitle={`${engine.state.character.name} · progress saves automatically`} icon={Settings} onClose={onClose}>
      <Div className="flex flex-col gap-2">
        <Row icon={Volume2} label="Sound effects"><Toggle on={st.sound} onChange={(v) => engine.updateSettings({ sound: v })} label="Sound effects" /></Row>
        {st.sound && (
          <Range min={0} max={1} step={0.05} value={st.soundVolume} onChange={(v) => engine.updateSettings({ soundVolume: v })} label="Sound volume" />
        )}
        <Row icon={Music} label="Music"><Toggle on={st.music} onChange={(v) => engine.updateSettings({ music: v })} label="Music" /></Row>
        {st.music && (
          <Range min={0} max={1} step={0.05} value={st.musicVolume} onChange={(v) => engine.updateSettings({ musicVolume: v })} label="Music volume" />
        )}
        <Row icon={ZoomIn} label="Camera distance">
          <Range min={min} max={max} step={0.05} value={st.zoom} onChange={(v) => engine.updateSettings({ zoom: v })} className="w-28" label="Camera distance" />
        </Row>
        <Div className="flex flex-col gap-2">
          <ActionButton
            variant="wood"
            onClick={() => {
              setSaved(engine.save() ? 'saved' : 'failed');
              setTimeout(() => setSaved('idle'), 1500);
            }}
          >
            <Save size={16} /> {saved === 'saved' ? 'Saved' : saved === 'failed' ? 'Save failed' : 'Save now'}
          </ActionButton>
          <ActionButton variant="wood" onClick={() => setExitFailed(!onReturnToTitle())}>
            <Home size={16} /> Save and Return to Title
          </ActionButton>
          {confirmStuck ? (
            <Div className="rounded-xl bg-white/55 p-2.5 flex flex-col gap-2">
              <Span className="font-extrabold text-sm text-wood-600">Move to safe ground nearby? Your belongings and progress are kept, and you stay in this area.</Span>
              <Div className="flex gap-2">
                <ActionButton variant="moss" onClick={() => { engine.recoverPlayer(); setConfirmStuck(false); }}>Yes, move me</ActionButton>
                <ActionButton variant="wood" onClick={() => setConfirmStuck(false)}>Cancel</ActionButton>
              </Div>
            </Div>
          ) : (
            <ActionButton variant="wood" onClick={() => setConfirmStuck(true)}>
              <LifeBuoy size={16} /> I'm Stuck
            </ActionButton>
          )}
        </Div>
        {exitFailed && (
          <P className="text-xs font-extrabold text-ember-500 text-center" role="alert">
            Your progress couldn't be saved, so you're still in your adventure. Free up storage space on your device and try again.
          </P>
        )}
        
      </Div>
    </Panel>
  );
}

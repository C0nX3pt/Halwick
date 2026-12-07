import { Music, Volume2, X } from '@/ui/lucide';
import type { Settings } from '@/game/core/types';
import { Toggle } from '@/game/ui/Panel';
import { Range } from '@/ui/Range';
import { GAME_VERSION } from '@/game/config/version';
import { Crest } from './theme';
import { Btn, Div, P, Span } from '@/ui/web';

function Row({ icon: Icon, label, on, volume, onToggle, onVolume }: {
  icon: typeof Music; label: string; on: boolean; volume: number; onToggle: (v: boolean) => void; onVolume: (v: number) => void;
}) {
  return (
    <Div className="rounded-xl border border-royal-600 bg-royal-900/70 p-3">
      <Div className="flex items-center gap-3">
        <Icon size={18} className="shrink-0 text-gold-300" />
        <Span className="flex-1 text-sm font-extrabold text-parchment-100">{label}</Span>
        <Toggle on={on} onChange={onToggle} label={label} />
      </Div>
      {on && (
        <Range min={0} max={1} step={0.05} value={volume} onChange={onVolume} tone="gold" className="mt-2.5 w-full" label={`${label} volume`} />
      )}
    </Div>
  );
}

/** Application-wide options, shared by every adventure. */
export function AppSettingsDialog({ settings, onChange, onClose }: { settings: Settings; onChange: (patch: Partial<Settings>) => void; onClose: () => void }) {
  return (
    <Div className="absolute inset-0 z-30 flex items-center justify-center bg-royal-950/75 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-labelledby="app-settings-title" onClick={onClose}>
      <Div className="relative w-full max-w-[360px] animate-slideUp rounded-2xl border-2 border-gold-500 bg-gradient-to-b from-royal-800 to-royal-900 p-5 shadow-panel" onClick={(e) => e.stopPropagation()}>
        <Btn onClick={onClose} aria-label="Close" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-parchment-300 hover:bg-royal-700">
          <X size={16} />
        </Btn>
        <Div className="mb-4 flex items-center gap-3">
          <Crest size={36} />
          <Div>
            <P id="app-settings-title" className="font-display text-lg font-bold text-gold-200">Settings</P>
            <P className="text-[11px] font-semibold text-parchment-300">Applies to all adventures</P>
          </Div>
        </Div>
        <Div className="flex flex-col gap-2">
          <Row icon={Volume2} label="Sound effects" on={settings.sound} volume={settings.soundVolume} onToggle={(v) => onChange({ sound: v })} onVolume={(v) => onChange({ soundVolume: v })} />
          <Row icon={Music} label="Music" on={settings.music} volume={settings.musicVolume} onToggle={(v) => onChange({ music: v })} onVolume={(v) => onChange({ musicVolume: v })} />
        </Div>
        <P className="mt-4 text-center text-[10px] font-bold uppercase tracking-[0.2em] text-gold-300/60">{GAME_VERSION}</P>
      </Div>
    </Div>
  );
}

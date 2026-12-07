import { useState } from 'react';
import { BookOpen, ChevronLeft, Feather } from '@/ui/lucide';
import { TERRITORY, type TerritoryId } from '@/game/config/territories';
import { journalEntries } from '@/game/core/journal';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { Panel } from '@/game/ui/Panel';
import { Btn, Div, P, Span } from '@/ui/web';

/** The Historical Journal: every uncovered landmark story, in territory order. Reading marks it as read. */
export function JournalPanel({ onClose }: { onClose: () => void }) {
  const { engine } = useGame();
  useEngineVersion();
  const s = engine.state;
  const entries = journalEntries(s);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = openId ? entries.find((e) => e.id === openId) : undefined;
  if (open && !open.read) engine.readJournalEntry(open.id);

  if (!entries.length) {
    return (
      <Panel title="Journal" subtitle="Stories of the realm" icon={BookOpen} onClose={onClose}>
        <Div className="rounded-xl bg-white/55 p-4 text-center">
          <Feather size={22} className="mx-auto text-wood-400 mb-2" />
          <P className="text-sm font-bold text-wood-600">
            Historical discoveries will appear here as you explore the realm. Clear the overgrowth and see what the land remembers.
          </P>
        </Div>
      </Panel>
    );
  }

  if (openId) {
    const e = entries.find((x) => x.id === openId)!;
    return (
      <Panel title={e.name} subtitle={TERRITORY[e.territory].name} icon={BookOpen} onClose={onClose}>
        <Btn
          onClick={() => setOpenId(null)}
          className="inline-flex items-center gap-1 text-xs font-extrabold text-wood-600 mb-2 active:scale-95 transition"
        >
          <ChevronLeft size={14} /> All entries
        </Btn>
        <Div className="rounded-xl bg-white/55 p-3.5">
          <P className="text-sm font-bold text-wood-800 leading-relaxed">{e.note}</P>
        </Div>
        <P className="text-[11px] font-bold text-wood-400 mt-2 text-center">Every story you uncover is kept here, to reread whenever you like.</P>
      </Panel>
    );
  }

  let last: TerritoryId | null = null;
  return (
    <Panel title="Journal" subtitle={`${entries.length} ${entries.length === 1 ? 'story' : 'stories'} of the realm`} icon={BookOpen} onClose={onClose}>
      <Div className="flex flex-col gap-2">
        {entries.map((e) => {
          const header = e.territory !== last;
          last = e.territory;
          return (
            <Div key={e.id}>
              {header && (
                <P className="text-[11px] font-extrabold uppercase tracking-wider text-wood-500 mb-1.5 mt-1 first:mt-0">
                  {TERRITORY[e.territory].name}
                </P>
              )}
              <Btn
                onClick={() => setOpenId(e.id)}
                className={`w-full text-left rounded-xl px-3 py-2.5 flex items-center gap-2.5 transition active:scale-[0.98] ${
                  e.read ? 'bg-white/50' : 'bg-gold-100/80 border border-gold-300'
                }`}
              >
                <BookOpen size={16} className={e.read ? 'text-wood-400 shrink-0' : 'text-gold-600 shrink-0'} />
                <Span className="flex-1 min-w-0">
                  <Span className="block text-sm font-extrabold text-wood-800 leading-tight">{e.name}</Span>
                  <Span className="block text-[11px] font-bold text-wood-500 leading-tight">{TERRITORY[e.territory].name}</Span>
                </Span>
                {!e.read && (
                  <Span className="shrink-0 rounded-full bg-gold-400 text-wood-800 text-[9px] font-extrabold uppercase px-1.5 py-px">New</Span>
                )}
              </Btn>
            </Div>
          );
        })}
      </Div>
    </Panel>
  );
}

import { DISCOVERIES, type DiscoveryDef } from '@/game/config/discoveries';
import { TERRITORIES, type TerritoryId } from '@/game/config/territories';
import type { GameState } from './types';

/** Discoveries that carry a piece of history; the Journal lists each once uncovered. */
export const HISTORICAL: DiscoveryDef[] = DISCOVERIES.filter((d) => !!d.note);

const HISTORICAL_BY_TERRITORY = new Map<TerritoryId, DiscoveryDef[]>(
  TERRITORIES.map((t) => [t.id, HISTORICAL.filter((d) => d.territory === t.id)]),
);

export const historicalTotal = (territory: TerritoryId) => HISTORICAL_BY_TERRITORY.get(territory)!.length;

export const historicalFound = (s: GameState, territory: TerritoryId) =>
  HISTORICAL_BY_TERRITORY.get(territory)!.filter((d) => s.discoveries[d.id] === true).length;

export interface JournalEntry {
  id: string;
  territory: TerritoryId;
  name: string;
  note: string;
  read: boolean;
}

/** Uncovered historical entries in territory progression order; undiscovered history never appears. */
export function journalEntries(s: GameState): JournalEntry[] {
  const out: JournalEntry[] = [];
  for (const t of TERRITORIES) {
    for (const d of HISTORICAL_BY_TERRITORY.get(t.id)!) {
      if (s.discoveries[d.id] === true) out.push({ id: d.id, territory: t.id, name: d.name, note: d.note!, read: s.journalRead[d.id] === true });
    }
  }
  return out;
}

export const journalUnread = (s: GameState) => journalEntries(s).filter((e) => !e.read).length;

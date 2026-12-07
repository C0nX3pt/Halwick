import { TERRITORY_IDS } from '@/game/config/territories';
import type { Appearance } from '@/game/config/appearance';
import { createInitialState, defaultSettings, isRestorable, restoreSave, sanitizeCharacter, sanitizeSettings } from './save';
import type { CharacterInfo, GameState, Settings } from './types';

export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const SLOT_IDS = [1, 2, 3] as const;
export type SlotId = (typeof SLOT_IDS)[number];

export const LEGACY_SAVE_KEY = 'hearthvale.save';
export const APP_KEY = 'halwick.app';
export const slotKey = (slot: SlotId) => `halwick.adventure.${slot}`;

/** Shared by every adventure. Entitlements are reserved for future permanent unlocks such as Ad-Free. */
export interface AppData {
  version: 1;
  settings: Settings;
  entitlements: Record<string, true>;
}

export type SlotSummary =
  | { slot: SlotId; status: 'empty' }
  | { slot: SlotId; status: 'damaged' }
  | {
      slot: SlotId;
      status: 'occupied';
      name: string;
      appearance: Appearance;
      level: number;
      territoriesUnlocked: number;
      totalTerritories: number;
      playtimeSeconds: number;
      lastPlayed: number | null;
    };

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});
const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

function readJson(store: KeyValueStore, key: string): { found: boolean; value: unknown } {
  let text: string | null;
  try {
    text = store.getItem(key);
  } catch {
    return { found: false, value: null };
  }
  if (text === null) return { found: false, value: null };
  try {
    return { found: true, value: JSON.parse(text) };
  } catch {
    return { found: true, value: null };
  }
}

function writeJson(store: KeyValueStore, key: string, value: unknown) {
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function slotOccupied(store: KeyValueStore, slot: SlotId) {
  return readJson(store, slotKey(slot)).found;
}

export function summarizeSlot(store: KeyValueStore, slot: SlotId): SlotSummary {
  const { found, value } = readJson(store, slotKey(slot));
  if (!found) return { slot, status: 'empty' };
  if (!isRestorable(value)) return { slot, status: 'damaged' };
  const raw = obj(value);
  const { name, appearance } = sanitizeCharacter(raw.character);
  const territories = obj(raw.territories);
  return {
    slot,
    status: 'occupied',
    name,
    appearance,
    level: Math.max(1, Math.floor(num(obj(obj(raw.skills).character).level, 1))),
    territoriesUnlocked: TERRITORY_IDS.filter((id) => id === 'home' || obj(territories[id]).unlocked === true).length,
    totalTerritories: TERRITORY_IDS.length,
    playtimeSeconds: Math.max(0, num(raw.worldTime, 0)),
    lastPlayed: typeof raw.savedAt === 'number' ? raw.savedAt : null,
  };
}

export const listSlots = (store: KeyValueStore) => SLOT_IDS.map((slot) => summarizeSlot(store, slot));

/** Restores an adventure with the shared app settings applied. Null for empty or unreadable slots. */
export function readSlot(store: KeyValueStore, slot: SlotId): GameState | null {
  const { found, value } = readJson(store, slotKey(slot));
  if (!found || !isRestorable(value)) return null;
  const state = restoreSave(value);
  state.settings = loadAppData(store).settings;
  return state;
}

export function writeSlot(store: KeyValueStore, slot: SlotId, state: GameState) {
  const adventure: Partial<GameState> = { ...state };
  delete adventure.settings;
  return writeJson(store, slotKey(slot), { ...adventure, savedAt: Date.now() });
}

/** Starts a new adventure in an empty slot. Refuses to touch an occupied slot. */
export function createAdventure(store: KeyValueStore, slot: SlotId, character: CharacterInfo): GameState | null {
  if (slotOccupied(store, slot)) return null;
  const state = createInitialState(character);
  state.settings = loadAppData(store).settings;
  return writeSlot(store, slot, state) ? state : null;
}

export function deleteSlot(store: KeyValueStore, slot: SlotId) {
  try {
    store.removeItem(slotKey(slot));
  } catch {
    /* storage unavailable: nothing to remove */
  }
}

export function loadAppData(store: KeyValueStore): AppData {
  const raw = obj(readJson(store, APP_KEY).value);
  const ent: Record<string, true> = {};
  for (const [k, v] of Object.entries(obj(raw.entitlements))) if (v === true) ent[k] = true;
  return { version: 1, settings: raw.settings ? sanitizeSettings(raw.settings) : defaultSettings(), entitlements: ent };
}

export function saveAppSettings(store: KeyValueStore, settings: Settings) {
  return writeJson(store, APP_KEY, { ...loadAppData(store), settings: sanitizeSettings(settings) });
}

export type LegacyMigration = 'none' | 'migrated' | 'kept';

/**
 * Moves a pre-slot single save into the first empty slot (slot 1 on any normal install).
 * The original is only removed after the copy has been read back and matches.
 */
export function migrateLegacySave(store: KeyValueStore): LegacyMigration {
  const { found, value } = readJson(store, LEGACY_SAVE_KEY);
  if (!found) return 'none';
  if (!isRestorable(value)) return 'kept';
  const target = SLOT_IDS.find((s) => !slotOccupied(store, s));
  if (!target) return 'kept';

  const state = restoreSave(value);
  if (!readJson(store, APP_KEY).found) saveAppSettings(store, sanitizeSettings(obj(value).settings));
  if (!writeSlot(store, target, state)) return 'kept';

  const copy = readSlot(store, target);
  const same =
    copy !== null &&
    copy.gold === state.gold &&
    copy.worldTime === state.worldTime &&
    copy.skills.character.level === state.skills.character.level &&
    Object.keys(copy.buildings).length === Object.keys(state.buildings).length &&
    Object.values(copy.nodes).filter((n) => n.depleted).length === Object.values(state.nodes).filter((n) => n.depleted).length;
  if (!same) {
    deleteSlot(store, target);
    return 'kept';
  }
  try {
    store.removeItem(LEGACY_SAVE_KEY);
  } catch {
    /* the validated copy exists; leaving the original behind is harmless */
  }
  return 'migrated';
}

/** Persistent key-value storage (localStorage, provided on native by expo-sqlite), or a memory-only stand-in if it is unavailable. */
export function browserStore(): KeyValueStore {
  try {
    const ls = (globalThis as { localStorage?: Storage }).localStorage;
    if (!ls) throw new Error('no storage');
    const probe = 'halwick.probe';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return ls;
  } catch {
    const mem = new Map<string, string>();
    return { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v), removeItem: (k) => void mem.delete(k) };
  }
}

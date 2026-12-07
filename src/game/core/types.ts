import type { Appearance } from '@/game/config/appearance';
import type { BuildingId, Cost } from '@/game/config/buildings';
import type { ManufacturerKind, RecipeId } from '@/game/config/manufacturing';
import type { EquipmentInstance, EquipmentSlot, ToolType } from '@/game/config/equipment';
import type { ResourceId } from '@/game/config/resources';
import type { SkillId } from '@/game/config/skills';
import type { TerritoryId } from '@/game/config/world';

export type Inventory = Partial<Record<ResourceId, number>>;

export interface SkillProgress {
  level: number;
  xp: number;
}

export interface NodeRuntime {
  id: string;
  typeId: string;
  x: number;
  z: number;
  territory: TerritoryId;
  /** Units still to be handed out before depletion. */
  remaining: number;
  /** Units this node yields in its current life (fixed at spawn, includes yield bonuses). */
  total: number;
  /** Accumulated power dealt so far (out of durability). */
  progress: number;
  depleted: boolean;
  respawnAt: number | null;
}

export interface BuildingState {
  uid: string;
  defId: BuildingId;
  siteId: string;
  lots: number[];
  level: number;
}

export interface SiteState {
  lots: [string | null, string | null];
}

export type FarmStage = 'empty' | 'growing' | 'ready';

export interface FarmState {
  stage: FarmStage;
  plantedAt: number;
}

export interface LotState {
  contributed: Cost;
  prepared: boolean;
}

export interface RuinState {
  contributed: Cost;
  /** 0 = damaged, 1+ = restored level. */
  level: number;
}

export interface TerritoryState {
  unlocked: boolean;
  contributed: Cost;
}

export type SellSource = 'backpack' | 'storage' | 'both';

export interface ConnectionState {
  restored: boolean;
  contributed: Cost;
}

export interface PathState {
  /** Uncovered once every bit of growth on it is cleared. Never reverts. */
  found: boolean;
  built: boolean;
  contributed: Cost;
}

/** One production building (keyed by ruin id or building uid); its level lives on the ruin or building. */
export interface ManufactoryState {
  kind: ManufacturerKind;
  recipe: RecipeId;
  input: Inventory;
  output: Inventory;
  /** Finished units made from player deliveries that still award XP when collected (future automated goods never do). */
  manual: Inventory;
  /** 0..1 of the item in progress. */
  progress: number;
  /** Real time (ms) production was last processed up to. */
  lastProcessed: number;
  /** False once the player stopped production; only the player starts it again. */
  running: boolean;
  /** Stop as soon as the item in progress is finished. */
  stopRequested: boolean;
}

export interface KingdomStats {
  nodesCleared: number;
  buildingsBuilt: number;
  upgradesCompleted: number;
}

export interface Settings {
  sound: boolean;
  music: boolean;
  soundVolume: number;
  musicVolume: number;
  zoom: number;
}

export interface CharacterInfo {
  name: string;
  appearance: Appearance;
}

export interface StoryState {
  /** Conversations finished in this adventure; automatic ones never play twice. */
  done: Record<string, true>;
  /** One-time rewards and unlocks already granted. */
  flags: Record<string, true>;
  /** Active-play seconds left before the merchant arrives; null until the countdown starts. */
  merchantIn: number | null;
}

export interface GameState {
  version: number;
  character: CharacterInfo;
  worldTime: number;
  player: { x: number; z: number; rot: number };
  gold: number;
  backpack: Inventory;
  storage: Inventory;
  skills: Record<SkillId, SkillProgress>;
  equipment: EquipmentInstance[];
  loadout: Record<EquipmentSlot, string>;
  nodes: Record<string, NodeRuntime>;
  sites: Record<string, SiteState>;
  buildings: Record<string, BuildingState>;
  /** Keyed by farm id: the home farm structure or a restored farmland. */
  farms: Record<string, FarmState>;
  /** Keyed by `${siteId}:${lot}`. */
  lots: Record<string, LotState>;
  ruins: Record<string, RuinState>;
  /** Renewable gathering area levels (1 = base). */
  areas: Record<string, number>;
  travelPosts: Record<TerritoryId, boolean>;
  /** Partial deliveries toward builds, upgrades and repairs, keyed by `projectKey`. */
  projects: Record<string, Cost>;
  /** Optional secondary roads and bridges between two unlocked territories. */
  connections: Record<string, ConnectionState>;
  /** Optional cosmetic paving projects, keyed by path id. */
  paths: Record<string, PathState>;
  manufacturing: Record<string, ManufactoryState>;
  stats: KingdomStats;
  /** Hidden features uncovered by clearing, keyed by discovery id. Never reverts. */
  discoveries: Record<string, true>;
  /** Historical entries read in the Journal, keyed by discovery id. */
  journalRead: Record<string, true>;
  territories: Record<TerritoryId, TerritoryState>;
  story: StoryState;
  /** Runtime mirror of the app-wide settings; persisted separately from the adventure. */
  settings: Settings;
}

export type InteractionKind = 'depot' | 'merchant' | 'farm' | 'site' | 'gate' | 'ruin' | 'travelPost' | 'area' | 'future' | 'connection' | 'path' | 'npc';

export interface Interaction {
  kind: InteractionKind;
  id: string;
  x: number;
  z: number;
}

export type PlayerAction = 'idle' | 'walk' | 'chop' | 'mine' | 'pick';

export interface PlayerRuntime {
  action: PlayerAction;
  tool: ToolType | null;
  speed: number;
  /** 0..1 phase of the current strike, used by animation. */
  strikePhase: number;
  targetId: string | null;
}

export type GameEvent =
  | { type: 'float'; x: number; z: number; text: string; color: string; resource?: ResourceId | 'gold' | 'xp' }
  | { type: 'burst'; x: number; z: number; color: string; count: number; y?: number }
  | { type: 'hit'; nodeId: string }
  | { type: 'sfx'; name: SfxName }
  | { type: 'toast'; text: string; tone: 'info' | 'success' | 'warning' | 'level' }
  | { type: 'discover'; id: string; x: number; z: number }
  | { type: 'teleport' };

export type SfxName =
  | 'discover'
  | 'chop'
  | 'mine'
  | 'pick'
  | 'deplete'
  | 'deposit'
  | 'build'
  | 'upgrade'
  | 'levelup'
  | 'unlock'
  | 'coin'
  | 'plant'
  | 'harvest'
  | 'error'
  | 'travel'
  | 'tap';

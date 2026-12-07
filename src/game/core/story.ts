import { BALANCE } from '@/game/config/balance';
import { BANNER_DISCOVERY } from '@/game/config/discoveries';
import { CONVERSATIONS, STORY_ORDER, type ConversationId } from '@/game/config/dialogue';
import { EQUIPMENT, GIFT_PICKAXE } from '@/game/config/equipment';
import { HOME_TRAIL_POINTS, MERCHANT_SPOT } from '@/game/config/world';
import { isDiscovered } from './discovery';
import { bestOwned } from './loadout';
import { isRestored } from './rules';
import type { GameState, StoryState } from './types';

export const emptyStory = (): StoryState => ({ done: {}, flags: {}, merchantIn: null });

export { MERCHANT_SPOT };
/** He walks in along the old trail from the southern edge of Home. */
export const MERCHANT_ENTRY = { x: HOME_TRAIL_POINTS[0][0], z: HOME_TRAIL_POINTS[0][1] };

export const ownsPickaxe = (s: GameState) => s.equipment.some((e) => EQUIPMENT[e.defId]?.slot === 'pickaxe');

/** Hands over the Old Man's pickaxe unless any pickaxe is already owned. Safe to call repeatedly. */
export function grantPickaxe(s: GameState) {
  if (ownsPickaxe(s)) return false;
  const def = EQUIPMENT[GIFT_PICKAXE.defId];
  s.equipment.push({ uid: GIFT_PICKAXE.uid, defId: def.id, rarity: def.baseRarity, enhancement: 0, rolled: {} });
  s.loadout = bestOwned(s.equipment);
  return true;
}

/** Records a finished conversation and applies its one-time rewards. Idempotent. */
export function completeConversation(s: GameState, id: ConversationId) {
  if (CONVERSATIONS[id].repeatable) return;
  s.story.done[id] = true;
  if (id === 'opening') {
    s.story.flags.oldManStorage = true;
    grantPickaxe(s);
  }
}

/** Marks the whole introduction as already played, for adventures that began before it existed. */
export function skipIntroduction(s: GameState) {
  for (const id of STORY_ORDER) s.story.done[id] = true;
  s.story.flags.oldManStorage = true;
  s.story.merchantIn = 0;
}

export const tutorialComplete = (s: GameState) => s.story.done.tutorialEnd === true;
export const merchantArrived = (s: GameState) => s.story.done.merchant === true;
export const bannerDisplayed = (s: GameState) => s.story.done.banner === true;

/**
 * The hidden spot the Old Man has just pointed the player toward during the introduction, if any.
 * Cottage after the opening talk, then the depot once he mentions it; nothing afterwards.
 */
export function guidedDiscovery(s: GameState): string | null {
  const d = s.story.done;
  if (d.tutorialEnd || !d.opening) return null;
  if (!isDiscovered(s, 'd-home-cottage')) return 'd-home-cottage';
  if (d.cottageBuilt && !isDiscovered(s, 'd-home-depot')) return 'd-home-depot';
  return null;
}

/** What the Old Man wants to say when the player comes to him, if anything. */
export function oldManPending(s: GameState): ConversationId | null {
  const d = s.story.done;
  if (!d.opening) return 'opening';
  if (isRestored(s, 'home-market') && d.merchant && !d.tutorialEnd) return 'tutorialEnd';
  if (d.bannerThought && !d.banner) return 'banner';
  return null;
}

/** Conversations that start automatically when the player walks up to the Old Man. */
export const AUTO_AT_OLD_MAN: ConversationId[] = ['opening', 'tutorialEnd'];

/**
 * Milestone conversations that play wherever the player is. Milestones already overtaken
 * (e.g. the cottage built before the plot line could play) are quietly recorded instead.
 */
export function milestoneConversation(s: GameState): ConversationId | null {
  const d = s.story.done;
  if (!d.opening) return null;
  if (!d.plotFound && isDiscovered(s, 'd-home-cottage')) {
    if (!isRestored(s, 'home-cottage')) return 'plotFound';
    d.plotFound = true;
  }
  if (!d.cottageBuilt && isRestored(s, 'home-cottage')) return 'cottageBuilt';
  if (d.merchant && !d.marketFound && isDiscovered(s, 'd-home-market')) {
    if (!isRestored(s, 'home-market')) return 'marketFound';
    d.marketFound = true;
  }
  if (!d.bannerThought && isDiscovered(s, BANNER_DISCOVERY)) return 'bannerThought';
  return null;
}

/** Counts active play toward the merchant's arrival once the depot stands. Returns true when he should set out. */
export function tickMerchant(s: GameState, dt: number) {
  const st = s.story;
  if (st.done.merchant || !st.done.opening || !isRestored(s, 'home-depot')) return false;
  if (st.merchantIn === null) st.merchantIn = BALANCE.story.merchantDelay;
  st.merchantIn = Math.max(0, st.merchantIn - dt);
  return st.merchantIn <= 0;
}

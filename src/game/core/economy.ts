import { BALANCE } from '@/game/config/balance';
import type { Cost } from '@/game/config/buildings';
import { equipmentStat, type EquipmentSlot } from '@/game/config/equipment';
import type { ResourceId } from '@/game/config/resources';
import { bonusTotal } from './bonuses';
import { costEntries, take, usedCapacity } from './inventory';
import type { GameState } from './types';

export function storageCapacity(s: GameState) {
  return BALANCE.inventory.storageBaseCapacity + bonusTotal(s, 'storage');
}

export function equipped(s: GameState, slot: EquipmentSlot) {
  return s.equipment.find((e) => e.uid === s.loadout[slot]);
}

export function backpackCapacity(s: GameState) {
  return equipmentStat(equipped(s, 'backpack'), 'capacity') + bonusTotal(s, 'backpack');
}

export function backpackFree(s: GameState) {
  return Math.max(0, backpackCapacity(s) - usedCapacity(s.backpack));
}

export function storageFree(s: GameState) {
  return Math.max(0, storageCapacity(s) - usedCapacity(s.storage));
}

/** Resources available for spending: shared storage plus whatever the player carries. */
export function available(s: GameState, key: ResourceId | 'gold') {
  if (key === 'gold') return s.gold;
  return (s.storage[key] ?? 0) + (s.backpack[key] ?? 0);
}

export function canAfford(s: GameState, cost: Cost) {
  return costEntries(cost).every(([k, v]) => available(s, k) >= v);
}

/** Spends from storage first, then backpack. Caller must check canAfford. */
export function spend(s: GameState, key: ResourceId | 'gold', amount: number) {
  if (key === 'gold') {
    const n = Math.min(s.gold, amount);
    s.gold -= n;
    return n;
  }
  const a = take(s.storage, key, amount);
  return a + take(s.backpack, key, amount - a);
}

export function pay(s: GameState, cost: Cost) {
  for (const [k, v] of costEntries(cost)) spend(s, k, v);
}

/** Remaining amounts still needed to complete `cost`, given what has been contributed. */
export function remainingCost(cost: Cost, contributed: Cost): Cost {
  const out: Cost = {};
  for (const [k, v] of costEntries(cost)) {
    const left = v - (contributed[k] ?? 0);
    if (left > 0) out[k] = left;
  }
  return out;
}

/** A custom delivery of one resource; omitted means "everything available". */
export interface DeliveryPick {
  key: ResourceId | 'gold';
  amount: number;
}

/** Moves outstanding cost into `contributed`, never more than is still needed. Returns units moved. */
export function contributeTowards(s: GameState, cost: Cost, contributed: Cost, pick?: DeliveryPick) {
  let moved = 0;
  for (const [k, left] of costEntries(remainingCost(cost, contributed))) {
    if (pick && pick.key !== k) continue;
    const cap = pick ? Math.max(0, Math.floor(pick.amount)) : left;
    const n = spend(s, k, Math.min(left, cap, available(s, k)));
    if (n > 0) {
      contributed[k] = (contributed[k] ?? 0) + n;
      moved += n;
    }
  }
  return moved;
}

export const isCovered = (cost: Cost, contributed: Cost) => costEntries(remainingCost(cost, contributed)).length === 0;

/** Puts resources in the backpack, overflowing into storage. Returns units that did not fit. */
export function receive(s: GameState, id: ResourceId, amount: number) {
  const toPack = Math.min(amount, backpackFree(s));
  s.backpack[id] = (s.backpack[id] ?? 0) + toPack;
  const rest = amount - toPack;
  const toStore = Math.min(rest, storageFree(s));
  s.storage[id] = (s.storage[id] ?? 0) + toStore;
  return rest - toStore;
}

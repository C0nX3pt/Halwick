import type { Cost } from '@/game/config/buildings';
import { RESOURCES, RESOURCE_IDS, type ResourceId } from '@/game/config/resources';
import type { Inventory } from './types';

export function usedCapacity(inv: Inventory) {
  let total = 0;
  for (const id of RESOURCE_IDS) total += (inv[id] ?? 0) * RESOURCES[id].weight;
  return total;
}

export function add(inv: Inventory, id: ResourceId, amount: number) {
  inv[id] = (inv[id] ?? 0) + amount;
}

export function take(inv: Inventory, id: ResourceId, amount: number) {
  const have = inv[id] ?? 0;
  const n = Math.min(have, amount);
  inv[id] = have - n;
  return n;
}

export function costEntries(cost: Cost) {
  return Object.entries(cost).filter(([, v]) => (v ?? 0) > 0) as [ResourceId | 'gold', number][];
}

import type { SkillId } from './skills';

export type EquipmentSlot = 'axe' | 'pickaxe' | 'backpack';
export type ToolType = 'axe' | 'pickaxe' | 'hand';
export type MaterialTier = 'stone' | 'copper' | 'iron' | 'steel' | 'mithril';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

/** Order used for tool requirement checks. */
export const TIER_RANK: Record<MaterialTier, number> = { stone: 1, copper: 2, iron: 3, steel: 4, mithril: 5 };
export const TIER_NAME: Record<MaterialTier, string> = { stone: 'Stone', copper: 'Copper', iron: 'Iron', steel: 'Steel', mithril: 'Mithril' };

export interface EquipmentAttributes {
  power?: number;
  speed?: number;
  capacity?: number;
}

export interface EquipmentDef {
  id: string;
  name: string;
  slot: EquipmentSlot;
  tier: MaterialTier;
  baseRarity: Rarity;
  base: EquipmentAttributes;
  /** Range of randomized bonus rolls for future loot drops. */
  randomAttributeRanges?: Partial<Record<keyof EquipmentAttributes, [number, number]>>;
  maxEnhancement: number;
  requirement?: { skill: SkillId; level: number };
}

/** Owned copy of an equipment definition. Rolls & enhancement are future-ready. */
export interface EquipmentInstance {
  uid: string;
  defId: string;
  rarity: Rarity;
  enhancement: number;
  rolled: EquipmentAttributes;
}

export const TOOL_POWER: Record<'stone' | 'copper' | 'iron', number> = { stone: 5, copper: 15, iron: 35 };

const tool = (id: string, name: string, slot: 'axe' | 'pickaxe', tier: 'stone' | 'copper' | 'iron'): EquipmentDef => ({
  id, name, slot, tier, baseRarity: 'common', base: { power: TOOL_POWER[tier], speed: 1 }, maxEnhancement: 0,
});

export const EQUIPMENT: Record<string, EquipmentDef> = {
  stoneAxe: tool('stoneAxe', 'Stone Axe', 'axe', 'stone'),
  stonePickaxe: tool('stonePickaxe', 'Stone Pickaxe', 'pickaxe', 'stone'),
  copperAxe: tool('copperAxe', 'Copper Axe', 'axe', 'copper'),
  copperPickaxe: tool('copperPickaxe', 'Copper Pickaxe', 'pickaxe', 'copper'),
  ironAxe: tool('ironAxe', 'Iron Axe', 'axe', 'iron'),
  ironPickaxe: tool('ironPickaxe', 'Iron Pickaxe', 'pickaxe', 'iron'),
  basicBackpack: {
    id: 'basicBackpack', name: 'Basic Backpack', slot: 'backpack', tier: 'stone', baseRarity: 'common',
    base: { capacity: 100 }, maxEnhancement: 0,
  },
};

/** New adventures arrive with an axe and a backpack; the pickaxe is the Old Man's gift. */
export const STARTING_LOADOUT: Partial<Record<EquipmentSlot, string>> = {
  axe: 'stoneAxe',
  backpack: 'basicBackpack',
};

export const GIFT_PICKAXE = { uid: 'eq-pickaxe', defId: 'stonePickaxe' };

export function equipmentStat(inst: EquipmentInstance | undefined, key: keyof EquipmentAttributes): number {
  if (!inst) return 0;
  const def = EQUIPMENT[inst.defId];
  return (def?.base[key] ?? 0) + (inst.rolled[key] ?? 0);
}

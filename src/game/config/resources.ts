export type ResourceId =
  | 'wood'
  | 'stone'
  | 'wheatSeeds'
  | 'wheat'
  | 'oakWood'
  | 'limestone'
  | 'copperOre'
  | 'hardwood'
  | 'ironOre'
  | 'berries'
  | 'planks'
  | 'oakPlanks'
  | 'copperIngot';

export type ResourceCategory = 'wood' | 'stone' | 'metal' | 'food' | 'manufactured' | 'artifact';

/** Display order of inventory groups; empty groups are hidden. */
export const CATEGORIES: { id: ResourceCategory; name: string }[] = [
  { id: 'wood', name: 'Wood' },
  { id: 'stone', name: 'Stone and Minerals' },
  { id: 'metal', name: 'Metals and Ores' },
  { id: 'food', name: 'Food and Agriculture' },
  { id: 'manufactured', name: 'Manufactured Materials' },
  { id: 'artifact', name: 'Historical Artifacts' },
];

export interface ResourceDef {
  id: ResourceId;
  name: string;
  category: ResourceCategory;
  color: string;
  /** Units of backpack/storage capacity consumed per item. */
  weight: number;
}

export const RESOURCES: Record<ResourceId, ResourceDef> = {
  wood: { id: 'wood', category: 'wood', name: 'Wood', color: '#b07a45', weight: 1 },
  stone: { id: 'stone', category: 'stone', name: 'Stone', color: '#9aa3a8', weight: 1 },
  wheatSeeds: { id: 'wheatSeeds', category: 'food', name: 'Wheat Seeds', color: '#c9b26a', weight: 1 },
  wheat: { id: 'wheat', category: 'food', name: 'Wheat', color: '#e8c25a', weight: 1 },
  oakWood: { id: 'oakWood', category: 'wood', name: 'Oakwood', color: '#8a5a2e', weight: 1 },
  limestone: { id: 'limestone', category: 'stone', name: 'Limestone', color: '#e4dcc2', weight: 1 },
  copperOre: { id: 'copperOre', category: 'metal', name: 'Copper Ore', color: '#d07a3e', weight: 1 },
  hardwood: { id: 'hardwood', category: 'wood', name: 'Hardwood', color: '#6b3424', weight: 1 },
  ironOre: { id: 'ironOre', category: 'metal', name: 'Iron Ore', color: '#6e7480', weight: 1 },
  berries: { id: 'berries', category: 'food', name: 'Berries', color: '#b8324a', weight: 1 },
  planks: { id: 'planks', category: 'manufactured', name: 'Planks', color: '#d1a46a', weight: 1 },
  oakPlanks: { id: 'oakPlanks', category: 'manufactured', name: 'Oak Planks', color: '#9c6634', weight: 1 },
  copperIngot: { id: 'copperIngot', category: 'manufactured', name: 'Copper Ingot', color: '#c8743a', weight: 1 },
};

export const RESOURCE_IDS = Object.keys(RESOURCES) as ResourceId[];

/** Gold is a currency: it never occupies inventory capacity. */
export const CURRENCY = { gold: { name: 'Gold', color: '#e3b341' } };

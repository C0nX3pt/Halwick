import type { MaterialTier, ToolType } from './equipment';
import type { ResourceId } from './resources';
import type { SkillId } from './skills';

export type NodeModel = 'pine' | 'largePine' | 'oak' | 'hardwood' | 'rock' | 'limestone' | 'copper' | 'iron' | 'wildWheat' | 'berryBush';
export type Technique = 'chop' | 'mine' | 'pick';

export interface NodeTypeDef {
  id: string;
  name: string;
  model: NodeModel;
  resource: ResourceId;
  /** Units yielded over the node's full durability (before yield bonuses). */
  quantity: number;
  /** Total power needed to deplete it. Hits = durability / power, no minimum. */
  durability: number;
  tool: ToolType;
  /** Minimum tool material tier; null = any tool (or bare hands). */
  requiredTier: MaterialTier | null;
  technique: Technique;
  /** Seconds between strikes at 1x speed. */
  interval: number;
  skill: SkillId;
  xpPerUnit: number;
  renewable: boolean;
  /** Respawn seconds for renewable nodes. */
  respawn: number;
  radius: number;
}

type Base = Omit<NodeTypeDef, 'id' | 'renewable' | 'respawn'>;

const chop = (name: string, model: NodeModel, resource: ResourceId, quantity: number, durability: number, requiredTier: MaterialTier, interval: number, xpPerUnit: number, radius: number): Base => ({
  name, model, resource, quantity, durability, tool: 'axe', requiredTier, technique: 'chop', interval, skill: 'woodcutting', xpPerUnit, radius,
});

const mine = (name: string, model: NodeModel, resource: ResourceId, quantity: number, durability: number, requiredTier: MaterialTier, interval: number, xpPerUnit: number, radius: number): Base => ({
  name, model, resource, quantity, durability, tool: 'pickaxe', requiredTier, technique: 'mine', interval, skill: 'mining', xpPerUnit, radius,
});

const BASE: Record<string, Base> = {
  pine: chop('Pine', 'pine', 'wood', 5, 10, 'stone', 0.5, 1, 0.7),
  largePine: chop('Large Pine', 'largePine', 'wood', 10, 25, 'stone', 0.55, 1, 0.95),
  oak: chop('Oak', 'oak', 'oakWood', 6, 45, 'stone', 0.6, 3, 1),
  hardwood: chop('Hardwood', 'hardwood', 'hardwood', 6, 120, 'stone', 0.7, 6, 1.05),
  rock: mine('Rock', 'rock', 'stone', 5, 15, 'stone', 0.6, 1, 0.8),
  limestone: mine('Limestone', 'limestone', 'limestone', 6, 60, 'stone', 0.65, 3, 0.9),
  copper: mine('Copper Vein', 'copper', 'copperOre', 5, 80, 'stone', 0.7, 5, 0.85),
  iron: mine('Iron Vein', 'iron', 'ironOre', 5, 150, 'stone', 0.75, 7, 0.9),
};

const RESPAWN: Record<string, number> = { pine: 45, largePine: 60, oak: 60, hardwood: 80, rock: 50, limestone: 60, copper: 75, iron: 90 };

const permanent = (id: string): NodeTypeDef => ({ ...BASE[id], id, renewable: false, respawn: 0 });
const renewable = (id: string, base: string): NodeTypeDef => ({ ...BASE[base], id, renewable: true, respawn: RESPAWN[base] });

const berry = (id: string, name: string, quantity: number, durability: number, respawn: number): NodeTypeDef => ({
  id, name, model: 'berryBush', resource: 'berries', quantity, durability, tool: 'hand', requiredTier: null, technique: 'pick',
  interval: 0.5, skill: 'farming', xpPerUnit: 1, renewable: true, respawn, radius: 0.6,
});

export const NODE_TYPES: Record<string, NodeTypeDef> = {
  pine: permanent('pine'),
  largePine: permanent('largePine'),
  oak: permanent('oak'),
  hardwood: permanent('hardwood'),
  rock: permanent('rock'),
  limestone: permanent('limestone'),
  copper: permanent('copper'),
  iron: permanent('iron'),
  rPine: renewable('rPine', 'pine'),
  rOak: renewable('rOak', 'oak'),
  rHardwood: renewable('rHardwood', 'hardwood'),
  rRock: renewable('rRock', 'rock'),
  rLimestone: renewable('rLimestone', 'limestone'),
  rCopper: renewable('rCopper', 'copper'),
  rIron: renewable('rIron', 'iron'),
  wildWheat: {
    id: 'wildWheat', name: 'Wild Wheat', model: 'wildWheat', resource: 'wheatSeeds', quantity: 3, durability: 2,
    tool: 'hand', requiredTier: null, technique: 'pick', interval: 0.45, skill: 'farming', xpPerUnit: 2,
    renewable: true, respawn: 40, radius: 0.45,
  },
  // PROVISIONAL: berry pick time, yield and regrowth pending the balancing phase.
  rBerry: berry('rBerry', 'Berry Bush', 4, 4, 55),
};

/** Phase 1 node type ids, mapped onto their Phase 1B equivalents. */
export const LEGACY_NODE_TYPES: Record<string, string> = {
  oldOak: 'largePine', oldPine: 'pine', youngPine: 'rPine', boulder: 'rock', quarryRock: 'rRock', wildWheat: 'wildWheat',
};

/** Power of bare hands for nodes without a tool requirement. */
export const HAND_POWER = 5;

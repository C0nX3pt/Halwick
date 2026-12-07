import { Anvil, Cherry, Rows3, Coins, Cuboid, Gem, Layers, Mountain, Sparkles, Sprout, TreeDeciduous, TreePine, Trees, Wheat, type LucideIcon } from '@/ui/lucide';
import type { Cost } from '@/game/config/buildings';
import { RESOURCES, type ResourceId } from '@/game/config/resources';
import { costEntries } from '@/game/core/inventory';
import { Div, Span } from '@/ui/web';

export const RESOURCE_ICON: Record<ResourceId | 'gold' | 'xp', LucideIcon> = {
  wood: TreePine,
  stone: Mountain,
  wheatSeeds: Sprout,
  wheat: Wheat,
  oakWood: TreeDeciduous,
  limestone: Layers,
  copperOre: Gem,
  hardwood: Trees,
  ironOre: Anvil,
  berries: Cherry,
  planks: Rows3,
  oakPlanks: Rows3,
  copperIngot: Cuboid,
  gold: Coins,
  xp: Sparkles,
};

export const RESOURCE_TINT: Record<ResourceId | 'gold' | 'xp', string> = {
  wood: '#9a6f48',
  stone: '#7d8489',
  wheatSeeds: '#5d8f42',
  wheat: '#c99a2e',
  oakWood: '#8a5a2e',
  limestone: '#a8996c',
  copperOre: '#c0662c',
  hardwood: '#6b3424',
  ironOre: '#5d636e',
  berries: '#b8324a',
  planks: '#a8743e',
  oakPlanks: '#7a4a24',
  copperIngot: '#b0602a',
  gold: '#c99a2e',
  xp: '#4c97bd',
};

export function resourceName(id: ResourceId | 'gold') {
  return id === 'gold' ? 'Gold' : RESOURCES[id].name;
}

export function ResourceBadge({ id, size = 16 }: { id: ResourceId | 'gold' | 'xp'; size?: number }) {
  const Icon = RESOURCE_ICON[id];
  return (
    <Span
      className="inline-flex items-center justify-center rounded-full shrink-0"
      style={{ width: size + 10, height: size + 10, background: `${RESOURCE_TINT[id]}22` }}
    >
      <Icon size={size} strokeWidth={2.4} color={RESOURCE_TINT[id]} />
    </Span>
  );
}

/** Cost list that marks each line green when affordable, red when short. */
export function CostList({ cost, have }: { cost: Cost; have: (k: ResourceId | 'gold') => number }) {
  return (
    <Div className="flex flex-wrap gap-2">
      {costEntries(cost).map(([k, v]) => {
        const ok = have(k) >= v;
        return (
          <Span
            key={k}
            className={`inline-flex items-center gap-1 rounded-full pl-0.5 pr-2.5 py-0.5 text-sm font-extrabold ${
              ok ? 'bg-moss-100 text-moss-700' : 'bg-ember-100 text-ember-700'
            }`}
          >
            <ResourceBadge id={k} size={13} />
            {v}
          </Span>
        );
      })}
    </Div>
  );
}

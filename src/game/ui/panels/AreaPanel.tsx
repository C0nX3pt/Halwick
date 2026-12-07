import { Mountain, TreePine } from '@/ui/lucide';
import { AREA, areaUpgradeCost, describeArea } from '@/game/config/areas';
import { NODE_TYPES } from '@/game/config/nodeTypes';
import { TERRITORY } from '@/game/config/territories';
import { projectKey } from '@/game/core/projects';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { Panel } from '@/game/ui/Panel';
import { ProjectFunding } from './Contribution';
import { Div, P } from '@/ui/web';

export function AreaPanel({ areaId, onClose }: { areaId: string; onClose: () => void }) {
  const { engine } = useGame();
  useEngineVersion();
  const s = engine.state;
  const def = AREA[areaId];
  if (!def) return null;
  const level = s.areas[areaId] ?? 1;
  const maxed = level >= def.prototypeMaxLevel;
  const cost = areaUpgradeCost(def, level + 1);
  const node = NODE_TYPES[def.nodeType];

  return (
    <Panel
      title={def.name}
      subtitle={`${TERRITORY[def.territory].name} · Level ${level} of ${def.maxLevel}`}
      icon={def.ground === 'woodland' ? TreePine : Mountain}
      onClose={onClose}
    >
      <P className="text-sm mb-3">{node.name} nodes regrow here after you gather them. Upgrading adds more nodes and makes them richer.</P>
      <Div className="rounded-xl bg-white/50 p-3 mb-3">
        <P className="text-[11px] font-extrabold uppercase tracking-wider text-wood-500">Now</P>
        <P className="text-sm font-bold text-wood-800">{describeArea(def, level)}</P>
        {!maxed && (
          <>
            <P className="text-[11px] font-extrabold uppercase tracking-wider text-moss-600 mt-2">Level {level + 1}</P>
            <P className="text-sm font-bold text-moss-700">{describeArea(def, level + 1)}</P>
          </>
        )}
      </Div>
      {maxed ? (
        <P className="text-sm font-extrabold text-moss-600 text-center py-2">Prototype maximum level reached</P>
      ) : (
        <ProjectFunding
          s={s}
          cost={cost}
          contributed={s.projects[projectKey.area(areaId, level + 1)] ?? {}}
          variant="moss"
          onDeliver={(p) => engine.upgradeArea(areaId, p)}
        />
      )}
    </Panel>
  );
}

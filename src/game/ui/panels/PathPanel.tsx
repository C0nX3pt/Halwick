import { Footprints } from '@/ui/lucide';
import { PATH_PROJECT, pathCost, type PathStyle } from '@/game/config/paths';
import { TERRITORY } from '@/game/config/territories';
import { useEngineVersion, useGame } from '@/game/GameContext';
import { Panel } from '@/game/ui/Panel';
import { ProjectFunding } from './Contribution';
import { P } from '@/ui/web';

const STYLE_LABEL: Record<PathStyle, string> = { cobble: 'Cobblestone path', rustic: 'Rustic stone path', timber: 'Timber walkway' };

export function PathPanel({ pathId, onClose }: { pathId: string; onClose: () => void }) {
  const { engine } = useGame();
  useEngineVersion();
  const s = engine.state;
  const def = PATH_PROJECT[pathId];
  const ps = s.paths[pathId];
  if (!def || !ps) return null;
  return (
    <Panel title={def.name} subtitle={`${STYLE_LABEL[def.style]} · ${TERRITORY[def.territory].name}`} icon={Footprints} onClose={onClose}>
      <P className="text-sm mb-3">
        An old way worn into the ground, now bare after your clearing. Paving it is optional and purely for looks; you can already walk it freely.
      </P>
      <ProjectFunding s={s} cost={pathCost(def)} contributed={ps.contributed} variant="moss" label="Deliver materials" onDeliver={(p) => engine.buildPath(pathId, p)} />
    </Panel>
  );
}

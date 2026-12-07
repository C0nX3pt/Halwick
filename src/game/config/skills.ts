export type SkillId =
  | 'character'
  | 'woodcutting'
  | 'mining'
  | 'farming'
  | 'fishing'
  | 'hunting'
  | 'foraging'
  | 'crafting'
  | 'construction';

export interface SkillDef {
  id: SkillId;
  name: string;
  enabled: boolean;
  /** Gathering speed bonus per level above 1 (0.03 = +3%). */
  speedBonusPerLevel: number;
  /** Bonus yield chance per level above 1. */
  yieldBonusPerLevel: number;
}

export const SKILLS: Record<SkillId, SkillDef> = {
  character: { id: 'character', name: 'Character', enabled: true, speedBonusPerLevel: 0, yieldBonusPerLevel: 0 },
  woodcutting: { id: 'woodcutting', name: 'Woodcutting', enabled: true, speedBonusPerLevel: 0.04, yieldBonusPerLevel: 0 },
  mining: { id: 'mining', name: 'Mining', enabled: true, speedBonusPerLevel: 0.04, yieldBonusPerLevel: 0 },
  farming: { id: 'farming', name: 'Farming', enabled: true, speedBonusPerLevel: 0, yieldBonusPerLevel: 0.05 },
  fishing: { id: 'fishing', name: 'Fishing', enabled: false, speedBonusPerLevel: 0.04, yieldBonusPerLevel: 0 },
  hunting: { id: 'hunting', name: 'Hunting', enabled: false, speedBonusPerLevel: 0.04, yieldBonusPerLevel: 0 },
  foraging: { id: 'foraging', name: 'Foraging', enabled: false, speedBonusPerLevel: 0.04, yieldBonusPerLevel: 0 },
  crafting: { id: 'crafting', name: 'Crafting', enabled: false, speedBonusPerLevel: 0, yieldBonusPerLevel: 0 },
  construction: { id: 'construction', name: 'Construction', enabled: false, speedBonusPerLevel: 0, yieldBonusPerLevel: 0 },
};

export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
export const ACTIVE_SKILLS = SKILL_IDS.filter((id) => SKILLS[id].enabled);

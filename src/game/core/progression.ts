import { XP_CURVE, xpToNext } from '@/game/config/balance';
import type { SkillProgress } from './types';

/** Adds XP and returns how many levels were gained. */
export function addXp(p: SkillProgress, amount: number): number {
  let gained = 0;
  p.xp += amount;
  while (p.level < XP_CURVE.maxLevel && p.xp >= xpToNext(p.level)) {
    p.xp -= xpToNext(p.level);
    p.level += 1;
    gained += 1;
  }
  if (p.level >= XP_CURVE.maxLevel) p.xp = 0;
  return gained;
}

export function levelProgress(p: SkillProgress) {
  if (p.level >= XP_CURVE.maxLevel) return 1;
  return p.xp / xpToNext(p.level);
}

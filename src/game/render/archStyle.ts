import type * as THREE from 'three';
import { MAT } from '@/game/render/assets';

/** Roof covering by stage: patched thatch, then shingles, then tile or slate. Variant picks a natural shade. */
export function roofFor(stage: number, variant: number, family: 'warm' | 'slate' = 'warm'): THREE.Material {
  const odd = variant % 2 === 1;
  if (stage === 0) return odd ? MAT.thatchDark : MAT.thatch;
  if (stage === 1) return odd ? MAT.shingleDark : MAT.shingle;
  if (family === 'slate') return odd ? MAT.slate : MAT.slateBlue;
  if (stage === 2) return variant < 2 ? MAT.shingle : MAT.tileRed;
  return odd ? MAT.tileRedDark : stage === 4 ? MAT.slate : MAT.tileRed;
}

export const timberFor = (stage: number) => (stage === 0 ? MAT.timberRough : stage === 4 ? MAT.timberDark : MAT.timber);
export const plinthHeight = (stage: number) => [0.24, 0.3, 0.38, 0.44, 0.5][stage];

export type BodyType = 'male' | 'female';

/** Cosmetic only: every field is an index into the option lists below. */
export interface Appearance {
  body: BodyType;
  hair: number;
  hairColor: number;
  face: number;
  eyes: number;
  eyeColor: number;
  skin: number;
}

export interface Swatch {
  name: string;
  color: string;
}

export const BODY_TYPES: { id: BodyType; name: string }[] = [
  { id: 'male', name: 'Male' },
  { id: 'female', name: 'Female' },
];

export const HAIRSTYLES: Record<BodyType, string[]> = {
  male: ['Tousled', 'Cropped', 'Swept', 'Topknot', 'Shaggy'],
  female: ['Long', 'Braid', 'Bun', 'Ponytail', 'Bob'],
};

export const HAIR_COLORS: Swatch[] = [
  { name: 'Chestnut', color: '#6b4426' },
  { name: 'Raven', color: '#2a211c' },
  { name: 'Auburn', color: '#9a4a26' },
  { name: 'Wheat', color: '#d9b45a' },
  { name: 'Ash', color: '#b9b2a6' },
];

export const FACES: Record<BodyType, string[]> = {
  male: ['Plain', 'Freckled', 'Rosy', 'Mustache', 'Beard'],
  female: ['Plain', 'Freckled', 'Rosy', 'Beauty Mark', 'Bold Brows'],
};

export const EYE_STYLES = ['Round', 'Wide', 'Narrow', 'Bright', 'Sleepy'];

export const EYE_COLORS: Swatch[] = [
  { name: 'Umber', color: '#3e2b1e' },
  { name: 'Hazel', color: '#7a5a2a' },
  { name: 'Green', color: '#3f7a3a' },
  { name: 'Blue', color: '#3a6fa8' },
  { name: 'Grey', color: '#6d7378' },
];

export const SKIN_TONES: Swatch[] = [
  { name: 'Fair', color: '#f6d2b0' },
  { name: 'Light', color: '#f0c39a' },
  { name: 'Tan', color: '#d9a273' },
  { name: 'Bronze', color: '#b07a4f' },
  { name: 'Deep', color: '#7d5236' },
];

export const OPTION_COUNT = 5;

/** Matches the original villager look so migrated adventures keep their familiar hero. */
export const DEFAULT_APPEARANCE: Appearance = { body: 'male', hair: 0, hairColor: 0, face: 0, eyes: 0, eyeColor: 0, skin: 1 };

export const DEFAULT_NAME = 'Settler';
export const NAME_MAX = 16;

const index = (v: unknown, fallback: number) =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < OPTION_COUNT ? v : fallback;

export function sanitizeAppearance(v: unknown): Appearance {
  const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  const d = DEFAULT_APPEARANCE;
  return {
    body: o.body === 'female' ? 'female' : 'male',
    hair: index(o.hair, d.hair),
    hairColor: index(o.hairColor, d.hairColor),
    face: index(o.face, d.face),
    eyes: index(o.eyes, d.eyes),
    eyeColor: index(o.eyeColor, d.eyeColor),
    skin: index(o.skin, d.skin),
  };
}

/** Letters, digits, spaces, apostrophes and hyphens; trimmed and collapsed. Empty when nothing usable is left. */
export function cleanName(v: unknown): string {
  if (typeof v !== 'string') return '';
  return v
    .replace(/[^\p{L}\p{N} '-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NAME_MAX)
    .trim();
}

export function randomAppearance(rand: () => number = Math.random): Appearance {
  const pick = () => Math.floor(rand() * OPTION_COUNT);
  return { body: rand() < 0.5 ? 'male' : 'female', hair: pick(), hairColor: pick(), face: pick(), eyes: pick(), eyeColor: pick(), skin: pick() };
}

/**
 * Translates the web build's Tailwind class strings into what React Native + NativeWind can render.
 *
 * NativeWind handles ordinary utilities (spacing, colours, borders, sizing). This module deals with the parts of the
 * web markup that have no native equivalent: inherited text styles, `flex` meaning "row", CSS grid, gradients,
 * the project's custom component classes (.chip, .btn-gold, ...), safe-area padding, box shadows and :active states.
 *
 * Classes emitted here must appear literally in this file so Tailwind's scanner generates them:
 * flex-row flex-col flex-wrap items-center justify-center self-center self-start absolute hidden
 */
import type { TextStyle, ViewStyle } from 'react-native';
import palette from './palette';

const PALETTE = palette as Record<string, Record<number, string>>;

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

export type Grad = { colors: string[]; start: { x: number; y: number }; end: { x: number; y: number } };

export interface Parsed {
  /** Classes NativeWind can apply to the View. */
  view: string;
  /** Inheritable text classes (colour, size, weight, case, alignment...). */
  text: string[];
  /** Extra inline style computed here (shadows, custom component looks). */
  style: ViewStyle;
  gradient: Grad | null;
  radius: number;
  isFlex: boolean;
  isCol: boolean;
  grid: { cols: (number | 'fr' | 'auto')[]; gapX: number; gapY: number } | null;
  scroll: boolean;
  pointer: 'none' | 'auto' | null;
  active: { scale?: number; y?: number };
  disabledOpacity: number | null;
  safe: { top: boolean; bottom: boolean; x: boolean };
  truncate: boolean;
  block: boolean;
  colSpan: number;
  justifySelfEnd: boolean;
}

const SIZES: Record<string, number> = { xs: 12, sm: 14, base: 16, lg: 18, xl: 20, '2xl': 24, '3xl': 30 };
const RADII: Record<string, number> = { none: 0, sm: 2, '': 4, md: 6, lg: 8, xl: 12, '2xl': 16, '3xl': 24, full: 9999 };

/** Resolves `wood-700`, `gold-300/80`, `black/40`, `white`, `transparent`, or an arbitrary `[#hex]` to a CSS colour. */
export function resolveColor(token: string): string | null {
  const [name, op] = token.split('/');
  const alpha = op !== undefined ? Number(op) / 100 : 1;
  let hex: string | null = null;
  if (name === 'transparent') return 'transparent';
  if (name === 'white') hex = '#ffffff';
  else if (name === 'black') hex = '#000000';
  else if (name.startsWith('[') && name.endsWith(']')) hex = name.slice(1, -1);
  else {
    const m = /^([a-z]+)-(\d+)$/.exec(name);
    if (m && PALETTE[m[1]]?.[Number(m[2])]) hex = PALETTE[m[1]][Number(m[2])];
  }
  if (!hex) return null;
  if (alpha >= 1) return hex;
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

const TEXT_COLOR = /^text-(white|black|transparent|[a-z]+-\d+)(\/\d+)?$/;
const TEXT_SIZE = /^text-(xs|sm|base|lg|xl|2xl|3xl|\[\d+(\.\d+)?px\])$/;
const TEXT_ALIGN = /^text-(left|center|right)$/;
const FONT = /^font-(display|sans|heavy|normal|medium|semibold|bold|extrabold|black)$/;
const TEXT_MISC = /^(uppercase|lowercase|normal-case|italic|tabular-nums|underline|whitespace-nowrap)$/;
const TRACKING = /^tracking-/;
const LEADING = /^leading-/;

/** Category used to let a child's text class override the inherited one. */
export function textCategory(t: string): string {
  if (TEXT_SIZE.test(t)) return 'size';
  if (TEXT_ALIGN.test(t)) return 'align';
  if (TEXT_COLOR.test(t)) return 'color';
  if (/^font-(display|sans|heavy)$/.test(t)) return 'family';
  if (FONT.test(t)) return 'weight';
  if (/^(uppercase|lowercase|normal-case)$/.test(t)) return 'case';
  if (TRACKING.test(t)) return 'tracking';
  if (LEADING.test(t)) return 'leading';
  return t;
}

export function isTextClass(t: string) {
  return TEXT_COLOR.test(t) || TEXT_SIZE.test(t) || TEXT_ALIGN.test(t) || FONT.test(t) || TEXT_MISC.test(t) || TRACKING.test(t) || LEADING.test(t);
}

/** Inherited classes first, own classes win per category. */
export function mergeText(inherited: string[], own: string[]): string[] {
  if (!own.length) return inherited;
  const cats = new Set(own.map(textCategory));
  return [...inherited.filter((t) => !cats.has(textCategory(t))), ...own];
}

const STRIP = [
  /^(hover|focus|focus-visible|group-hover|md|sm|lg|first|last|placeholder|min-\[[^\]]+\]):/,
  /^(transition|duration-|ease-|animate-|cursor-|select-|touch-|outline-|backdrop-|blur|drop-shadow|accent-|group$|will-change|isolate|shadow-inner|ring)/,
  /^\[.*\]$/,
  /^(inline-block|inline|justify-self-)/,
  /^-?translate-[xy]-1\/2$/,
];

const CUSTOM: Record<string, { style: ViewStyle; text?: string; gradient?: string[]; radius?: number }> = {
  chip: {
    style: { borderWidth: 1.5, borderColor: 'rgba(201,154,46,0.7)' },
    gradient: ['rgba(70,48,30,0.92)', 'rgba(47,32,21,0.92)'],
  },
  parchment: { style: {}, gradient: ['#f8efdc', '#efdfbd'] },
  'wood-frame': {
    style: { borderWidth: 3, borderColor: '#5f4027', boxShadow: '0 0 0 2px #c99a2e, 0 0 0 4px #46301e, 0 18px 40px -10px rgba(31,21,13,0.7)' },
  },
  'btn-gold': {
    style: { borderWidth: 2, borderColor: '#7c5533', boxShadow: '0 3px 0 #5f4027' },
    text: 'text-wood-800',
    gradient: ['#efd07a', '#c99a2e'],
  },
  'btn-moss': {
    style: { borderWidth: 2, borderColor: '#355426', boxShadow: '0 3px 0 #355426' },
    text: 'text-parchment-50',
    gradient: ['#9fcb78', '#5d8f42'],
  },
  'btn-wood': {
    style: { borderWidth: 2, borderColor: '#46301e', boxShadow: '0 3px 0 #2f2015' },
    text: 'text-parchment-50',
    gradient: ['#9a6f48', '#7c5533'],
  },
  'btn-disabled': { style: { backgroundColor: '#d8ccb2', borderWidth: 2, borderColor: '#b48a62', opacity: 0.75 }, text: 'text-wood-500' },
};

const SHADOWS: Record<string, string> = {
  'shadow-chip': '0 3px 0 rgba(31,21,13,0.35), 0 6px 14px -6px rgba(31,21,13,0.5)',
  'shadow-panel': '0 10px 30px -8px rgba(31,21,13,0.55)',
  shadow: '0 1px 3px 0 rgba(0,0,0,0.1), 0 1px 2px -1px rgba(0,0,0,0.1)',
  'shadow-md': '0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)',
  'shadow-lg': '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)',
  'shadow-xl': '0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)',
  'shadow-2xl': '0 25px 50px -12px rgba(0,0,0,0.25)',
};

function spacing(v: string): number {
  if (v.startsWith('[')) return parseFloat(v.slice(1));
  if (v === 'px') return 1;
  return parseFloat(v) * 4;
}

function gridCols(v: string): (number | 'fr' | 'auto')[] {
  if (/^\d+$/.test(v)) return Array.from({ length: Number(v) }, () => 'fr');
  return v.slice(1, -1).split('_').map((c) => (c === 'auto' ? 'auto' : c.endsWith('fr') ? 'fr' : parseFloat(c)));
}

/** Pulls hex colours out of an arbitrary `bg-[radial-gradient(...)]` and approximates it top-to-bottom. */
function arbitraryGradient(v: string): string[] | null {
  const hexes = v.match(/#[0-9a-fA-F]{3,8}/g);
  return hexes && hexes.length > 1 ? hexes : null;
}

const cache = new Map<string, Parsed>();

export function parse(className: string | undefined): Parsed {
  const key = className ?? '';
  const hit = cache.get(key);
  if (hit) return hit;
  const view: string[] = [];
  const text: string[] = [];
  let style: ViewStyle = {};
  let gradient: Grad | null = null;
  let gradDir: 'b' | 't' | 'r' | 'l' = 'b';
  let from: string | null = null;
  let via: string | null = null;
  let to: string | null = null;
  let customGrad: string[] | null = null;
  let radius = 0;
  let isFlex = false;
  let isCol = false;
  let gridOn = false;
  let cols: (number | 'fr' | 'auto')[] | null = null;
  let gapX = 0;
  let gapY = 0;
  let scroll = false;
  let pointer: Parsed['pointer'] = null;
  const active: Parsed['active'] = {};
  let disabledOpacity: number | null = null;
  const safe = { top: false, bottom: false, x: false };
  let truncate = false;
  let block = false;
  let colSpan = 1;
  let justifySelfEnd = false;
  let mxAuto = false;
  let wFit = false;

  for (const t of key.split(/\s+/).filter(Boolean)) {
    if (t.startsWith('active:')) {
      const a = t.slice(7);
      const sc = /^scale-(\[([\d.]+)\]|(\d+))$/.exec(a);
      if (sc) active.scale = sc[2] ? Number(sc[2]) : Number(sc[3]) / 100;
      const ty = /^translate-y-\[?(\d+)(px)?\]?$/.exec(a);
      if (ty) active.y = Number(ty[1]);
      continue;
    }
    if (t.startsWith('disabled:')) {
      const o = /^disabled:opacity-(\d+)$/.exec(t);
      if (o) disabledOpacity = Number(o[1]) / 100;
      continue;
    }
    if (t === 'justify-self-end') justifySelfEnd = true;
    if (STRIP.some((r) => r.test(t)) && !t.startsWith('bg-[')) continue;
    if (t === 'truncate') { truncate = true; continue; }
    if (t === 'block') { block = true; continue; }
    if (t === 'sr-only') { view.push('hidden'); continue; }
    if (t === 'fixed') { view.push('absolute'); continue; }
    if (t === 'w-fit') { wFit = true; continue; }
    if (t === 'mx-auto') { mxAuto = true; continue; }
    if (t === 'flex' || t === 'inline-flex') { isFlex = true; continue; }
    if (t === 'flex-col') { isCol = true; isFlex = true; continue; }
    if (t === 'flex-row') { isFlex = true; continue; }
    if (t === 'grid') { gridOn = true; continue; }
    if (t === 'place-items-center') { view.push('items-center', 'justify-center'); continue; }
    if (t === 'overflow-y-auto' || t === 'overflow-auto') { scroll = true; continue; }
    if (t === 'pointer-events-none') { pointer = 'none'; continue; }
    if (t === 'pointer-events-auto') { pointer = 'auto'; continue; }
    if (t === 'safe-top') { safe.top = true; continue; }
    if (t === 'safe-bottom') { safe.bottom = true; continue; }
    if (t === 'safe-x') { safe.x = true; continue; }
    const gc = /^grid-cols-(.+)$/.exec(t);
    if (gc) { cols = gridCols(gc[1]); continue; }
    const cs = /^col-span-(\d+)$/.exec(t);
    if (cs) { colSpan = Number(cs[1]); continue; }
    const gap = /^gap-(x-|y-)?(.+)$/.exec(t);
    if (gap) {
      const n = spacing(gap[2]);
      if (gap[1] !== 'y-') gapX = n;
      if (gap[1] !== 'x-') gapY = n;
      view.push(t);
      continue;
    }
    if (CUSTOM[t]) {
      const c = CUSTOM[t];
      style = { ...style, ...c.style };
      if (c.text) text.push(c.text);
      if (c.gradient) customGrad = c.gradient;
      continue;
    }
    if (SHADOWS[t]) { style = { ...style, boxShadow: SHADOWS[t] }; continue; }
    if (t.startsWith('shadow-[')) { style = { ...style, boxShadow: t.slice(8, -1).replace(/_/g, ' ') }; continue; }
    if (t.startsWith('bg-[')) {
      const g = arbitraryGradient(t);
      if (g) customGrad = g;
      continue;
    }
    const gd = /^bg-gradient-to-([btrl])$/.exec(t);
    if (gd) { gradDir = gd[1] as typeof gradDir; continue; }
    const stop = /^(from|via|to)-(.+)$/.exec(t);
    if (stop) {
      const c = resolveColor(stop[2]);
      if (c) {
        if (stop[1] === 'from') from = c;
        else if (stop[1] === 'via') via = c;
        else to = c;
        continue;
      }
    }
    const rd = /^rounded(?:-(none|sm|md|lg|xl|2xl|3xl|full|\[(\d+(?:\.\d+)?)px\]))?$/.exec(t);
    if (rd) radius = rd[2] ? Number(rd[2]) : RADII[rd[1] ?? ''] ?? 0;
    if (/^rounded-\[\d+%\]$/.test(t)) { radius = 9999; view.push('rounded-full'); continue; }
    if (isTextClass(t)) { text.push(t); continue; }
    view.push(t);
  }

  if (from || to) {
    const colors = [from ?? 'transparent', ...(via ? [via] : []), to ?? 'transparent'];
    const dir = { b: [0, 0, 0, 1], t: [0, 1, 0, 0], r: [0, 0, 1, 0], l: [1, 0, 0, 0] }[gradDir];
    gradient = { colors, start: { x: dir[0], y: dir[1] }, end: { x: dir[2], y: dir[3] } };
  } else if (customGrad) {
    gradient = { colors: customGrad, start: { x: 0, y: 0 }, end: { x: 0, y: 1 } };
  }
  if (wFit) view.push(mxAuto ? 'self-center' : 'self-start');
  else if (mxAuto) view.push('mx-auto');

  const parsed: Parsed = {
    view: view.join(' '),
    text,
    style,
    gradient,
    radius,
    isFlex,
    isCol,
    grid: gridOn && cols ? { cols, gapX, gapY } : null,
    scroll,
    pointer,
    active,
    disabledOpacity,
    safe,
    truncate,
    block,
    colSpan,
    justifySelfEnd,
  };
  cache.set(key, parsed);
  return parsed;
}

/** Font file, letter spacing and line height for a merged list of text classes. */
export function textStyle(classes: string[]) {
  let family = 'Nunito_600SemiBold';
  let display = false;
  let weight = 'semibold';
  let size = 16;
  let trackingEm = 0;
  let leading: number | null = null;
  let tabular = false;
  for (const t of classes) {
    if (t === 'font-display') display = true;
    else if (t === 'font-sans') display = false;
    else if (t === 'font-heavy') weight = 'extrabold';
    else if (FONT.test(t)) weight = t.slice(5);
    const s = TEXT_SIZE.exec(t);
    if (s) size = s[1].startsWith('[') ? parseFloat(s[1].slice(1)) : SIZES[s[1]];
    const tr = /^tracking-(.+)$/.exec(t);
    if (tr) {
      const named: Record<string, number> = { tighter: -0.05, tight: -0.025, normal: 0, wide: 0.025, wider: 0.05, widest: 0.1 };
      trackingEm = tr[1].startsWith('[') ? parseFloat(tr[1].slice(1)) : named[tr[1]] ?? 0;
    }
    const ld = /^leading-(.+)$/.exec(t);
    if (ld) {
      const named: Record<string, number> = { none: 1, tight: 1.25, snug: 1.375, normal: 1.5, relaxed: 1.625, loose: 2 };
      const v = ld[1].startsWith('[') ? ld[1].slice(1, -1) : ld[1];
      leading = v.endsWith('px') ? -parseFloat(v) : named[v] ?? (parseFloat(v) || null);
    }
    if (t === 'tabular-nums') tabular = true;
  }
  if (display) family = 'Cinzel_700Bold';
  else if (weight === 'extrabold' || weight === 'black') family = 'Nunito_800ExtraBold';
  else if (weight === 'bold') family = 'Nunito_700Bold';
  const lineHeight = leading === null ? Math.round(size * (size >= 20 ? 1.4 : 1.45)) : leading < 0 ? -leading : Math.round(leading * size);
  let textAlign: TextStyle['textAlign'];
  let textTransform: TextStyle['textTransform'];
  let fontStyle: TextStyle['fontStyle'];
  let textDecorationLine: TextStyle['textDecorationLine'];
  for (const t of classes) {
    const a = TEXT_ALIGN.exec(t);
    if (a) textAlign = a[1] as TextStyle['textAlign'];
    if (t === 'uppercase') textTransform = 'uppercase';
    if (t === 'lowercase') textTransform = 'lowercase';
    if (t === 'normal-case') textTransform = 'none';
    if (t === 'italic') fontStyle = 'italic';
    if (t === 'underline') textDecorationLine = 'underline';
  }
  const style: Mutable<TextStyle> = {
    fontFamily: family,
    fontWeight: 'normal',
    fontSize: size,
    lineHeight,
    color: textColor(classes) ?? '#000000',
  };
  if (trackingEm) style.letterSpacing = trackingEm * size;
  if (tabular) style.fontVariant = ['tabular-nums'];
  if (textAlign) style.textAlign = textAlign;
  if (textTransform) style.textTransform = textTransform;
  if (fontStyle) style.fontStyle = fontStyle;
  if (textDecorationLine) style.textDecorationLine = textDecorationLine;
  return style;
}

export function textColor(classes: string[]): string | undefined {
  for (let i = classes.length - 1; i >= 0; i--) {
    const m = TEXT_COLOR.exec(classes[i]);
    if (m) return resolveColor(classes[i].slice(5)) ?? undefined;
  }
  return undefined;
}

/**
 * Web-like building blocks for the native UI: `Div`, `Span`, `P`, `Btn` and `Txt` accept the same Tailwind class
 * strings the web build used and render React Native views. See `tw.ts` for what gets translated and why.
 */
import { Children, Fragment, createContext, isValidElement, useContext, useState, type ReactElement, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mergeText, parse, textStyle, type Parsed } from './tw';

/** Inherited text classes, like CSS inheritance of colour/font from a parent element. */
export const TextCtx = createContext<string[]>([]);
/** True inside a `pointer-events-none` subtree, so overlays let touches through to the world below. */
export const NoTouchCtx = createContext(false);

type Mutable<T> = { -readonly [K in keyof T]: T[K] };
type WebStyle = StyleProp<ViewStyle> | (ViewStyle & { background?: string });

export interface BoxProps {
  className?: string;
  style?: WebStyle;
  children?: ReactNode;
  onClick?: (e: { stopPropagation(): void; preventDefault(): void }) => void;
  disabled?: boolean;
  [aria: string]: unknown;
}

const VIEW_OK_ON_TEXT = /^(-?m[trblxy]?-|opacity-|hidden$|self-)/;

function isBoxy(p: Parsed) {
  if (p.gradient || p.isFlex || p.grid || p.scroll || p.safe.top || p.safe.bottom || p.safe.x || Object.keys(p.style).length) return true;
  return p.view.split(' ').some((t) => t && !VIEW_OK_ON_TEXT.test(t));
}

/** Flattens fragments and drops nothing-nodes, like the DOM would. */
function flatten(children: ReactNode): ReactNode[] {
  const out: ReactNode[] = [];
  Children.toArray(children).forEach((c) => {
    if (isValidElement(c) && c.type === Fragment) out.push(...flatten((c.props as { children?: ReactNode }).children));
    else out.push(c);
  });
  return out;
}

function isText(n: ReactNode): boolean {
  if (typeof n === 'string' || typeof n === 'number') return true;
  if (!isValidElement(n)) return false;
  if (n.type === Txt) return true;
  if (n.type !== Span && n.type !== P) return false;
  const props = n.props as BoxProps;
  return !isBoxy(parse(props.className)) && flatten(props.children).every(isText);
}

function isBlock(n: ReactNode): boolean {
  if (!isValidElement(n)) return false;
  if (n.type === P || n.type === Div) return true;
  return parse((n.props as BoxProps).className).block;
}

/**
 * Text strings may only live inside <Text> on native. Runs of inline text become one <Txt>; in a column (block)
 * container inline spans flow together like they do on the web.
 */
function wrapInline(nodes: ReactNode[], row: boolean): ReactNode[] {
  const out: ReactNode[] = [];
  let run: ReactNode[] = [];
  const flush = () => {
    if (!run.length) return;
    if (run.length === 1 && isValidElement(run[0])) out.push(run[0]);
    else out.push(<Txt key={`t${out.length}`} style={row ? styles.shrink : undefined}>{run}</Txt>);
    run = [];
  };
  for (const n of nodes) {
    const primitive = typeof n === 'string' || typeof n === 'number';
    const inline = primitive || (!row && isText(n) && !isBlock(n));
    if (inline) run.push(primitive ? String(n) : n);
    else {
      flush();
      out.push(n);
    }
  }
  flush();
  return out;
}

function normStyle(style: WebStyle | undefined): StyleProp<ViewStyle> {
  if (!style || Array.isArray(style) || typeof style !== 'object') return style as StyleProp<ViewStyle>;
  const s = style as ViewStyle & { background?: string };
  if (s.background === undefined) return s;
  const { background, ...rest } = s;
  return { ...rest, backgroundColor: background };
}

function hasAny(view: string, re: RegExp) {
  return view.split(' ').some((t) => re.test(t));
}

function Grid({ p, view, base, children, pointerEvents }: { p: Parsed; view: string; base: StyleProp<ViewStyle>; children: ReactNode[]; pointerEvents: ViewStyle['pointerEvents'] }) {
  const { cols, gapX, gapY } = p.grid!;
  const cls = view.split(' ').filter((t) => !/^gap-/.test(t)).join(' ');
  const align = cls.split(' ').filter((t) => /^items-/.test(t)).join(' ');
  const equal = cols.every((c) => c === 'fr');
  if (equal) {
    const n = cols.length;
    return (
      <View className={cls} style={[base, { flexDirection: 'row', flexWrap: 'wrap', rowGap: gapY, marginHorizontal: -gapX / 2 }]} pointerEvents={pointerEvents}>
        {children.map((c, i) => {
          const cp = isValidElement(c) ? parse((c.props as BoxProps).className) : null;
          const span = Math.min(n, cp?.colSpan ?? 1);
          return (
            <View key={i} style={{ width: `${(span * 100) / n}%`, paddingHorizontal: gapX / 2, alignItems: cp?.justifySelfEnd ? 'flex-end' : undefined }}>
              {c}
            </View>
          );
        })}
      </View>
    );
  }
  const rows: ReactNode[][] = [];
  children.forEach((c, i) => {
    if (i % cols.length === 0) rows.push([]);
    rows[rows.length - 1].push(c);
  });
  return (
    <View className={cls} style={[base, { rowGap: gapY }]} pointerEvents={pointerEvents}>
      {rows.map((r, ri) => (
        <View key={ri} className={align} style={{ flexDirection: 'row', columnGap: gapX }}>
          {r.map((c, i) => {
            const col = cols[i];
            const cp = isValidElement(c) ? parse((c.props as BoxProps).className) : null;
            const size: ViewStyle = col === 'fr' ? { flex: 1, minWidth: 0 } : col === 'auto' ? {} : { width: col };
            return (
              <View key={i} style={[size, cp?.justifySelfEnd ? { alignItems: 'flex-end' } : null]}>
                {c}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function Box({ kind, className, style, children, onClick, disabled, ...rest }: BoxProps & { kind: 'div' | 'span' | 'p' | 'button' }) {
  const inherited = useContext(TextCtx);
  const noTouch = useContext(NoTouchCtx);
  const insets = useSafeAreaInsets();
  const [pressed, setPressed] = useState(false);
  const p = parse(className);
  const text = mergeText(inherited, p.text);
  const nodes = flatten(children);

  if ((kind === 'span' || kind === 'p') && !onClick && !isBoxy(p) && nodes.every(isText)) {
    return (
      <Txt className={className} style={style as StyleProp<TextStyle>} {...rest}>
        {children}
      </Txt>
    );
  }

  let row: boolean;
  const dir: Mutable<ViewStyle> = {};
  if (p.isFlex) row = !p.isCol;
  else if (kind === 'button') {
    row = true;
    if (!hasAny(p.view, /^items-/)) dir.alignItems = 'center';
    if (!hasAny(p.view, /^justify-/)) dir.justifyContent = 'center';
  } else if (kind === 'span' || kind === 'p') {
    row = !nodes.some(isBlock);
    if (row && !hasAny(p.view, /^items-/)) dir.alignItems = 'center';
    if (row) dir.flexWrap = 'wrap';
    // Inline content follows text-align, like it does inside a web paragraph.
    if (row && !hasAny(p.view, /^justify-/)) {
      if (text.includes('text-center')) dir.justifyContent = 'center';
      else if (text.includes('text-right')) dir.justifyContent = 'flex-end';
    }
  } else row = false;
  if (row) dir.flexDirection = 'row';

  const safe: Mutable<ViewStyle> = {};
  if (p.safe.top) safe.paddingTop = Math.max(10, insets.top);
  if (p.safe.bottom) safe.paddingBottom = Math.max(10, insets.bottom);
  if (p.safe.x) {
    safe.paddingLeft = Math.max(10, insets.left);
    safe.paddingRight = Math.max(10, insets.right);
  }

  let pointerEvents: ViewStyle['pointerEvents'];
  let childNoTouch = noTouch;
  if (p.pointer === 'none') {
    pointerEvents = 'box-none';
    childNoTouch = true;
  } else if (p.pointer === 'auto') {
    pointerEvents = 'auto';
    childNoTouch = false;
  } else if (noTouch && !onClick && kind !== 'button') pointerEvents = 'box-none';

  const content = wrapInline(nodes, row);
  const grad = p.gradient ? (
    <LinearGradient
      key="__grad"
      pointerEvents="none"
      colors={p.gradient.colors as [string, string, ...string[]]}
      start={p.gradient.start}
      end={p.gradient.end}
      style={[StyleSheet.absoluteFill, { borderRadius: p.radius }]}
    />
  ) : null;
  const base: StyleProp<ViewStyle> = [p.style, dir, safe, normStyle(style)];
  const body = grad ? [grad, ...content] : content;

  let el: ReactElement;
  if (p.grid) {
    el = <Grid p={p} view={p.view} base={base} pointerEvents={pointerEvents}>{content}</Grid>;
  } else if (p.scroll) {
    const inner = p.view.split(' ').filter((t) => /^(p[xytblr]?-|gap-|items-|justify-)/.test(t)).join(' ');
    const outer = p.view.split(' ').filter((t) => !/^(p[xytblr]?-|gap-|items-|justify-)/.test(t)).join(' ');
    el = (
      <ScrollView className={outer} style={[{ flexShrink: 1, flexGrow: hasAny(outer, /^flex-1$/) ? 1 : 0 }, p.style, normStyle(style)]} keyboardShouldPersistTaps="handled" {...rest}>
        <View className={inner} style={[dir, safe]}>{body}</View>
      </ScrollView>
    );
  } else if (onClick || kind === 'button') {
    const { active, disabledOpacity } = p;
    el = (
      <Pressable
        className={p.view}
        disabled={disabled}
        onPress={onClick ? () => onClick({ stopPropagation() {}, preventDefault() {} }) : undefined}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        // A plain style array, not a style function: NativeWind's Pressable wrapper drops function styles.
        style={[
          base,
          pressed && (active.scale || active.y) ? { transform: [{ scale: active.scale ?? 1 }, { translateY: active.y ?? 0 }] } : null,
          disabled && disabledOpacity !== null ? { opacity: disabledOpacity } : null,
        ]}
        pointerEvents={pointerEvents}
        {...rest}
      >
        {body}
      </Pressable>
    );
  } else {
    el = (
      <View className={p.view} style={base} pointerEvents={pointerEvents} {...rest}>
        {body}
      </View>
    );
  }

  return (
    <TextCtx.Provider value={text}>
      <NoTouchCtx.Provider value={childNoTouch}>{el}</NoTouchCtx.Provider>
    </TextCtx.Provider>
  );
}

export const Div = (props: BoxProps) => <Box kind="div" {...props} />;
export const Span = (props: BoxProps) => <Box kind="span" {...props} />;
export const P = (props: BoxProps) => <Box kind="p" {...props} />;
export const Btn = (props: BoxProps & { type?: string }) => {
  const { type: _type, ...rest } = props;
  return <Box kind="button" {...rest} />;
};

/** A run of text with web-style inherited typography. */
export function Txt({ className, style, children, numberOfLines, ...rest }: { className?: string; style?: StyleProp<TextStyle>; children?: ReactNode; numberOfLines?: number; [k: string]: unknown }) {
  const inherited = useContext(TextCtx);
  const noTouch = useContext(NoTouchCtx);
  const p = parse(className);
  const merged = mergeText(inherited, p.text);
  return (
    <TextCtx.Provider value={merged}>
      <Text
        className={p.view}
        numberOfLines={numberOfLines ?? (p.truncate ? 1 : undefined)}
        style={[textStyle(merged), noTouch ? styles.noTouch : null, style]}
        {...rest}
      >
        {children}
      </Text>
    </TextCtx.Provider>
  );
}

const styles = StyleSheet.create({
  shrink: { flexShrink: 1 },
  noTouch: { pointerEvents: 'none' },
});

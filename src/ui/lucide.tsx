/**
 * lucide icons for native, coloured like the web's `currentColor`: an icon takes its `text-*` class, or else the
 * text colour inherited from the element around it. Layout classes (margins, absolute placement, rotation) still work.
 */
import { useContext, type ComponentType } from 'react';
import { View } from 'react-native';
import * as L from 'lucide-react-native';
import { NoTouchCtx, TextCtx } from './web';
import { isTextClass, parse, textColor } from './tw';

export interface IconProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
  color?: string;
  style?: { color?: string };
  fill?: string;
}
export type LucideIcon = ComponentType<IconProps>;

function wrap(Icon: L.LucideIcon): LucideIcon {
  function Wrapped({ size = 24, strokeWidth = 2, className, color, style, fill }: IconProps) {
    const inherited = useContext(TextCtx);
    const noTouch = useContext(NoTouchCtx);
    const own = (className ?? '').split(/\s+/).filter(Boolean);
    const stroke = color ?? style?.color ?? textColor([...inherited, ...own.filter(isTextClass)]) ?? '#000000';
    const layout = parse(own.filter((t) => !isTextClass(t)).join(' ')).view;
    const icon = <Icon size={size} strokeWidth={strokeWidth} color={stroke} fill={fill ?? 'none'} pointerEvents="none" />;
    if (!layout) return icon;
    return <View className={layout} pointerEvents={noTouch ? 'none' : undefined}>{icon}</View>;
  }
  Wrapped.displayName = `Icon(${Icon.displayName ?? 'lucide'})`;
  return Wrapped;
}

export const AlertCircle = wrap(L.AlertCircle);
export const AlertTriangle = wrap(L.AlertTriangle);
export const Anvil = wrap(L.Anvil);
export const ArrowDownToLine = wrap(L.ArrowDownToLine);
export const ArrowLeft = wrap(L.ArrowLeft);
export const ArrowRight = wrap(L.ArrowRight);
export const Award = wrap(L.Award);
export const Axe = wrap(L.Axe);
export const Backpack = wrap(L.Backpack);
export const BookOpen = wrap(L.BookOpen);
export const CalendarDays = wrap(L.CalendarDays);
export const CheckCircle2 = wrap(L.CheckCircle2);
export const Cherry = wrap(L.Cherry);
export const ChevronDown = wrap(L.ChevronDown);
export const ChevronLeft = wrap(L.ChevronLeft);
export const ChevronRight = wrap(L.ChevronRight);
export const ChevronsRight = wrap(L.ChevronsRight);
export const Circle = wrap(L.Circle);
export const CircleDashed = wrap(L.CircleDashed);
export const Coins = wrap(L.Coins);
export const Compass = wrap(L.Compass);
export const Construction = wrap(L.Construction);
export const Crown = wrap(L.Crown);
export const Cuboid = wrap(L.Cuboid);
export const Feather = wrap(L.Feather);
export const Fish = wrap(L.Fish);
export const Flame = wrap(L.Flame);
export const FolderOpen = wrap(L.FolderOpen);
export const Footprints = wrap(L.Footprints);
export const Gem = wrap(L.Gem);
export const Hammer = wrap(L.Hammer);
export const Hand = wrap(L.Hand);
export const HandCoins = wrap(L.HandCoins);
export const Home = wrap(L.Home);
export const Hourglass = wrap(L.Hourglass);
export const Info = wrap(L.Info);
export const Landmark = wrap(L.Landmark);
export const Layers = wrap(L.Layers);
export const Leaf = wrap(L.Leaf);
export const LifeBuoy = wrap(L.LifeBuoy);
export const LocateFixed = wrap(L.LocateFixed);
export const Lock = wrap(L.Lock);
export const Map = wrap(L.Map);
export const MapPin = wrap(L.MapPin);
export const MessageCircle = wrap(L.MessageCircle);
export const Milestone = wrap(L.Milestone);
export const Minus = wrap(L.Minus);
export const Mountain = wrap(L.Mountain);
export const Music = wrap(L.Music);
export const Navigation = wrap(L.Navigation);
export const Pause = wrap(L.Pause);
export const Pickaxe = wrap(L.Pickaxe);
export const Play = wrap(L.Play);
export const Plus = wrap(L.Plus);
export const RotateCw = wrap(L.RotateCw);
export const Route = wrap(L.Route);
export const Rows3 = wrap(L.Rows3);
export const Save = wrap(L.Save);
export const Settings = wrap(L.Settings);
export const Shovel = wrap(L.Shovel);
export const Shuffle = wrap(L.Shuffle);
export const Signpost = wrap(L.Signpost);
export const Sparkles = wrap(L.Sparkles);
export const Sprout = wrap(L.Sprout);
export const Store = wrap(L.Store);
export const Swords = wrap(L.Swords);
export const Target = wrap(L.Target);
export const Trash2 = wrap(L.Trash2);
export const TreeDeciduous = wrap(L.TreeDeciduous);
export const TreePine = wrap(L.TreePine);
export const Trees = wrap(L.Trees);
export const TrendingUp = wrap(L.TrendingUp);
export const Undo2 = wrap(L.Undo2);
export const User = wrap(L.User);
export const Volume2 = wrap(L.Volume2);
export const Warehouse = wrap(L.Warehouse);
export const Wheat = wrap(L.Wheat);
export const Wrench = wrap(L.Wrench);
export const X = wrap(L.X);
export const ZoomIn = wrap(L.ZoomIn);

import { AREAS } from './areas';
import { BLACKSMITH_RUIN, SAWMILL_RUIN, SMELTER_RUIN } from './buildings';
import { HARVEST_HALL, HARVEST_MARKET, REGIONAL_MARKET, RUINS, VILLAGE_HALL } from './ruins';
import { FUTURE_EXIT, TERRITORIES, TERRITORY, type TerritoryId } from './territories';
import {
  COPPER_CART, GROVE_STUMP, HARVEST_CROSS, HOLLOW_KILN, LOT, NORTH_WELL, OAK_BRIDGE, OAK_SHRINE, PATHS, SITES, STONE_MEMORIAL, VILLAGE_MONUMENT, WILLOW_WHEEL, road, type Seg,
} from './world';

export type DiscoveryKind = 'plot' | 'ruin' | 'road' | 'exit' | 'bridge' | 'historical' | 'treasure' | 'area' | 'post';

export interface Rect {
  x: number;
  z: number;
  hx: number;
  hz: number;
}

export interface DiscoveryDef {
  id: string;
  territory: TerritoryId;
  kind: DiscoveryKind;
  name: string;
  /** Site id (plot), ruin id (ruin), territory id beyond the exit (exit), or nothing for roads and landmarks. */
  target?: string;
  /** Ground hidden under overgrowth; permanent nodes inside it must be cleared to reveal the feature. */
  rects: Rect[];
  /** Road stretches that stay overgrown until the discovery is revealed. */
  roads: Seg[];
  /** Short history shown when a landmark is uncovered. */
  note?: string;
  /** Added after its territory was first released: buried after the countryside so existing node ids never shift. */
  late?: boolean;
}

const siteRect = (id: string): Rect => {
  const s = SITES.find((p) => p.id === id)!;
  return { x: s.x, z: s.z, hx: (s.single ? LOT.size / 2 : LOT.size) + 0.2, hz: LOT.size / 2 + 0.1 };
};

const ruinRect = (id: string): Rect => {
  const r = RUINS.find((p) => p.id === id)!;
  return { x: r.x, z: r.z, hx: r.collider.hx + 0.5, hz: r.collider.hz + 0.5 };
};

const exitRect = (territory: TerritoryId): Rect => {
  const g = TERRITORIES.find((t) => t.id === territory)!.gate!;
  return { x: g.x, z: g.z + 0.6, hx: 3.4, hz: 2.4 };
};

const plot = (id: string, territory: TerritoryId, name: string, roads: Seg[] = []): DiscoveryDef =>
  ({ id: `d-${id}`, territory, kind: 'plot', name, target: id, rects: [siteRect(id)], roads });

const ruin = (id: string, territory: TerritoryId, roads: Seg[] = []): DiscoveryDef => {
  const r = RUINS.find((p) => p.id === id)!;
  return { id: `d-${id}`, territory, kind: 'ruin', name: r.name, target: id, rects: [ruinRect(id)], roads };
};

const exit = (from: TerritoryId, to: TerritoryId, name: string, roads: Seg[]): DiscoveryDef =>
  ({ id: `d-exit-${to}`, territory: from, kind: 'exit', name, target: to, rects: [exitRect(to)], roads });

const lane = (id: string, territory: TerritoryId, name: string, roads: Seg[]): DiscoveryDef =>
  ({ id: `d-${id}`, territory, kind: 'road', name, rects: [], roads });

const areaSpot = (id: string, roads: Seg[] = []): DiscoveryDef => {
  const a = AREAS.find((p) => p.id === id)!;
  const rects = [{ x: a.x, z: a.z, hx: a.r, hz: a.r }, { x: a.sign.x, z: a.sign.z, hx: 1.2, hz: 1.2 }];
  return { id: `d-${id}`, territory: a.territory, kind: 'area', name: a.name, target: id, rects, roads };
};

const post = (territory: TerritoryId, roads: Seg[]): DiscoveryDef => {
  const p = TERRITORY[territory].travelPost;
  return { id: `d-post-${territory}`, territory, kind: 'post', name: 'Travel Post', target: territory, rects: [{ x: p.x, z: p.z, hx: 1.7, hz: 1.7 }], roads };
};

export const BANNER = { x: 39.5, z: 2.5, rot: 0.6 };
export const BANNER_DISCOVERY = 'd-banner';
export const WELL_DISCOVERY = 'd-north-well';
export const SHRINE_DISCOVERY = 'd-oak-shrine';
export const OAK_BRIDGE_DISCOVERY = 'd-oak-bridge';
export const MEMORIAL_DISCOVERY = 'd-stone-memorial';
export const STONE_PATH_DISCOVERY = 'd-stone-path';
export const MONUMENT_DISCOVERY = 'd-village-monument';
export const WHEEL_DISCOVERY = 'd-willow-wheel';
export const STUMP_DISCOVERY = 'd-grove-stump';
export const KILN_DISCOVERY = 'd-hollow-kiln';
export const HOLLOW_PASSAGE_DISCOVERY = 'd-hollow-passage';
/** Limestone Hollow's Old Hollow Road South: once the road to lands not yet open, now the way into Copper Creek. */
export const HOLLOW_ROAD_DISCOVERY = 'd-hollow-old-road';
export const CART_DISCOVERY = 'd-copper-cart';
export const COPPER_BRIDGE_DISCOVERY = 'd-copper-bridge';
/** Copper Creek's Old Creek Road South: once the road to lands not yet open, now the way into Harvest Crossing. */
export const COPPER_ROAD_DISCOVERY = 'd-copper-old-road';
export const HARVEST_BRIDGE_DISCOVERY = 'd-harvest-bridge';
export const HARVEST_CROSS_DISCOVERY = 'd-harvest-cross';
/** Willowbrook's Old Ferry Road: once the road to lands not yet open, now the way into Oakgrove. */
export const FERRY_ROAD_DISCOVERY = 'd-willow-ferry-road';
/** The overgrown road out of the last territory toward lands not yet open. */
export const FUTURE_EXIT_DISCOVERY = FUTURE_EXIT;

/** Damaged historical landmarks: they stay as found and only count toward discovery. */
export const LANDMARKS: { id: string; model: 'well' | 'shrine' | 'memorial' | 'monument' | 'waterwheel' | 'stump' | 'kiln' | 'cart' | 'cross'; x: number; z: number; rot: number; r: number }[] = [
  { id: WELL_DISCOVERY, model: 'well', ...NORTH_WELL, r: 1.1 },
  { id: SHRINE_DISCOVERY, model: 'shrine', ...OAK_SHRINE, r: 1.2 },
  { id: MEMORIAL_DISCOVERY, model: 'memorial', ...STONE_MEMORIAL, r: 1.1 },
  { id: MONUMENT_DISCOVERY, model: 'monument', ...VILLAGE_MONUMENT, r: 1.2 },
  { id: WHEEL_DISCOVERY, model: 'waterwheel', ...WILLOW_WHEEL, r: 1.3 },
  { id: STUMP_DISCOVERY, model: 'stump', ...GROVE_STUMP, r: 1.2 },
  { id: KILN_DISCOVERY, model: 'kiln', ...HOLLOW_KILN, r: 1.2 },
  { id: CART_DISCOVERY, model: 'cart', ...COPPER_CART, r: 1.2 },
  { id: HARVEST_CROSS_DISCOVERY, model: 'cross', ...HARVEST_CROSS, r: 1.2 },
];

export const DISCOVERIES: DiscoveryDef[] = [
  // Home: the founding settlement lies buried; only the Old Man's cottage still stands.
  ruin('home-cottage', 'home', road([0.6, 30], [3.8, 30.6])),
  ruin('home-depot', 'home', road([0.3, 20], [-3.4, 19.6], [-6.2, 19.2])),
  ruin('home-market', 'home', road([0.3, 19], [3.4, 18.8], [6, 18.6])),
  ruin('home-lumber', 'home', road([0.5, 11], [-6, 11.2], [-11, 10], [-13.6, 8.6])),
  ruin('home-stoneworks', 'home', road([0.5, 11], [6, 11.2], [11, 10], [13.6, 8.6])),
  ruin('home-refuge-1', 'home'),
  ruin('home-refuge-2', 'home'),
  ruin('home-refuge-3', 'home', road([-0.4, -3], [-4.9, -3.8])),
  ruin('home-farm-west', 'home', road([-13.6, 8.6], [-19, 4], [-24, -1], [-29.4, -3.6])),
  ruin('home-farm-east', 'home', road([13.6, 8.6], [19, 4], [24, -1], [29.4, -3.6])),
  plot('home-plot-s1', 'home', 'Small plot by the trail', road([0.3, -4.2], [6.2, -4.5])),
  plot('home-plot-s2', 'home', 'Western small plot', road([-0.6, -12.5], [-6, -13], [-11.3, -13.8])),
  plot('home-plot-s3', 'home', 'Eastern small plot', road([-0.6, -12.5], [6, -13], [11.3, -13.8])),
  plot('home-plot-l1', 'home', 'Western field plot', road([-24, -1], [-25.4, -7], [-26.4, -13.2])),
  plot('home-plot-l2', 'home', 'Eastern field plot', road([24, -1], [25.4, -7], [26.4, -13.2])),
  post('home', road([0.3, -8.4], [-2.4, -8.5])),
  areaSpot('home-woodland', road([-13.6, 8.6], [-19, 10.6], [-24.4, 11.8])),
  areaSpot('home-quarry', road([13.6, 8.6], [19, 10.6], [24.4, 11.8])),
  { id: BANNER_DISCOVERY, territory: 'home', kind: 'historical', name: 'Tattered Royal Banner', target: 'banner', rects: [{ x: BANNER.x, z: BANNER.z, hx: 1.5, hz: 1.5 }], roads: [] },
  exit('home', 'northMeadow', 'Old North Bridge', [[-0.6, -12.5, 0, -21]]),

  // Northbrook: open countryside reclaimed by meadow scrub; only the track from the bridge is still visible.
  ruin('ruin-north-depot', 'northMeadow', road([0.8, -40], [-4.4, -40])),
  post('northMeadow', road([0.8, -40], [4.2, -40.4])),
  ruin('north-refuge-1', 'northMeadow', road([-0.8, -47], [-8, -46.4], [-15, -46], [-19.6, -46])),
  ruin('north-refuge-2', 'northMeadow', road([-19.6, -46], [-24, -48.6], [-27.6, -50.2])),
  ruin('north-refuge-3', 'northMeadow', road([-24, -48.6], [-24.6, -52.5], [-25, -55.4])),
  ruin('north-farm-1', 'northMeadow', road([0.8, -42], [8, -43], [15, -44], [18.6, -44])),
  ruin('north-farm-2', 'northMeadow', road([25.4, -45.2], [27.6, -46.4])),
  ruin('north-farm-3', 'northMeadow', road([15, -44], [17.6, -48.6], [19.6, -51.6])),
  plot('north-plot-s1', 'northMeadow', 'Small meadow plot', road([0.6, -54], [-5, -53], [-7.8, -52])),
  plot('north-plot-s2', 'northMeadow', 'Small orchard plot', road([-0.4, -60], [4, -60.4], [7.8, -60])),
  plot('north-plot-l1', 'northMeadow', 'Old field plot', road([-0.4, -60], [-4, -62.6], [-7.6, -64])),
  areaSpot('north-woodland', road([-16.4, -64], [-21, -62.8], [-24.8, -61.4])),
  areaSpot('north-quarry', road([12.2, -60], [18, -61.4], [22.2, -62])),
  {
    id: WELL_DISCOVERY, territory: 'northMeadow', kind: 'historical', name: 'Ruined Village Well', target: 'north-well',
    rects: [{ x: NORTH_WELL.x, z: NORTH_WELL.z, hx: 1.8, hz: 1.8 }], roads: road([-0.4, -60], [-3, -65], [-6, -69]),
    note: 'Northbrook\'s farming families once drew water here before the fields were abandoned.',
  },
  lane('mill-lane', 'northMeadow', 'Old Mill Lane', road([-24.8, -61.4], [-28, -67], [-30, -71.5])),
  exit('northMeadow', 'oakwood', 'Oakwood Road', road([-0.4, -60], [5, -65.6], [14, -68.4], [22, -70.4], [28.4, -71.6])),

  // Oakwood: dark pinewoods split by a river. The near bank is reachable at once; the far bank waits beyond a lost footbridge.
  ruin('ruin-oak-depot', 'oakwood', road([2, -97.5], [-1.5, -99], [-4, -100.2])),
  post('oakwood', road([2, -97.5], [3, -96.6])),
  ruin('ruin-oak-tailor', 'oakwood', road([23, -93.8], [20.6, -95.6], [18.6, -98])),
  ruin('ruin-oak-workshop', 'oakwood', road([-4, -100.2], [-6.4, -103.4], [-8, -105.2])),
  ruin('oak-refuge-1', 'oakwood', road([12, -96.4], [13, -101], [14.6, -104.6])),
  plot('oak-plot-s1', 'oakwood', 'Small woodcutter plot', road([-4, -100.2], [-10, -99.8], [-15.2, -99.6])),
  areaSpot('oak-grove', road([-15.2, -99.6], [-20, -102.4], [-25.6, -105.4])),
  areaSpot('oak-deposit', road([21, -96], [24.6, -100.6], [27.4, -104.6])),
  {
    id: OAK_BRIDGE_DISCOVERY, territory: 'oakwood', kind: 'bridge', name: 'Collapsed Footbridge', target: 'conn-oak-bridge',
    rects: [{ x: OAK_BRIDGE.x, z: -111.6, hx: 2.2, hz: 1.4 }], roads: road([6, -97.2], [8.4, -102], [9.8, -107], [10, -110.4]),
  },
  ruin('oak-refuge-2', 'oakwood', road([2, -121], [-2, -121.6], [-6.2, -122.6])),
  plot('oak-plot-l1', 'oakwood', 'Old clearing plot', road([-2, -121.6], [-8, -120.2], [-12.5, -120.2], [-16.8, -120.8])),
  plot('oak-plot-s2', 'oakwood', 'Small fern plot', road([1.4, -128.6], [-2, -130], [-4.8, -130.4])),
  ruin('oak-farm-1', 'oakwood', road([5.2, -124], [8.2, -126])),
  areaSpot('oak-glade', road([10, -120.4], [15, -121.6], [19.2, -123.2])),
  {
    id: SHRINE_DISCOVERY, territory: 'oakwood', kind: 'historical', name: 'Woodland Shrine', target: 'oak-shrine',
    rects: [{ x: OAK_SHRINE.x, z: OAK_SHRINE.z, hx: 1.9, hz: 1.9 }], roads: road([-16.8, -120.8], [-16.4, -125], [-22, -127.4], [-28.8, -128.8]),
  },
  lane('miller-road', 'oakwood', "Old Miller's Road", road([-25.6, -105.4], [-28.6, -100], [-30, -94.5])),
  exit('oakwood', 'stonehill', 'Mossbrook Crossing', road([10, -120.4], [5.2, -124], [1.4, -128.6], [0, -131.4])),

  // Stonehill: rocky upland split by a ridge. The near side is reachable at once; the far side waits beyond the old quarry path.
  ruin('ruin-stone-depot', 'stonehill', road([0.4, -158], [-2.6, -159.6], [-4.4, -160])),
  post('stonehill', road([-0.4, -151.4], [1.6, -153.6])),
  ruin('ruin-stone-workshop', 'stonehill', road([0.4, -158], [1.5, -161.5], [3.8, -163.6])),
  ruin('stone-refuge-1', 'stonehill', road([1.5, -161.5], [-2, -165], [-7, -167], [-12.6, -168])),
  plot('stone-plot-s1', 'stonehill', 'Small workshop plot', road([3.8, -163.6], [8, -166.8], [12.6, -169.4])),
  areaSpot('stone-grove', road([9.2, -163.4], [15, -162.6], [20, -162], [24, -162])),
  areaSpot('stone-woodland', road([-4.4, -160], [-10, -160.6], [-16, -161], [-22.5, -161.4])),
  {
    id: STONE_PATH_DISCOVERY, territory: 'stonehill', kind: 'bridge', name: 'Old Quarry Path', target: 'conn-stone-path',
    rects: [{ x: -8, z: -173, hx: 1.8, hz: 1 }], roads: road([-2, -165], [-5.4, -168], [-7.6, -171.2], [-8, -173.4]),
  },
  ruin('stone-refuge-2', 'stonehill', road([-8, -181], [-2, -182.6], [5, -183.4], [11.4, -184])),
  ruin('stone-farm-1', 'stonehill', road([-8, -181], [-13, -183], [-19.4, -185])),
  plot('stone-plot-l1', 'stonehill', 'Old quarry yard plot', road([-8, -181], [-8.6, -184.5], [-9, -186.6])),
  plot('stone-plot-s2', 'stonehill', 'Small ridge plot', road([5, -183.4], [7, -186], [8.6, -187.6])),
  areaSpot('stone-deposit', road([8.6, -187.6], [14, -187.8], [19, -187], [24.2, -185.6])),
  {
    id: MEMORIAL_DISCOVERY, territory: 'stonehill', kind: 'historical', name: 'Weathered Stone Memorial', target: 'stone-memorial',
    rects: [{ x: STONE_MEMORIAL.x, z: STONE_MEMORIAL.z, hx: 1.8, hz: 1.8 }], roads: road([-13, -183], [-18, -181.4], [-24, -181.4], [-29, -182.2], [-32.2, -183.4]),
    note: 'Raised by Stonehill\'s quarrymen for those lost when the old workings collapsed.',
  },
  exit('stonehill', 'ironvale', 'Ironvale Pass', road([-2, -182.6], [-0.8, -187], [0, -190.8], [0, -193.6])),

  // Ironvale: an overgrown village. Only the track from the pass to the Travel Post is visible; the square, lanes and fields lie buried.
  ruin('village-depot', 'ironvale', road([0.4, -217], [-2.4, -217], [-4.4, -217])),
  post('ironvale', road([-0.4, -214], [1.6, -214.6])),
  plot('village-plot-s1', 'ironvale', 'Small gatehouse plot', road([0.4, -217], [4.6, -217.6], [8.6, -217.2])),
  plot('village-plot-s2', 'ironvale', 'Small lane plot', road([-4.4, -217], [-8.6, -218.4], [-12.6, -218.2])),
  plot('village-plot-s3', 'ironvale', 'Small orchard plot', road([13.4, -217.2], [16, -218.6], [18.6, -219])),
  ruin(VILLAGE_HALL, 'ironvale', road([0.4, -217], [-0.2, -222], [0, -226], [-2.4, -228.6], [-5.6, -229])),
  ruin(REGIONAL_MARKET, 'ironvale', road([0, -226], [2.4, -228.6], [6.2, -229])),
  ruin('village-refuge-1', 'ironvale', road([-11.4, -229.6], [-14.6, -230])),
  ruin('village-refuge-2', 'ironvale', road([10.8, -229.4], [14.6, -230])),
  ruin('village-refuge-5', 'ironvale', road([-12.6, -218.2], [-17, -220.4], [-20.6, -222])),
  ruin('village-farm-1', 'ironvale', road([-20.6, -222], [-24.6, -222], [-29.6, -222])),
  areaSpot('village-quarry', road([18.6, -219], [22, -221.6], [25, -224.6])),
  {
    id: MONUMENT_DISCOVERY, territory: 'ironvale', kind: 'historical', name: "Founders' Monument", target: 'village-monument',
    rects: [{ x: VILLAGE_MONUMENT.x, z: VILLAGE_MONUMENT.z, hx: 1.8, hz: 1.8 }], roads: road([0, -229], [0.4, -232], [1.8, -234]),
    note: 'Raised in the village square by the families who first settled Ironvale, long before the realm fell quiet.',
  },
  ruin('village-refuge-3', 'ironvale', road([0, -229], [-0.4, -236], [-5, -238.6], [-10, -239.6], [-12, -240.8])),
  ruin('village-refuge-4', 'ironvale', road([-0.4, -236], [5, -238.6], [10, -239.6], [12, -240.8])),
  plot('village-plot-l1', 'ironvale', "Old weaver's yard", road([-12, -239.6], [-15, -239.8], [-17.6, -240.4])),
  plot('village-plot-l2', 'ironvale', 'Old smithy yard', road([12, -239.6], [16, -239.8], [18.6, -240.6])),
  plot('village-plot-s4', 'ironvale', 'Small chapel plot', road([-0.4, -236], [-0.6, -242], [-3.4, -246.2], [-5.2, -247.4])),
  plot('village-plot-l3', 'ironvale', 'Old green plot', road([-0.6, -242], [1.6, -245], [4.6, -246.6])),
  ruin('village-farm-2', 'ironvale', road([-17.6, -240.4], [-22, -238.6], [-26, -236.2], [-29.6, -235.4])),
  areaSpot('village-woodland', road([-22, -238.6], [-25.6, -239.4])),
  ruin('village-farm-3', 'ironvale', road([24.4, -240.6], [27, -238.4], [29.6, -236.4])),
  lane('village-north-road', 'ironvale', 'Old North Road', road([-0.6, -242], [-0.2, -248], [0, -252], [0, -255])),
  { ...exit('ironvale', 'willowbrook', 'Willowbrook Valley Road', []), late: true },

  // Willowbrook: riverside fields around an abandoned timber settlement. Only the cart track to the Travel Post is visible.
  post('willowbrook', road([-0.4, -275], [1.6, -275.4])),
  ruin('willow-depot', 'willowbrook', road([0.4, -278], [-2.4, -278.8], [-4.4, -279])),
  plot('willow-plot-s1', 'willowbrook', 'Small cart-track plot', road([0.4, -278], [3, -279.6], [4.8, -280])),
  ruin(SAWMILL_RUIN, 'willowbrook', road([0.4, -278], [-0.2, -284], [5, -287.4], [9.8, -289])),
  plot('willow-plot-s2', 'willowbrook', 'Small west lane plot', road([-0.2, -284], [-6, -285.4], [-10, -284.4], [-12.8, -283])),
  ruin('willow-farm-1', 'willowbrook', road([-10, -284.4], [-16, -286.4], [-21, -285.6], [-26.4, -284])),
  areaSpot('willow-woodland', road([5, -287.4], [10, -285], [16, -284.6], [22, -283.4], [26.2, -282])),
  plot('willow-plot-s5', 'willowbrook', 'Small woodland plot', road([16, -284.6], [18.4, -282.8], [19, -281.4])),
  ruin('willow-refuge-1', 'willowbrook', road([-0.2, -284], [0.4, -290], [-5, -291.6], [-9.6, -292])),
  areaSpot('willow-berries', road([-5, -291.6], [-8, -295.6], [-15, -296.6], [-21.4, -296])),
  plot('willow-plot-s4', 'willowbrook', 'Small mill-lane plot', road([0.4, -290], [-0.4, -297], [-2.8, -297.8])),
  plot('willow-plot-s3', 'willowbrook', 'Small sawyard plot', road([-0.4, -297], [2, -297.2], [3.8, -297])),
  ruin('willow-refuge-3', 'willowbrook', road([-0.4, -297], [0.2, -304], [7, -303.6], [13.6, -302.6])),
  areaSpot('willow-quarry', road([7, -303.6], [12, -305.6], [20, -305.2], [24.6, -301.4], [26.6, -298.8])),
  plot('willow-plot-s8', 'willowbrook', 'Small quarry-side plot', road([24.6, -301.4], [22.6, -298.6], [21.6, -296.4])),
  ruin('willow-refuge-2', 'willowbrook', road([0.2, -304], [-5, -304.6], [-11.6, -303.2])),
  ruin('willow-farm-2', 'willowbrook', road([-15, -296.6], [-19, -300.6], [-22, -304.4], [-24.4, -305.6])),
  plot('willow-plot-s6', 'willowbrook', 'Small riverbank plot', road([0.2, -304], [-1.6, -306.4], [-2.6, -307.6])),
  plot('willow-plot-s7', 'willowbrook', 'Small ferry plot', road([2, -308], [5, -309.2], [7.8, -309.8])),
  {
    id: WHEEL_DISCOVERY, territory: 'willowbrook', kind: 'historical', name: 'Old Mill Waterwheel', target: 'willow-wheel',
    rects: [{ x: WILLOW_WHEEL.x, z: WILLOW_WHEEL.z, hx: 1.9, hz: 1.9 }], roads: road([-5, -304.6], [-10, -307.6], [-14, -309.6], [-18, -310.6]),
    note: "The wheel of Willowbrook's first mill. When the brook moved its course, the settlers hauled their saws uphill and built the Sawmill.",
  },
  {
    id: FERRY_ROAD_DISCOVERY, territory: 'willowbrook', kind: 'exit', name: 'Old Ferry Road', target: 'oakgrove',
    rects: [{ x: 4, z: -314.4, hx: 3.4, hz: 2.4 }], roads: road([0.2, -304], [2, -308], [4, -312], [4, -315.4]),
    note: 'The road runs down to the old ferry crossing, where a timber bridge once carried carts over the Willow Brook into Oakgrove.',
  },

  // Oakgrove: a dense oak woodland around a woodcutters' hamlet. Only the ferry road to the Travel Post is visible.
  post('oakgrove', road([4.2, -338.2], [5.8, -338.4])),
  ruin('grove-depot', 'oakgrove', road([4.2, -339], [1, -339.4], [-0.9, -338.4])),
  plot('grove-plot-s1', 'oakgrove', 'Small ferry-road plot', road([4.2, -339], [4.2, -341], [4.1, -343])),
  plot('grove-plot-s2', 'oakgrove', 'Small acorn plot', road([1, -339.4], [0, -336.4], [-3, -335.6], [-6.6, -335.4])),
  ruin('grove-workshop', 'oakgrove', road([4.2, -339], [5.4, -342], [5.2, -345.6], [1, -346.6], [-4, -346], [-9.4, -345.2])),
  areaSpot('grove-woodland', road([4.2, -339], [10, -340.4], [16, -341.4], [21.4, -341.6])),
  ruin('grove-refuge-1', 'oakgrove', road([10, -340.4], [12, -343], [13.6, -344.6])),
  plot('grove-plot-s3', 'oakgrove', 'Small eastern glade plot', road([1, -346.6], [0, -352], [3.9, -352])),
  plot('grove-plot-s4', 'oakgrove', 'Small western glade plot', road([0, -352], [-3.9, -352])),
  plot('grove-plot-s5', 'oakgrove', 'Small sawpit plot', road([-4, -346], [-8, -348.6], [-14, -349], [-19, -348], [-21.9, -346.6])),
  ruin('grove-farm-1', 'oakgrove', road([-19, -348], [-24, -349.4], [-28, -348.6], [-30.6, -347.4])),
  ruin('grove-refuge-2', 'oakgrove', road([0, -352], [-0.6, -358], [-6, -358.6], [-12, -358.4], [-15.4, -358])),
  areaSpot('grove-oaks-west', road([-12, -358.4], [-18, -361.6], [-24, -362.4], [-29.4, -361.6])),
  plot('grove-plot-s6', 'oakgrove', 'Small hollow-road plot', road([-24, -362.4], [-24.4, -364.6], [-24.4, -365.2])),
  areaSpot('grove-oaks-south', road([-0.6, -358], [0.6, -359.8])),
  ruin('grove-refuge-3', 'oakgrove', road([-0.6, -358], [-1.8, -362], [-6, -362.4], [-6, -363.6])),
  plot('grove-plot-s8', 'oakgrove', 'Small mossy plot', road([-6, -362.4], [-10, -363], [-13.6, -363.4])),
  plot('grove-plot-s7', 'oakgrove', 'Small eastern plot', road([12, -343], [17.4, -345], [18.6, -349], [18.4, -353.6])),
  areaSpot('grove-quarry', road([18.6, -349], [21.4, -352.4], [23.4, -355.4])),
  {
    id: STUMP_DISCOVERY, territory: 'oakgrove', kind: 'historical', name: 'Elder Oak Stump', target: 'grove-stump',
    rects: [{ x: GROVE_STUMP.x, z: GROVE_STUMP.z, hx: 1.9, hz: 1.9 }], roads: road([21.4, -352.4], [21.2, -356], [21.6, -360], [22, -363.8]),
    note: 'All that is left of the oak the grove is named for. The woodcutters say every oak in Oakgrove grew from its acorns.',
  },
  exit('oakgrove', 'limestoneHollow', 'Old Hollow Road', road([-24, -362.4], [-28, -366], [-31, -369], [-32, -371.8])),

  // Limestone Hollow: a rocky hillside split by a pale ridge. The near side is reachable at once; the far side waits beyond the old passage.
  post('limestoneHollow', road([-32, -395.6], [-29, -396.4])),
  ruin('hollow-depot', 'limestoneHollow', road([-31.4, -399], [-27, -400.2], [-22.4, -399.6])),
  plot('hollow-plot-s1', 'limestoneHollow', 'Small hollow-road plot', road([-31.4, -392], [-28.6, -392], [-26.4, -392])),
  ruin('hollow-workshop', 'limestoneHollow', road([-27, -400.2], [-22, -402], [-16, -401.8], [-11.6, -401])),
  plot('hollow-plot-s2', 'limestoneHollow', 'Small chalk plot', road([-16, -401.8], [-15, -398], [-14.2, -396.4])),
  plot('hollow-plot-s3', 'limestoneHollow', 'Small upper plot', road([-14.2, -396.4], [-11, -397.2], [-6, -397], [-2.6, -397.4])),
  areaSpot('hollow-lime-north', road([-6, -397], [-5.4, -400.4], [-4.8, -404.6])),
  areaSpot('hollow-quarry', road([-2.6, -397.4], [0, -398.4], [3, -398.6], [6.2, -398.2])),
  plot('hollow-plot-s5', 'limestoneHollow', 'Small quarry-side plot', road([6.2, -398.2], [7.4, -400], [8, -404], [10.4, -407.4], [13.6, -408.6])),
  plot('hollow-plot-s4', 'limestoneHollow', 'Small ridge-foot plot', road([-22, -402], [-22, -404.6])),
  areaSpot('hollow-woodland', road([-27, -400.2], [-28.4, -402.4], [-28.8, -403.2])),
  {
    id: HOLLOW_PASSAGE_DISCOVERY, territory: 'limestoneHollow', kind: 'bridge', name: 'Old Ridge Passage', target: 'conn-hollow-passage',
    rects: [{ x: -16, z: -410, hx: 1.8, hz: 1 }], roads: road([-16, -401.8], [-16.6, -405], [-16.4, -408], [-16, -409.6]),
  },
  plot('hollow-plot-s8', 'limestoneHollow', 'Small passage plot', road([-16, -418], [-18, -419.4], [-19.6, -419.5])),
  plot('hollow-plot-s6', 'limestoneHollow', 'Small eastern plot', road([-16, -418], [-13, -420], [-11.4, -421])),
  ruin('hollow-refuge-1', 'limestoneHollow', road([-16, -418], [-15.4, -424], [-20, -424.8], [-25.4, -424.4])),
  areaSpot('hollow-lime-south', road([-15.4, -424], [-8, -425.6], [-2, -427.4], [0.6, -429.4])),
  plot('hollow-plot-s7', 'limestoneHollow', 'Small kiln-lane plot', road([-15.4, -424], [-15, -430], [-17.6, -431])),
  ruin('hollow-refuge-2', 'limestoneHollow', road([-15, -430], [-10, -430.8], [-8.4, -431])),
  plot('hollow-plot-s9', 'limestoneHollow', 'Small lower plot', road([-15, -430], [-13.4, -431.6], [-12.2, -432.4])),
  plot('hollow-plot-s10', 'limestoneHollow', 'Small chalkfield plot', road([-2, -427.4], [-2.4, -431], [-2.6, -434.6])),
  ruin('hollow-farm-1', 'limestoneHollow', road([-15, -430], [-16, -436], [-20, -437.4], [-24, -437], [-26.4, -436.2])),
  {
    id: KILN_DISCOVERY, territory: 'limestoneHollow', kind: 'historical', name: 'Old Lime Kiln', target: 'hollow-kiln',
    rects: [{ x: HOLLOW_KILN.x, z: HOLLOW_KILN.z, hx: 1.9, hz: 1.9 }], roads: road([-20, -424.8], [-24, -427.4], [-30, -427.6], [-35.6, -427.6]),
    note: "The hollow's quarrymen burned limestone here for mortar and whitewash. The kiln has been cold for generations.",
  },
  {
    id: HOLLOW_ROAD_DISCOVERY, territory: 'limestoneHollow', kind: 'exit', name: 'Old Hollow Road South', target: 'copperCreek',
    rects: [{ x: -22, z: -441.4, hx: 4, hz: 2.4 }], roads: road([-15.6, -433.8], [-18.4, -436.2], [-21.4, -440], [-22, -442.4]),
    note: 'The road runs on out of the hollow and down into the valley of Copper Creek.',
  },

  // Copper Creek: an abandoned mining settlement split by its creek. Depot, Travel Post and Smelter lie on the near bank.
  post('copperCreek', road([-20.4, -462], [-18.4, -463.2])),
  ruin('copper-depot', 'copperCreek', road([-19.4, -464], [-14, -466], [-9, -466.2], [-6.6, -465.6])),
  plot('copper-plot-s1', 'copperCreek', 'Small roadside plot', road([-20.4, -462], [-22.2, -462], [-23.6, -462])),
  ruin(SMELTER_RUIN, 'copperCreek', road([-6.6, -465.6], [-1, -467], [4, -468.6], [5.4, -469])),
  areaSpot('copper-woodland', road([-19.4, -464], [-21.4, -466.4], [-22.8, -468.8], [-23.8, -470.6])),
  plot('copper-plot-s4', 'copperCreek', 'Small creekside plot', road([-14, -466], [-15, -470], [-15.6, -473.6])),
  plot('copper-plot-s2', 'copperCreek', 'Small smelter-yard plot', road([-1, -467], [-1, -469], [-1, -470.6])),
  plot('copper-plot-s3', 'copperCreek', 'Small upper plot', road([4, -468.6], [7, -464], [10, -461.4])),
  areaSpot('copper-quarry', road([10, -461.4], [14, -461.8], [17.4, -461.4])),
  areaSpot('copper-mine-north', road([4, -468.6], [5, -473], [10, -474], [14, -474.6], [16, -474.6])),
  {
    id: COPPER_BRIDGE_DISCOVERY, territory: 'copperCreek', kind: 'bridge', name: 'Old Creek Bridge', target: 'conn-copper-bridge',
    rects: [{ x: -6, z: -481.6, hx: 2.2, hz: 1.4 }], roads: road([-9, -466.2], [-8.4, -471], [-6.6, -476], [-6, -480.2]),
  },
  ruin('copper-refuge-1', 'copperCreek', road([-6, -490.4], [-10, -491.4], [-14, -491.6], [-16, -491.4])),
  plot('copper-plot-s5', 'copperCreek', 'Small bridge-foot plot', road([-6.4, -494], [-8, -495], [-9.4, -495.4])),
  ruin('copper-refuge-2', 'copperCreek', road([-6, -490.4], [-2, -491.4], [2, -492.6], [3.4, -493.6])),
  plot('copper-plot-s6', 'copperCreek', 'Small southern plot', road([-2, -491.4], [-1.6, -495], [-1.2, -498], [-1, -499.6])),
  plot('copper-plot-s8', 'copperCreek', 'Small eastern plot', road([2, -492.6], [7, -494], [12, -494], [17.4, -494.8])),
  {
    id: CART_DISCOVERY, territory: 'copperCreek', kind: 'historical', name: "Old Miners' Ore Cart", target: 'copper-cart',
    rects: [{ x: COPPER_CART.x, z: COPPER_CART.z, hx: 1.9, hz: 1.9 }], roads: road([7, -494], [10.6, -497], [12.2, -498.6]),
    note: "The creek's miners hauled copper ore from the workings in carts like this one. Its wheels have rusted fast to the rails.",
  },
  ruin('copper-refuge-3', 'copperCreek', road([-16, -491.4], [-22, -491], [-26, -491.4], [-29.6, -492])),
  areaSpot('copper-mine-south', road([-26, -491.4], [-28, -497], [-29.4, -500.4])),
  plot('copper-plot-s7', 'copperCreek', 'Small western plot', road([-28, -497], [-34, -498.6], [-39, -498], [-41.6, -497.4])),
  ruin('copper-farm-1', 'copperCreek', road([-34, -498.6], [-36, -500.6], [-37, -501.8])),
  {
    id: COPPER_ROAD_DISCOVERY, territory: 'copperCreek', kind: 'exit', name: 'Old Creek Road South', target: 'harvestCrossing',
    rects: [{ x: -12, z: -505.4, hx: 4, hz: 2.4 }], roads: road([-6, -490.4], [-6.4, -494], [-7.4, -498], [-9.4, -501.6], [-11.4, -504.4], [-12, -506.4]),
    note: 'The road runs on out of the valley and down to the river fields of Harvest Crossing.',
  },

  // Harvest Crossing: a market village split by its river. Depot, Travel Post and Blacksmith lie on the arrival bank.
  post('harvestCrossing', road([-8.6, -529.6], [-7.4, -530.2])),
  ruin('harvest-depot', 'harvestCrossing', road([-8.6, -529.6], [-9, -533], [-13, -532.6], [-16.2, -531.8])),
  ruin(BLACKSMITH_RUIN, 'harvestCrossing', road([-9, -533], [-4, -534.2], [0, -535.6], [1.7, -536.8])),
  plot('harvest-plot-s1', 'harvestCrossing', 'Small bridge-street plot', road([-9, -533], [-9.6, -537], [-11, -539], [-11.8, -540])),
  plot('harvest-plot-s2', 'harvestCrossing', 'Small depot-lane plot', road([-13, -532.6], [-16, -534.6], [-20, -535.2], [-25.8, -535.2])),
  ruin('harvest-refuge-1', 'harvestCrossing', road([-20, -535.2], [-21, -537.6], [-22.6, -540])),
  areaSpot('harvest-woodland', road([-21, -537.6], [-26, -538.6], [-31, -539.6], [-35, -540.8], [-38.2, -541.4])),
  plot('harvest-plot-s5', 'harvestCrossing', 'Small woodside plot', road([-31, -539.6], [-32.6, -541.6], [-33.6, -543.8])),
  plot('harvest-plot-s12', 'harvestCrossing', 'Small western plot', road([-35, -540.8], [-37.4, -538.4], [-40, -536.2], [-41.6, -535.2])),
  areaSpot('harvest-quarry', road([0, -535.6], [2, -534.2], [7, -534], [10.4, -536.2], [14, -538.6], [17.8, -540.8])),
  plot('harvest-plot-s4', 'harvestCrossing', 'Small quarry-side plot', road([14, -538.6], [13, -540.4], [12.2, -541.8])),
  {
    id: HARVEST_BRIDGE_DISCOVERY, territory: 'harvestCrossing', kind: 'bridge', name: 'Old Stone Bridge', target: 'conn-harvest-bridge',
    rects: [{ x: -10, z: -545.4, hx: 2.2, hz: 1.4 }], roads: road([-9.6, -537], [-10, -541], [-10, -544.6]),
  },
  plot('harvest-plot-s3', 'harvestCrossing', 'Small riverside plot', road([-10, -541], [-7.4, -541.8], [-6.2, -542.4])),
  // Beyond the bridge: the old market bank with its hall, market, cottages and wheat fields.
  ruin(HARVEST_HALL, 'harvestCrossing', road([-10, -555], [-10, -557.6], [-12.6, -558.8], [-15.2, -559.4])),
  ruin(HARVEST_MARKET, 'harvestCrossing', road([-10, -557.6], [-7.4, -558.8], [-4.2, -559.6])),
  {
    id: HARVEST_CROSS_DISCOVERY, territory: 'harvestCrossing', kind: 'historical', name: 'Old Harvest Cross', target: 'harvest-cross',
    rects: [{ x: HARVEST_CROSS.x, z: HARVEST_CROSS.z, hx: 1.9, hz: 1.9 }], roads: road([-10, -557.6], [-10, -561.6], [-10, -564.2]),
    note: 'Farmers from every valley met at this stone cross to trade their harvest. The village took its name from it, and it has lain toppled since the last market day.',
  },
  ruin('harvest-refuge-2', 'harvestCrossing', road([-10, -555], [-14, -555.4], [-19, -555.4], [-23, -555.6], [-25.8, -555.8])),
  plot('harvest-plot-s6', 'harvestCrossing', 'Small hall-side plot', road([-23, -555.6], [-23.6, -558.6], [-24.6, -560.8])),
  ruin('harvest-farm-1', 'harvestCrossing', road([-23.6, -558.6], [-28, -559.4], [-33, -559.4], [-37.6, -558.6], [-40.6, -558.2])),
  ruin('harvest-farm-2', 'harvestCrossing', road([-33, -559.4], [-34, -561.4], [-35.4, -563.2])),
  ruin('harvest-refuge-4', 'harvestCrossing', road([-10, -561.6], [-13, -563], [-16, -564.4], [-18.6, -566])),
  ruin('harvest-refuge-3', 'harvestCrossing', road([-10, -555], [-6, -555.6], [-2, -556.4], [1, -556.8], [3.8, -557])),
  plot('harvest-plot-s8', 'harvestCrossing', 'Small bankside plot', road([1, -556.8], [3, -554.4], [8, -553.8], [11.8, -554.6])),
  plot('harvest-plot-s7', 'harvestCrossing', 'Small market-lane plot', road([-10, -561.6], [-6, -563.4], [-2, -564], [1.8, -564.6])),
  plot('harvest-plot-s9', 'harvestCrossing', 'Small southern plot', road([-2, -564], [-1.6, -565.6], [-1.2, -566.8])),
  plot('harvest-plot-s10', 'harvestCrossing', 'Small orchard plot', road([1, -556.8], [2, -559.6], [5, -560.6], [9, -560.6], [11.6, -561.4], [13.8, -562.4])),
  ruin('harvest-refuge-5', 'harvestCrossing', road([11.6, -561.4], [14, -559.6], [18, -559], [21.8, -559.6])),
  plot('harvest-plot-s11', 'harvestCrossing', 'Small eastern plot', road([18, -559], [20, -557], [24, -556.6], [28, -557.4], [30, -560.8])),
  ruin('harvest-farm-3', 'harvestCrossing', road([18, -559], [19.8, -561.4], [20, -563.4], [20.6, -565.2])),
  {
    id: FUTURE_EXIT_DISCOVERY, territory: 'harvestCrossing', kind: 'road', name: 'Old Market Road South',
    rects: [{ x: -10, z: -571.4, hx: 4, hz: 2.4 }], roads: road([-13, -563], [-13.8, -566.6], [-12.8, -569.6], [-10.6, -572.4]),
    note: 'The road runs on out of the river fields toward lands not yet open.',
  },
];

export const DISCOVERY_BY_ID: Record<string, DiscoveryDef> = Object.fromEntries(DISCOVERIES.map((d) => [d.id, d]));

const byTarget = (kind: DiscoveryKind) =>
  Object.fromEntries(DISCOVERIES.filter((d) => d.kind === kind && d.target).map((d) => [d.target!, d.id])) as Record<string, string>;

/** Discovery id hiding each site, ruin or exit (keyed by site id, ruin id, or the territory the exit leads to). */
export const HIDDEN_SITE = byTarget('plot');
export const HIDDEN_RUIN = byTarget('ruin');
export const HIDDEN_EXIT = byTarget('exit');
export const HIDDEN_AREA = byTarget('area');
export const HIDDEN_POST = byTarget('post');
export const HIDDEN_CONNECTION = byTarget('bridge');

/** Every road, visible or not, for keeping roads clear of scenery. */
export const ALL_ROADS: Seg[] = [...PATHS, ...DISCOVERIES.flatMap((d) => d.roads)];


export const inRect = (r: Rect, x: number, z: number, pad = 0) => Math.abs(x - r.x) < r.hx + pad && Math.abs(z - r.z) < r.hz + pad;

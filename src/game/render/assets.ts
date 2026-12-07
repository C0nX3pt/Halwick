import * as THREE from 'three';

/**
 * Shared low-poly geometry and materials. Every model draws from here so they can
 * be swapped for authored assets later without touching gameplay code.
 */
const lambert = (color: string, extra: THREE.MeshLambertMaterialParameters = {}) =>
  new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });

export const MAT = {
  trunk: lambert('#7a5232'),
  stump: lambert('#9a6a40'),
  pine: lambert('#3f8a4f'),
  pineDark: lambert('#2f7442'),
  oak: lambert('#6cae4c'),
  oakLight: lambert('#86c25a'),
  rock: lambert('#9aa1a6'),
  rockDark: lambert('#7d8489'),
  moss: lambert('#7aa257'),
  plaster: lambert('#f1e6cf'),
  timber: lambert('#5a3a24'),
  roofRed: lambert('#b4553a'),
  roofBrown: lambert('#8a5a3a'),
  roofGreen: lambert('#4f7f4a'),
  roofBlue: lambert('#4d7391'),
  wood: lambert('#a8743f'),
  woodLight: lambert('#c99a5b'),
  stone: lambert('#b3aea3'),
  stoneDark: lambert('#8f897d'),
  soil: lambert('#7a5636'),
  soilDark: lambert('#5e412a'),
  dirt: lambert('#b89366'),
  wheat: lambert('#e3bd4f'),
  sprout: lambert('#8fcf5e'),
  cloth: lambert('#d9c7a3'),
  awningA: lambert('#c9573f'),
  awningB: lambert('#f3e7cd'),
  gold: lambert('#e3b341', { emissive: '#4a3200' }),
  skin: lambert('#f0c39a'),
  tunic: lambert('#3d7d58'),
  trousers: lambert('#5a4632'),
  boot: lambert('#3e2b1e'),
  hair: lambert('#6b4426'),
  leather: lambert('#8b5a2b'),
  metal: lambert('#c3cbd0'),
  oakAutumn: lambert('#c98a3a'),
  hardwoodTrunk: lambert('#4e2a1a'),
  hardwoodLeaf: lambert('#2f5a35'),
  hardwoodLeafDark: lambert('#244a2c'),
  limestone: lambert('#e4dcc2'),
  limestoneDark: lambert('#c8bd9c'),
  copper: lambert('#d07a3e', { emissive: '#2a1004' }),
  copperGreen: lambert('#5fa38f'),
  iron: lambert('#6e7480'),
  ironRust: lambert('#9a4e2c'),
  slate: lambert('#5b6168'),
  charred: lambert('#3d3029'),
  rubbleWood: lambert('#6e5038'),
  postBanner: lambert('#2f6f8f'),
  royalBlue: lambert('#23488f'),
  royalBlueDark: lambert('#1a3566'),
  flower: lambert('#e07a8a'),
  berry: lambert('#a8324a', { emissive: '#2a0610' }),
  bushLeaf: lambert('#4f8d3e'),
  bushLeafDark: lambert('#3d7532'),
  glass: lambert('#f2c46a', { emissive: '#8a5a1c', emissiveIntensity: 0.55 }),
  shutter: lambert('#4f6f4a'),
  thatch: lambert('#b79a60'),
  thatchDark: lambert('#9a7f4a'),
  shingle: lambert('#7d5f46'),
  shingleDark: lambert('#694e3a'),
  tileRed: lambert('#9c5a46'),
  tileRedDark: lambert('#844a3a'),
  slateBlue: lambert('#5d6872'),
  plasterWorn: lambert('#d8cbae'),
  plasterWarm: lambert('#ebdfc4'),
  timberRough: lambert('#6e4e35'),
  timberDark: lambert('#45301f'),
  plank: lambert('#8c6a48'),
  plankGrey: lambert('#8a7d6c'),
  brick: lambert('#94584a'),
  fieldstone: lambert('#a09a8e'),
  dressedStone: lambert('#c2bcae'),
  canvas: lambert('#d6c9a6'),
  canvasRed: lambert('#a65c4a'),
  canvasOchre: lambert('#bf9a55'),
  canvasGreen: lambert('#6d8460'),
  hide: lambert('#a77c55'),
  ironDark: lambert('#4b4e53'),
  shutterBlue: lambert('#4c6578'),
  shutterRed: lambert('#7d4a3c'),
  water: new THREE.MeshLambertMaterial({ color: '#5aaed6', transparent: true, opacity: 0.82 }),
  ring: new THREE.MeshBasicMaterial({ color: '#f6dc8a', transparent: true, opacity: 0.55, depthWrite: false }),
  ghost: new THREE.MeshBasicMaterial({ color: '#f6dc8a', transparent: true, opacity: 0.18, depthWrite: false }),
};

const tints = new Map<string, THREE.Material>();

/** One shared flat-shaded material per colour, so character variations never duplicate materials. */
export function tint(color: string) {
  let m = tints.get(color);
  if (!m) {
    m = lambert(color);
    tints.set(color, m);
  }
  return m;
}

export const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  trunk: new THREE.CylinderGeometry(0.16, 0.24, 1, 6),
  cone: new THREE.ConeGeometry(1, 1, 7),
  oakBlob: new THREE.IcosahedronGeometry(1, 0),
  rock: new THREE.DodecahedronGeometry(1, 0),
  sphere: new THREE.SphereGeometry(1, 8, 6),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 8),
  prism: new THREE.CylinderGeometry(1, 1, 1, 3),
  ring: new THREE.RingGeometry(0.85, 1, 40),
  disc: new THREE.CircleGeometry(1, 28),
  stalk: new THREE.ConeGeometry(0.06, 0.7, 4),
  tuft: new THREE.ConeGeometry(0.12, 0.35, 3),
};

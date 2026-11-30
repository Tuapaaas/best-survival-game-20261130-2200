// config.js — every tunable number for Emberfall Vale lives here, so the
// rest of the game reads plain values instead of magic numbers.
export const CONFIG = {
  tile: 48,
  worldWidth: 2400,
  worldHeight: 1800,
  viewWidth: 1280,
  viewHeight: 800,
  dayLengthSeconds: 150,
  nightStart: 0.55,
  nightEnd: 0.96,
  playerSpeed: 210,
  playerRadius: 18,
  gatherRange: 90,
  attackRange: 78,
  attackArc: 1.15,
  maxHealth: 100,
  maxHunger: 100,
  hungerDrainPerSecond: 0.55,
  nightColdPerSecond: 1.6,
  fireWarmRadius: 190,
  shelterWarmRadius: 130,
  wolfSpawnPerNight: 5,
  wolfSpeed: 132,
  wolfDamage: 9,
  wolfHealth: 34,
  seed: 20261130,
};

export const RECIPES = [
  { id: 'campfire', key: '1', name: 'Campfire', cost: { wood: 5, stone: 3 }, blurb: 'Warmth + light. Wolves keep their distance.' },
  { id: 'shelter', key: '2', name: 'Lean-to Shelter', cost: { wood: 8, stone: 2 }, blurb: 'A roof. Slows hunger and blocks the cold.' },
  { id: 'torch', key: '3', name: 'Torch', cost: { wood: 2, fiber: 2 }, blurb: 'Carry light into the dark. +attack speed.' },
  { id: 'spear', key: '4', name: 'Stone Spear', cost: { wood: 3, stone: 2 }, blurb: 'Long reach, heavy hits. The answer to wolves.' },
  { id: 'axe', key: '5', name: 'Stone Axe', cost: { wood: 2, stone: 3 }, blurb: 'Gather wood and stone twice as fast.' },
];

export const ITEM_INFO = {
  wood: { name: 'Wood', color: '#b45309' },
  stone: { name: 'Stone', color: '#94a3b8' },
  berry: { name: 'Berries', color: '#db2777' },
  fiber: { name: 'Fiber', color: '#a3e635' },
  meat: { name: 'Wolf Meat', color: '#f87171' },
};

export const PALETTE = {
  grassLight: '#7fb069',
  grassDark: '#5d8a4a',
  grassDry: '#a8b545',
  dirt: '#8a6b4a',
  water: '#3b82c4',
  waterDeep: '#2563a8',
  treeTrunk: '#6b4423',
  treeLeaf: '#2f6b2f',
  treeLeafLight: '#4d8a3f',
  rock: '#8d99ae',
  rockDark: '#6c757d',
  playerCoat: '#ea580c',
  playerSkin: '#f2c89b',
  wolfFur: '#4b5563',
  wolfEye: '#facc15',
  fireCore: '#fde047',
  fireMid: '#fb923c',
  fireEdge: '#dc2626',
  hudPanel: 'rgba(28, 20, 12, 0.78)',
  hudBorder: '#451a03',
  hudText: '#fef3c7',
  hudAccent: '#a3e635',
};

// mulberry32: a small deterministic PRNG so the world and the screenshot
// scenes come out the same every load with the same seed.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function distance(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

// world.js — builds the valley: terrain, trees, rocks, berry bushes, the
// pond, and the day/night clock that decides what is safe.
import { CONFIG, makeRng, clamp, distance } from './config.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    timeOfDay: 0.08,
    day: 1,
    raining: false,
    rainTimer: 40 + rng() * 60,
    trees: [],
    rocks: [],
    bushes: [],
    grassTufts: [],
    flowers: [],
    structures: [],
    pond: { x: 1780, y: 420, rx: 260, ry: 150 },
  };

  const inPond = (x, y) => {
    const dx = (x - world.pond.x) / world.pond.rx;
    const dy = (y - world.pond.y) / world.pond.ry;
    return dx * dx + dy * dy < 1;
  };

  const scatter = (count, minEdge) => {
    const pts = [];
    let guard = 0;
    while (pts.length < count && guard++ < count * 40) {
      const x = minEdge + rng() * (CONFIG.worldWidth - minEdge * 2);
      const y = minEdge + rng() * (CONFIG.worldHeight - minEdge * 2);
      if (inPond(x, y)) continue;
      if (distance(x, y, 1200, 900) < 130) continue;
      if (pts.some((p) => distance(p.x, p.y, x, y) < 70)) continue;
      pts.push({ x, y });
    }
    return pts;
  };

  for (const p of scatter(64, 90)) {
    world.trees.push({ ...p, kind: rng() < 0.7 ? 'pine' : 'oak', hp: 3, sway: rng() * Math.PI * 2, size: 0.85 + rng() * 0.4 });
  }
  for (const p of scatter(26, 90)) {
    world.rocks.push({ ...p, hp: 3, size: 0.8 + rng() * 0.5, rot: rng() * Math.PI });
  }
  for (const p of scatter(20, 90)) {
    world.bushes.push({ ...p, hp: 2, berries: 3, size: 0.9 + rng() * 0.3 });
  }
  for (const p of scatter(220, 40)) {
    world.grassTufts.push({ ...p, sway: rng() * Math.PI * 2, tall: 0.7 + rng() * 0.7 });
  }
  for (const p of scatter(36, 60)) {
    world.flowers.push({ ...p, color: ['#f472b6', '#facc15', '#e879f9', '#fda4af'][Math.floor(rng() * 4)] });
  }
  return world;
}

export function advanceTime(world, dt) {
  world.timeOfDay += dt / CONFIG.dayLengthSeconds;
  if (world.timeOfDay >= 1) {
    world.timeOfDay -= 1;
    world.day += 1;
  }
  world.rainTimer -= dt;
  if (world.rainTimer <= 0) {
    world.raining = !world.raining;
    world.rainTimer = world.raining ? 18 + Math.random() * 14 : 45 + Math.random() * 70;
  }
}

export function isNight(world) {
  return world.timeOfDay >= CONFIG.nightStart && world.timeOfDay < CONFIG.nightEnd;
}

// 0 = full daylight, 1 = deep night. Dawn and dusk ramp smoothly.
export function darkness(world) {
  const t = world.timeOfDay;
  const n0 = CONFIG.nightStart;
  const n1 = CONFIG.nightEnd;
  if (t < n0 - 0.07) return 0;
  if (t < n0) return (t - (n0 - 0.07)) / 0.07;
  if (t < n1 - 0.07) return 1;
  if (t < n1) return 1 - (t - (n1 - 0.07)) / 0.07;
  return 0;
}

export function daylightLabel(world) {
  if (isNight(world)) return 'NIGHT';
  if (world.timeOfDay < 0.12) return 'DAWN';
  if (world.timeOfDay > CONFIG.nightStart - 0.07) return 'DUSK';
  return 'DAY';
}

export function nearestGatherable(world, x, y, range) {
  let best = null;
  let bestD = range;
  const consider = (list, kind) => {
    for (const node of list) {
      if (node.hp <= 0) continue;
      const d = distance(x, y, node.x, node.y);
      if (d < bestD) {
        bestD = d;
        best = { kind, node };
      }
    }
  };
  consider(world.trees, 'tree');
  consider(world.rocks, 'rock');
  consider(world.bushes, 'bush');
  return best;
}

export function addStructure(world, kind, x, y) {
  const s = { kind, x, y, builtAt: world.day, lit: kind === 'campfire' };
  world.structures.push(s);
  return s;
}

export function nearestStructure(world, x, y, kind, range) {
  let best = null;
  let bestD = range;
  for (const s of world.structures) {
    if (kind && s.kind !== kind) continue;
    const d = distance(x, y, s.x, s.y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

export function countStructures(world, kind) {
  return world.structures.filter((s) => s.kind === kind).length;
}

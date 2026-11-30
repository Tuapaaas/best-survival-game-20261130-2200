// player.js — the survivor: movement, vitals, inventory and the trade-offs
// between spending resources to stay alive.
import { CONFIG, clamp, distance } from './config.js';
import { isNight, nearestStructure } from './world.js';

export function createPlayer() {
  return {
    x: 1200,
    y: 900,
    vx: 0,
    vy: 0,
    facing: 1,
    moving: false,
    walkPhase: 0,
    health: CONFIG.maxHealth,
    hunger: CONFIG.maxHunger,
    warmth: 100,
    attackCooldown: 0,
    swing: 0,
    swingAngle: 0,
    gatherProgress: 0,
    gathering: null,
    inventory: { wood: 0, stone: 0, berry: 2, fiber: 2, meat: 0 },
    hasTorch: false,
    hasSpear: false,
    hasAxe: false,
    kills: 0,
    gathered: 0,
    crafted: 0,
    alive: true,
    causeOfDeath: '',
  };
}

export function movePlayer(player, input, dt) {
  const speed = CONFIG.playerSpeed * (player.hunger < 25 ? 0.75 : 1);
  let mx = 0;
  let my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  const len = Math.hypot(mx, my);
  player.moving = len > 0;
  if (len > 0) {
    mx /= len;
    my /= len;
    player.x = clamp(player.x + mx * speed * dt, 40, CONFIG.worldWidth - 40);
    player.y = clamp(player.y + my * speed * dt, 40, CONFIG.worldHeight - 40);
    player.facing = mx !== 0 ? Math.sign(mx) : player.facing;
    player.walkPhase += dt * 10;
  }
  if (player.attackCooldown > 0) player.attackCooldown -= dt;
  if (player.swing > 0) player.swing -= dt * 3.2;
}

export function drainVitals(player, world, dt) {
  if (!player.alive) return;
  player.hunger = clamp(player.hunger - CONFIG.hungerDrainPerSecond * dt, 0, CONFIG.maxHunger);
  if (player.hunger <= 0) {
    player.health = clamp(player.health - 2.2 * dt, 0, CONFIG.maxHealth);
  }
  const fire = nearestStructure(world, player.x, player.y, 'campfire', CONFIG.fireWarmRadius);
  const shelter = nearestStructure(world, player.x, player.y, 'shelter', CONFIG.shelterWarmRadius);
  if (isNight(world) && !fire) {
    player.warmth = clamp(player.warmth - CONFIG.nightColdPerSecond * dt * (shelter ? 0.35 : 1), 0, 100);
    if (player.warmth <= 0) {
      player.health = clamp(player.health - 3.0 * dt, 0, CONFIG.maxHealth);
    }
  } else {
    player.warmth = clamp(player.warmth + 6 * dt, 0, 100);
  }
  if (player.health <= 0) {
    player.alive = false;
    player.causeOfDeath = player.hunger <= 0 ? 'starved in the vale' : 'froze in the dark';
  }
}

export function eatFood(player) {
  if (player.inventory.meat > 0) {
    player.inventory.meat -= 1;
    player.hunger = clamp(player.hunger + 42, 0, CONFIG.maxHunger);
    player.health = clamp(player.health + 6, 0, CONFIG.maxHealth);
    return 'Ate wolf meat. +42 hunger, +6 health.';
  }
  if (player.inventory.berry > 0) {
    player.inventory.berry -= 1;
    player.hunger = clamp(player.hunger + 18, 0, CONFIG.maxHunger);
    return 'Ate berries. +18 hunger.';
  }
  return 'Nothing to eat — gather berries or hunt.';
}

export function addItem(player, item, amount) {
  player.inventory[item] = (player.inventory[item] || 0) + amount;
  player.gathered += amount;
}

export function canAfford(player, cost) {
  return Object.entries(cost).every(([item, n]) => (player.inventory[item] || 0) >= n);
}

export function spendCost(player, cost) {
  for (const [item, n] of Object.entries(cost)) player.inventory[item] -= n;
}

export function swingWeapon(player, angle) {
  if (player.attackCooldown > 0 || !player.alive) return false;
  player.attackCooldown = player.hasSpear ? 0.42 : player.hasTorch ? 0.38 : 0.5;
  player.swing = 1;
  player.swingAngle = angle;
  return true;
}

// A hit test for one swing: anything inside the arc in front of the player.
export function swingHits(player, tx, ty) {
  const d = distance(player.x, player.y, tx, ty);
  if (d > CONFIG.attackRange + 14) return false;
  const ang = Math.atan2(ty - player.y, tx - player.x);
  let diff = ang - player.swingAngle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) < CONFIG.attackArc;
}

// creatures.js — the valley's wildlife: shy deer by day, gloom wolves by
// night, and the embers that drift when a fire burns.
import { CONFIG, clamp, distance, makeRng } from './config.js';
import { isNight } from './world.js';

export function createCreatures(seed) {
  const rng = makeRng(seed + 77);
  const deer = [];
  for (let i = 0; i < 6; i++) {
    deer.push({
      x: 300 + rng() * 1800,
      y: 300 + rng() * 1200,
      vx: 0,
      vy: 0,
      dir: rng() * Math.PI * 2,
      idle: rng() * 3,
      fleeing: false,
    });
  }
  return { deer, wolves: [], embers: [], nextWolfSpawn: 4, rng };
}

export function updateDeer(creatures, player, dt) {
  for (const d of creatures.deer) {
    d.idle -= dt;
    const pd = distance(d.x, d.y, player.x, player.y);
    if (pd < 150) {
      d.fleeing = true;
      d.dir = Math.atan2(d.y - player.y, d.x - player.x);
    } else if (pd > 320) {
      d.fleeing = false;
    }
    if (d.fleeing) {
      d.x += Math.cos(d.dir) * 190 * dt;
      d.y += Math.sin(d.dir) * 190 * dt;
    } else if (d.idle <= 0) {
      d.dir = Math.random() * Math.PI * 2;
      d.idle = 2 + Math.random() * 4;
      d.x += Math.cos(d.dir) * 24 * dt;
      d.y += Math.sin(d.dir) * 24 * dt;
    }
    d.x = clamp(d.x, 60, CONFIG.worldWidth - 60);
    d.y = clamp(d.y, 60, CONFIG.worldHeight - 60);
  }
}

export function spawnWolf(creatures, player) {
  const ang = Math.random() * Math.PI * 2;
  const r = 520 + Math.random() * 160;
  creatures.wolves.push({
    x: clamp(player.x + Math.cos(ang) * r, 60, CONFIG.worldWidth - 60),
    y: clamp(player.y + Math.sin(ang) * r, 60, CONFIG.worldHeight - 60),
    hp: CONFIG.wolfHealth,
    speed: CONFIG.wolfSpeed + Math.random() * 22,
    biteCooldown: 0,
    flash: 0,
    phase: Math.random() * Math.PI * 2,
  });
}

export function updateWolves(creatures, player, world, dt, onBite) {
  if (isNight(world)) {
    creatures.nextWolfSpawn -= dt;
    if (creatures.nextWolfSpawn <= 0 && creatures.wolves.length < CONFIG.wolfSpawnPerNight) {
      spawnWolf(creatures, player);
      creatures.nextWolfSpawn = 9 + Math.random() * 8;
    }
  }
  for (const w of creatures.wolves) {
    w.phase += dt * 6;
    if (w.flash > 0) w.flash -= dt * 4;
    if (w.biteCooldown > 0) w.biteCooldown -= dt;
    const d = distance(w.x, w.y, player.x, player.y);
    const fireNear = world.structures.some(
      (s) => s.kind === 'campfire' && distance(w.x, w.y, s.x, s.y) < 170,
    );
    if (player.alive && d > 46 && !fireNear) {
      const ang = Math.atan2(player.y - w.y, player.x - w.x);
      w.x += Math.cos(ang) * w.speed * dt;
      w.y += Math.sin(ang) * w.speed * dt;
    } else if (fireNear) {
      const ang = Math.atan2(w.y - player.y, w.x - player.x);
      w.x += Math.cos(ang) * 60 * dt;
      w.y += Math.sin(ang) * 60 * dt;
    }
    if (player.alive && d < 52 && w.biteCooldown <= 0) {
      w.biteCooldown = 1.1;
      onBite(CONFIG.wolfDamage);
    }
  }
  creatures.wolves = creatures.wolves.filter((w) => w.hp > 0);
}

export function hurtWolves(creatures, player, damage) {
  let hits = 0;
  for (const w of creatures.wolves) {
    const d = distance(player.x, player.y, w.x, w.y);
    if (d > CONFIG.attackRange + 16) continue;
    const ang = Math.atan2(w.y - player.y, w.x - player.x);
    let diff = ang - player.swingAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) < CONFIG.attackArc) {
      w.hp -= damage;
      w.flash = 1;
      hits += 1;
      if (w.hp <= 0) player.kills += 1;
    }
  }
  return hits;
}

export function updateEmbers(creatures, world, dt) {
  for (const s of world.structures) {
    if (s.kind !== 'campfire') continue;
    if (Math.random() < dt * 14) {
      creatures.embers.push({
        x: s.x + (Math.random() - 0.5) * 26,
        y: s.y - 6,
        vy: -(26 + Math.random() * 30),
        vx: (Math.random() - 0.5) * 12,
        life: 0.9 + Math.random() * 0.7,
        size: 1.5 + Math.random() * 2.5,
      });
    }
  }
  for (const e of creatures.embers) {
    e.life -= dt;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
  }
  creatures.embers = creatures.embers.filter((e) => e.life > 0);
}

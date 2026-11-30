// main.js — the game loop: it owns the state, ticks the world, answers
// input, and stages the deterministic screenshot scenes (?shot=day|night|build).
import { CONFIG, clamp, distance } from './config.js';
import { createWorld, advanceTime, isNight, nearestGatherable, countStructures } from './world.js';
import { createPlayer, movePlayer, drainVitals, eatFood, addItem, swingWeapon, swingHits } from './player.js';
import { createCreatures, updateDeer, updateWolves, hurtWolves, updateEmbers, spawnWolf } from './creatures.js';
import { craft } from './crafting.js';
import { render } from './render.js';
import { drawHud, drawTitle, drawGameOver } from './hud.js';
import { createInput, wasPressed, clearPressed } from './input.js';
import { createAudio } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');

export function createGame() {
  const world = createWorld(CONFIG.seed);
  const player = createPlayer();
  const creatures = createCreatures(CONFIG.seed);
  return {
    world,
    player,
    creatures,
    state: 'title',
    elapsed: 0,
    messages: [],
    hint: '',
    objective: 'Gather wood, stone and berries before dark',
    gatherTarget: null,
    floaters: [],
    wasNight: false,
    nightWarned: false,
  };
}

function say(game, text) {
  game.messages.push(text);
  if (game.messages.length > 6) game.messages.shift();
}

function floater(game, x, y, text, color) {
  game.floaters.push({ x, y, text, color: color || '#fef3c7', life: 1.2 });
}

function updateObjective(game) {
  const { player, world } = game;
  if (!player.alive) return;
  if (countStructures(world, 'campfire') === 0) {
    game.objective = 'Gather 5 wood + 3 stone, press 1 to build a campfire';
  } else if (countStructures(world, 'shelter') === 0) {
    game.objective = 'Build a shelter [2] — the cold drains health at night';
  } else if (!player.hasSpear) {
    game.objective = 'Craft a spear [4] — wolves hunt after dark';
  } else if (player.hunger < 40) {
    game.objective = 'Hunger is low — eat berries [Q] or hunt wolves';
  } else {
    game.objective = `Survive the vale — day ${world.day}, ${player.kills} wolves slain`;
  }
}

function tryGather(game, dt) {
  const { player, world } = game;
  const target = nearestGatherable(world, player.x, player.y, CONFIG.gatherRange);
  game.gatherTarget = target;
  if (!target) {
    player.gatherProgress = 0;
    player.gathering = null;
    return;
  }
  const rate = player.hasAxe ? 2.2 : 1.1;
  player.gatherProgress += dt * rate;
  player.gathering = target.kind;
  if (player.gatherProgress >= 1) {
    player.gatherProgress = 0;
    const node = target.node;
    node.hp -= 1;
    if (target.kind === 'tree') {
      addItem(player, 'wood', 2);
      floater(game, node.x, node.y - 40, '+2 WOOD', '#d97706');
      if (Math.random() < 0.3) {
        addItem(player, 'fiber', 1);
        floater(game, node.x, node.y - 58, '+1 FIBER', '#a3e635');
      }
    } else if (target.kind === 'rock') {
      addItem(player, 'stone', 2);
      floater(game, node.x, node.y - 40, '+2 STONE', '#94a3b8');
    } else {
      const take = Math.min(2, node.berries);
      node.berries -= take;
      addItem(player, 'berry', take);
      floater(game, node.x, node.y - 40, `+${take} BERRIES`, '#db2777');
      if (node.berries <= 0) node.hp = 0;
    }
    game.audio.chop();
    if (node.hp <= 0) {
      say(game, target.kind === 'tree' ? 'Tree felled.' : target.kind === 'rock' ? 'Rock cracked open.' : 'Bush picked clean.');
    }
  }
}

function tryAttack(game, angle) {
  const { player } = game;
  if (!swingWeapon(player, angle)) return;
  game.audio.swing();
  const damage = player.hasSpear ? 22 : player.hasTorch ? 10 : 8;
  const hits = hurtWolves(game.creatures, player, damage);
  if (hits > 0) {
    game.audio.hit();
    for (const w of game.creatures.wolves) {
      if (w.hp <= 0) {
        addItem(player, 'meat', 2);
        floater(game, w.x, w.y - 40, '+2 WOLF MEAT', '#f87171');
        say(game, 'Wolf slain! Its meat will keep you fed.');
        game.audio.growl();
      }
    }
  }
}

function updateGame(game, dt) {
  const { player, world, creatures, input, audio } = game;
  game.elapsed += dt;
  advanceTime(world, dt);
  if (isNight(world) && !game.wasNight) {
    say(game, 'Night falls. Wolves are coming — stay near firelight.');
    audio.growl();
    game.nightWarned = true;
  }
  if (!isNight(world) && game.wasNight) {
    say(game, `Dawn breaks on day ${world.day}. You survived the night.`);
    audio.dawn();
  }
  game.wasNight = isNight(world);

  movePlayer(player, input, dt);
  drainVitals(player, world, dt);
  updateDeer(creatures, player, dt);
  updateWolves(creatures, player, world, dt, (dmg) => {
    if (!player.alive) return;
    player.health = clamp(player.health - dmg, 0, CONFIG.maxHealth);
    audio.hurt();
    floater(game, player.x, player.y - 44, `-${dmg} HP`, '#f87171');
    if (player.health <= 0) {
      player.alive = false;
      player.causeOfDeath = 'was torn apart by gloom wolves';
      audio.death();
    }
  });
  updateEmbers(creatures, world, dt);

  // Gathering: hold E or hold the mouse near a resource.
  const wantGather = wasPressed(input, 'KeyE') || input.mouseDown;
  if (wantGather && player.alive) {
    const target = nearestGatherable(world, player.x, player.y, CONFIG.gatherRange);
    if (target && input.mouseDown) {
      // A mouse click near a resource gathers it; a click elsewhere attacks.
      const wx = game.cameraX + input.mouseX;
      const wy = game.cameraY + input.mouseY;
      if (distance(wx, wy, target.node.x, target.node.y) < 60) tryGather(game, dt);
      else if (input.clicked) tryAttack(game, Math.atan2(wy - player.y, wx - player.x));
    } else if (target) {
      tryGather(game, dt);
    } else if (input.clicked) {
      const wx = game.cameraX + input.mouseX;
      const wy = game.cameraY + input.mouseY;
      tryAttack(game, Math.atan2(wy - player.y, wx - player.x));
    }
  } else {
    if (!game.freezeGather) {
      player.gatherProgress = 0;
      game.gatherTarget = nearestGatherable(world, player.x, player.y, CONFIG.gatherRange);
    }
  }

  if (wasPressed(input, 'KeyQ')) {
    const msg = eatFood(player);
    say(game, msg);
    if (msg.startsWith('Ate')) audio.eat();
  }
  for (let i = 0; i < 5; i++) {
    if (wasPressed(input, `Digit${i + 1}`)) {
      const ids = ['campfire', 'shelter', 'torch', 'spear', 'axe'];
      const res = craft(player, world, ids[i]);
      say(game, res.message);
      if (res.ok) audio.craft();
    }
  }
  if (wasPressed(input, 'KeyM')) {
    say(game, audio.toggleMute() ? 'Sound muted.' : 'Sound on.');
  }
  if (wasPressed(input, 'KeyR') && !player.alive) {
    const fresh = createGame();
    Object.assign(game, fresh, { state: 'playing', input, audio, cameraX: 0, cameraY: 0 });
    say(game, 'A new dawn. Try again, survivor.');
  }

  game.hint = game.gatherTarget && !player.gathering
    ? `Press E or click the ${game.gatherTarget.kind} to gather`
    : '';
  updateObjective(game);
  for (const f of game.floaters) {
    f.life -= dt;
    f.y -= 26 * dt;
  }
  game.floaters = game.floaters.filter((f) => f.life > 0);
  game.cameraX = clamp(player.x - CONFIG.viewWidth / 2, 0, CONFIG.worldWidth - CONFIG.viewWidth);
  game.cameraY = clamp(player.y - CONFIG.viewHeight / 2, 0, CONFIG.worldHeight - CONFIG.viewHeight);
}

// Deterministic staged scenes for the screenshots. Each one puts the
// player, the light and the creatures where the shot needs them.
function stageShot(game, mode) {
  const { player, world, creatures } = game;
  game.state = 'playing';
  if (mode === 'day') {
    world.timeOfDay = 0.22;
    player.x = 1150;
    player.y = 880;
    player.inventory = { wood: 6, stone: 4, berry: 5, fiber: 3, meat: 0 };
    player.hasAxe = true;
    const tree = world.trees.find((t) => t.kind === 'pine' && distance(t.x, t.y, 1150, 880) < 320) || world.trees.find((t) => t.kind === 'pine');
    player.x = tree.x - 52;
    player.y = tree.y + 34;
    game.gatherTarget = { kind: 'tree', node: tree };
    player.gatherProgress = 0.55;
    player.gathering = 'tree';
    game.freezeGather = true;
    say(game, 'Chop the pine — wood builds everything.');
    say(game, 'Berries picked. Hunger steadied for now.');
  } else if (mode === 'night') {
    world.timeOfDay = 0.72;
    player.x = 1200;
    player.y = 900;
    player.inventory = { wood: 9, stone: 6, berry: 3, fiber: 2, meat: 2 };
    player.hasSpear = true;
    player.hasTorch = true;
    player.health = 82;
    player.hunger = 64;
    craft(player, world, 'campfire');
    player.inventory.wood = 9;
    player.inventory.stone = 6;
    for (let i = 0; i < 3; i++) spawnWolf(creatures, player);
    creatures.wolves[0].x = player.x + 190;
    creatures.wolves[0].y = player.y - 60;
    creatures.wolves[1].x = player.x - 220;
    creatures.wolves[1].y = player.y + 40;
    creatures.wolves[2].x = player.x + 60;
    creatures.wolves[2].y = player.y + 210;
    creatures.wolves[1].hp = 18;
    say(game, 'Night falls. Wolves are coming — stay near firelight.');
    say(game, 'Stone spear crafted! Longer reach, heavier hits.');
  } else if (mode === 'build') {
    world.timeOfDay = 0.42;
    player.x = 1200;
    player.y = 900;
    player.inventory = { wood: 18, stone: 10, berry: 6, fiber: 4, meat: 2 };
    player.hasTorch = true;
    player.hasSpear = true;
    player.health = 96;
    player.hunger = 78;
    craft(player, world, 'campfire');
    craft(player, world, 'shelter');
    player.inventory.wood = 12;
    player.inventory.stone = 8;
    say(game, 'Campfire built! Its light keeps wolves back.');
    say(game, 'Lean-to built! Rest here to slow hunger and cold.');
    say(game, 'Base camp ready — gather, craft, survive.');
  }
  game.cameraX = clamp(player.x - CONFIG.viewWidth / 2, 0, CONFIG.worldWidth - CONFIG.viewWidth);
  game.cameraY = clamp(player.y - CONFIG.viewHeight / 2, 0, CONFIG.worldHeight - CONFIG.viewHeight);
}

function start() {
  const canvas = document.getElementById('game');
  canvas.width = CONFIG.viewWidth;
  canvas.height = CONFIG.viewHeight;
  const ctx = canvas.getContext('2d');
  const game = createGame();
  game.input = createInput(canvas);
  game.audio = createAudio();
  game.cameraX = 0;
  game.cameraY = 0;

  if (shotMode) {
    stageShot(game, shotMode);
  } else {
    say(game, 'Welcome to Emberfall Vale. Gather before dark.');
  }

  canvas.addEventListener('mousedown', () => {
    game.audio.ensure();
    if (game.state === 'title') game.state = 'playing';
  });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (game.state === 'playing') updateGame(game, dt);
    render(ctx, game);
    // HUD draws in screen space, after the world.
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (game.state === 'title') {
      drawTitle(ctx, game);
    } else {
      drawHud(ctx, game);
      if (!game.player.alive) drawGameOver(ctx, game);
    }
    ctx.restore();
    clearPressed(game.input);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

start();

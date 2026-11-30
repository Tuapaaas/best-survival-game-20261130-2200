// render.js — draws the valley: grass, pond, trees, rocks, the player, the
// wolves, the structures, and the night that swallows them all.
import { CONFIG, PALETTE, clamp } from './config.js';
import { darkness, isNight } from './world.js';

function drawGround(ctx, world, cam) {
  const t = CONFIG.tile;
  const x0 = Math.max(0, Math.floor(cam.x / t));
  const y0 = Math.max(0, Math.floor(cam.y / t));
  const x1 = Math.min(Math.ceil((cam.x + CONFIG.viewWidth) / t), Math.ceil(CONFIG.worldWidth / t));
  const y1 = Math.min(Math.ceil((cam.y + CONFIG.viewHeight) / t), Math.ceil(CONFIG.worldHeight / t));
  for (let ty = y0; ty < y1; ty++) {
    for (let tx = x0; tx < x1; tx++) {
      const checker = (tx + ty) % 2 === 0;
      ctx.fillStyle = checker ? PALETTE.grassLight : PALETTE.grassDark;
      ctx.fillRect(tx * t, ty * t, t, t);
      if ((tx * 7 + ty * 13) % 11 === 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.05)';
        ctx.fillRect(tx * t + 8, ty * t + 10, 20, 8);
      }
    }
  }
  // The pond.
  const p = world.pond;
  ctx.fillStyle = PALETTE.waterDeep;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.water;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx - 16, p.ry - 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx - 40, p.ry - 30, 0, 0.4, 2.2);
  ctx.stroke();
}

function drawFlora(ctx, world, cam) {
  for (const g of world.grassTufts) {
    if (g.x < cam.x - 20 || g.x > cam.x + CONFIG.viewWidth + 20) continue;
    const sway = Math.sin(world.timeOfDay * 6 + g.sway) * 3;
    ctx.strokeStyle = '#4d7c3a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x + sway, g.y - 12 * g.tall);
    ctx.moveTo(g.x + 4, g.y);
    ctx.lineTo(g.x + 4 + sway, g.y - 9 * g.tall);
    ctx.stroke();
  }
  for (const f of world.flowers) {
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(f.x, f.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTree(ctx, tree, world) {
  const sway = Math.sin(world.timeOfDay * 4 + tree.sway) * 2;
  const s = tree.size;
  ctx.fillStyle = PALETTE.treeTrunk;
  ctx.fillRect(tree.x - 5 * s, tree.y - 8, 10 * s, 26);
  ctx.fillStyle = tree.kind === 'pine' ? PALETTE.treeLeaf : PALETTE.treeLeafLight;
  if (tree.kind === 'pine') {
    for (let i = 0; i < 3; i++) {
      const w = (46 - i * 11) * s;
      const y = tree.y - 14 - i * 22 * s;
      ctx.beginPath();
      ctx.moveTo(tree.x + sway, y - 26 * s);
      ctx.lineTo(tree.x - w / 2, y);
      ctx.lineTo(tree.x + w / 2, y);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.beginPath();
    ctx.arc(tree.x + sway, tree.y - 34 * s, 30 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(tree.x - 18 * s + sway, tree.y - 18 * s, 20 * s, 0, Math.PI * 2);
    ctx.arc(tree.x + 18 * s + sway, tree.y - 18 * s, 20 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (tree.hp < 3) {
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('✕'.repeat(3 - tree.hp), tree.x, tree.y - 66 * s);
  }
}

function drawRock(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.rot);
  ctx.fillStyle = PALETTE.rockDark;
  ctx.beginPath();
  ctx.ellipse(0, 4, 26 * rock.size, 18 * rock.size, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.ellipse(-3, 0, 22 * rock.size, 15 * rock.size, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.ellipse(-8, -5, 8 * rock.size, 5 * rock.size, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (rock.hp < 3) {
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('✕'.repeat(3 - rock.hp), rock.x, rock.y - 26 * rock.size);
  }
}

function drawBush(ctx, bush) {
  ctx.fillStyle = '#166534';
  ctx.beginPath();
  ctx.arc(bush.x, bush.y, 22 * bush.size, 0, Math.PI * 2);
  ctx.arc(bush.x - 14, bush.y + 6, 14 * bush.size, 0, Math.PI * 2);
  ctx.arc(bush.x + 14, bush.y + 6, 14 * bush.size, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < bush.berries; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.6;
    ctx.fillStyle = '#db2777';
    ctx.beginPath();
    ctx.arc(bush.x + Math.cos(a) * 13, bush.y + Math.sin(a) * 9 - 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStructure(ctx, s, world, time) {
  if (s.kind === 'campfire') {
    const flick = Math.sin(time * 9) * 3 + Math.sin(time * 23) * 2;
    ctx.fillStyle = '#78716c';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 10, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#57534e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(s.x - 18, s.y + 6);
    ctx.lineTo(s.x + 18, s.y + 12);
    ctx.moveTo(s.x + 18, s.y + 6);
    ctx.lineTo(s.x - 18, s.y + 12);
    ctx.stroke();
    ctx.fillStyle = PALETTE.fireEdge;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y - 8, 14 + flick * 0.4, 22 + flick, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.fireMid;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y - 6, 9 + flick * 0.3, 15 + flick * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y - 3, 5, 9 + flick * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.kind === 'shelter') {
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.moveTo(s.x - 52, s.y + 26);
    ctx.lineTo(s.x - 52, s.y - 26);
    ctx.lineTo(s.x + 52, s.y - 40);
    ctx.lineTo(s.x + 52, s.y + 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#78350f';
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(s.x - 48 + i * 20, s.y - 28 - i * 2.5, 4, 54);
    }
    ctx.fillStyle = '#451a03';
    ctx.fillRect(s.x - 52, s.y + 22, 104, 6);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('SHELTER', s.x, s.y - 48);
  }
}

function drawDeer(ctx, d, time) {
  const bob = Math.sin(time * 5 + d.x) * 1.5;
  ctx.fillStyle = '#a16207';
  ctx.fillRect(d.x - 16, d.y - 8 + bob, 32, 14);
  ctx.beginPath();
  ctx.arc(d.x + 18, d.y - 12 + bob, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(d.x + 16, d.y - 18 + bob);
  ctx.lineTo(d.x + 12, d.y - 28 + bob);
  ctx.moveTo(d.x + 20, d.y - 18 + bob);
  ctx.lineTo(d.x + 24, d.y - 28 + bob);
  ctx.stroke();
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 3;
  for (const lx of [-12, -4, 6, 12]) {
    ctx.beginPath();
    ctx.moveTo(d.x + lx, d.y + 6 + bob);
    ctx.lineTo(d.x + lx, d.y + 16);
    ctx.stroke();
  }
}

function drawWolf(ctx, w, time) {
  const run = Math.sin(w.phase) * 3;
  ctx.fillStyle = w.flash > 0.4 ? '#f87171' : PALETTE.wolfFur;
  ctx.beginPath();
  ctx.ellipse(w.x, w.y + run * 0.3, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  const dir = w.x < 1200 ? 1 : -1;
  ctx.beginPath();
  ctx.arc(w.x + 24 * dir, w.y - 8, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w.x + 18 * dir, w.y - 16);
  ctx.lineTo(w.x + 14 * dir, w.y - 28);
  ctx.lineTo(w.x + 24 * dir, w.y - 17);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.wolfEye;
  ctx.beginPath();
  ctx.arc(w.x + 28 * dir, w.y - 10, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.wolfFur;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w.x - 24, w.y - 2);
  ctx.lineTo(w.x - 38, w.y - 12 + run);
  ctx.stroke();
  // Health pips above a hurt wolf.
  if (w.hp < CONFIG.wolfHealth) {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(w.x - 18, w.y - 40, 36 * (w.hp / CONFIG.wolfHealth), 5);
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 1;
    ctx.strokeRect(w.x - 18, w.y - 40, 36, 5);
  }
}

function drawPlayer(ctx, player, time) {
  const bob = player.moving ? Math.sin(player.walkPhase) * 3 : Math.sin(time * 2) * 1;
  const x = player.x;
  const y = player.y + bob * 0.4;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, player.y + 20, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#3f2d20';
  ctx.lineWidth = 6;
  const step = player.moving ? Math.sin(player.walkPhase) * 6 : 0;
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 6);
  ctx.lineTo(x - 5 + step, y + 20);
  ctx.moveTo(x + 5, y + 6);
  ctx.lineTo(x + 5 - step, y + 20);
  ctx.stroke();
  // Coat.
  ctx.fillStyle = PALETTE.playerCoat;
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c2410c';
  ctx.fillRect(x - 16, y + 2, 32, 8);
  // Head.
  ctx.fillStyle = PALETTE.playerSkin;
  ctx.beginPath();
  ctx.arc(x, y - 20, 11, 0, Math.PI * 2);
  ctx.fill();
  // Hood.
  ctx.fillStyle = '#7c2d12';
  ctx.beginPath();
  ctx.arc(x, y - 22, 11, Math.PI, Math.PI * 2);
  ctx.fill();
  // Torch glow in hand.
  if (player.hasTorch) {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 14 * player.facing, y - 2);
    ctx.lineTo(x + 22 * player.facing, y - 16);
    ctx.stroke();
    ctx.fillStyle = PALETTE.fireMid;
    ctx.beginPath();
    ctx.arc(x + 23 * player.facing, y - 19, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Swing arc.
  if (player.swing > 0) {
    ctx.strokeStyle = player.hasSpear ? '#e2e8f0' : '#fde68a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, 52, player.swingAngle - 0.9, player.swingAngle + 0.9);
    ctx.stroke();
    if (player.hasSpear) {
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(player.swingAngle) * 62, y + Math.sin(player.swingAngle) * 62);
      ctx.stroke();
    }
  }
}

let nightLayer = null;
function nightCanvas() {
  if (!nightLayer) {
    nightLayer = document.createElement('canvas');
    nightLayer.width = CONFIG.viewWidth;
    nightLayer.height = CONFIG.viewHeight;
  }
  return nightLayer;
}

function drawNight(ctx, world, player, cam, time) {
  const dark = darkness(world);
  if (dark <= 0) return;
  const layer = nightCanvas();
  const lctx = layer.getContext('2d');
  lctx.clearRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  lctx.fillStyle = `rgba(8, 10, 38, ${0.62 * dark})`;
  lctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  // Light holes: campfires, the player, the torch.
  lctx.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r) => {
    const lx = x - cam.x;
    const ly = y - cam.y;
    const g = lctx.createRadialGradient(lx, ly, 10, lx, ly, r);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath();
    lctx.arc(lx, ly, r, 0, Math.PI * 2);
    lctx.fill();
  };
  hole(player.x, player.y, player.hasTorch ? 200 : 120);
  for (const s of world.structures) {
    if (s.kind === 'campfire') hole(s.x, s.y, 230);
  }
  lctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(layer, cam.x, cam.y);
  // Stars.
  if (dark > 0.5) {
    ctx.fillStyle = `rgba(255,255,255,${(dark - 0.5) * 1.4})`;
    for (let i = 0; i < 40; i++) {
      const sx = cam.x + ((i * 173) % CONFIG.viewWidth);
      const sy = cam.y + ((i * 97) % 240);
      ctx.fillRect(sx, sy, 2, 2);
    }
  }
  // Moon.
  if (dark > 0.3) {
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(cam.x + CONFIG.viewWidth - 120, cam.y + 90, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(8,10,38,0.5)';
    ctx.beginPath();
    ctx.arc(cam.x + CONFIG.viewWidth - 128, cam.y + 84, 22, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRain(ctx, world, cam, time) {
  if (!world.raining) return;
  ctx.strokeStyle = 'rgba(174, 194, 224, 0.5)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 70; i++) {
    const rx = cam.x + ((i * 211 + time * 340) % CONFIG.viewWidth);
    const ry = cam.y + ((i * 131 + time * 620) % CONFIG.viewHeight);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 5, ry + 14);
    ctx.stroke();
  }
}

export function render(ctx, game) {
  const { world, player, creatures } = game;
  const time = game.elapsed;
  const cam = {
    x: clamp(player.x - CONFIG.viewWidth / 2, 0, CONFIG.worldWidth - CONFIG.viewWidth),
    y: clamp(player.y - CONFIG.viewHeight / 2, 0, CONFIG.worldHeight - CONFIG.viewHeight),
  };
  ctx.save();
  ctx.clearRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.translate(-cam.x, -cam.y);
  drawGround(ctx, world, cam);
  drawFlora(ctx, world, cam);
  for (const b of world.bushes) drawBush(ctx, b);
  for (const r of world.rocks) drawRock(ctx, r);
  for (const s of world.structures) drawStructure(ctx, s, world, time);
  for (const d of creatures.deer) drawDeer(ctx, d, time);
  for (const t of world.trees) drawTree(ctx, t, world);
  for (const w of creatures.wolves) drawWolf(ctx, w, time);
  drawPlayer(ctx, player, time);
  // Embers.
  for (const e of creatures.embers) {
    ctx.fillStyle = `rgba(251, 146, 60, ${Math.max(0, e.life)})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
  }
  // Gather target ring.
  if (game.gatherTarget) {
    const n = game.gatherTarget.node;
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(n.x, n.y, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (player.gatherProgress > 0) {
      ctx.fillStyle = '#451a03';
      ctx.fillRect(n.x - 24, n.y - 48, 48, 7);
      ctx.fillStyle = PALETTE.hudAccent;
      ctx.fillRect(n.x - 24, n.y - 48, 48 * player.gatherProgress, 7);
    }
  }
  drawRain(ctx, world, cam, time);
  drawNight(ctx, world, player, cam, time);
  ctx.restore();
}

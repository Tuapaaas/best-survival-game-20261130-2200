// hud.js — the heads-up display: health and hunger bars, the day clock,
// the inventory strip and the crafting panel, all in the vale's own art.
import { CONFIG, ITEM_INFO, PALETTE, RECIPES } from './config.js';
import { daylightLabel, isNight } from './world.js';
import { recipeStatus } from './crafting.js';

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 6, y - 6, w + 12, h + 12);
  ctx.fillStyle = '#3f2d20';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h / 2);
}

export function drawHud(ctx, game) {
  const { player, world } = game;
  const W = CONFIG.viewWidth;

  // Top-left vitals.
  bar(ctx, 16, 16, 240, 20, player.health / CONFIG.maxHealth, player.health < 30 ? '#dc2626' : '#16a34a', '♥ HEALTH', `${Math.ceil(player.health)}`);
  bar(ctx, 16, 50, 240, 20, player.hunger / CONFIG.maxHunger, player.hunger < 30 ? '#f59e0b' : '#d97706', '🍖 HUNGER', `${Math.ceil(player.hunger)}`);
  bar(ctx, 16, 84, 240, 14, player.warmth / 100, '#38bdf8', '☀ WARMTH', `${Math.ceil(player.warmth)}`);

  // Top-center day clock.
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.beginPath();
  ctx.arc(W / 2, 44, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 3;
  ctx.stroke();
  const ang = -Math.PI / 2 + world.timeOfDay * Math.PI * 2;
  ctx.strokeStyle = isNight(world) ? '#818cf8' : '#facc15';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(W / 2, 44);
  ctx.lineTo(W / 2 + Math.cos(ang) * 26, 44 + Math.sin(ang) * 26);
  ctx.stroke();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`DAY ${world.day}`, W / 2, 92);
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillStyle = isNight(world) ? '#c7d2fe' : '#fde68a';
  ctx.fillText(daylightLabel(world) + (world.raining ? ' • RAIN' : ''), W / 2, 110);

  // Top-right objective.
  ctx.textAlign = 'right';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillStyle = PALETTE.hudText;
  const goal = game.objective;
  ctx.fillText(goal, W - 16, 26);
  ctx.font = '12px Arial, sans-serif';
  ctx.fillStyle = '#d6c9a8';
  ctx.fillText(`Gathered ${player.gathered} • Crafted ${player.crafted} • Wolves ${player.kills}`, W - 16, 46);

  drawInventory(ctx, player);
  drawCraftPanel(ctx, game);
  drawMessages(ctx, game);
  if (game.hint) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillStyle = PALETTE.hudText;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 4;
    ctx.strokeText(game.hint, W / 2, CONFIG.viewHeight - 118);
    ctx.fillText(game.hint, W / 2, CONFIG.viewHeight - 118);
  }
}

function drawInventory(ctx, player) {
  const items = Object.keys(ITEM_INFO);
  const slot = 64;
  const total = items.length * slot + (items.length - 1) * 8;
  let x = (CONFIG.viewWidth - total) / 2;
  const y = CONFIG.viewHeight - 80;
  ctx.textAlign = 'center';
  items.forEach((key, i) => {
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.fillRect(x, y, slot, slot + 4);
    ctx.strokeStyle = i === 0 ? PALETTE.hudAccent : PALETTE.hudBorder;
    ctx.lineWidth = i === 0 ? 3 : 2;
    ctx.strokeRect(x, y, slot, slot + 4);
    ctx.fillStyle = ITEM_INFO[key].color;
    ctx.beginPath();
    ctx.arc(x + slot / 2, y + 22, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 14px Arial, sans-serif';
    ctx.fillText(String(player.inventory[key] || 0), x + slot / 2, y + 48);
    ctx.font = '11px Arial, sans-serif';
    ctx.fillStyle = '#d6c9a8';
    ctx.fillText(ITEM_INFO[key].name, x + slot / 2, y + 62);
    x += slot + 8;
  });
}

function drawCraftPanel(ctx, game) {
  const { player } = game;
  const x = CONFIG.viewWidth - 218;
  const y = 120;
  const rowH = 52;
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(x - 8, y - 8, 214, RECIPES.length * rowH + 34);
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 8, y - 8, 214, RECIPES.length * rowH + 34);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CRAFT  [1-5]', x, y + 8);
  RECIPES.forEach((recipe, i) => {
    const st = recipeStatus(player, recipe);
    const ry = y + 22 + i * rowH;
    ctx.fillStyle = st.affordable ? (st.owned ? '#3f6212' : '#365314') : 'rgba(0,0,0,0.35)';
    ctx.fillRect(x, ry, 198, rowH - 8);
    ctx.fillStyle = st.affordable ? PALETTE.hudText : '#a8a29e';
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillText(`[${recipe.key}] ${recipe.name}${st.owned ? ' ✓' : ''}`, x + 6, ry + 14);
    ctx.font = '11px Arial, sans-serif';
    ctx.fillStyle = '#d6c9a8';
    const cost = Object.entries(recipe.cost).map(([k, n]) => `${n} ${k}`).join(' + ');
    ctx.fillText(cost, x + 6, ry + 31);
  });
}

function drawMessages(ctx, game) {
  ctx.textAlign = 'left';
  let y = 150;
  for (const m of game.messages.slice(-4)) {
    ctx.font = '13px Arial, sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(m, 18, y + 1);
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText(m, 18, y);
    y += 20;
  }
}

export function drawTitle(ctx, game) {
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  ctx.fillStyle = 'rgba(20, 12, 6, 0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde68a';
  ctx.font = '900 64px Arial Black, Arial, sans-serif';
  ctx.fillText('EMBERFALL VALE', W / 2, H / 2 - 90);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('A survival game — gather by day, survive the night', W / 2, H / 2 - 48);
  ctx.font = '16px Arial, sans-serif';
  ctx.fillStyle = '#d6c9a8';
  ctx.fillText('WASD move • Mouse click chop / attack • E gather • 1-5 craft • Q eat • M mute', W / 2, H / 2 - 12);
  ctx.fillText('Chop wood, crack stone, pick berries — build a campfire before dark.', W / 2, H / 2 + 16);
  ctx.fillText('Wolves hunt at night. A spear answers them. A shelter answers the cold.', W / 2, H / 2 + 42);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('— Click to begin —', W / 2, H / 2 + 92);
}

export function drawGameOver(ctx, game) {
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  ctx.fillStyle = 'rgba(10, 6, 4, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f87171';
  ctx.font = '900 52px Arial Black, Arial, sans-serif';
  ctx.fillText('THE VALE CLAIMS YOU', W / 2, H / 2 - 60);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText(`You ${game.player.causeOfDeath}.`, W / 2, H / 2 - 18);
  ctx.font = '16px Arial, sans-serif';
  ctx.fillText(`Survived ${game.world.day} day${game.world.day === 1 ? '' : 's'} • Gathered ${game.player.gathered} • Crafted ${game.player.crafted} • Wolves slain ${game.player.kills}`, W / 2, H / 2 + 16);
  ctx.fillText('Press R to try again', W / 2, H / 2 + 56);
}

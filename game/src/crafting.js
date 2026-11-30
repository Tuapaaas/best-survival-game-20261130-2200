// crafting.js — turning gathered wood, stone and fiber into the things that
// answer the night: fire, shelter, light and a spear.
import { RECIPES } from './config.js';
import { canAfford, spendCost } from './player.js';
import { addStructure } from './world.js';

export function craft(player, world, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return { ok: false, message: 'Unknown recipe.' };
  if (!canAfford(player, recipe.cost)) {
    const missing = Object.entries(recipe.cost)
      .filter(([item, n]) => (player.inventory[item] || 0) < n)
      .map(([item, n]) => `${n - (player.inventory[item] || 0)} more ${item}`)
      .join(', ');
    return { ok: false, message: `Need ${missing} for ${recipe.name}.` };
  }
  spendCost(player, recipe.cost);
  player.crafted += 1;
  if (recipeId === 'campfire') {
    addStructure(world, 'campfire', player.x + 64, player.y + 30);
    return { ok: true, message: 'Campfire built! Its light keeps wolves back.' };
  }
  if (recipeId === 'shelter') {
    addStructure(world, 'shelter', player.x - 70, player.y + 44);
    return { ok: true, message: 'Lean-to built! Rest here to slow hunger and cold.' };
  }
  if (recipeId === 'torch') {
    player.hasTorch = true;
    return { ok: true, message: 'Torch lit! You carry light now — and swing faster.' };
  }
  if (recipeId === 'spear') {
    player.hasSpear = true;
    return { ok: true, message: 'Stone spear crafted! Longer reach, heavier hits.' };
  }
  if (recipeId === 'axe') {
    player.hasAxe = true;
    return { ok: true, message: 'Stone axe crafted! Gathering is twice as fast.' };
  }
  return { ok: false, message: 'Nothing happened.' };
}

export function recipeStatus(player, recipe) {
  return {
    ...recipe,
    affordable: canAfford(player, recipe.cost),
    owned: recipe.id === 'torch' ? player.hasTorch : recipe.id === 'spear' ? player.hasSpear : recipe.id === 'axe' ? player.hasAxe : false,
  };
}

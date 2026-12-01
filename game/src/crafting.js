// Lanternwood — crafting.js
// Recipes and the little camp the player builds: campfires that burn and
// keep wolves back, torches carried into the dark, palisade walls that block
// wolves, berry stew cooked by a fire, and moss bandages.

import { RECIPES, RECIPE_ORDER, CAMPFIRE_LIGHT } from './config.js';
import { hasItems, takeItems, healPlayer, feedPlayer } from './player.js';
import { nearLitFire } from './world.js';

export function listRecipes(player, world) {
  return RECIPE_ORDER.map((id) => {
    const r = RECIPES[id];
    const affordable = hasItems(player, r.cost);
    const blocked = r.needsFire && !nearLitFire(world, player.x, player.y, 130);
    return {
      id, name: r.name, key: r.key, cost: r.cost, blurb: r.blurb,
      affordable, blocked,
      canCraft: affordable && !blocked,
    };
  });
}

// Craft a recipe. Returns 'ok' | 'no-items' | 'no-fire' | 'unknown'.
// `at` is where the built thing goes (campfire / wall near the player).
export function craft(player, world, id, at, sfx, log) {
  const r = RECIPES[id];
  if (!r) return 'unknown';
  if (!hasItems(player, r.cost)) return 'no-items';
  if (r.needsFire && !nearLitFire(world, player.x, player.y, 130)) return 'no-fire';
  takeItems(player, r.cost);

  if (id === 'campfire') {
    world.structures.push({ kind: 'campfire', x: at.x, y: at.y, lit: true, hp: 100, light: CAMPFIRE_LIGHT });
    player.built += 1;
    if (log) log('Built a campfire — its light keeps wolves back');
  } else if (id === 'wall') {
    world.structures.push({ kind: 'wall', x: at.x, y: at.y, lit: false, hp: 80 });
    player.built += 1;
    if (log) log('Built a palisade wall');
  } else if (id === 'torch') {
    player.hasTorch = true;
    player.built += 1;
    if (log) log('Lit a torch — the dark is a little less dark');
  } else if (id === 'stew') {
    feedPlayer(player, 35);
    if (log) log('Ate warm berry stew. +35 hunger');
  } else if (id === 'bandage') {
    healPlayer(player, 30);
    if (log) log('Wrapped a moss bandage. +30 health');
  }
  if (sfx) sfx('craft');
  return 'ok';
}

// Where a built thing lands: just in front of the player.
export function buildSpot(player) {
  return { x: player.x + player.facing * 52, y: player.y + 26 };
}

// Lanternwood — shots.js
// Deterministic screenshot staging: ?shot=<name> freezes a scene so a
// screenshot always shows the same moment. The game itself is unchanged;
// a shot only places the player, the time of day and a few props, then
// the frame is rendered without advancing the simulation.

import { createPlayer, addItem } from './player.js';
import { spawnNightPack, createRabbit, createWolf } from './creatures.js';
import { listRecipes } from './crafting.js';
import { makeRng } from './random.js';

// Place the player at a scenic clearing near trees and the pond.
function placeAtClearing(game, x, y) {
  game.player.x = x;
  game.player.y = y;
  game.camera.x = Math.max(0, Math.min(2600 - 1280, x - 640));
  game.camera.y = Math.max(0, Math.min(1800 - 720, y - 360));
}

export function applyShot(game, name) {
  const rng = makeRng(game.seed + ':' + name);
  game.shot = name;
  game.frozen = true; // the loop renders but never advances time

  if (name === 'start') {
    // Title screen over a bright midday valley.
    game.timeOfDay = 0.3;
    game.day = 1;
    game.mode = 'title';
    placeAtClearing(game, 1300, 900);
    return;
  }

  if (name === 'day') {
    // Midday: the survivor gathers wood beside a big oak, pack half full,
    // a rabbit grazing nearby, the pond glinting behind.
    game.timeOfDay = 0.32;
    game.day = 1;
    game.mode = 'play';
    const tree = game.world.trees.find((t) => t.kind === 'oak') || game.world.trees[0];
    game.player.x = tree.x + 58;
    game.player.y = tree.y + 30;
    game.player.facing = -1;
    game.player.gatherTarget = { kind: 'tree', node: tree, dist: 60 };
    game.player.gatherProgress = 0.62;
    addItem(game.player, 'wood', 7);
    addItem(game.player, 'stone', 4);
    addItem(game.player, 'berry', 3);
    addItem(game.player, 'fiber', 2);
    game.player.gathered = 3;
    const rabbit = createRabbit(tree.x + 210, tree.y + 120);
    rabbit.facing = -1;
    game.creatures.push(rabbit);
    game.messages.push('Gathered +3 wood', 'A rabbit grazes nearby…');
    placeAtClearing(game, game.player.x, game.player.y);
    return;
  }

  if (name === 'craft') {
    // Dusk: campfire lit, two palisade walls up, torch in hand, the
    // crafting panel open — the camp is ready before the dark.
    game.timeOfDay = 0.64;
    game.day = 1;
    game.mode = 'play';
    game.craftOpen = true;
    game.player.x = 1300;
    game.player.y = 900;
    game.player.facing = 1;
    game.player.hasTorch = true;
    addItem(game.player, 'wood', 6);
    addItem(game.player, 'stone', 2);
    addItem(game.player, 'berry', 5);
    addItem(game.player, 'fiber', 3);
    game.world.structures.push(
      { kind: 'campfire', x: 1240, y: 860, lit: true, hp: 100, light: 260 },
      { kind: 'wall', x: 1180, y: 800, lit: false, hp: 80 },
      { kind: 'wall', x: 1300, y: 800, lit: false, hp: 80 },
    );
    game.player.built = 3;
    game.player.gathered = 9;
    // Build the recipe list after the campfire exists, so "needs fire"
    // recipes read correctly.
    game.craftList = listRecipes(game.player, game.world);
    game.messages.push('Built a campfire — its light keeps wolves back', 'Built a palisade wall');
    placeAtClearing(game, game.player.x, game.player.y);
    return;
  }

  if (name === 'night') {
    // Deep night: three wolves close in on the campfire's edge, torch lit,
    // health and hunger bars showing the cost of the day.
    game.timeOfDay = 0.82;
    game.day = 1;
    game.mode = 'play';
    game.player.x = 1300;
    game.player.y = 900;
    game.player.facing = -1;
    game.player.hasTorch = true;
    game.player.health = 62;
    game.player.hunger = 41;
    game.player.attackTimer = 0.2;
    game.player.attackAngle = Math.PI;
    addItem(game.player, 'wood', 3);
    addItem(game.player, 'stone', 1);
    addItem(game.player, 'berry', 2);
    addItem(game.player, 'fiber', 4);
    game.world.structures.push(
      { kind: 'campfire', x: 1240, y: 860, lit: true, hp: 100, light: 260 },
      { kind: 'wall', x: 1180, y: 800, lit: false, hp: 80 },
    );
    game.creatures.push(createWolf(1080, 940, false));
    game.creatures.push(createWolf(1150, 1020, false));
    game.creatures.push(createWolf(1010, 830, true));
    game.creatures[0].facing = 1;
    game.creatures[1].facing = 1;
    game.creatures[2].facing = 1;
    game.player.kills = 2;
    game.player.gathered = 14;
    game.player.built = 2;
    game.messages.push('Night falls — wolves hunt', 'The alpha wolf circles the firelight…');
    placeAtClearing(game, game.player.x, game.player.y);
    return;
  }

  // Unknown ?shot=: just play normally, unfrozen.
  game.frozen = false;
}

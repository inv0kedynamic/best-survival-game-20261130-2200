// Lanternwood — world.js
// Builds the valley: trees, pines, rocks, berry bushes, flowers, a pond,
// clearings and the things the player builds (campfires, walls, torches).
// Generation is seeded, so the same seed always grows the same valley.

import { WORLD_W, WORLD_H } from './config.js';
import { makeRng, range, pick, chance } from './random.js';

export function createWorld(seedText) {
  const rng = makeRng(seedText);
  const world = {
    seed: seedText,
    trees: [],    // { x, y, kind: 'oak'|'pine', hp, sway }
    rocks: [],    // { x, y, hp }
    bushes: [],   // { x, y, hp, berries }
    flowers: [],  // { x, y, hue }
    pond: null,   // { x, y, rx, ry }
    grassTufts: [],
    structures: [], // built things: { kind: 'campfire'|'wall'|'torch', x, y, lit, hp }
    fireflies: [],
    clouds: [],
    rain: [],
  };

  // A still pond in the north-east, ringed by reeds.
  world.pond = { x: WORLD_W * 0.74, y: WORLD_H * 0.24, rx: 190, ry: 120 };

  const clearOfPond = (x, y, pad) => {
    const dx = (x - world.pond.x) / (world.pond.rx + pad);
    const dy = (y - world.pond.y) / (world.pond.ry + pad);
    return dx * dx + dy * dy > 1;
  };
  const farFromCenter = (x, y) => {
    const dx = x - WORLD_W / 2;
    const dy = y - WORLD_H / 2;
    return dx * dx + dy * dy > 200 * 200;
  };

  // Scatter the forest: denser at the edges, a clearing in the middle.
  for (let i = 0; i < 150; i++) {
    const x = range(rng, 60, WORLD_W - 60);
    const y = range(rng, 60, WORLD_H - 60);
    if (!clearOfPond(x, y, 60) || !farFromCenter(x, y)) continue;
    const edge = Math.min(x, WORLD_W - x, y, WORLD_H - y);
    if (edge > 220 && chance(rng, 0.45)) continue; // keep the middle open
    world.trees.push({
      x, y,
      kind: chance(rng, 0.55) ? 'pine' : 'oak',
      hp: 3,
      sway: range(rng, 0, Math.PI * 2),
      size: range(rng, 0.85, 1.25),
    });
  }
  for (let i = 0; i < 46; i++) {
    const x = range(rng, 60, WORLD_W - 60);
    const y = range(rng, 60, WORLD_H - 60);
    if (!clearOfPond(x, y, 40)) continue;
    world.rocks.push({ x, y, hp: 3, size: range(rng, 0.8, 1.4) });
  }
  for (let i = 0; i < 34; i++) {
    const x = range(rng, 60, WORLD_W - 60);
    const y = range(rng, 60, WORLD_H - 60);
    if (!clearOfPond(x, y, 30)) continue;
    world.bushes.push({ x, y, hp: 2, berries: 3, size: range(rng, 0.9, 1.2) });
  }
  for (let i = 0; i < 120; i++) {
    const x = range(rng, 40, WORLD_W - 40);
    const y = range(rng, 40, WORLD_H - 40);
    if (!clearOfPond(x, y, 10)) continue;
    world.flowers.push({ x, y, hue: pick(rng, ['#e8a2c0', '#f2d06b', '#c9a7eb', '#f6f6f6']) });
  }
  for (let i = 0; i < 420; i++) {
    world.grassTufts.push({
      x: range(rng, 30, WORLD_W - 30),
      y: range(rng, 30, WORLD_H - 30),
      lean: range(rng, -0.4, 0.4),
    });
  }
  for (let i = 0; i < 26; i++) {
    world.fireflies.push({
      x: range(rng, 100, WORLD_W - 100),
      y: range(rng, 100, WORLD_H - 100),
      phase: range(rng, 0, Math.PI * 2),
      speed: range(rng, 0.4, 1.1),
    });
  }
  for (let i = 0; i < 7; i++) {
    world.clouds.push({
      x: range(rng, 0, WORLD_W),
      y: range(rng, 0, WORLD_H * 0.6),
      w: range(rng, 180, 340),
      speed: range(rng, 6, 14),
    });
  }
  return world;
}

// Is a point blocked by a tree trunk, rock, wall or the pond edge?
export function isBlocked(world, x, y, radius) {
  if (x < 24 || y < 24 || x > WORLD_W - 24 || y > WORLD_H - 24) return true;
  const p = world.pond;
  const dx = (x - p.x) / p.rx;
  const dy = (y - p.y) / p.ry;
  if (dx * dx + dy * dy < 1) return true;
  for (const t of world.trees) {
    const ddx = x - t.x, ddy = y - t.y;
    if (ddx * ddx + ddy * ddy < (14 + radius) * (14 + radius)) return true;
  }
  for (const r of world.rocks) {
    const ddx = x - r.x, ddy = y - r.y;
    const rr = 18 * r.size + radius;
    if (ddx * ddx + ddy * ddy < rr * rr) return true;
  }
  for (const s of world.structures) {
    if (s.kind !== 'wall') continue;
    if (Math.abs(x - s.x) < 26 + radius && Math.abs(y - s.y) < 12 + radius) return true;
  }
  return false;
}

// Nearest gatherable node within range of (x, y), or null.
export function nearestGatherable(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  const consider = (list, kind) => {
    for (const n of list) {
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bestD) { bestD = d; best = { kind, node: n, dist: d }; }
    }
  };
  consider(world.trees, 'tree');
  consider(world.rocks, 'rock');
  consider(world.bushes, 'bush');
  consider(world.flowers, 'flower');
  return best;
}

// Remove a depleted node from the world.
export function depleteNode(world, target) {
  const lists = { tree: world.trees, rock: world.rocks, bush: world.bushes, flower: world.flowers };
  const list = lists[target.kind];
  if (!list) return;
  const i = list.indexOf(target.node);
  if (i >= 0) list.splice(i, 1);
}

export function litCampfires(world) {
  return world.structures.filter((s) => s.kind === 'campfire' && s.lit);
}

export function nearLitFire(world, x, y, radius) {
  return litCampfires(world).some((f) => Math.hypot(f.x - x, f.y - y) < radius);
}

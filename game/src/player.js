// Lanternwood — player.js
// The survivor: position, health, hunger, inventory, movement, gathering,
// the axe swing and the little things (torch light, hurt flashes) around them.

import {
  PLAYER_SPEED, PLAYER_RADIUS, PLAYER_MAX_HEALTH, PLAYER_MAX_HUNGER,
  HUNGER_PER_SECOND, HUNGER_NIGHT_MULT, STARVE_DAMAGE_PER_SECOND,
  GATHER_RANGE, GATHER_TIME, ATTACK_RANGE, ATTACK_COOLDOWN, ATTACK_DAMAGE,
  TORCH_LIGHT, YIELDS,
} from './config.js';
import { isBlocked, nearestGatherable, depleteNode } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y, radius: PLAYER_RADIUS,
    vx: 0, vy: 0,
    facing: 1, // 1 = right, -1 = left
    moving: false,
    walkPhase: 0,
    health: PLAYER_MAX_HEALTH,
    hunger: PLAYER_MAX_HUNGER,
    inventory: { wood: 0, stone: 0, berry: 0, fiber: 0 },
    hasTorch: false,
    attackTimer: 0,
    attackCooldown: 0,
    attackAngle: 0,
    gatherTarget: null,
    gatherProgress: 0,
    hurtFlash: 0,
    eatFlash: 0,
    moveTarget: null, // { x, y } set by mouse click
    daysSurvived: 1,
    kills: 0,
    gathered: 0,
    built: 0,
  };
}

export function addItem(player, item, count) {
  player.inventory[item] = (player.inventory[item] || 0) + count;
}

export function hasItems(player, cost) {
  return Object.entries(cost).every(([item, n]) => (player.inventory[item] || 0) >= n);
}

export function takeItems(player, cost) {
  for (const [item, n] of Object.entries(cost)) player.inventory[item] -= n;
}

export function hurtPlayer(player, amount, sfx) {
  if (player.health <= 0) return;
  player.health = Math.max(0, player.health - amount);
  player.hurtFlash = 0.35;
  if (sfx) sfx('hurt');
}

export function healPlayer(player, amount) {
  player.health = Math.min(PLAYER_MAX_HEALTH, player.health + amount);
  player.eatFlash = 0.5;
}

export function feedPlayer(player, amount) {
  player.hunger = Math.min(PLAYER_MAX_HUNGER, player.hunger + amount);
  player.eatFlash = 0.5;
}

// Eat one raw berry from the pack (key F, or clicking the berry slot).
export function eatBerry(player, sfx) {
  if ((player.inventory.berry || 0) <= 0) return 'no-berries';
  if (player.hunger >= PLAYER_MAX_HUNGER) return 'full';
  player.inventory.berry -= 1;
  feedPlayer(player, 18);
  if (sfx) sfx('eat');
  return 'ate';
}

export function updatePlayer(player, input, world, dt, isNight, sfx, log) {
  if (player.health <= 0) return;

  // --- movement: keys win over a mouse move-target ---
  let mx = 0, my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  if (mx === 0 && my === 0 && player.moveTarget) {
    const dx = player.moveTarget.x - player.x;
    const dy = player.moveTarget.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d < 10) player.moveTarget = null;
    else { mx = dx / d; my = dy / d; }
  }
  const len = Math.hypot(mx, my);
  player.moving = len > 0;
  if (len > 0) {
    mx /= len; my /= len;
    const speed = PLAYER_SPEED * (input.sprint && player.hunger > 5 ? 1.35 : 1);
    const nx = player.x + mx * speed * dt;
    const ny = player.y + my * speed * dt;
    if (!isBlocked(world, nx, player.y, player.radius)) player.x = nx;
    if (!isBlocked(world, player.x, ny, player.radius)) player.y = ny;
    if (mx !== 0) player.facing = mx > 0 ? 1 : -1;
    player.walkPhase += dt * 11;
    if (input.sprint && player.hunger > 5) player.hunger = Math.max(0, player.hunger - dt * 1.2);
  } else {
    player.walkPhase = 0;
  }

  // --- hunger drains; starving hurts ---
  const drain = HUNGER_PER_SECOND * (isNight ? HUNGER_NIGHT_MULT : 1);
  player.hunger = Math.max(0, player.hunger - drain * dt);
  if (player.hunger <= 0) {
    player.health = Math.max(0, player.health - STARVE_DAMAGE_PER_SECOND * dt);
    player.hurtFlash = Math.max(player.hurtFlash, 0.1);
  }

  // --- timers ---
  player.attackCooldown = Math.max(0, player.attackCooldown - dt);
  player.attackTimer = Math.max(0, player.attackTimer - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt);
  player.eatFlash = Math.max(0, player.eatFlash - dt);

  // --- gathering: hold E near a node, or click a node ---
  const target = nearestGatherable(world, player.x, player.y, GATHER_RANGE);
  player.gatherTarget = target;
  if (target && (input.gather || input.gatherHeld)) {
    player.gatherProgress += dt / GATHER_TIME;
    if (player.gatherProgress >= 1) {
      player.gatherProgress = 0;
      const kind = target.kind === 'tree' ? (target.node.kind === 'pine' ? 'pine' : 'tree') : target.kind;
      const yields = YIELDS[kind] || YIELDS.tree;
      for (const [item, n] of Object.entries(yields)) addItem(player, item, n);
      player.gathered += 1;
      target.node.hp -= 1;
      if (target.node.hp <= 0) depleteNode(world, target);
      if (sfx) sfx('gather');
      if (log) {
        const parts = Object.entries(yields).map(([i, n]) => `+${n} ${i}`).join(', ');
        log(`Gathered ${parts}`);
      }
    }
  } else {
    player.gatherProgress = 0;
  }
}

// Start an axe swing. Returns true if the swing began.
export function swingAxe(player, angle) {
  if (player.attackCooldown > 0 || player.health <= 0) return false;
  player.attackCooldown = ATTACK_COOLDOWN;
  player.attackTimer = 0.22;
  player.attackAngle = angle;
  return true;
}

export function axeHit(player, tx, ty) {
  const d = Math.hypot(tx - player.x, ty - player.y);
  if (d > ATTACK_RANGE + 14) return false;
  const ang = Math.atan2(ty - player.y, tx - player.x);
  let diff = Math.abs(ang - player.attackAngle);
  if (diff > Math.PI) diff = Math.PI * 2 - diff;
  return diff < 1.1;
}

export function playerLightRadius(player) {
  return player.hasTorch ? TORCH_LIGHT : 0;
}

export { ATTACK_DAMAGE };

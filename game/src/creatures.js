// Lanternwood — creatures.js
// The valley's animals: grey wolves that hunt at night, a big ember-eyed
// alpha, timid rabbits that flee, and fireflies that drift after dusk.
// Each creature is plain data; updateCreatures moves it, render.js draws it.

import {
  WOLF_SPEED, WOLF_HP, WOLF_DAMAGE, WOLF_ATTACK_RANGE, WOLF_ATTACK_COOLDOWN,
  WOLF_SPAWN_PER_NIGHT, RABBIT_SPEED, RABBIT_HP, WOLF_FEAR_OF_FIRE,
} from './config.js';
import { isBlocked, litCampfires } from './world.js';
import { axeHit, hurtPlayer, ATTACK_DAMAGE } from './player.js';

export function createWolf(x, y, alpha) {
  return {
    kind: alpha ? 'alpha' : 'wolf',
    x, y, radius: alpha ? 20 : 15,
    hp: alpha ? WOLF_HP * 2 : WOLF_HP,
    maxHp: alpha ? WOLF_HP * 2 : WOLF_HP,
    speed: alpha ? WOLF_SPEED * 1.12 : WOLF_SPEED,
    damage: alpha ? WOLF_DAMAGE + 4 : WOLF_DAMAGE,
    attackCooldown: 0,
    walkPhase: Math.random() * 6,
    facing: -1,
    state: 'hunt', // hunt | flee
    flash: 0,
  };
}

export function createRabbit(x, y) {
  return {
    kind: 'rabbit',
    x, y, radius: 10,
    hp: RABBIT_HP, maxHp: RABBIT_HP,
    speed: RABBIT_SPEED,
    attackCooldown: 0,
    walkPhase: Math.random() * 6,
    facing: 1,
    state: 'graze',
    flash: 0,
    fleeX: 0, fleeY: 0,
  };
}

// Spawn the night's wolves just outside the camera's view of the player.
export function spawnNightPack(creatures, player, rng, count, alpha) {
  for (let i = 0; i < count; i++) {
    const ang = rng() * Math.PI * 2;
    const dist = 620 + rng() * 260;
    const x = player.x + Math.cos(ang) * dist;
    const y = player.y + Math.sin(ang) * dist;
    creatures.push(createWolf(
      Math.max(40, Math.min(2560, x)),
      Math.max(40, Math.min(1760, y)),
      alpha && i === 0,
    ));
  }
}

export function spawnRabbits(creatures, world, rng, count) {
  for (let i = 0; i < count; i++) {
    creatures.push(createRabbit(
      200 + rng() * 2200,
      200 + rng() * 1400,
    ));
  }
}

function stepToward(c, tx, ty, dt, world) {
  const dx = tx - c.x, dy = ty - c.y;
  const d = Math.hypot(dx, dy) || 1;
  const nx = c.x + (dx / d) * c.speed * dt;
  const ny = c.y + (dy / d) * c.speed * dt;
  if (!isBlocked(world, nx, c.y, c.radius)) c.x = nx;
  if (!isBlocked(world, c.x, ny, c.radius)) c.y = ny;
  c.facing = dx >= 0 ? 1 : -1;
  c.walkPhase += dt * 10;
}

function stepAway(c, tx, ty, dt, world) {
  const dx = c.x - tx, dy = c.y - ty;
  const d = Math.hypot(dx, dy) || 1;
  const nx = c.x + (dx / d) * c.speed * dt;
  const ny = c.y + (dy / d) * c.speed * dt;
  if (!isBlocked(world, nx, c.y, c.radius)) c.x = nx;
  if (!isBlocked(world, c.x, ny, c.radius)) c.y = ny;
  c.facing = dx >= 0 ? 1 : -1;
  c.walkPhase += dt * 10;
}

export function updateCreatures(creatures, player, world, dt, isNight, sfx, log) {
  const fires = litCampfires(world);
  for (const c of creatures) {
    c.attackCooldown = Math.max(0, c.attackCooldown - dt);
    c.flash = Math.max(0, c.flash - dt);

    if (c.kind === 'rabbit') {
      const dp = Math.hypot(player.x - c.x, player.y - c.y);
      if (dp < 150 || c.state === 'flee') {
        c.state = 'flee';
        stepAway(c, player.x, player.y, dt, world);
        if (dp > 320) c.state = 'graze';
      } else {
        // Graze: wander a little, pause a lot.
        c.walkPhase += dt * 2;
        if (Math.random() < dt * 0.25) {
          c.fleeX = c.x + (Math.random() - 0.5) * 120;
          c.fleeY = c.y + (Math.random() - 0.5) * 120;
        }
        const d = Math.hypot(c.fleeX - c.x, c.fleeY - c.y);
        if (d > 12) stepToward(c, c.fleeX, c.fleeY, dt * 0.4, world);
      }
      continue;
    }

    // Wolves: hunt the player, but keep out of a campfire's glow.
    const dp = Math.hypot(player.x - c.x, player.y - c.y);
    const nearFire = fires.some((f) => Math.hypot(f.x - c.x, f.y - c.y) < WOLF_FEAR_OF_FIRE);
    if (nearFire && dp > 120) {
      // Circle the firelight warily instead of charging in.
      const ang = Math.atan2(c.y - player.y, c.x - player.x) + dt * 0.35;
      const r = WOLF_FEAR_OF_FIRE + 30;
      stepToward(c, player.x + Math.cos(ang) * r, player.y + Math.sin(ang) * r, dt, world);
    } else if (dp > WOLF_ATTACK_RANGE + c.radius) {
      stepToward(c, player.x, player.y, dt, world);
    } else if (c.attackCooldown <= 0 && player.health > 0) {
      c.attackCooldown = WOLF_ATTACK_COOLDOWN;
      hurtPlayer(player, c.damage, sfx);
      if (log) log(c.kind === 'alpha' ? 'The alpha wolf bites you!' : 'A wolf bites you!');
    }
  }

  // The player's axe swing lands on creatures in range and arc.
  if (player.attackTimer > 0) {
    for (const c of creatures) {
      if (c.hp <= 0) continue;
      if (axeHit(player, c.x, c.y)) {
        c.hp -= ATTACK_DAMAGE;
        c.flash = 0.25;
        stepAway(c, player.x, player.y, 0.12, world);
        if (sfx) sfx('hit');
      }
    }
    player.attackTimer = 0; // one swing, one hit check
  }

  // Remove the dead; a rabbit drops food, a wolf drops fiber (torn pelt).
  for (let i = creatures.length - 1; i >= 0; i--) {
    const c = creatures[i];
    if (c.hp > 0) continue;
    creatures.splice(i, 1);
    player.kills += 1;
    if (c.kind === 'rabbit') {
      player.inventory.berry = (player.inventory.berry || 0) + 0; // no berry from a rabbit
      player.inventory.fiber = (player.inventory.fiber || 0) + 1;
      // Rabbit meat: restore hunger directly, as if cooked on the spot.
      player.hunger = Math.min(100, player.hunger + 30);
      if (log) log('Caught a rabbit! +30 hunger, +1 fiber');
    } else {
      player.inventory.fiber = (player.inventory.fiber || 0) + 2;
      if (log) log(c.kind === 'alpha' ? 'The alpha wolf is driven off! +2 fiber' : 'Wolf driven off! +2 fiber');
    }
    if (sfx) sfx('kill');
  }
}

export { WOLF_SPAWN_PER_NIGHT };

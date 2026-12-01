// Lanternwood — main.js
// The game loop and the glue: reads the seed and the ?shot= staging query,
// owns the day-night clock, spawns each night's wolves, answers the mouse
// and the crafting keys, and hands every frame to render.js.

import { VIEW_W, VIEW_H, DAY_LENGTH, NIGHT_START, WOLF_SPAWN_PER_NIGHT } from './config.js';
import { createWorld } from './world.js';
import { createPlayer, updatePlayer, swingAxe, eatBerry } from './player.js';
import { updateCreatures, spawnNightPack, spawnRabbits } from './creatures.js';
import { listRecipes, craft, buildSpot } from './crafting.js';
import { createCamera, updateCamera, render, isNightTime } from './render.js';
import { createInput, attachInput, endFrame } from './input.js';
import { createAudio, unlockAudio, playSfx, setNightDrone, toggleMute } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(window.location.search);
const seed = params.get('seed') || 'lanternwood-1';
const shotName = params.get('shot');

function newGame() {
  const world = createWorld(seed);
  const player = createPlayer(1300, 900);
  const creatures = [];
  spawnRabbits(creatures, world, Math.random, 5);
  return {
    seed,
    world,
    player,
    creatures,
    camera: createCamera(),
    timeOfDay: 0.28, // late morning
    day: 1,
    mode: 'title',
    craftOpen: false,
    craftList: [],
    messages: ['Welcome to Lanternwood. Gather wood and stone before dark.'],
    weather: 'clear',
    weatherTimer: 40,
    nightSpawned: false,
    wasNight: false,
    frozen: false,
    shot: null,
  };
}

const game = newGame();
const input = createInput();
const audio = createAudio();
attachInput(input, canvas, () => unlockAudio(audio));

const sfx = (name) => playSfx(audio, name);
function log(msg) {
  game.messages.push(msg);
  if (game.messages.length > 8) game.messages.shift();
  const status = document.getElementById('status');
  if (status) status.textContent = msg;
}

if (shotName) applyShot(game, shotName);
updateCamera(game.camera, game.player.x, game.player.y);

let last = performance.now();
let elapsed = 0;

function screenToWorld(sx, sy) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW_W / rect.width;
  const scaleY = VIEW_H / rect.height;
  return {
    x: game.camera.x + (sx - rect.left) * scaleX,
    y: game.camera.y + (sy - rect.top) * scaleY,
  };
}

function handleMouseClick() {
  if (!input.mouseClicked) return;
  const rect = canvas.getBoundingClientRect();
  const sx = input.mouseX;
  const sy = input.mouseY;

  if (game.mode === 'title') {
    game.mode = 'play';
    log('Day 1 — gather wood and stone before nightfall.');
    return;
  }
  if (game.mode === 'over') return;

  // Clicking a crafting row crafts it.
  if (game.craftOpen) {
    const panelW = 320, panelH = 96 + 5 * 62;
    const px = VIEW_W - panelW - 18, py = 76;
    const scaleX = VIEW_W / rect.width;
    const scaleY = VIEW_H / rect.height;
    const cx = sx * scaleX, cy = sy * scaleY;
    if (cx >= px && cx <= px + panelW && cy >= py && cy <= py + panelH) {
      const i = Math.floor((cy - py - 44) / 62);
      const list = game.craftList;
      if (list[i]) tryCraft(list[i].id);
      return;
    }
  }

  // Otherwise: walk toward the click, or swing at a wolf under the cursor.
  const w = screenToWorld(sx + rect.left, sy + rect.top);
  const wolf = game.creatures.find((c) => c.kind !== 'rabbit' && Math.hypot(c.x - w.x, c.y - w.y) < 46);
  if (wolf) {
    const ang = Math.atan2(wolf.y - game.player.y, wolf.x - game.player.x);
    if (swingAxe(game.player, ang)) sfx('hit');
    return;
  }
  game.player.moveTarget = { x: w.x, y: w.y };
}

function tryCraft(id) {
  const spot = buildSpot(game.player);
  const result = craft(game.player, game.world, id, spot, sfx, log);
  if (result === 'no-items') { log('Not enough materials for that.'); sfx('denied'); }
  else if (result === 'no-fire') { log('That needs a lit campfire nearby.'); sfx('denied'); }
  game.craftList = listRecipes(game.player, game.world);
}

function update(dt) {
  // Title screen: idle world, clouds drift.
  if (game.mode === 'title') {
    for (const c of game.world.clouds) {
      c.x += c.speed * dt;
      if (c.x > 2600 + c.w) c.x = -c.w;
    }
    if (input.confirm || input.mouseClicked) {
      game.mode = 'play';
      log('Day 1 — gather wood and stone before nightfall.');
    }
    return;
  }

  if (input.pauseToggle && (game.mode === 'play' || game.mode === 'paused')) {
    game.mode = game.mode === 'play' ? 'paused' : 'play';
    sfx('click');
  }
  if (game.mode === 'paused') return;

  if (game.mode === 'over') {
    if (input.restart) restart();
    return;
  }

  if (input.restart) { restart(); return; }
  if (input.muteToggle) {
    const muted = toggleMute(audio);
    log(muted ? 'Sound muted.' : 'Sound on.');
  }

  // --- the clock: one day, then the next ---
  game.timeOfDay += dt / DAY_LENGTH;
  if (game.timeOfDay >= 1) {
    game.timeOfDay -= 1;
    game.day += 1;
    game.nightSpawned = false;
    game.player.daysSurvived = game.day;
    log(`Day ${game.day} dawns. The valley is quiet — for now.`);
    sfx('dawn');
  }
  const night = isNightTime(game.timeOfDay);
  if (night && !game.wasNight) {
    log('Night falls — wolves hunt. Stay by the fire.');
    sfx('dusk');
    setNightDrone(audio, true);
  }
  if (!night && game.wasNight) setNightDrone(audio, false);
  game.wasNight = night;

  // --- weather: occasional rain, never at the very start ---
  game.weatherTimer -= dt;
  if (game.weatherTimer <= 0) {
    game.weather = game.weather === 'clear' && Math.random() < 0.4 ? 'rain' : 'clear';
    game.weatherTimer = 45 + Math.random() * 50;
    if (game.weather === 'rain') log('Rain sweeps in over the valley.');
  }
  for (const c of game.world.clouds) {
    c.x += c.speed * dt;
    if (c.x > 2600 + c.w) c.x = -c.w;
  }

  // --- each night, a pack comes hunting ---
  if (night && !game.nightSpawned) {
    game.nightSpawned = true;
    const count = Math.min(WOLF_SPAWN_PER_NIGHT + Math.floor(game.day / 2), 6);
    spawnNightPack(game.creatures, game.player, Math.random, count, game.day >= 2);
    log(count > 3 ? 'A whole pack howls in the dark…' : 'Wolves howl in the dark…');
    sfx('wolf');
  }
  // A few rabbits wander back in by day.
  if (!night && game.creatures.filter((c) => c.kind === 'rabbit').length < 3 && Math.random() < dt * 0.05) {
    spawnRabbits(game.creatures, game.world, Math.random, 1);
  }

  // --- input: axe, eating, crafting ---
  handleMouseClick();
  if (input.attack && game.mode === 'play') {
    const rect = canvas.getBoundingClientRect();
    const w = screenToWorld(input.mouseX + rect.left, input.mouseY + rect.top);
    const ang = Math.atan2(w.y - game.player.y, w.x - game.player.x);
    if (swingAxe(game.player, Number.isFinite(ang) ? ang : 0)) sfx('hit');
  }
  if (input.eat) {
    const r = eatBerry(game.player, sfx);
    if (r === 'no-berries') log('No berries to eat — gather them from bushes.');
    else if (r === 'full') log('Already full.');
    else log('Ate a berry. +18 hunger');
  }
  if (input.craftToggle) {
    game.craftOpen = !game.craftOpen;
    game.craftList = listRecipes(game.player, game.world);
    sfx('click');
  }
  if (input.craftKey && game.craftOpen) {
    const found = game.craftList.find((r) => r.key === input.craftKey);
    if (found) tryCraft(found.id);
  }
  if (game.craftOpen) game.craftList = listRecipes(game.player, game.world);

  // --- the world moves ---
  updatePlayer(game.player, input, game.world, dt, night, sfx, log);
  updateCreatures(game.creatures, game.player, game.world, dt, night, sfx, log);
  updateCamera(game.camera, game.player.x, game.player.y);

  // --- hunger and hurt end the run ---
  if (game.player.health <= 0) {
    game.mode = 'over';
    log('The wood went dark…');
  }
}

function restart() {
  const fresh = newGame();
  Object.assign(game, fresh);
  if (shotName) applyShot(game, shotName);
  updateCamera(game.camera, game.player.x, game.player.y);
  log('A new day in Lanternwood.');
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  if (!game.frozen) update(dt);
  render(ctx, game, game.camera, now);
  endFrame(input);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

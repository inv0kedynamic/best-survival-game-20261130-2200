// Lanternwood — render.js
// Everything the eye sees: the valley, its trees and pond, the day-night
// light, the campfire glow, the creatures, the survivor, and the HUD —
// health and hunger bars, inventory, crafting panel and messages —
// all drawn in the same hand-painted canvas style.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, ITEM_NAMES, ITEM_COLORS, RECIPE_ORDER, RECIPES } from './config.js';

// How bright the world is at a given time of day (0 = dawn .. 1 = next dawn).
export function daylight(t) {
  if (t < 0.58) return 1;
  if (t < 0.70) return 1 - (t - 0.58) / 0.12 * 0.78; // dusk
  if (t < 0.94) return 0.22;                          // night
  return 0.22 + (t - 0.94) / 0.06 * 0.78;            // dawn
}

export function isNightTime(t) {
  return t >= 0.66 && t < 0.95;
}

function skyTint(t) {
  const d = daylight(t);
  if (d > 0.9) return null;
  if (t < 0.70) return { color: '232,120,60', a: (1 - d) * 0.28 };   // dusk orange
  if (t < 0.94) return { color: '16,24,64', a: (1 - d) * 0.55 };      // night blue
  return { color: '240,160,90', a: (1 - d) * 0.22 };                    // dawn rose
}

function lerpColor(a, b, f) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * f));
}

function grassColor(t) {
  const day = [104, 164, 82];
  const dusk = [122, 118, 70];
  const night = [38, 56, 44];
  const d = daylight(t);
  if (t < 0.58 || t >= 0.94) return `rgb(${day.join(',')})`;
  if (t < 0.70) return `rgb(${lerpColor(day, dusk, (t - 0.58) / 0.12).join(',')})`;
  if (t < 0.94) return `rgb(${night.join(',')})`;
  return `rgb(${lerpColor(night, day, (t - 0.94) / 0.06).join(',')})`;
}

export function createCamera() {
  return { x: 0, y: 0 };
}

export function updateCamera(cam, px, py) {
  const tx = Math.max(0, Math.min(WORLD_W - VIEW_W, px - VIEW_W / 2));
  const ty = Math.max(0, Math.min(WORLD_H - VIEW_H, py - VIEW_H / 2));
  cam.x += (tx - cam.x) * 0.12;
  cam.y += (ty - cam.y) * 0.12;
}

// ---- drawing helpers ----

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTree(ctx, t, time, now) {
  const sway = Math.sin(now * 0.001 + t.sway) * 2 * t.size;
  const s = t.size;
  ctx.save();
  ctx.translate(t.x, t.y);
  // trunk
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(-4 * s, -26 * s, 8 * s, 26 * s);
  if (t.kind === 'pine') {
    ctx.fillStyle = '#2e6b3a';
    for (let i = 0; i < 3; i++) {
      const w = (46 - i * 12) * s;
      const y = -24 * s - i * 20 * s;
      ctx.beginPath();
      ctx.moveTo(-w / 2 + sway * 0.3, y);
      ctx.lineTo(sway * 0.3, y - 30 * s);
      ctx.lineTo(w / 2 + sway * 0.3, y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#3f8a4c';
    ctx.beginPath();
    ctx.moveTo(-14 * s + sway * 0.3, -44 * s);
    ctx.lineTo(sway * 0.3, -74 * s);
    ctx.lineTo(14 * s + sway * 0.3, -44 * s);
    ctx.closePath();
    ctx.fill();
  } else {
    // oak: round canopy, a few amber apples
    ctx.fillStyle = '#4c8a3f';
    ctx.beginPath(); ctx.arc(sway, -46 * s, 30 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5da24a';
    ctx.beginPath(); ctx.arc(-16 * s + sway, -34 * s, 20 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16 * s + sway, -34 * s, 20 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8a13c';
    ctx.beginPath(); ctx.arc(-8 * s + sway, -40 * s, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10 * s + sway, -52 * s, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawRock(ctx, r) {
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.fillStyle = '#8b939e';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20 * r.size, 14 * r.size, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#aab2bd';
  ctx.beginPath();
  ctx.ellipse(-4 * r.size, -4 * r.size, 11 * r.size, 7 * r.size, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBush(ctx, b, now) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = '#3f7d36';
  ctx.beginPath(); ctx.arc(0, -6, 18 * b.size, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4f9a44';
  ctx.beginPath(); ctx.arc(-10 * b.size, -2, 12 * b.size, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(10 * b.size, -2, 12 * b.size, 0, Math.PI * 2); ctx.fill();
  if (b.berries > 0) {
    ctx.fillStyle = '#d94f6a';
    for (let i = 0; i < b.berries; i++) {
      const a = -0.6 + i * 0.6;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 11 * b.size, -8 + Math.sin(a) * 7 * b.size, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCampfire(ctx, s, now) {
  ctx.save();
  ctx.translate(s.x, s.y);
  // stone ring
  ctx.fillStyle = '#7d838c';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 16, Math.sin(a) * 9, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // logs
  ctx.strokeStyle = '#5d3d22';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-10, 4); ctx.lineTo(10, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(-10, -4); ctx.stroke();
  if (s.lit) {
    const flick = Math.sin(now * 0.02) * 3 + Math.sin(now * 0.043) * 2;
    const g = ctx.createRadialGradient(0, -6, 2, 0, -6, 34);
    g.addColorStop(0, 'rgba(255,220,120,0.9)');
    g.addColorStop(0.5, 'rgba(255,140,50,0.55)');
    g.addColorStop(1, 'rgba(255,100,30,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, -6, 34, 0, Math.PI * 2); ctx.fill();
    // flame tongues
    ctx.fillStyle = '#ff9a2e';
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.quadraticCurveTo(-12, -16 - flick, 0, -26 - flick);
    ctx.quadraticCurveTo(12, -16 - flick, 8, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(-4, 2);
    ctx.quadraticCurveTo(-6, -10, 0, -16 - flick * 0.5);
    ctx.quadraticCurveTo(6, -10, 4, 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawWall(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.fillStyle = '#7a5a34';
  for (let i = -2; i <= 2; i++) {
    ctx.fillRect(i * 11 - 5, -22, 10, 30);
    ctx.fillStyle = i % 2 ? '#6b4c2a' : '#8a6a3e';
  }
  ctx.fillStyle = '#5d3d22';
  ctx.fillRect(-28, -14, 56, 5);
  ctx.restore();
}

function drawWolf(ctx, w, now) {
  const bob = Math.sin(w.walkPhase) * 2;
  ctx.save();
  ctx.translate(w.x, w.y + bob * 0.4);
  ctx.scale(w.facing, 1);
  const fur = w.kind === 'alpha' ? '#3a3a44' : '#6f7680';
  const belly = w.kind === 'alpha' ? '#23232c' : '#9aa0a8';
  // tail
  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.moveTo(-16, -4); ctx.quadraticCurveTo(-30, -8 + bob, -28, 4); ctx.quadraticCurveTo(-18, 6, -14, 2); ctx.closePath(); ctx.fill();
  // body
  ctx.beginPath(); ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = belly;
  ctx.beginPath(); ctx.ellipse(2, 4, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
  // legs
  ctx.fillStyle = fur;
  const lp = Math.sin(w.walkPhase) * 4;
  ctx.fillRect(-12, 6, 5, 10 + lp * 0.3);
  ctx.fillRect(-2, 6, 5, 10 - lp * 0.3);
  ctx.fillRect(8, 6, 5, 10 + lp * 0.3);
  // head
  ctx.beginPath(); ctx.arc(20, -8, 10, 0, Math.PI * 2); ctx.fill();
  // ears
  ctx.beginPath(); ctx.moveTo(14, -15); ctx.lineTo(16, -24); ctx.lineTo(21, -16); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(23, -16); ctx.lineTo(27, -24); ctx.lineTo(29, -15); ctx.closePath(); ctx.fill();
  // snout
  ctx.fillStyle = belly;
  ctx.beginPath(); ctx.ellipse(29, -5, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
  // glowing eyes
  ctx.fillStyle = w.kind === 'alpha' ? '#ff5a2e' : '#ffd23e';
  ctx.beginPath(); ctx.arc(22, -10, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(27, -10, 1.6, 0, Math.PI * 2); ctx.fill();
  if (w.flash > 0) {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(0, -4, 22, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // hp bar for hurt wolves
  if (w.hp < w.maxHp) {
    ctx.scale(w.facing, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-18, -34, 36, 5);
    ctx.fillStyle = '#e05252';
    ctx.fillRect(-17, -33, 34 * (w.hp / w.maxHp), 3);
  }
  ctx.restore();
}

function drawRabbit(ctx, r) {
  const bob = Math.sin(r.walkPhase) * 1.5;
  ctx.save();
  ctx.translate(r.x, r.y + bob * 0.3);
  ctx.scale(r.facing, 1);
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.ellipse(0, 0, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(10, -6, 6.5, 0, Math.PI * 2); ctx.fill();
  // ears
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.ellipse(8, -16, 2.5, 8, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(13, -16, 2.5, 8, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9a0a8';
  ctx.beginPath(); ctx.ellipse(8, -16, 1.2, 5, -0.2, 0, Math.PI * 2); ctx.fill();
  // eye
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(12, -7, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, p, now) {
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 3 : Math.sin(now * 0.002) * 1.2;
  ctx.save();
  ctx.translate(p.x, p.y - bob * 0.4);
  ctx.scale(p.facing, 1);
  if (p.hurtFlash > 0) ctx.globalAlpha = 0.55 + 0.45 * Math.sin(now * 0.05);
  // legs
  ctx.fillStyle = '#4a3626';
  const lp = p.moving ? Math.sin(p.walkPhase) * 5 : 0;
  ctx.fillRect(-8, 2, 6, 12 + lp * 0.2);
  ctx.fillRect(2, 2, 6, 12 - lp * 0.2);
  // cloak body
  ctx.fillStyle = '#7a5c8e';
  ctx.beginPath();
  ctx.moveTo(-11, 4);
  ctx.quadraticCurveTo(-13, -14, 0, -16);
  ctx.quadraticCurveTo(13, -14, 11, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8f6fa8';
  ctx.fillRect(-11, -8, 22, 5);
  // belt + satchel
  ctx.fillStyle = '#c9a24a';
  ctx.fillRect(-11, -2, 22, 3);
  ctx.fillStyle = '#8a6a3e';
  ctx.fillRect(-14, -6, 7, 9);
  // head + hood
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(0, -24, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5c8e';
  ctx.beginPath(); ctx.arc(0, -26, 11, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-11, -26); ctx.lineTo(-14, -14); ctx.lineTo(-6, -24); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(11, -26); ctx.lineTo(14, -14); ctx.lineTo(6, -24); ctx.closePath(); ctx.fill();
  // eyes
  ctx.fillStyle = '#2b2118';
  ctx.beginPath(); ctx.arc(3, -24, 1.5, 0, Math.PI * 2); ctx.fill();
  // torch in hand
  if (p.hasTorch) {
    ctx.strokeStyle = '#5d3d22';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(10, -8); ctx.lineTo(20, -18); ctx.stroke();
    const g = ctx.createRadialGradient(20, -20, 1, 20, -20, 14);
    g.addColorStop(0, 'rgba(255,220,120,0.95)');
    g.addColorStop(1, 'rgba(255,140,50,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(20, -20, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff9a2e';
    ctx.beginPath(); ctx.arc(20, -20, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  // axe swing arc
  if (p.attackTimer > 0) {
    ctx.rotate(p.attackAngle);
    ctx.strokeStyle = 'rgba(255,240,200,0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 46, -0.9, 0.9); ctx.stroke();
    ctx.strokeStyle = '#c9a24a';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(48, 0); ctx.stroke();
    ctx.fillStyle = '#c8ccd2';
    ctx.beginPath(); ctx.arc(50, 0, 8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // gather progress ring above the head
  if (p.gatherTarget && p.gatherProgress > 0) {
    ctx.save();
    ctx.translate(p.x, p.y - 48);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(0, 0, 11, -Math.PI / 2, -Math.PI / 2 + p.gatherProgress * Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

// ---- the world ----

function drawWorld(ctx, game, cam, now) {
  const { world, timeOfDay } = game;
  ctx.fillStyle = grassColor(timeOfDay);
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // mottled grass patches
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  const d = daylight(timeOfDay);
  ctx.globalAlpha = 0.25 * d + 0.08;
  ctx.fillStyle = '#7fb069';
  for (let i = 0; i < 60; i++) {
    const px = ((i * 397) % WORLD_W);
    const py = ((i * 211) % WORLD_H);
    ctx.beginPath(); ctx.ellipse(px, py, 60 + (i % 5) * 14, 34 + (i % 3) * 10, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // grass tufts (only near the camera)
  ctx.strokeStyle = '#5d8a45';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const g of world.grassTufts) {
    if (g.x < cam.x - 40 || g.x > cam.x + VIEW_W + 40 || g.y < cam.y - 40 || g.y > cam.y + VIEW_H + 40) continue;
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x + g.lean * 6, g.y - 9);
  }
  ctx.stroke();

  // pond
  const p = world.pond;
  const pg = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, p.rx);
  pg.addColorStop(0, '#6fb7d8');
  pg.addColorStop(1, '#3f7ea6');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9b078';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx + 3, p.ry + 3, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(p.x - 40, p.y - 20, 60, 12, -0.2, 0, Math.PI * 2); ctx.stroke();

  // flowers
  for (const f of world.flowers) {
    if (f.x < cam.x - 20 || f.x > cam.x + VIEW_W + 20 || f.y < cam.y - 20 || f.y > cam.y + VIEW_H + 20) continue;
    ctx.fillStyle = f.hue;
    ctx.beginPath(); ctx.arc(f.x, f.y - 4, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2d06b';
    ctx.beginPath(); ctx.arc(f.x, f.y - 4, 1.5, 0, Math.PI * 2); ctx.fill();
  }

  // depth-sorted drawables: trees, rocks, bushes, structures, creatures, player
  const drawables = [];
  for (const t of world.trees) drawables.push({ y: t.y, draw: () => drawTree(ctx, t, timeOfDay, now) });
  for (const r of world.rocks) drawables.push({ y: r.y, draw: () => drawRock(ctx, r) });
  for (const b of world.bushes) drawables.push({ y: b.y, draw: () => drawBush(ctx, b, now) });
  for (const s of world.structures) {
    drawables.push({ y: s.y, draw: () => (s.kind === 'campfire' ? drawCampfire(ctx, s, now) : s.kind === 'wall' ? drawWall(ctx, s) : null) });
  }
  for (const c of game.creatures) {
    drawables.push({ y: c.y, draw: () => (c.kind === 'rabbit' ? drawRabbit(ctx, c) : drawWolf(ctx, c, now)) });
  }
  drawables.push({ y: game.player.y, draw: () => drawPlayer(ctx, game.player, now) });
  drawables.sort((a, b) => a.y - b.y);
  for (const item of drawables) item.draw();

  // fireflies after dusk
  if (isNightTime(timeOfDay) || timeOfDay > 0.6) {
    for (const f of world.fireflies) {
      const fx = f.x + Math.sin(now * 0.0006 * f.speed + f.phase) * 30;
      const fy = f.y + Math.cos(now * 0.0008 * f.speed + f.phase) * 18;
      const glow = 0.4 + 0.6 * Math.abs(Math.sin(now * 0.002 + f.phase));
      ctx.fillStyle = `rgba(190,255,140,${glow})`;
      ctx.beginPath(); ctx.arc(fx, fy, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  // drifting cloud shadows
  ctx.fillStyle = 'rgba(20,30,50,0.10)';
  for (const c of world.clouds) {
    ctx.beginPath(); ctx.ellipse(c.x, c.y, c.w / 2, c.w / 6, 0, 0, Math.PI * 2); ctx.fill();
  }

  // rain streaks
  if (game.weather === 'rain') {
    ctx.strokeStyle = 'rgba(180,200,230,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 40; i++) {
      const rx = cam.x + ((i * 173 + now * 0.35) % (VIEW_W + 80)) - 40;
      const ry = cam.y + ((i * 97 + now * 0.9) % (VIEW_H + 40)) - 20;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// ---- lighting: night darkness with pools of warm light ----

let lightCanvas = null;
function drawLighting(ctx, game, cam) {
  const { world, player, timeOfDay } = game;
  const d = daylight(timeOfDay);
  if (d > 0.96) return;
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = VIEW_W;
    lightCanvas.height = VIEW_H;
  }
  const lc = lightCanvas.getContext('2d');
  lc.clearRect(0, 0, VIEW_W, VIEW_H);
  const tint = skyTint(timeOfDay);
  lc.fillStyle = tint ? `rgba(${tint.color},${tint.a + (1 - d) * 0.25})` : `rgba(10,16,40,${(1 - d) * 0.55})`;
  lc.fillRect(0, 0, VIEW_W, VIEW_H);
  lc.globalCompositeOperation = 'destination-out';
  const hole = (wx, wy, r, strength) => {
    const x = wx - cam.x, y = wy - cam.y;
    const g = lc.createRadialGradient(x, y, 8, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lc.fillStyle = g;
    lc.beginPath(); lc.arc(x, y, r, 0, Math.PI * 2); lc.fill();
  };
  hole(player.x, player.y, 110 + (player.hasTorch ? 90 : 0), 0.85);
  for (const s of world.structures) {
    if (s.kind === 'campfire' && s.lit) hole(s.x, s.y, 260, 0.95);
  }
  lc.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCanvas, 0, 0);
}

// ---- HUD ----

function bar(ctx, x, y, w, h, frac, fill, label, icon) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,18,24,0.72)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 8);
  ctx.fill();
  ctx.fillStyle = '#3a3230';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    roundRect(ctx, x, y, Math.max(8, w * frac), h, 6);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${label} ${Math.ceil(frac * 100)}`, x + 8, y + h / 2 + 0.5);
  ctx.restore();
}

function drawHud(ctx, game) {
  const { player, day, timeOfDay } = game;
  ctx.save();
  // top-left: health + hunger
  bar(ctx, 18, 16, 220, 20, player.health / 100, '#d94f4f', 'Health', '♥');
  bar(ctx, 18, 44, 220, 20, player.hunger / 100, '#e8a13c', 'Hunger', '🍖');
  if (player.health < 30) {
    ctx.fillStyle = `rgba(217,79,79,${0.25 + 0.2 * Math.sin(Date.now() * 0.006)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  // top-center: day + clock dial
  ctx.fillStyle = 'rgba(20,18,24,0.72)';
  roundRect(ctx, VIEW_W / 2 - 110, 14, 220, 46, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Day ${day}`, VIEW_W / 2, 30);
  // sun/moon dial
  const cx = VIEW_W / 2 + 78, cy = 37, r = 11;
  ctx.strokeStyle = '#ffe9b0';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  const ang = -Math.PI / 2 + timeOfDay * Math.PI * 2;
  const night = isNightTime(timeOfDay);
  ctx.fillStyle = night ? '#cdd6f4' : '#ffd76a';
  ctx.beginPath();
  ctx.arc(cx + Math.cos(ang) * r * 0.62, cy + Math.sin(ang) * r * 0.62, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(night ? 'Night — wolves hunt' : (timeOfDay > 0.58 ? 'Dusk — light a fire' : 'Daylight'), VIEW_W / 2 - 96, 50);

  // top-right: kills / gathered / built
  ctx.fillStyle = 'rgba(20,18,24,0.72)';
  roundRect(ctx, VIEW_W - 218, 14, 200, 46, 10);
  ctx.fill();
  ctx.fillStyle = '#e8e2d4';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`🐺 Driven off: ${player.kills}   🌲 Gathered: ${player.gathered}   🔨 Built: ${player.built}`, VIEW_W - 30, 37);

  // bottom-left: inventory slots
  const items = ['wood', 'stone', 'berry', 'fiber'];
  ctx.textAlign = 'center';
  items.forEach((item, i) => {
    const x = 18 + i * 64, y = VIEW_H - 66;
    ctx.fillStyle = 'rgba(20,18,24,0.72)';
    roundRect(ctx, x, y, 56, 56, 10);
    ctx.fill();
    ctx.fillStyle = ITEM_COLORS[item];
    ctx.beginPath(); ctx.arc(x + 28, y + 20, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(String(player.inventory[item] || 0), x + 28, y + 44);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#d8d2c4';
    ctx.fillText(ITEM_NAMES[item], x + 28, y + 52);
  });
  ctx.fillStyle = 'rgba(20,18,24,0.6)';
  roundRect(ctx, 18, VIEW_H - 96, 250, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('E gather · Space swing axe · F eat berry · Q craft', 26, VIEW_H - 85);

  // gather prompt
  if (player.gatherTarget && game.mode === 'play') {
    const kindName = { tree: 'oak', pine: 'pine', rock: 'stone', bush: 'berry bush', flower: 'wildflower' }[player.gatherTarget.kind] || 'resource';
    ctx.fillStyle = 'rgba(20,18,24,0.72)';
    const label = `Hold E — gather ${kindName}`;
    ctx.font = 'bold 14px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 24;
    roundRect(ctx, VIEW_W / 2 - w / 2, VIEW_H - 150, w, 32, 9);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'center';
    ctx.fillText(label, VIEW_W / 2, VIEW_H - 133);
  }

  // message log, bottom-right
  ctx.textAlign = 'right';
  ctx.font = '13px system-ui, sans-serif';
  game.messages.slice(-4).forEach((m, i) => {
    ctx.globalAlpha = 1 - i * 0.18;
    ctx.fillStyle = 'rgba(20,18,24,0.6)';
    const w = ctx.measureText(m).width + 18;
    roundRect(ctx, VIEW_W - 18 - w, VIEW_H - 66 - i * 26, w, 21, 7);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(m, VIEW_W - 27, VIEW_H - 55 - i * 26);
  });
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawCraftPanel(ctx, game) {
  if (!game.craftOpen) return;
  const recipes = game.craftList || [];
  const panelW = 320, panelH = 96 + recipes.length * 62;
  const x = VIEW_W - panelW - 18, y = 76;
  ctx.save();
  ctx.fillStyle = 'rgba(24,20,28,0.92)';
  roundRect(ctx, x, y, panelW, panelH, 12);
  ctx.fill();
  ctx.strokeStyle = '#c9a24a';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, panelW, panelH, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🔨 Crafting  (Q to close)', x + 16, y + 28);
  recipes.forEach((r, i) => {
    const ry = y + 44 + i * 62;
    ctx.fillStyle = r.canCraft ? 'rgba(255,233,176,0.12)' : 'rgba(255,255,255,0.04)';
    roundRect(ctx, x + 10, ry, panelW - 20, 54, 8);
    ctx.fill();
    ctx.fillStyle = r.canCraft ? '#ffe9b0' : '#9a948a';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`[${r.key}] ${r.name}`, x + 20, ry + 18);
    const cost = Object.entries(r.cost).map(([item, n]) => `${n} ${ITEM_NAMES[item]}`).join(' + ');
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = r.canCraft ? '#d8d2c4' : '#8a8478';
    ctx.fillText(cost + (r.blocked ? '  — needs a lit campfire nearby' : ''), x + 20, ry + 36);
    ctx.fillStyle = r.canCraft ? '#7fb069' : '#6a655c';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(r.canCraft ? 'READY' : (r.blocked ? 'NO FIRE' : 'NEED MORE'), x + panelW - 20, ry + 18);
    ctx.textAlign = 'left';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#b0a894';
    ctx.fillText(r.blurb, x + 20, ry + 50);
  });
  ctx.restore();
}

function drawTitle(ctx, game, now) {
  ctx.save();
  ctx.fillStyle = 'rgba(12,16,28,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 76px Georgia, serif';
  ctx.shadowColor = 'rgba(255,170,60,0.7)';
  ctx.shadowBlur = 34;
  ctx.fillText('LANTERNWOOD', VIEW_W / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f2e8d5';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('Gather by day. Build before dark. Survive the night.', VIEW_W / 2, 258);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#d8d2c4';
  ctx.fillText('WASD / arrows — move      E — gather      Space — swing axe', VIEW_W / 2, 330);
  ctx.fillText('Q — crafting      F — eat a berry      Click — walk there      P — pause', VIEW_W / 2, 358);
  const pulse = 0.6 + 0.4 * Math.sin(now * 0.004);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press Enter or click to begin', VIEW_W / 2, 440);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#b0a894';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('An original survival game · seed ' + game.seed, VIEW_W / 2, 690);
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(12,14,22,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 48px Georgia, serif';
  ctx.fillText('Paused', VIEW_W / 2, 330);
  ctx.fillStyle = '#d8d2c4';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('P or Esc to resume · R to restart · M to mute', VIEW_W / 2, 372);
  ctx.restore();
}

function drawGameOver(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,8,10,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e05252';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('The wood went dark…', VIEW_W / 2, 300);
  ctx.fillStyle = '#f2e8d5';
  ctx.font = '20px Georgia, serif';
  ctx.fillText(`You survived ${game.day - 1} night${game.day - 1 === 1 ? '' : 's'} and drove off ${game.player.kills} wolves.`, VIEW_W / 2, 356);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R to try again', VIEW_W / 2, 420);
  ctx.restore();
}

function drawVignette(ctx) {
  const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.45, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

export function render(ctx, game, cam, now) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (game.mode === 'title') {
    // Title shows the valley in daylight behind the menu.
    drawWorld(ctx, game, cam, now);
    drawTitle(ctx, game, now);
    drawVignette(ctx);
    return;
  }
  drawWorld(ctx, game, cam, now);
  drawLighting(ctx, game, cam);
  drawVignette(ctx);
  drawHud(ctx, game);
  drawCraftPanel(ctx, game);
  if (game.mode === 'paused') drawPaused(ctx);
  if (game.mode === 'over') drawGameOver(ctx, game);
}

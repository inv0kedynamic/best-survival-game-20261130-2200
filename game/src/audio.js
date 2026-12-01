// Lanternwood — audio.js
// All sound is synthesized with WebAudio: no audio files, nothing to load.
// Short blips for gathering, crafting, hits and eating; a soft wind pad
// that hums under the game; a low drone that creeps in after dark.

export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    wind: null,
    muted: false,
    enabled: false,
  };
  return audio;
}

// Must be called from a user gesture (click / key) the first time.
export function unlockAudio(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return;
  }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.35;
    audio.master.connect(audio.ctx.destination);
    audio.enabled = true;
    startWind(audio);
  } catch {
    audio.enabled = false;
  }
}

function tone(audio, freq, dur, type, vol, slideTo) {
  if (!audio.enabled || audio.muted || !audio.ctx) return;
  const t = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  const g = audio.ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol || 0.2, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g);
  g.connect(audio.master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(audio, dur, vol, lowpass) {
  if (!audio.enabled || audio.muted || !audio.ctx) return;
  const t = audio.ctx.currentTime;
  const len = Math.floor(audio.ctx.sampleRate * dur);
  const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audio.ctx.createBufferSource();
  src.buffer = buf;
  const filter = audio.ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass || 1200;
  const g = audio.ctx.createGain();
  g.gain.value = vol || 0.2;
  src.connect(filter);
  filter.connect(g);
  g.connect(audio.master);
  src.start(t);
}

export function playSfx(audio, name) {
  if (!audio.enabled) return;
  switch (name) {
    case 'gather': tone(audio, 520, 0.12, 'triangle', 0.25, 760); break;
    case 'craft': tone(audio, 330, 0.1, 'square', 0.12); setTimeout(() => tone(audio, 495, 0.14, 'square', 0.12), 90); break;
    case 'hit': noiseBurst(audio, 0.12, 0.3, 900); tone(audio, 160, 0.1, 'sawtooth', 0.15, 90); break;
    case 'hurt': tone(audio, 220, 0.25, 'sawtooth', 0.2, 110); break;
    case 'eat': tone(audio, 440, 0.08, 'sine', 0.2, 660); setTimeout(() => tone(audio, 550, 0.08, 'sine', 0.18, 700), 110); break;
    case 'kill': tone(audio, 392, 0.15, 'triangle', 0.22, 196); break;
    case 'wolf': tone(audio, 98, 0.7, 'sawtooth', 0.14, 65); break;
    case 'dawn': tone(audio, 523, 0.5, 'sine', 0.15, 784); break;
    case 'dusk': tone(audio, 392, 0.6, 'sine', 0.14, 262); break;
    case 'click': tone(audio, 700, 0.05, 'square', 0.08); break;
    case 'denied': tone(audio, 180, 0.15, 'square', 0.12, 140); break;
    case 'fire': noiseBurst(audio, 0.4, 0.08, 500); break;
    default: break;
  }
}

// A soft looping wind pad made of two detuned oscillators through a lowpass.
function startWind(audio) {
  const ctx = audio.ctx;
  const g = ctx.createGain();
  g.gain.value = 0.04;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const o1 = ctx.createOscillator();
  o1.type = 'sine'; o1.frequency.value = 55;
  const o2 = ctx.createOscillator();
  o2.type = 'sine'; o2.frequency.value = 55.7;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain);
  lfoGain.connect(g.gain);
  o1.connect(filter); o2.connect(filter);
  filter.connect(g);
  g.connect(audio.master);
  o1.start(); o2.start(); lfo.start();
  audio.wind = g;
}

export function setNightDrone(audio, isNight) {
  if (!audio.wind) return;
  const target = isNight ? 0.075 : 0.04;
  audio.wind.gain.linearRampToValueAtTime(target, audio.ctx.currentTime + 2);
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}

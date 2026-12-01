// Lanternwood — input.js
// Keyboard and mouse, kept in one small state object the game loop reads.
// WASD / arrows move, E gathers, Space swings the axe, F eats a berry,
// Q opens the crafting menu, 1-5 craft, P or Esc pauses, M mutes, R restarts.

export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    sprint: false,
    gather: false, gatherHeld: false,
    attack: false,
    eat: false,
    craftToggle: false,
    craftKey: null, // '1'..'5' pressed this frame
    pauseToggle: false,
    muteToggle: false,
    restart: false,
    confirm: false,
    mouseX: 0, mouseY: 0,
    mouseDown: false,
    mouseClicked: false,
    clickWorldX: 0, clickWorldY: 0,
    keys: new Set(),
  };
}

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
  KeyE: 'gather',
};

export function attachInput(input, canvas, onFirstGesture) {
  let gestured = false;
  const gesture = () => {
    if (!gestured) { gestured = true; if (onFirstGesture) onFirstGesture(); }
  };

  window.addEventListener('keydown', (e) => {
    gesture();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    input.keys.add(e.code);
    const mapped = KEYMAP[e.code];
    if (mapped) input[mapped] = true;
    if (e.code === 'KeyE') input.gatherHeld = true;
    if (e.code === 'Space') input.attack = true;
    if (e.code === 'KeyF') input.eat = true;
    if (e.code === 'KeyQ' || e.code === 'KeyC') input.craftToggle = true;
    if (e.code === 'KeyP' || e.code === 'Escape') input.pauseToggle = true;
    if (e.code === 'KeyM') input.muteToggle = true;
    if (e.code === 'KeyR') input.restart = true;
    if (e.code === 'Enter') input.confirm = true;
    if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].includes(e.code)) {
      input.craftKey = e.code.slice(-1);
    }
  });

  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
    const mapped = KEYMAP[e.code];
    if (mapped) input[mapped] = false;
    if (e.code === 'KeyE') input.gatherHeld = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - r.left;
    input.mouseY = e.clientY - r.top;
  });

  canvas.addEventListener('mousedown', (e) => {
    gesture();
    const r = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - r.left;
    input.mouseY = e.clientY - r.top;
    input.mouseDown = true;
    input.mouseClicked = true;
  });

  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

// Edge-triggered flags are consumed once per frame by the game loop.
export function endFrame(input) {
  input.attack = false;
  input.eat = false;
  input.craftToggle = false;
  input.craftKey = null;
  input.pauseToggle = false;
  input.muteToggle = false;
  input.restart = false;
  input.confirm = false;
  input.mouseClicked = false;
}

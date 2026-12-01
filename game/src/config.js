// Lanternwood — config.js
// One place for every tuning number: world size, day length, costs, speeds.
// Nothing here draws or moves anything; the other modules read these values.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const WORLD_W = 2600;
export const WORLD_H = 1800;

export const TILE = 40;

// A full day lasts this long in real seconds while playing.
export const DAY_LENGTH = 150;
export const NIGHT_START = 0.62; // fraction of the day when dusk begins
export const NIGHT_END = 0.96;   // fraction of the day when dawn breaks

export const PLAYER_SPEED = 215;
export const PLAYER_RADIUS = 16;
export const PLAYER_MAX_HEALTH = 100;
export const PLAYER_MAX_HUNGER = 100;

// Hunger drains slowly; sprinting and night drain it faster.
export const HUNGER_PER_SECOND = 0.55;
export const HUNGER_NIGHT_MULT = 1.6;
export const STARVE_DAMAGE_PER_SECOND = 2.5;

// Gathering: how close you must stand, and how long one gather takes.
export const GATHER_RANGE = 74;
export const GATHER_TIME = 0.55;

// Axe swing.
export const ATTACK_RANGE = 64;
export const ATTACK_ARC = 1.9;
export const ATTACK_COOLDOWN = 0.42;
export const ATTACK_DAMAGE = 34;

// Wolves.
export const WOLF_SPEED = 132;
export const WOLF_HP = 68;
export const WOLF_DAMAGE = 9;
export const WOLF_ATTACK_RANGE = 30;
export const WOLF_ATTACK_COOLDOWN = 0.9;
export const WOLF_SPAWN_PER_NIGHT = 3;
export const WOLF_FEAR_OF_FIRE = 190; // wolves will not step inside this radius of a lit campfire

// Rabbits are harmless and flee; one gives 2 food when caught.
export const RABBIT_SPEED = 165;
export const RABBIT_HP = 20;

// Campfire light and warmth.
export const CAMPFIRE_LIGHT = 260;
export const TORCH_LIGHT = 150;
export const PLAYER_LIGHT = 110;

// Crafting recipes: id -> { name, cost, needsFire, blurb }
export const RECIPES = {
  campfire: {
    name: 'Campfire', key: '1',
    cost: { wood: 5, stone: 3 },
    blurb: 'Warm light. Wolves keep their distance.',
  },
  torch: {
    name: 'Torch', key: '2',
    cost: { wood: 2, fiber: 1 },
    blurb: 'Carry light with you into the dark.',
  },
  wall: {
    name: 'Palisade Wall', key: '3',
    cost: { wood: 4 },
    blurb: 'A stout log wall. Wolves cannot pass.',
  },
  stew: {
    name: 'Berry Stew', key: '4',
    cost: { berry: 3 },
    needsFire: true,
    blurb: 'Cooked by a campfire. Restores 35 hunger.',
  },
  bandage: {
    name: 'Moss Bandage', key: '5',
    cost: { fiber: 2, berry: 1 },
    blurb: 'Restores 30 health.',
  },
};

export const RECIPE_ORDER = ['campfire', 'torch', 'wall', 'stew', 'bandage'];

// What each resource node yields.
export const YIELDS = {
  tree: { wood: 3 },
  pine: { wood: 3, fiber: 1 },
  rock: { stone: 3 },
  bush: { berry: 2, fiber: 1 },
  flower: { fiber: 1 },
};

export const ITEM_NAMES = {
  wood: 'Wood', stone: 'Stone', berry: 'Berry', fiber: 'Fiber',
};

export const ITEM_COLORS = {
  wood: '#b07a3e', stone: '#9aa3ad', berry: '#d94f6a', fiber: '#7fb069',
};

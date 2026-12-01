[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/inv0kedynamic/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/inv0kedynamic/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# Lanternwood

An original 2D survival game for the make.fun best-survival-game bounty.
You are a hooded traveller in a lantern-lit valley. Gather wood, stone,
berries and fibre by daylight, build a campfire, a torch and palisade walls
before dusk, and survive the wolves that hunt once night falls. Eat berries
or cook a stew by the fire, wrap moss bandages, and see how many nights you
can last. The valley is seeded (`?seed=`), so the same seed always grows the
same world — a new seed grows a new one.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static server and open `game/index.html`.

## Play

- **WASD / arrows** — move (Shift to sprint)
- **E** — gather (hold near a tree, rock, bush or flower)
- **Space** — swing the axe (or click a wolf)
- **Click** — walk there / interact
- **Q** — crafting menu, **1–5** to craft
- **F** — eat a berry, **P** — pause, **M** — mute, **R** — restart

## Crafting

| Recipe | Cost | What it does |
| --- | --- | --- |
| Campfire | 5 wood + 3 stone | Warm light; wolves keep their distance |
| Torch | 2 wood + 1 fibre | Carry light into the dark |
| Palisade Wall | 4 wood | Blocks wolves |
| Berry Stew | 3 berries, needs fire | +35 hunger |
| Moss Bandage | 2 fibre + 1 berry | +30 health |

## Screenshots

`?shot=start|day|craft|night` stages a deterministic scene for screenshots
(see `shots.json`).

No libraries, no network requests, no audio files — every sound is
synthesized with WebAudio. MIT licensed.

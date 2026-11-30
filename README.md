# Emberfall Vale — a survival game

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Tuapaaas/best-survival-game-20261130-2200/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Tuapaaas/best-survival-game-20261130-2200/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

**Emberfall Vale** is an original 2D top-down survival game. You wake up alone in a
green valley with nothing but the clothes on your back. By day you chop pines,
crack rocks and pick berries; by night the gloom wolves come out, the cold bites,
and the only safe place is the light of a fire you built yourself.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no install, no build step — every file the game loads lives
under `game/`.

| Key / input | Action |
|---|---|
| WASD / arrow keys | Move |
| Mouse click (near a tree, rock or bush) | Gather from it |
| Mouse click (elsewhere) | Swing your weapon |
| E | Gather the nearest resource |
| 1–5 | Craft: campfire, shelter, torch, spear, axe |
| Q | Eat berries or wolf meat |
| M | Mute / unmute sound |
| R | Restart after death |

## Survive the loop

- **Health, hunger, warmth.** Hunger drains all day; eat berries or hunt wolves
  for meat. At night your warmth drains — freeze, and your health follows.
- **Gather → craft → answer a danger.** Wood and stone become a campfire (wolves
  keep their distance from its light) and a lean-to shelter (the cold barely
  touches you under it). A stone spear answers the wolves; a torch carries light
  into the dark; an axe doubles your gathering.
- **Choices spend one resource to save another.** Every campfire is 5 wood and
  3 stone you cannot spend on a shelter or a spear. Eating meat heals you, but
  hunting for it risks your health. Standing by the fire is safe, but the
  berries are out in the dark.
- **Day and night change what is safe.** Deer graze by day and flee from you.
  Wolves spawn only at night and hunt you down — unless firelight holds them off.
  Rain comes and goes; a dawn after a night survived feels earned.

## The world

A seeded valley of pines and oaks, berry bushes, boulders, wildflowers and a
pond, with deer that startle and gloom wolves with glowing eyes. Weather (rain),
a day clock, drifting campfire embers, and synthesized WebAudio sounds — chops,
pickups, crafting chimes, growls — all generated in code, no audio files.

## Screenshots

The three shots in `screenshots/` are real renders of this game's own code:

1. `1-day.png` — daytime gathering at a pine, HUD and inventory visible.
2. `2-night.png` — night: moon, firelight, and three gloom wolves closing in.
3. `3-build.png` — the built base camp: campfire and lean-to shelter.

You can stage the same scenes yourself with `?shot=day`, `?shot=night` or
`?shot=build` on the page URL.

## Files

- `game/index.html` + `game/src/*.js` — the game (config, world, player,
  creatures, crafting, hud, render, input, audio, main).
- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`.
- `vendor/makefun-game.ts` — make.fun's dossier library, copied unchanged.
- `screenshots/` — the three real renders above.
- `LICENSE` — MIT.

## License

MIT — see `LICENSE`.

# Starlight Courier

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun rank](https://make.fun/badge/best-arcade-game-20261201-2000/zqp520code/makefun-arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![make.fun reward](https://make.fun/badge/best-arcade-game-20261201-2000/zqp520code/makefun-arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for the [make.fun "Make the best arcade game" bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

You pilot a courier ship through a drifting asteroid belt. Catch the glowing
parcels, fly them to the pulsing green dock ring, and don't hit the rocks.
Gold **express** parcels pay triple but expire in 8 seconds; threading past a
rock earns a near-miss bonus. Each wave adds more and faster asteroids, and
from wave 3 some rocks tumble and change direction. Three hull lives — lose
one and the combo resets.

**Controls:** Arrow keys / WASD to thrust, P to pause, M to mute, R to restart
instantly, Enter to start. All art is drawn in code and all sounds are WebAudio
synth — no assets, no network.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.
To play locally, serve `game/` with any static server (for example
`node serve.ts` in development, or `python3 -m http.server` inside `game/`)
and open it in a desktop browser.

## Layout

- `game/index.html` — page and canvas
- `game/src/config.js` — tuning numbers, colours, wave table, scoring
- `game/src/random.js` — seeded RNG so screenshot scenes are deterministic
- `game/src/input.js` — keyboard and mouse input
- `game/src/world.js` — state, waves, spawning, collisions, scoring, combo
- `game/src/render.js` — all canvas drawing, HUD, title and game-over screens
- `game/src/particles.js` — thruster trail, sparks, bursts, debris
- `game/src/audio.js` — WebAudio synth sounds
- `game/src/shots.js` — staged screenshot scenes (`?shot=start|play|wave|end`)
- `game/src/main.js` — fixed-timestep loop and wiring
- `main.ts` — hand-in program (Node 22 stdlib only)
- `vendor/makefun-game.ts` — make.fun dossier library, unchanged from the kit

Entered on [make.fun](https://make.fun/?ref=wpe0yh45&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

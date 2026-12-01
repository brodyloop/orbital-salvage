# ORBITAL SALVAGE

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/brodyloop/orbital-salvage/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/brodyloop/orbital-salvage/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A salvage tug in the debris ring of a dead station — an original arcade game built for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

## The game

Pilot a salvage tug through a debris ring around a dead station's gravity well. Slingshot the well to reach drifting cargo, grapple the salvage, and dodge the mines and shrapnel. One rule, learned in ten seconds: **thrust + grapple**. A hundred runs to master: gravity slingshots, deeper dives, and streak multipliers.

- **Deeper dives pay more** — COMMON salvage (10 CR) in the outer ring, RARE (25 CR) in the inner ring, EPIC (50 CR) in the deep core, where the mines are densest.
- **Streaks multiply** — grab salvage quickly in a row for x2, x3.
- **Three hulls** — a mine or a shard costs one; the well swallows you and the void loses you.
- **Runs escalate** — collect 8 salvage to complete a run; each new run adds mines and faster shrapnel.
- **Instant restart** — press R, you are flying again.

## Controls

- **WASD / Arrow keys** — thrust
- **Space / Click** — fire the grapple toward the mouse (it snaps to nearby salvage)
- **R** — instant restart · **P** — pause · **M** — mute

## Play it

Open `game/index.html` in desktop Chrome, or serve the folder:

```sh
node serve.ts
# then open http://localhost:8080
```

No network request, no build step — the game is plain static files under `game/`, with synthesized WebAudio sounds (no audio files).

## Layout

- `main.ts` — the entrypoint (Node 22): copies `game/` + `screenshots/` to the output dir and writes `dossier.json` via the vendored make.fun library.
- `vendor/makefun-game.ts` — copied from the kit, unchanged.
- `game/index.html` — the page; `game/src/` is the game's own source, one file per job: `config.js` (tuning), `random.js` (seeded RNG), `input.js` (keyboard + mouse), `audio.js` (synth sounds), `world.js` (simulation), `render.js` (drawing + HUD), `shots.js` (screenshot scenes), `main.js` (loop + state machine).
- `screenshots/` — real renders of the game's own code (`?shot=start|play|deep|end&seed=7`).

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>

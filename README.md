# pepper-pier-grand-prix-makefun

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/akibaratakusei520-source/pepper-pier-grand-prix-makefun/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/akibaratakusei520-source/pepper-pier-grand-prix-makefun/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Pepper Pier Grand Prix** — a complete top-down kart racer in plain
canvas JavaScript, no libraries, no network. Eight karts on a pier-side
circuit with a lighthouse hairpin and a market S-bend, 3 laps, item
boxes (Pepper Dash boost, Slick Peel hazard, Bubble Guard shield),
boost pads on the brave lines, drift-to-boost, off-road slowdown,
rubber-banded AI rivals, live places, lap counter, minimap and a
finish podium.

Controls: arrows / WASD drive, SHIFT drift (release for boost),
SPACE use item, R race again.

## Run it

```sh
python3 -m http.server --directory game 8080
# open http://localhost:8080
```

`main.ts` hands the game in: it copies `game/` and `screenshots/` to
`/output` and writes the dossier with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>

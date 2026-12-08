# soccer-game-20261208

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/jiezhi35/soccer-game-20261208/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/jiezhi35/soccer-game-20261208/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Sunset Strikers** — a 90-minute arcade derby: Ember Reds vs Harbor Blues,
5-a-side under the floodlights. You are the Reds. Dribble, pass, charge a
rising shot — and outscore Harbor before the full-time whistle.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. Or open `game/index.html` directly in a
desktop browser. No network, no account, no build step — the game is plain
static files.

## Play

| Control | What it does |
| --- | --- |
| WASD / arrow keys | Move the active player (gold ring) |
| Hold SPACE, release | Charge, then fire a rising shot at goal |
| X, P, or click the pitch | Pass to a teammate (click to aim the pass) |
| SHIFT | Sprint — drains stamina, shown under the active player |
| C / TAB | Switch to the nearest teammate to the ball |
| ENTER / click | Kick off from the title screen |
| R | Play again after full time |

## The match

- **A real match:** a 90-minute clock (120 real seconds), kick-offs, goals,
  a full-time whistle and a results screen with shots, passes and saves.
- **Two teams of five:** a keeper and four outfielders each, with names,
  numbers and distinct kits. The keeper smothers slow balls and parries
  hard shots; the crowd jumps when the ball crosses the line.
- **Depth, not button-mashing:** passing finds the open teammate, sprinting
  costs stamina, a charged shot rises over the keeper, and two defenders
  closing in will force a pass. The Harbor AI presses, dribbles, shoots in
  range and passes out of trouble.
- **Feel:** the ball rolls, bounces off the boards, lifts on a shot with a
  shrinking shadow and a motion trail; the whistle, the kick thump and the
  goal cheer are synthesised in the browser — no audio files.

## Files

- `game/` — the playable game: `index.html`, `style.css`, `src/` (one job
  per file: `match.js` rules and clock, `ai.js` the Harbor brain and the
  autopilot, `ball.js` physics, `pitch.js` geometry and drawing,
  `teams.js` kits and formations, `render.js` all drawing, `input.js`
  keyboard and mouse, `audio.js` synthesised sounds, `rng.js` the seeded
  random stream, `shots.js` the deterministic screenshot scenes,
  `main.js` the boot and frame loop).
- `screenshots/` — four real renders of the game's own code: title, open
  play, a goal celebration and full time (seed 7, `?shot=…` in `shots.json`).
- `main.ts` — the hand-in program (Node 22, standard library only): copies
  `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `serve.ts` — a tiny static server for local play-testing.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`. An original game: its own idea, art, sounds and names.

---

<sub>Entered on [make.fun](https://make.fun/?ref=kxxnpagq&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>

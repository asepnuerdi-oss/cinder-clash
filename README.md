# Cinder Clash — Duel of the Ember Twins

![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg) ![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/asepnuerdi-oss/cinder-clash/rank.svg) ![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/asepnuerdi-oss/cinder-clash/reward.svg)

Entry for the make.fun bounty
[Make the best two-player fighting game](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
($100 USDC, 50 paid places, ends Monday 30 November 2026 19:00 WIB).

## What it is

A complete, original two-player fighting game that runs offline in a desktop
browser from static files. Two fighters — **Raka, the Ember Knight** and
**Nara, the Storm Dancer** — duel in a sunset temple arena in a best-of-three
match: health bars, a 60-second round timer, round pips, a meter that fills
as you land hits, and a Volcano Burst special when the meter is full.

- **Moves with distinct reach and recovery:** Ember Jab (fast, short),
  Cinder Roundhouse (slower, longer, heavier), Volcano Burst (slow wind-up,
  longest reach, biggest damage, costs a full meter).
- **Feel:** hitstop freezes the action on every connect, blockstun and chip
  damage on a blocked hit, knockback, screen shake, hit sparks, dust, and
  floating damage numbers.
- **Look:** original vector-art fighters with far-apart silhouettes and
  palettes, a painted sunset-candi stage with drifting embers and torches,
  and synthesized WebAudio sound effects (no audio files).

## Controls

- **Player 1 — Raka:** A/D move, W jump, S block, F jab, G kick, H burst
- **Player 2 — Nara:** ←/→ move, ↑ jump, ↓ block, K jab, L kick, ; burst
- **Start:** Enter or click START · **Rematch:** R or click REMATCH · **Mute:** M

## How it works

`game/` is plain static files: `index.html` plus ES modules under `game/src/`,
one job per file (`config.js` tuning, `input.js` keyboard, `fighter.js`
state machine, `combat.js` hit resolution, `render.js` drawing, `audio.js`
synthesized sound, `main.js` the match loop). Nothing is fetched over the
network. `main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json`.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Screenshots

`screenshots/` holds 4 real renders of the game's own code in a desktop
browser: the title screen, a mid-fight exchange, both Bursts colliding, and
the winner's banner. The first by name is the cover.

## License

MIT — see `LICENSE`.

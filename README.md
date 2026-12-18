# Ember Sigils — a three-lane card duel

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Gyokuen01/ember-sigils-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Gyokuen01/ember-sigils-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original card game for the make.fun bounty
[Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000):
duel the Ash Warden across three lanes of the Cinder Court.

## How it plays

- Play cards into the Pyre, Tide and Thorn lanes with Ember that grows each round.
- Every round both sides strike: lane Power chews through Vitality, and the
  excess breaks through to the hero. First hero to 0 Life falls.
- The Warden's hand is face up and his intent is telegraphed — read it, counter it.
- Pair two cards of one suit (Ember ▲, Tide ●, Thorn ◆, Gale ✦) in a lane for
  Resonance +1 Power each.
- Eight keywords combine every hand: Burn, Spark, Ward, Surge, Drain, Rally,
  Echo and Pierce.

## Run it

Static files, no build step, no network request:

```sh
node serve.ts
# open http://localhost:8080
```

Mouse: click a card, then a lane. Keys 1–7 select, Q/W/E choose a lane,
Space ends the turn, M mutes. Sound is synthesised with WebAudio.

## Layout

- `game/` — the playable game (`index.html`, `styles.css`, `src/` modules:
  cards, deck, state, rules, ai, audio, fx, render, input, shots, main)
- `screenshots/` — title, mid-duel table, victory and defeat
- `main.ts` — hands the game in and writes the dossier
- `vendor/makefun-game.ts` — the kit library, unchanged

MIT licensed.

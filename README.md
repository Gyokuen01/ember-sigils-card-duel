# Ember Sigils II — five-warden card duel

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Gyokuen01/ember-sigils-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Gyokuen01/ember-sigils-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A three-lane card duel for the browser, entered in make.fun's
[best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000).
**28 unique cards · 4 suits · 10 keywords · 5 wardens.**

The warden's hand is **face-up**: every round it commits its intent to lanes
where you can see it. Read the intent, counter only the lanes worth winning,
resonate same-suit pairs (+1 power each, Echo doubles it), and let lane
overflow wound the hero (Pierce doubles the wound). Beat a warden and draft
1 of 3 cards into your deck — the four Legends (Solmara, Nerevane, Verdath,
Kaizhul) only appear in the draft — then climb to the next of five wardens,
each with its own intent style: balanced, guard, aggro pressure, control,
and the Hollow Star's herald.

Keywords: Burn, Spark, Ward, Surge, Drain, Rally, Echo, Pierce, Shatter,
Mend. Every card's art is a procedural sigil generated from its own seed —
no two of the 28 cards look alike. Sound is synthesized WebAudio, embers are
a canvas particle field, and the whole game is static files with no build
step and no network requests.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Mouse: click a card, then a glowing lane; CLASH ends the turn.
Keys: 1–7 select a card, 1–3 pick a lane, Enter clashes, M mutes.

## Layout

- `game/src/cards.js` — the 28 cards, 10 keywords, 5 wardens (pure data)
- `game/src/engine.js` — deterministic rules: intent, resonance, clash, draft
- `game/src/art.js` — procedural per-card sigil art (inline SVG)
- `game/src/audio.js` — synthesized WebAudio effects
- `game/src/main.js` — screens, table rendering, input, clash theatre
- `main.ts` — hands `game/` + `screenshots/` in with a dossier

## License

MIT — see `LICENSE`.

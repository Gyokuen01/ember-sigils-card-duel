// Deterministic showcase scenes for screenshots: the real renderer drawing
// real match states, reached with ?shot=title|table|victory|defeat.

import { instantiate } from "./deck.js";
import { createMatch } from "./state.js";

function unit(cardId, owner, vitalityDelta = 0, powerDelta = 0) {
  const u = instantiate(cardId, owner);
  u.vitality += vitalityDelta;
  u.maxVitality = Math.max(u.maxVitality, u.vitality);
  u.power += powerDelta;
  return u;
}

export function showcaseCards() {
  return [
    unit("storm-singer", "player"),
    unit("pyre-knight", "player"),
    unit("tempest-queen", "player"),
    unit("abyss-leviathan", "player"),
    unit("worldroot", "player"),
  ];
}

export function wardenShowcaseCards() {
  return [
    unit("void-harrier", "warden"),
    unit("magma-warden", "warden"),
    unit("tempest-queen", "warden"),
    unit("thorn-duelist", "warden"),
    unit("ash-lancer", "warden"),
  ];
}

export function tableScene() {
  const state = createMatch(42);
  state.phase = "duel";
  state.round = 5;
  state.turn = "player";
  state.player.life = 22;
  state.warden.life = 17;
  state.player.ember = 4;
  state.player.maxEmber = 7;
  state.warden.ember = 6;
  state.warden.maxEmber = 6;
  state.player.deck = state.player.deck.slice(0, 11);
  state.warden.deck = state.warden.deck.slice(0, 12);
  state.player.hand = [
    unit("pyre-knight", "player"),
    unit("storm-singer", "player"),
    unit("thorn-duelist", "player"),
    unit("zephyr-thief", "player"),
    unit("abyss-leviathan", "player"),
  ];
  state.warden.hand = [
    unit("magma-warden", "warden"),
    unit("kite-rider", "warden"),
    unit("reef-guard", "warden"),
    unit("cinder-imp", "warden"),
  ];
  state.lanes[0].player = [unit("cinder-imp", "player"), unit("ash-lancer", "player", -1)];
  state.lanes[0].warden = [unit("briar-pup", "warden")];
  state.lanes[1].player = [unit("foam-sprite", "player")];
  state.lanes[1].warden = [unit("reef-guard", "warden", 2), unit("storm-singer", "warden", -1)];
  state.lanes[2].player = [unit("moss-elder", "player", -2), unit("thorn-duelist", "player", 0, 1)];
  state.lanes[2].warden = [unit("void-harrier", "warden", -1)];
  state.selectedUid = state.player.hand[0].uid;
  state.intent = {
    text: "Intent: an EMBER card (cost 6) toward PYRE LANE. Counter it!",
    suit: "ember",
    lane: 0,
    cost: 6,
  };
  state.log = [
    "Resonance! Your thorn pair hums +1 Power.",
    "Ash Warden plays Void Harrier to THORN LANE.",
    "Burn — You take 2.",
    "You play Thorn Duelist to THORN LANE.",
    "Round 5 — Ember rises to 7.",
  ];
  state.player.cardsPlayed = 9;
  state.player.damageDealt = 13;
  state.stats = { combos: 3, biggestHit: 6, turnsTaken: 4 };
  return state;
}

export function victoryScene() {
  const state = tableScene();
  state.phase = "victory";
  state.winner = "player";
  state.round = 8;
  state.player.life = 14;
  state.warden.life = 0;
  state.player.cardsPlayed = 17;
  state.player.damageDealt = 31;
  state.stats = { combos: 5, biggestHit: 9, turnsTaken: 8 };
  return state;
}

export function defeatScene() {
  const state = tableScene();
  state.phase = "defeat";
  state.winner = "warden";
  state.round = 7;
  state.player.life = 0;
  state.warden.life = 9;
  state.player.cardsPlayed = 14;
  state.player.damageDealt = 21;
  state.stats = { combos: 2, biggestHit: 5, turnsTaken: 7 };
  return state;
}

export function sceneFromQuery(search) {
  const params = new URLSearchParams(search);
  const shot = params.get("shot");
  if (shot === "table") return { kind: "duel", state: tableScene() };
  if (shot === "victory") return { kind: "end", state: victoryScene() };
  if (shot === "defeat") return { kind: "end", state: defeatScene() };
  if (shot === "title") {
    const state = createMatch(42);
    state.phase = "title";
    return { kind: "title", state };
  }
  return null;
}

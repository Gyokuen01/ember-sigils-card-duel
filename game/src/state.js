// Match state for Ember Sigils: two duelists, three lanes, one burning court.

import { buildDeck, drawCards, makeRng } from "./deck.js";

export const LANES = [
  { id: "pyre", name: "PYRE LANE", suit: "ember", motto: "Ember cards resonate here" },
  { id: "tide", name: "TIDE LANE", suit: "tide", motto: "Tide cards resonate here" },
  { id: "thorn", name: "THORN LANE", suit: "thorn", motto: "Thorn cards resonate here" },
];

export const STARTING_LIFE = 30;
export const MAX_LANE_UNITS = 3;

export function createDuelist(id, name, title, rng) {
  return {
    id,
    name,
    title,
    life: STARTING_LIFE,
    maxLife: STARTING_LIFE,
    ember: 0,
    maxEmber: 0,
    deck: buildDeck(id, rng),
    hand: [],
    discard: [],
    fatigue: 0,
    cardsPlayed: 0,
    damageDealt: 0,
  };
}

export function createMatch(seed = 7, difficulty = "warden") {
  const rng = makeRng(seed);
  const state = {
    seed,
    difficulty,
    rng,
    round: 0,
    phase: "title",
    turn: "player",
    player: createDuelist("player", "You", "Sigil Keeper", rng),
    warden: createDuelist("warden", "Ash Warden", "Keeper of the Cinder Court", rng),
    lanes: LANES.map((lane) => ({ ...lane, player: [], warden: [] })),
    log: [],
    lastAbility: null,
    intent: null,
    winner: null,
    selectedUid: null,
    stats: { combos: 0, biggestHit: 0, turnsTaken: 0 },
  };
  return state;
}

export function pushLog(state, line) {
  state.log.unshift(line);
  if (state.log.length > 6) state.log.length = 6;
}

export function startMatch(state) {
  state.phase = "duel";
  state.round = 1;
  state.turn = "player";
  const log = (line) => pushLog(state, line);
  drawCards(state.player, 5, log);
  drawCards(state.warden, 5, log);
  beginTurn(state, state.player);
  pushLog(state, "The Cinder Court ignites. Your move, Sigil Keeper.");
  return state;
}

export function emberForRound(round) {
  return Math.min(3 + round - 1, 8);
}

export function beginTurn(state, duelist) {
  // The Warden plays second with full information, so the court taxes him
  // one Ember each round to keep the duel fair.
  duelist.maxEmber = duelist.id === "warden"
    ? Math.max(2, emberForRound(state.round) - 1)
    : emberForRound(state.round);
  duelist.ember = duelist.maxEmber;
  for (const lane of state.lanes) {
    for (const unit of lane[duelist.id]) unit.justPlayed = false;
  }
}

export function opponentOf(state, duelist) {
  return duelist.id === "player" ? state.warden : state.player;
}

export function lanePower(units) {
  return units.reduce((sum, u) => sum + effectivePower(u, units), 0);
}

export function effectivePower(unit, laneMates) {
  const resonance = laneMates.filter((u) => u.def.suit === unit.def.suit).length >= 2;
  return unit.power + (resonance ? 1 : 0);
}

export function hasResonance(units) {
  const counts = {};
  for (const u of units) counts[u.def.suit] = (counts[u.def.suit] ?? 0) + 1;
  return Object.values(counts).some((n) => n >= 2);
}

export function checkWinner(state) {
  if (state.warden.life <= 0 && state.player.life <= 0) state.winner = "draw";
  else if (state.warden.life <= 0) state.winner = "player";
  else if (state.player.life <= 0) state.winner = "warden";
  if (state.winner) state.phase = state.winner === "player" ? "victory" : "defeat";
  return state.winner;
}

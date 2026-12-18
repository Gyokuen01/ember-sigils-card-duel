// The Ash Warden: a readable opponent. It telegraphs an intent each round,
// then spends its Ember on the plays a human would fear most.

import { canPlay, playCard } from "./rules.js";
import { lanePower } from "./state.js";

export function evaluateLaneForWarden(state, laneIndex) {
  const lane = state.lanes[laneIndex];
  const mine = lanePower(lane.warden);
  const theirs = lanePower(lane.player);
  const pressure = theirs - mine;
  const killThreat = theirs >= state.warden.life ? 40 : 0;
  const lethalSetup = mine >= state.player.life ? 30 : 0;
  return pressure * 2 + killThreat + lethalSetup;
}

export function scorePlay(state, cardInstance, laneIndex) {
  const lane = state.lanes[laneIndex];
  let score = cardInstance.power * 2 + cardInstance.vitality - cardInstance.def.cost;
  score += evaluateLaneForWarden(state, laneIndex) * 0.6;
  const suitMates = lane.warden.filter((u) => u.def.suit === cardInstance.def.suit).length;
  if (suitMates >= 1) score += 4;
  if (lane.suit === cardInstance.def.suit) score += 2;
  const abilityBonus = { burn: 3, spark: 3, ward: 2, rally: 2, pierce: 3, drain: 2, surge: 2, echo: 2 };
  score += abilityBonus[cardInstance.def.ability] ?? 0;
  if (state.warden.life <= 10 && cardInstance.def.ability === "drain") score += 5;
  if (state.player.life <= 6 && cardInstance.def.ability === "burn") score += 6;
  return score;
}

export function wardenIntent(state) {
  const affordable = state.warden.hand.filter((c) => c.def.cost <= state.warden.maxEmber);
  if (!affordable.length) return { text: "The Warden broods — no play telegraphed.", suit: null, lane: null };
  let best = null;
  for (const c of affordable) {
    for (let lane = 0; lane < 3; lane++) {
      if (state.lanes[lane].warden.length >= 3) continue;
      const score = scorePlay(state, c, lane);
      if (!best || score > best.score) best = { card: c, lane, score };
    }
  }
  if (!best) return { text: "The Warden's lanes are full — it will hold.", suit: null, lane: null };
  const laneName = state.lanes[best.lane].name;
  return {
    text: `Intent: a ${best.card.def.suit.toUpperCase()} card (cost ${best.card.def.cost}) toward ${laneName}. Counter it!`,
    suit: best.card.def.suit,
    lane: best.lane,
    cost: best.card.def.cost,
  };
}

export function wardenTakeTurn(state, onPlay) {
  const plays = [];
  let guard = 0;
  while (guard < 8) {
    guard += 1;
    let best = null;
    for (const c of state.warden.hand) {
      for (let lane = 0; lane < 3; lane++) {
        if (canPlay(state, state.warden, c, lane)) continue;
        const score = scorePlay(state, c, lane);
        if (!best || score > best.score) best = { card: c, lane, score };
      }
    }
    if (!best || best.score < 1) break;
    const result = playCard(state, state.warden, best.card.uid, best.lane);
    if (!result.ok) break;
    plays.push(result);
    if (onPlay) onPlay(result);
    if (state.winner) break;
  }
  return plays;
}

// The rules engine: playing cards, keyword abilities and lane combat.

import { drawCards, removeFromHand } from "./deck.js";
import {
  MAX_LANE_UNITS, beginTurn, checkWinner, effectivePower,
  hasResonance, lanePower, opponentOf, pushLog,
} from "./state.js";

export function canPlay(state, duelist, cardInstance, laneIndex) {
  if (state.phase !== "duel") return "The duel is not running.";
  if (cardInstance.def.cost > duelist.ember) return "Not enough Ember.";
  const lane = state.lanes[laneIndex];
  if (!lane) return "Choose a lane.";
  if (lane[duelist.id].length >= MAX_LANE_UNITS) return "That lane is full.";
  return null;
}

export function playCard(state, duelist, uid, laneIndex) {
  const cardInstance = duelist.hand.find((c) => c.uid === uid);
  if (!cardInstance) return { ok: false, reason: "Card not in hand." };
  const refusal = canPlay(state, duelist, cardInstance, laneIndex);
  if (refusal) return { ok: false, reason: refusal };
  removeFromHand(duelist, uid);
  duelist.ember -= cardInstance.def.cost;
  duelist.cardsPlayed += 1;
  cardInstance.justPlayed = true;
  const lane = state.lanes[laneIndex];
  lane[duelist.id].push(cardInstance);
  pushLog(state, `${duelist.name} plays ${cardInstance.def.name} to ${lane.name}.`);
  const events = fireAbility(state, duelist, cardInstance, laneIndex, cardInstance.def.ability);
  if (hasResonance(lane[duelist.id])) {
    state.stats.combos += duelist.id === "player" ? 1 : 0;
    pushLog(state, `Resonance! ${duelist.name}'s ${cardInstance.def.suit} pair hums +1 Power.`);
    events.push({ type: "resonance", lane: laneIndex, side: duelist.id });
  }
  checkWinner(state);
  return { ok: true, events, card: cardInstance };
}

export function fireAbility(state, duelist, source, laneIndex, ability, depth = 0) {
  const foe = opponentOf(state, duelist);
  const lane = state.lanes[laneIndex];
  const events = [];
  const log = (line) => pushLog(state, line);
  switch (ability) {
    case "burn":
      foe.life -= 2; duelist.damageDealt += 2;
      log(`Burn — ${foe.name} takes 2.`);
      events.push({ type: "face", side: foe.id, amount: 2 });
      break;
    case "spark": {
      const targets = [...lane[foe.id]].sort((a, b) => a.vitality - b.vitality);
      if (targets.length) {
        damageUnit(state, targets[0], 3);
        log(`Spark — ${targets[0].def.name} takes 3.`);
        events.push({ type: "spark", lane: laneIndex, side: foe.id, amount: 3 });
      } else {
        foe.life -= 1;
        log(`Spark fizzles into ${foe.name} for 1.`);
        events.push({ type: "face", side: foe.id, amount: 1 });
      }
      break;
    }
    case "ward":
      for (const ally of lane[duelist.id]) { ally.vitality += 2; ally.maxVitality += 2; }
      log(`Ward — ${duelist.name}'s lane hardens +2 Vitality.`);
      events.push({ type: "ward", lane: laneIndex, side: duelist.id });
      break;
    case "surge":
      drawCards(duelist, 1, log);
      log(`Surge — ${duelist.name} draws.`);
      events.push({ type: "draw", side: duelist.id });
      break;
    case "drain":
      duelist.life = Math.min(duelist.maxLife, duelist.life + 3);
      log(`Drain — ${duelist.name} restores 3 Life.`);
      events.push({ type: "heal", side: duelist.id, amount: 3 });
      break;
    case "rally":
      for (const ally of lane[duelist.id]) ally.power += 1;
      log(`Rally — ${duelist.name}'s lane gains +1 Power.`);
      events.push({ type: "rally", lane: laneIndex, side: duelist.id });
      break;
    case "echo":
      if (state.lastAbility && depth === 0) {
        log(`Echo — ${source.def.name} repeats ${state.lastAbility}.`);
        events.push(...fireAbility(state, duelist, source, laneIndex, state.lastAbility, 1));
      } else {
        drawCards(duelist, 1, log);
        log(`Echo finds silence — ${duelist.name} draws instead.`);
      }
      break;
    case "pierce":
      log(`Pierce — ${source.def.name} will double excess lane damage.`);
      events.push({ type: "pierce", lane: laneIndex, side: duelist.id });
      break;
    default:
      break;
  }
  if (depth === 0 && ability !== "echo") state.lastAbility = ability;
  sweepDead(state);
  return events;
}

export function damageUnit(state, unit, amount) {
  unit.vitality -= amount;
  unit.wounded += amount;
  return unit.vitality <= 0;
}

export function sweepDead(state) {
  const fallen = [];
  for (const lane of state.lanes) {
    for (const side of ["player", "warden"]) {
      lane[side] = lane[side].filter((unit) => {
        if (unit.vitality > 0) return true;
        fallen.push(unit);
        state[side].discard.push(unit);
        pushLog(state, `${unit.def.name} shatters into ash.`);
        return false;
      });
    }
  }
  return fallen;
}

export function resolveLaneCombat(state, laneIndex) {
  const lane = state.lanes[laneIndex];
  const events = [];
  for (const [attackerSide, defenderSide] of [["player", "warden"], ["warden", "player"]]) {
    let strike = lanePower(lane[attackerSide]);
    if (strike <= 0) continue;
    const pierce = lane[attackerSide].some((u) => u.def.ability === "pierce");
    for (const defender of [...lane[defenderSide]]) {
      if (strike <= 0) break;
      const dealt = Math.min(strike, defender.vitality);
      damageUnit(state, defender, dealt);
      strike -= dealt;
      events.push({ type: "hit", lane: laneIndex, side: defenderSide, amount: dealt, name: defender.def.name });
    }
    if (strike > 0) {
      const face = pierce ? strike * 2 : strike;
      state[defenderSide].life -= face;
      state[attackerSide].damageDealt += face;
      if (attackerSide === "player") {
        state.stats.biggestHit = Math.max(state.stats.biggestHit, face);
      }
      pushLog(state, `${lane.name}: ${state[attackerSide].name} breaks through for ${face}!`);
      events.push({ type: "face", lane: laneIndex, side: defenderSide, amount: face });
    }
  }
  sweepDead(state);
  checkWinner(state);
  return events;
}

export function resolveAllCombat(state) {
  const all = [];
  for (let i = 0; i < state.lanes.length; i++) {
    all.push(...resolveLaneCombat(state, i));
    if (state.winner) break;
  }
  return all;
}

export function endPlayerTurn(state) {
  state.stats.turnsTaken += 1;
  state.turn = "warden";
  return state;
}

export function beginNextRound(state) {
  state.round += 1;
  state.turn = "player";
  const log = (line) => pushLog(state, line);
  drawCards(state.player, 1, log);
  drawCards(state.warden, 1, log);
  beginTurn(state, state.player);
  beginTurn(state, state.warden);
  pushLog(state, `Round ${state.round} — Ember rises to ${state.player.maxEmber}.`);
  checkWinner(state);
  return state;
}

export { effectivePower };

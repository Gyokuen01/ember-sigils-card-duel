// Ember Sigils II — deterministic rules engine.
// Pure functions over plain state: the browser UI and the Node simulation
// both drive this file, so a match replayed from a seed is identical.
import { CARDS, WARDENS, cardById, starterDeck } from "./cards.js";

// Small seeded PRNG (mulberry32) so decks and drafts replay exactly.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(ids, rng) {
  const out = ids.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const LANES = 3;
const MAX_PER_LANE = 2;
export const HERO_HP = 30;

function wardenDeck(warden, rng) {
  const pool = CARDS.filter((c) => warden.suits.includes(c.suit) && !c.legend);
  const ids = [];
  for (const c of pool) { ids.push(c.id); if (c.cost <= 3) ids.push(c.id); }
  if (warden.style === "legend") ids.push("kaizhul", "solmara");
  if (warden.style === "aggro") ids.push("solmara");
  if (warden.style === "control") ids.push("nerevane");
  return shuffled(ids, rng);
}

export function newMatch(seed, wardenIndex, playerDeckIds) {
  const rng = makeRng(seed);
  const warden = WARDENS[wardenIndex];
  const pDeck = shuffled(playerDeckIds.slice(0, 30), rng);
  const wDeck = wardenDeck(warden, rng);
  const state = {
    seed, wardenIndex, warden,
    round: 1,
    player: { hp: HERO_HP, shield: 0, energy: 3, maxEnergy: 3, deck: pDeck, hand: [], lanes: [[], [], []] },
    foe: { hp: warden.hp, shield: 0, energy: warden.energy, deck: wDeck, hand: [], lanes: [[], [], []] },
    intent: [], // face-up: [{cardId, lane}] the warden will play this round
    log: [],
    over: null, // "player" | "foe"
    lastClash: null,
  };
  draw(state.player, 5);
  draw(state.foe, 5);
  planIntent(state, rng);
  return state;
}

function draw(side, n) {
  for (let i = 0; i < n && side.deck.length; i++) side.hand.push(side.deck.pop());
}

// The warden commits face-up at round start: greedy by power-per-energy,
// spread over lanes by style. The player reads it and counters.
export function planIntent(state, rng) {
  const foe = state.foe;
  let energy = Math.min(foe.energy + Math.floor((state.round - 1) / 2), 7);
  const affordable = foe.hand
    .map((id) => cardById(id))
    .sort((a, b) => b.power / b.cost - a.power / a.cost);
  state.intent = [];
  const laneLoad = foe.lanes.map((l) => l.length);
  for (const card of affordable) {
    if (card.cost > energy) continue;
    let lane = laneLoad.indexOf(Math.min(...laneLoad));
    if (state.warden.style === "aggro") {
      // Pressure the lane the player has already invested in most.
      const invested = [0, 1, 2].map((l) => lanePower(state, "player", l));
      lane = invested.indexOf(Math.max(...invested));
      if (laneLoad[lane] >= MAX_PER_LANE) lane = laneLoad.indexOf(Math.min(...laneLoad));
    }
    if (laneLoad[lane] >= MAX_PER_LANE) continue;
    state.intent.push({ cardId: card.id, lane });
    laneLoad[lane]++;
    energy -= card.cost;
  }
  return state.intent;
}

export function canPlay(state, handIndex, lane) {
  const card = cardById(state.player.hand[handIndex]);
  return !!card && !state.over
    && card.cost <= state.player.energy
    && state.player.lanes[lane].length < MAX_PER_LANE;
}

export function playCard(state, handIndex, lane) {
  if (!canPlay(state, handIndex, lane)) return false;
  const [id] = state.player.hand.splice(handIndex, 1);
  const card = cardById(id);
  state.player.energy -= card.cost;
  state.player.lanes[lane].push(id);
  applyOnPlay(state, "player", card, lane);
  state.log.push(`You play ${card.name} to lane ${lane + 1}.`);
  return true;
}

function hurt(side, amount) {
  const blocked = Math.min(side.shield, amount);
  side.shield -= blocked;
  side.hp -= amount - blocked;
  return amount - blocked;
}

function applyOnPlay(state, who, card, lane) {
  const me = state[who];
  const foe = who === "player" ? state.foe : state.player;
  if (card.kw === "Burn") hurt(foe, 2);
  if (card.kw === "Ward") me.shield += 3;
  if (card.kw === "Drain") me.hp = Math.min(HERO_HP + 8, me.hp + 2);
  if (card.kw === "Mend") me.hp = Math.min(HERO_HP + 8, me.hp + 3);
  if (card.kw === "Spark") {
    for (let l = 0; l < LANES; l++) {
      if (foe.lanes[l].length) hurt(foe, 1);
    }
  }
  if (card.kw === "Shatter" && foe.lanes[lane].length) {
    const idx = foe.lanes[lane]
      .map((id, i) => [cardById(id).power, i])
      .sort((a, b) => a[0] - b[0])[0][1];
    const [gone] = foe.lanes[lane].splice(idx, 1);
    state.log.push(`${card.name} shatters ${cardById(gone).name}.`);
  }
}

// Lane strength with Resonance (same-suit pair +1 each, Echo doubles it),
// Rally from neighbouring lanes, and Surge while trailing on life.
export function lanePower(state, who, lane) {
  const me = state[who];
  const foe = who === "player" ? state.foe : state.player;
  const ids = me.lanes[lane];
  let total = 0;
  for (const id of ids) {
    const card = cardById(id);
    total += card.power;
    const pair = ids.some((other) => other !== id && cardById(other).suit === card.suit);
    if (pair) total += card.kw === "Echo" ? 2 : 1;
    if (card.kw === "Surge" && me.hp < foe.hp) total += 2;
  }
  for (let l = 0; l < LANES; l++) {
    if (l === lane) continue;
    for (const id of me.lanes[l]) if (cardById(id).kw === "Rally") total += 1;
  }
  return total;
}

function lanePierce(state, who, lane) {
  return state[who].lanes[lane].some((id) => cardById(id).kw === "Pierce");
}

// End the player's turn: the warden plays its telegraphed intent, then all
// three lanes clash. Losing lane cards are destroyed; overflow hits heroes.
export function endTurn(state, rng) {
  if (state.over) return state;
  for (const step of state.intent) {
    const at = state.foe.hand.indexOf(step.cardId);
    if (at < 0 || state.foe.lanes[step.lane].length >= MAX_PER_LANE) continue;
    state.foe.hand.splice(at, 1);
    state.foe.lanes[step.lane].push(step.cardId);
    applyOnPlay(state, "foe", cardById(step.cardId), step.lane);
  }
  const clash = [];
  for (let lane = 0; lane < LANES; lane++) {
    const mine = lanePower(state, "player", lane);
    const theirs = lanePower(state, "foe", lane);
    let dealt = 0, taken = 0;
    if (mine > theirs) {
      dealt = (mine - theirs) * (lanePierce(state, "player", lane) ? 2 : 1);
      hurt(state.foe, dealt);
      state.foe.lanes[lane] = [];
    } else if (theirs > mine) {
      taken = (theirs - mine) * (lanePierce(state, "foe", lane) ? 2 : 1);
      hurt(state.player, taken);
      state.player.lanes[lane] = [];
    } else if (mine > 0) {
      state.player.lanes[lane] = [];
      state.foe.lanes[lane] = [];
    }
    clash.push({ lane, mine, theirs, dealt, taken });
  }
  state.lastClash = clash;
  state.log.push(`Round ${state.round} clash: ` +
    clash.map((c) => `${c.mine}v${c.theirs}`).join(" · "));
  if (state.foe.hp <= 0) state.over = "player";
  else if (state.player.hp <= 0) state.over = "foe";
  if (state.over) return state;
  state.round++;
  state.player.maxEnergy = Math.min(3 + state.round - 1, 7);
  state.player.energy = state.player.maxEnergy;
  draw(state.player, 2);
  draw(state.foe, 2);
  planIntent(state, rng);
  return state;
}

// Between wardens: draft 1 of 3 (legends enter the pool here).
export function draftChoices(seed, wardenIndex) {
  const rng = makeRng(seed * 7919 + wardenIndex * 104729);
  const pool = shuffled(CARDS.map((c) => c.id), rng);
  const picks = [];
  for (const id of pool) {
    if (picks.length === 3) break;
    if (picks.some((p) => cardById(p).suit === cardById(id).suit)) continue;
    picks.push(id);
  }
  return picks;
}

export function freshCampaignDeck(seed) {
  return shuffled(starterDeck(), makeRng(seed)).slice(0, 24);
}

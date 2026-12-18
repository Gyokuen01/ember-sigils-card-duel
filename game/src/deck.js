// Deck construction, seeded shuffling and drawing for Ember Sigils.

import { catalogById, deckRecipe } from "./cards.js";

let instanceCounter = 0;

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function nextRandom() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function instantiate(cardId, owner) {
  const def = catalogById.get(cardId);
  instanceCounter += 1;
  return {
    uid: `${owner}-${instanceCounter}`,
    def,
    owner,
    power: def.power,
    vitality: def.vitality,
    maxVitality: def.vitality,
    wounded: 0,
    justPlayed: false,
  };
}

export function buildDeck(owner, rng) {
  const deck = deckRecipe().map((id) => instantiate(id, owner));
  shuffleInPlace(deck, rng);
  return deck;
}

export function shuffleInPlace(items, rng) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export function drawCards(duelist, count, log) {
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (duelist.deck.length === 0) {
      duelist.fatigue += 1;
      duelist.life -= duelist.fatigue;
      log(`${duelist.name} is out of cards — fatigue ${duelist.fatigue}!`);
      continue;
    }
    if (duelist.hand.length >= 7) {
      const burned = duelist.deck.pop();
      log(`${duelist.name}'s hand is full — ${burned.def.name} burns away.`);
      continue;
    }
    const c = duelist.deck.pop();
    duelist.hand.push(c);
    drawn.push(c);
  }
  return drawn;
}

export function removeFromHand(duelist, uid) {
  const index = duelist.hand.findIndex((c) => c.uid === uid);
  if (index < 0) return null;
  return duelist.hand.splice(index, 1)[0];
}

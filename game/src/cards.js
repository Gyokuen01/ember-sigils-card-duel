// Ember Sigils card catalog: four original suits, sixteen duelists and spells.
// Every card carries a cost in Ember, a Power that strikes, Vitality that
// absorbs, and one keyword ability that fires when it enters a lane.

export const SUITS = {
  ember: { name: "Ember", glyph: "▲", color: "#ff7a2f", deep: "#7a2405", lane: "Pyre Lane" },
  tide: { name: "Tide", glyph: "●", color: "#2fd4c8", deep: "#065a63", lane: "Tide Lane" },
  thorn: { name: "Thorn", glyph: "◆", color: "#b6e34a", deep: "#3d6210", lane: "Thorn Lane" },
  gale: { name: "Gale", glyph: "✦", color: "#c792ff", deep: "#4b2382", lane: "Gale Lane" },
};

export const ABILITIES = {
  burn: { label: "Burn", text: "Deal 2 to the enemy hero." },
  spark: { label: "Spark", text: "Deal 3 to the weakest enemy in lane." },
  ward: { label: "Ward", text: "Allies in lane gain +2 Vitality." },
  surge: { label: "Surge", text: "Draw a card." },
  drain: { label: "Drain", text: "Restore 3 Life to your hero." },
  rally: { label: "Rally", text: "Allies in lane gain +1 Power." },
  echo: { label: "Echo", text: "Copy the last ability played." },
  pierce: { label: "Pierce", text: "Excess lane damage is doubled." },
};

const card = (id, name, suit, cost, power, vitality, ability, epithet) =>
  ({ id, name, suit, cost, power, vitality, ability, epithet });

export const CATALOG = [
  card("cinder-imp", "Cinder Imp", "ember", 1, 2, 1, "burn", "It laughs in sparks."),
  card("ash-lancer", "Ash Lancer", "ember", 2, 3, 2, "spark", "First through the smoke."),
  card("pyre-knight", "Pyre Knight", "ember", 4, 5, 4, "rally", "His banner never cools."),
  card("magma-warden", "Magma Warden", "ember", 6, 7, 7, "pierce", "The mountain, walking."),
  card("foam-sprite", "Foam Sprite", "tide", 1, 1, 2, "surge", "A whisper of the deep."),
  card("reef-guard", "Reef Guard", "tide", 2, 2, 4, "ward", "It holds the shoreline."),
  card("storm-singer", "Storm Singer", "tide", 3, 3, 3, "echo", "She harmonises with thunder."),
  card("abyss-leviathan", "Abyss Leviathan", "tide", 7, 8, 8, "drain", "Older than the tide charts."),
  card("briar-pup", "Briar Pup", "thorn", 1, 2, 2, "rally", "Small teeth, big courage."),
  card("moss-elder", "Moss Elder", "thorn", 3, 2, 6, "drain", "Roots remember everything."),
  card("thorn-duelist", "Thorn Duelist", "thorn", 3, 4, 3, "spark", "En garde, garden."),
  card("worldroot", "Worldroot Titan", "thorn", 6, 6, 9, "ward", "The forest stands up."),
  card("zephyr-thief", "Zephyr Thief", "gale", 1, 2, 1, "surge", "Gone before the bell."),
  card("kite-rider", "Kite Rider", "gale", 2, 3, 2, "echo", "She rides the updraft home."),
  card("void-harrier", "Void Harrier", "gale", 4, 5, 3, "burn", "It hunts between stars."),
  card("tempest-queen", "Tempest Queen", "gale", 7, 8, 6, "pierce", "Every storm kneels."),
];

export const catalogById = new Map(CATALOG.map((c) => [c.id, c]));

export function deckRecipe() {
  // A 24-card duelling deck: cheap openers doubled, legends single.
  const copies = { 1: 2, 2: 2, 3: 2, 4: 1, 6: 1, 7: 1 };
  const ids = [];
  for (const c of CATALOG) {
    const n = copies[c.cost] ?? 1;
    for (let i = 0; i < n; i++) ids.push(c.id);
  }
  return ids;
}

export function suitOf(cardDef) {
  return SUITS[cardDef.suit];
}

export function abilityOf(cardDef) {
  return ABILITIES[cardDef.ability];
}

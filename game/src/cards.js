// Ember Sigils II — card catalogue: 28 unique cards, 4 suits, 10 keywords,
// and the five-warden ladder. Pure data, no logic.
export const SUITS = {
  ember: { name: "Ember", color: "#ff6a3d", deep: "#7a1e08", shape: "flame" },
  tide: { name: "Tide", color: "#3db9ff", deep: "#083a5c", shape: "wave" },
  thorn: { name: "Thorn", color: "#5fe08a", deep: "#0d4a24", shape: "leaf" },
  void: { name: "Void", color: "#c07dff", deep: "#3a1160", shape: "star" },
};

// keyword -> what it does, shown on the card and in the title-screen legend
export const KEYWORDS = {
  Burn: "2 damage to the enemy hero",
  Spark: "1 damage to every enemy lane",
  Ward: "+3 shield for your hero",
  Surge: "+2 power while you trail on life",
  Drain: "heal your hero for 2",
  Rally: "+1 power to your other lanes",
  Echo: "resonance counts double",
  Pierce: "lane overflow damage is doubled",
  Shatter: "destroy the weakest enemy card here",
  Mend: "heal your hero for 3",
};

// cost = energy, power = lane strength before modifiers.
// Seven cards per suit; the 6-cost card of each suit is a Legend.
export const CARDS = [
  // Ember — aggression and burn
  { id: "cinder-imp", name: "Cinder Imp", suit: "ember", cost: 1, power: 2, kw: "Burn" },
  { id: "ash-runner", name: "Ash Runner", suit: "ember", cost: 1, power: 3, kw: null },
  { id: "flare-adept", name: "Flare Adept", suit: "ember", cost: 2, power: 3, kw: "Spark" },
  { id: "magma-brute", name: "Magma Brute", suit: "ember", cost: 3, power: 5, kw: null },
  { id: "pyre-knight", name: "Pyre Knight", suit: "ember", cost: 3, power: 4, kw: "Pierce" },
  { id: "ember-oracle", name: "Ember Oracle", suit: "ember", cost: 4, power: 5, kw: "Echo" },
  { id: "solmara", name: "Solmara, First Flame", suit: "ember", cost: 6, power: 9, kw: "Burn", legend: true },
  // Tide — shields and control
  { id: "foam-sprite", name: "Foam Sprite", suit: "tide", cost: 1, power: 2, kw: "Ward" },
  { id: "reef-guard", name: "Reef Guard", suit: "tide", cost: 2, power: 4, kw: null },
  { id: "undertow", name: "Undertow Hex", suit: "tide", cost: 2, power: 2, kw: "Shatter" },
  { id: "mist-warden", name: "Mist Warden", suit: "tide", cost: 3, power: 4, kw: "Ward" },
  { id: "tidal-lancer", name: "Tidal Lancer", suit: "tide", cost: 4, power: 6, kw: "Pierce" },
  { id: "pearl-seer", name: "Pearl Seer", suit: "tide", cost: 4, power: 4, kw: "Mend" },
  { id: "nerevane", name: "Nerevane, Drowned Queen", suit: "tide", cost: 6, power: 8, kw: "Shatter", legend: true },
  // Thorn — growth, rally, healing
  { id: "seedling", name: "Briar Seedling", suit: "thorn", cost: 1, power: 2, kw: "Rally" },
  { id: "thorn-scout", name: "Thorn Scout", suit: "thorn", cost: 1, power: 3, kw: null },
  { id: "grove-mender", name: "Grove Mender", suit: "thorn", cost: 2, power: 3, kw: "Mend" },
  { id: "briar-stag", name: "Briar Stag", suit: "thorn", cost: 3, power: 5, kw: "Rally" },
  { id: "root-titan", name: "Root Titan", suit: "thorn", cost: 4, power: 7, kw: null },
  { id: "spore-druid", name: "Spore Druid", suit: "thorn", cost: 3, power: 3, kw: "Echo" },
  { id: "verdath", name: "Verdath, Heartwood", suit: "thorn", cost: 6, power: 9, kw: "Mend", legend: true },
  // Void — drain and surge comebacks
  { id: "shade-rat", name: "Shade Rat", suit: "void", cost: 1, power: 2, kw: "Drain" },
  { id: "gloom-acolyte", name: "Gloom Acolyte", suit: "void", cost: 2, power: 3, kw: "Surge" },
  { id: "void-reaver", name: "Void Reaver", suit: "void", cost: 3, power: 4, kw: "Drain" },
  { id: "starless-eye", name: "Starless Eye", suit: "void", cost: 3, power: 3, kw: "Shatter" },
  { id: "umbral-duelist", name: "Umbral Duelist", suit: "void", cost: 4, power: 6, kw: "Surge" },
  { id: "eclipse-herald", name: "Eclipse Herald", suit: "void", cost: 5, power: 7, kw: "Echo" },
  { id: "kaizhul", name: "Kaizhul, the Hollow Star", suit: "void", cost: 6, power: 10, kw: "Drain", legend: true },
];

export const cardById = (id) => CARDS.find((c) => c.id === id);

// The ladder: five wardens, each with a face-up intent style the player
// reads and counters. hp and energy scale; `suits` biases their deck.
export const WARDENS = [
  { name: "Ash Warden", title: "Keeper of the First Lane", hp: 24, energy: 3, suits: ["ember", "thorn"], style: "balanced" },
  { name: "Mirela of the Reeds", title: "She drowns loud heroes", hp: 27, energy: 4, suits: ["tide", "thorn"], style: "guard" },
  { name: "Brother Cindervow", title: "Every lane a pyre", hp: 30, energy: 4, suits: ["ember", "ember", "void"], style: "aggro" },
  { name: "The Pearl Confessor", title: "She hears your hand", hp: 37, energy: 5, suits: ["tide", "void", "ember"], style: "control" },
  { name: "Kaizhul's Herald", title: "Final door of the Hollow Star", hp: 38, energy: 5, suits: ["void", "ember", "tide", "thorn"], style: "legend" },
];

// The starting pool: every non-legend card, cheap staples twice.
// freshCampaignDeck shuffles this and deals a 24-card deck from it;
// the four Legends only enter through the between-warden draft.
export function starterDeck() {
  const ids = [];
  for (const c of CARDS) {
    if (c.legend) continue;
    ids.push(c.id);
    if (c.cost <= 2) ids.push(c.id);
  }
  return ids;
}

// Ember Sigils II — procedural card art.
// Every one of the 28 cards gets its own sigil: a suit shape drawn over a
// seeded field of rays, rings and shards, so no two cards look alike and
// legends burn with a gold halo. Pure string building, no assets.
import { SUITS } from "./cards.js";
import { makeRng } from "./engine.js";

function seedOf(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function suitGlyph(shape, cx, cy, r, fill) {
  if (shape === "flame") {
    return `<path d="M ${cx} ${cy - r} Q ${cx + r * 0.9} ${cy - r * 0.1} ${cx + r * 0.55} ${cy + r * 0.55}
      Q ${cx + r * 0.3} ${cy + r} ${cx} ${cy + r} Q ${cx - r * 0.3} ${cy + r} ${cx - r * 0.55} ${cy + r * 0.55}
      Q ${cx - r * 0.9} ${cy - r * 0.1} ${cx} ${cy - r} Z" fill="${fill}"/>`;
  }
  if (shape === "wave") {
    return `<path d="M ${cx - r} ${cy + r * 0.5} Q ${cx - r * 0.5} ${cy - r * 0.9} ${cx} ${cy - r * 0.1}
      Q ${cx + r * 0.5} ${cy + r * 0.7} ${cx + r} ${cy - r * 0.3} L ${cx + r} ${cy + r * 0.8}
      Q ${cx + r * 0.4} ${cy + r * 0.2} ${cx} ${cy + r * 0.8} Q ${cx - r * 0.5} ${cy + r * 1.1} ${cx - r} ${cy + r * 0.5} Z" fill="${fill}"/>`;
  }
  if (shape === "leaf") {
    return `<path d="M ${cx} ${cy - r} Q ${cx + r} ${cy - r * 0.2} ${cx + r * 0.4} ${cy + r * 0.7}
      Q ${cx} ${cy + r} ${cx - r * 0.4} ${cy + r * 0.7} Q ${cx - r} ${cy - r * 0.2} ${cx} ${cy - r} Z" fill="${fill}"/>
      <path d="M ${cx} ${cy - r * 0.8} L ${cx} ${cy + r * 0.85}" stroke="rgba(0,0,0,.35)" stroke-width="3"/>`;
  }
  // star
  let points = "";
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    points += `${(cx + rad * Math.cos(ang)).toFixed(1)},${(cy + rad * Math.sin(ang)).toFixed(1)} `;
  }
  return `<polygon points="${points}" fill="${fill}"/>`;
}

// Returns an inline SVG string sized by viewBox 0 0 200 150.
export function cardArt(card) {
  const suit = SUITS[card.suit];
  const rng = makeRng(seedOf(card.id));
  const parts = [];
  parts.push(`<defs><radialGradient id="g-${card.id}" cx="50%" cy="42%" r="75%">
    <stop offset="0%" stop-color="${suit.color}"/><stop offset="55%" stop-color="${suit.deep}"/>
    <stop offset="100%" stop-color="#0b0a12"/></radialGradient></defs>`);
  parts.push(`<rect width="200" height="150" fill="url(#g-${card.id})"/>`);
  // seeded rays behind the sigil
  const rays = 7 + Math.floor(rng() * 6);
  for (let i = 0; i < rays; i++) {
    const ang = (i / rays) * Math.PI * 2 + rng() * 0.4;
    const x = 100 + 130 * Math.cos(ang);
    const y = 72 + 110 * Math.sin(ang);
    parts.push(`<line x1="100" y1="72" x2="${x.toFixed(0)}" y2="${y.toFixed(0)}"
      stroke="${suit.color}" stroke-opacity="${(0.12 + rng() * 0.2).toFixed(2)}" stroke-width="${(2 + rng() * 5).toFixed(1)}"/>`);
  }
  // concentric rings, count and radius from the seed
  const rings = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < rings; i++) {
    parts.push(`<circle cx="100" cy="72" r="${26 + i * 15 + rng() * 6}"
      fill="none" stroke="#ffffff" stroke-opacity="${(0.35 - i * 0.08).toFixed(2)}" stroke-width="2"/>`);
  }
  // drifting shards / embers / spores / stars
  for (let i = 0; i < 22; i++) {
    const x = (rng() * 200).toFixed(0);
    const y = (rng() * 150).toFixed(0);
    const r = (1 + rng() * 2.6).toFixed(1);
    parts.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity="${(0.25 + rng() * 0.6).toFixed(2)}"/>`);
  }
  if (card.legend) {
    parts.push(`<circle cx="100" cy="72" r="52" fill="none" stroke="#ffd75e" stroke-width="4" stroke-opacity="0.9"/>`);
    parts.push(`<circle cx="100" cy="72" r="60" fill="none" stroke="#ffd75e" stroke-width="1.5" stroke-opacity="0.5"/>`);
  }
  parts.push(suitGlyph(suit.shape, 100, 72, card.legend ? 40 : 32, "rgba(255,255,255,0.92)"));
  parts.push(suitGlyph(suit.shape, 100, 72, card.legend ? 24 : 18, suit.color));
  return `<svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${parts.join("")}</svg>`;
}

// Big backdrop sigil for the title screen: four suit glyphs in a ring.
export function titleSigil() {
  const shapes = ["flame", "wave", "leaf", "star"];
  const colors = ["#ff6a3d", "#3db9ff", "#5fe08a", "#c07dff"];
  let inner = `<circle cx="160" cy="160" r="150" fill="none" stroke="#ffd75e" stroke-opacity=".35" stroke-width="2"/>
    <circle cx="160" cy="160" r="112" fill="none" stroke="#ffffff" stroke-opacity=".18" stroke-width="1.5"/>`;
  shapes.forEach((shape, i) => {
    const ang = -Math.PI / 2 + (i * Math.PI) / 2;
    inner += suitGlyph(shape, 160 + 131 * Math.cos(ang), 160 + 131 * Math.sin(ang), 30, colors[i]);
  });
  inner += suitGlyph("flame", 160, 160, 74, "rgba(255,255,255,0.95)");
  inner += suitGlyph("flame", 160, 160, 46, "#ff6a3d");
  return `<svg viewBox="0 0 320 320" aria-hidden="true">${inner}</svg>`;
}

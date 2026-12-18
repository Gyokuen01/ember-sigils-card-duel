// Rendering the Cinder Court: title, duel table, victory and defeat screens.
// Cards are DOM so values, suits and costs stay crisp at thumbnail size.

import { ABILITIES, SUITS } from "./cards.js";
import { effectivePower, hasResonance, lanePower } from "./state.js";

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function suitBadge(suitKey) {
  const suit = SUITS[suitKey];
  const badge = el("span", "suit-badge", suit.glyph);
  badge.style.background = suit.color;
  badge.title = suit.name;
  return badge;
}

export function cardArt(unit) {
  const suit = SUITS[unit.def.suit];
  const art = el("div", "card-art");
  art.style.background =
    `radial-gradient(circle at 50% 78%, ${suit.color} 0%, ${suit.deep} 58%, #140b1e 100%)`;
  const glyph = el("div", "card-glyph", suit.glyph);
  glyph.style.color = suit.color;
  art.appendChild(glyph);
  const ring = el("div", "card-ring");
  ring.style.borderColor = suit.color;
  art.appendChild(ring);
  art.appendChild(el("div", "card-epithet", unit.def.epithet));
  return art;
}

export function cardElement(unit, options = {}) {
  const { size = "hand", selected = false, playable = true, laneMates = null } = options;
  const suit = SUITS[unit.def.suit];
  const ability = ABILITIES[unit.def.ability];
  const card = el("article", `card card-${size} suit-${unit.def.suit}`);
  card.dataset.uid = unit.uid;
  if (selected) card.classList.add("selected");
  if (!playable) card.classList.add("unplayable");
  if (unit.justPlayed) card.classList.add("just-played");
  card.style.setProperty("--suit", suit.color);
  card.style.setProperty("--suit-deep", suit.deep);

  const head = el("header", "card-head");
  const cost = el("span", "card-cost", String(unit.def.cost));
  cost.title = "Ember cost";
  head.append(cost, el("span", "card-name", unit.def.name), suitBadge(unit.def.suit));
  card.appendChild(head);
  card.appendChild(cardArt(unit));

  const body = el("div", "card-body");
  const keyword = el("div", "card-keyword", `${ability.label} · ${suit.name}`);
  const text = el("div", "card-text", ability.text);
  body.append(keyword, text);
  card.appendChild(body);

  const shownPower = laneMates ? effectivePower(unit, laneMates) : unit.power;
  const foot = el("footer", "card-foot");
  const power = el("span", "stat stat-power", `ATK ${shownPower}`);
  if (shownPower > unit.def.power) power.classList.add("buffed");
  const vitality = el("span", "stat stat-vitality", `♥ ${unit.vitality}`);
  if (unit.vitality < unit.maxVitality) vitality.classList.add("wounded");
  if (unit.vitality > unit.def.vitality) vitality.classList.add("buffed");
  foot.append(power, vitality);
  card.appendChild(foot);
  return card;
}

export function lifeBar(duelist, side) {
  const wrap = el("div", `life-wrap life-${side}`);
  const label = el("div", "life-label", `♥ ${duelist.life} / ${duelist.maxLife}`);
  const track = el("div", "life-track");
  const fill = el("div", "life-fill");
  fill.style.width = `${Math.max(0, (duelist.life / duelist.maxLife) * 100)}%`;
  track.appendChild(fill);
  wrap.append(label, track);
  return wrap;
}

export function emberOrbs(duelist) {
  const wrap = el("div", "ember-orbs");
  wrap.title = `Ember ${duelist.ember} of ${duelist.maxEmber}`;
  for (let i = 0; i < duelist.maxEmber; i++) {
    wrap.appendChild(el("span", i < duelist.ember ? "orb lit" : "orb", "◆"));
  }
  wrap.appendChild(el("span", "ember-count", `${duelist.ember}/${duelist.maxEmber}`));
  return wrap;
}

export function heroPanel(duelist, side) {
  const panel = el("section", `hero hero-${side}`);
  const portrait = el("div", "hero-portrait", side === "warden" ? "♜" : "♞");
  const info = el("div", "hero-info");
  info.append(el("div", "hero-name", duelist.name), el("div", "hero-title", duelist.title));
  info.appendChild(lifeBar(duelist, side));
  const meta = el("div", "hero-meta");
  meta.append(emberOrbs(duelist), el("span", "deck-count", `Deck ${duelist.deck.length} · Hand ${duelist.hand.length}`));
  info.appendChild(meta);
  panel.append(portrait, info);
  return panel;
}

export function laneElement(state, laneIndex, handlers) {
  const lane = state.lanes[laneIndex];
  const suit = SUITS[lane.suit];
  const wrap = el("section", "lane");
  wrap.dataset.lane = String(laneIndex);
  wrap.style.setProperty("--suit", suit.color);
  if (state.selectedUid) wrap.classList.add("targetable");
  if (state.intent && state.intent.lane === laneIndex) wrap.classList.add("intent-lane");

  const head = el("header", "lane-head");
  head.append(el("span", "lane-name", `${suit.glyph} ${lane.name}`));
  const wardenPower = lanePower(lane.warden);
  const playerPower = lanePower(lane.player);
  const score = el("span", "lane-score", `${wardenPower} ATK vs ${playerPower}`);
  if (wardenPower > playerPower) score.classList.add("losing");
  if (playerPower > wardenPower) score.classList.add("winning");
  head.appendChild(score);
  wrap.appendChild(head);

  const enemyRow = el("div", "lane-row lane-enemy");
  for (const unit of lane.warden) enemyRow.appendChild(cardElement(unit, { size: "board", laneMates: lane.warden }));
  for (let i = lane.warden.length; i < 3; i++) enemyRow.appendChild(el("div", "slot slot-enemy"));
  wrap.appendChild(enemyRow);

  const divider = el("div", "lane-divider");
  const verdict = wardenPower === playerPower ? "EVEN LANE"
    : playerPower > wardenPower ? `YOU BREAK +${playerPower - wardenPower}`
    : `WARDEN BREAKS +${wardenPower - playerPower}`;
  divider.appendChild(el("span", "lane-verdict", verdict));
  if (hasResonance(lane.player)) divider.appendChild(el("span", "resonance-tag", "RESONANCE +1"));
  if (hasResonance(lane.warden)) divider.appendChild(el("span", "resonance-tag enemy", "RESONANCE +1"));
  wrap.appendChild(divider);

  const playerRow = el("div", "lane-row lane-player");
  for (const unit of lane.player) playerRow.appendChild(cardElement(unit, { size: "board", laneMates: lane.player }));
  for (let i = lane.player.length; i < 3; i++) playerRow.appendChild(el("div", "slot slot-player"));
  wrap.appendChild(playerRow);

  wrap.addEventListener("click", () => handlers.onLane(laneIndex));
  return wrap;
}

export function handElement(state, handlers) {
  const hand = el("section", "hand");
  state.player.hand.forEach((unit, index) => {
    const card = cardElement(unit, {
      size: "hand",
      selected: state.selectedUid === unit.uid,
      playable: unit.def.cost <= state.player.ember && state.turn === "player",
    });
    card.style.setProperty("--fan", `${(index - (state.player.hand.length - 1) / 2) * 2.4}deg`);
    card.appendChild(el("span", "key-hint", String(index + 1)));
    card.addEventListener("click", (event) => {
      event.stopPropagation();
      handlers.onHandCard(unit.uid);
    });
    hand.appendChild(card);
  });
  if (!state.player.hand.length) hand.appendChild(el("div", "hand-empty", "Your hand is empty — End Turn to draw."));
  return hand;
}

export function wardenHandElement(state) {
  const wrap = el("section", "warden-hand");
  wrap.appendChild(el("div", "warden-hand-label", "WARDEN'S HAND — face up, read it"));
  const row = el("div", "warden-hand-row");
  for (const unit of state.warden.hand) {
    row.appendChild(cardElement(unit, { size: "mini", playable: unit.def.cost <= state.warden.maxEmber }));
  }
  if (!state.warden.hand.length) row.appendChild(el("div", "hand-empty", "Empty hand."));
  wrap.appendChild(row);
  return wrap;
}

export function logElement(state) {
  const box = el("aside", "battle-log");
  box.appendChild(el("div", "log-title", "COURT CHRONICLE"));
  for (const line of state.log.slice(0, 4)) box.appendChild(el("div", "log-line", line));
  return box;
}

export function intentBanner(state) {
  const banner = el("div", "intent-banner");
  banner.append(el("span", "intent-eye", "◉"), el("span", "intent-text", state.intent ? state.intent.text : "The Warden watches."));
  return banner;
}

export function renderDuel(app, state, handlers) {
  app.innerHTML = "";
  const screen = el("div", "screen screen-duel");

  const topbar = el("header", "topbar");
  topbar.appendChild(el("div", "brand", "▲ EMBER SIGILS"));
  topbar.appendChild(el("div", "round-badge", `ROUND ${state.round} · ${state.turn === "player" ? "YOUR TURN" : "WARDEN'S TURN"}`));
  topbar.appendChild(el("div", "score-badge", `SCORE  YOU ${state.player.life} ♥  —  ${state.warden.life} ♥ WARDEN`));
  const buttons = el("div", "topbar-buttons");
  const soundBtn = el("button", "chip-btn", handlers.muted ? "SOUND OFF" : "SOUND ON");
  soundBtn.addEventListener("click", handlers.onToggleSound);
  const helpBtn = el("button", "chip-btn", "HOW TO PLAY");
  helpBtn.addEventListener("click", handlers.onHelp);
  const restartBtn = el("button", "chip-btn", "RESTART");
  restartBtn.addEventListener("click", handlers.onRestart);
  buttons.append(soundBtn, helpBtn, restartBtn);
  topbar.appendChild(buttons);
  screen.appendChild(topbar);

  const enemyBand = el("div", "enemy-band");
  enemyBand.append(heroPanel(state.warden, "warden"), wardenHandElement(state), logElement(state));
  screen.appendChild(enemyBand);
  screen.appendChild(intentBanner(state));

  const lanes = el("main", "lanes");
  state.lanes.forEach((_, i) => lanes.appendChild(laneElement(state, i, handlers)));
  screen.appendChild(lanes);

  const playerBand = el("div", "player-band");
  playerBand.appendChild(heroPanel(state.player, "player"));
  playerBand.appendChild(handElement(state, handlers));
  const controls = el("div", "controls");
  const hint = el("div", "controls-hint",
    state.selectedUid ? "Now click a lane (or press Q / W / E)." : "Click a card, then a lane. Keys 1–7 select.");
  const endBtn = el("button", "end-turn", state.turn === "player" ? "END TURN ⏎" : "WARDEN ACTS…");
  endBtn.disabled = state.turn !== "player" || state.phase !== "duel";
  endBtn.addEventListener("click", handlers.onEndTurn);
  controls.append(hint, endBtn);
  playerBand.appendChild(controls);
  screen.appendChild(playerBand);

  app.appendChild(screen);
}

export function heroFanCards(units) {
  const fan = el("div", "hero-fan");
  units.forEach((unit, i) => {
    const card = cardElement(unit, { size: "hero" });
    card.style.setProperty("--fan", `${(i - (units.length - 1) / 2) * 7}deg`);
    card.style.setProperty("--lift", `${Math.abs(i - (units.length - 1) / 2) * 10}px`);
    fan.appendChild(card);
  });
  return fan;
}

export function renderTitle(app, state, handlers, showcase) {
  app.innerHTML = "";
  const screen = el("div", "screen screen-title");
  screen.appendChild(el("div", "title-kicker", "A THREE-LANE CARD DUEL AGAINST THE ASH WARDEN"));
  screen.appendChild(el("h1", "game-title", "EMBER SIGILS"));
  screen.appendChild(el("div", "title-sub", "Out-read the Warden. Resonate your suits. Break his lanes before he breaks yours."));
  screen.appendChild(heroFanCards(showcase));

  const panels = el("div", "title-panels");
  const how = el("section", "title-panel");
  how.append(el("h2", "", "HOW IT PLAYS"),
    el("p", "", "Play cards into 3 lanes with Ember. Each round both sides strike: lane Power chews through Vitality, excess breaks through to the hero. First hero to 0 Life falls."));
  const depth = el("section", "title-panel");
  depth.append(el("h2", "", "READ & COUNTER"),
    el("p", "", "The Warden's hand is face up and his intent is telegraphed. Pair two of a suit in a lane for Resonance +1 Power. Eight keywords — Burn, Spark, Ward, Surge, Drain, Rally, Echo, Pierce — combine every hand."));
  const suits = el("section", "title-panel");
  suits.appendChild(el("h2", "", "FOUR SUITS"));
  for (const key of Object.keys(SUITS)) {
    const row = el("div", "suit-row");
    row.append(suitBadge(key), el("span", "", `${SUITS[key].name} — ${SUITS[key].lane}`));
    suits.appendChild(row);
  }
  panels.append(how, depth, suits);
  screen.appendChild(panels);

  const actions = el("div", "title-actions");
  const play = el("button", "play-btn", "▶  ENTER THE CINDER COURT");
  play.addEventListener("click", handlers.onPlay);
  actions.append(play, el("div", "title-keys", "Mouse: click card → click lane · Keys 1–7 select · Q/W/E lanes · Space ends turn"));
  screen.appendChild(actions);
  app.appendChild(screen);
}

export function statsGrid(state) {
  const grid = el("div", "stats-grid");
  const rows = [
    ["Rounds fought", String(state.round)],
    ["Cards you played", String(state.player.cardsPlayed)],
    ["Damage you dealt", String(state.player.damageDealt)],
    ["Biggest breakthrough", String(state.stats.biggestHit)],
    ["Resonance combos", String(state.stats.combos)],
    ["Life remaining", `${state.player.life} ♥ vs ${state.warden.life} ♥`],
  ];
  for (const [label, value] of rows) {
    const cell = el("div", "stat-cell");
    cell.append(el("div", "stat-value", value), el("div", "stat-label", label));
    grid.appendChild(cell);
  }
  return grid;
}

export function renderEnd(app, state, handlers, showcase) {
  app.innerHTML = "";
  const won = state.phase === "victory";
  const screen = el("div", `screen screen-end ${won ? "end-victory" : "end-defeat"}`);
  screen.appendChild(el("div", "end-kicker", won ? "THE CINDER COURT IS YOURS" : "THE COURT KEEPS ITS KEEPER"));
  screen.appendChild(el("h1", "end-title", won ? "VICTORY" : "DEFEAT"));
  screen.appendChild(el("div", "end-quote", won
    ? "“Take the sigils, Keeper. The ash remembers a worthy hand.” — Ash Warden"
    : "“Your sigils scatter like sparks. Shuffle, and come back brighter.” — Ash Warden"));
  screen.appendChild(heroFanCards(showcase));
  screen.appendChild(statsGrid(state));
  if (won) {
    const relics = el("div", "relic-row");
    relics.appendChild(el("div", "relic-label", "CHOOSE A RELIC FOR THE NEXT DUEL"));
    for (const [name, text] of [
      ["Cinder Crown", "+5 starting Life"],
      ["Tideglass Orb", "Draw +1 card each round"],
      ["Thornheart Seed", "Ward also grants +1 Power"],
    ]) {
      const btn = el("button", "relic-btn");
      btn.append(el("span", "relic-name", name), el("span", "relic-text", text));
      btn.addEventListener("click", () => handlers.onRelic(name));
      relics.appendChild(btn);
    }
    screen.appendChild(relics);
  }
  const again = el("button", "play-btn", won ? "▶  DUEL AGAIN" : "↻  SHUFFLE & RETRY");
  again.addEventListener("click", handlers.onPlay);
  screen.appendChild(again);
  app.appendChild(screen);
}

export function renderHelp(app, handlers) {
  const overlay = el("div", "help-overlay");
  const box = el("section", "help-box");
  box.appendChild(el("h2", "", "HOW TO PLAY EMBER SIGILS"));
  const lines = [
    "Goal: reduce the Ash Warden from 30 Life to 0 before he does the same to you.",
    "Each round your Ember refills and grows (3 → 8). Click a card in hand, then a lane to play it. A lane holds 3 of your cards.",
    "Press END TURN: the Warden plays, then every lane strikes. Lane Power damages enemy cards front to back; leftover Power breaks through to the hero. Pierce doubles the breakthrough.",
    "Resonance: two cards of one suit in a lane each gain +1 Power. Watch the lane score — it previews the breakthrough.",
    "The Warden's hand is face up and his intent banner names his planned suit and lane. Counter it: block that lane, Spark his weakest, or race him elsewhere.",
    "Keywords: Burn 2 to hero · Spark 3 to weakest in lane · Ward +2 Vitality to lane · Surge draw · Drain heal 3 · Rally +1 Power to lane · Echo repeat last keyword · Pierce double breakthrough.",
    "Keys: 1–7 select a card, Q / W / E play it to a lane, Space ends the turn, M mutes.",
  ];
  for (const line of lines) box.appendChild(el("p", "", line));
  const close = el("button", "play-btn small", "BACK TO THE DUEL");
  close.addEventListener("click", handlers.onCloseHelp);
  box.appendChild(close);
  overlay.appendChild(box);
  app.appendChild(overlay);
  return overlay;
}

// Ember Sigils II — browser shell: screens, table rendering, input,
// clash theatre and the screenshot presets (?shot=clash|title|victory|defeat).
import { CARDS, KEYWORDS, SUITS, WARDENS, cardById } from "./cards.js";
import {
  makeRng, newMatch, canPlay, playCard, endTurn, lanePower,
  draftChoices, freshCampaignDeck,
} from "./engine.js";
import { cardArt, titleSigil } from "./art.js";
import { sfx, toggleMute } from "./audio.js";

const app = document.getElementById("app");
const params = new URLSearchParams(location.search);
const campaign = {
  seed: Number(params.get("seed") || 20261219),
  warden: 0,
  deck: null,
  wins: 0,
  state: null,
  selected: -1,
  screen: "title",
  clashFx: null,
};
campaign.deck = freshCampaignDeck(campaign.seed);

function cardHtml(card, cls = "") {
  const suit = SUITS[card.suit];
  return `<div class="card ${card.legend ? "legend" : ""} ${cls}" style="--suit:${suit.color}">
    <div class="cost">${card.cost}</div>
    <div class="suit-tag">${suit.name}</div>
    <div class="art">${cardArt(card)}</div>
    <div class="cname">${card.name}</div>
    ${card.kw ? `<div class="kw">${card.kw}<span> — ${KEYWORDS[card.kw]}</span></div>` : ""}
    <div class="power">${card.power}</div>
  </div>`;
}

function ladderHtml() {
  const pips = WARDENS.map((w, i) => {
    const cls = i < campaign.wins ? "done" : i === campaign.warden ? "now" : "";
    return `<div class="pip ${cls}" title="${w.name}">${i + 1}</div>`;
  }).join("");
  return `<div class="ladder"><span class="ladder-label">WARDEN LADDER</span>${pips}</div>`;
}

function laneHtml(state, lane) {
  const foeCards = state.foe.lanes[lane].map((id) => cardHtml(cardById(id), "small")).join("");
  const intent = state.intent.filter((s) => s.lane === lane)
    .map((s) => cardHtml(cardById(s.cardId), "small intent")).join("");
  const myCards = state.player.lanes[lane].map((id) => cardHtml(cardById(id), "small")).join("");
  const ghost = `<div class="card small ghost">empty lane</div>`;
  const burning = state.lastClash && state.lastClash[lane].dealt >= 6 ? "burning" : "";
  const targetable = campaign.selected >= 0 && canPlay(state, campaign.selected, lane) ? "targetable" : "";
  return `<section class="lane ${burning} ${targetable}" data-lane="${lane}">
    <div class="lane-head">LANE ${lane + 1}</div>
    <div class="slot-row">${foeCards + intent || ghost}</div>
    <div class="lane-score"><span class="theirs">${lanePower(state, "foe", lane) +
      state.intent.filter((s) => s.lane === lane)
        .reduce((sum, s) => sum + cardById(s.cardId).power, 0)}</span>
      <span class="vs">⚔ VS ⚔</span>
      <span class="mine">${lanePower(state, "player", lane)}</span></div>
    <div class="slot-row">${myCards || ghost}</div>
  </section>`;
}

function renderMatch() {
  const s = campaign.state;
  const hand = s.player.hand.map((id, i) => {
    const card = cardById(id);
    const cls = [
      card.cost <= s.player.energy ? "playable" : "unaffordable",
      i === campaign.selected ? "selected" : "",
    ].join(" ");
    return `<div data-hand="${i}">${cardHtml(card, cls)}</div>`;
  }).join("");
  const intentText = s.intent.length
    ? s.intent.map((x) => `${cardById(x.cardId).name} → lane ${x.lane + 1}`).join(" · ")
    : "the warden waits";
  app.innerHTML = `
    <header class="bar foe">
      <div><div class="hero-name">${s.warden.name}</div>
      <div class="hero-title">${s.warden.title} · round ${s.round}</div></div>
      <div class="life"><small>WARDEN LIFE</small>${Math.max(0, s.foe.hp)}</div>
      ${s.foe.shield ? `<div class="shield">🛡 ${s.foe.shield}</div>` : ""}
      <div class="hero-title">FACE-UP INTENT: ${intentText}</div>
      ${ladderHtml()}
    </header>
    <div id="table">${[0, 1, 2].map((l) => laneHtml(s, l)).join("")}</div>
    <div id="hint">${campaign.selected >= 0
      ? `Pick a glowing lane for ${cardById(s.player.hand[campaign.selected]).name} (keys 1–3)`
      : "Click a card (or press 1–7), then a lane. Same-suit pairs resonate +1. Counter the face-up intent!"}</div>
    <div id="log">${s.log[s.log.length - 1] || ""}</div>
    <div id="hand-zone">
      <div style="width:190px">
        <div class="life"><small>YOUR LIFE</small>${Math.max(0, s.player.hp)}</div>
        ${s.player.shield ? `<div class="shield">🛡 shield ${s.player.shield}</div>` : ""}
        <div class="energy">⚡ energy ${s.player.energy}/${s.player.maxEnergy}</div>
      </div>
      <div id="hand">${hand}</div>
      <div id="controls">
        <button id="end-turn">⚔ CLASH! (Enter)</button>
        <button class="ghost-btn" id="restart">↺ restart duel</button>
        <button class="ghost-btn" id="mute">🔊 sound</button>
      </div>
    </div>
    ${campaign.clashFx || ""}`;
  wireMatch();
}

function wireMatch() {
  const s = campaign.state;
  app.querySelectorAll("[data-hand]").forEach((el) => {
    el.addEventListener("click", () => {
      const i = Number(el.dataset.hand);
      if (cardById(s.player.hand[i]).cost > s.player.energy) return;
      campaign.selected = campaign.selected === i ? -1 : i;
      sfx.select();
      renderMatch();
    });
  });
  app.querySelectorAll("[data-lane]").forEach((el) => {
    el.addEventListener("click", () => tryPlay(Number(el.dataset.lane)));
  });
  document.getElementById("end-turn").addEventListener("click", doClash);
  document.getElementById("restart").addEventListener("click", () => startMatch(campaign.warden));
  document.getElementById("mute").addEventListener("click", (e) => {
    e.target.textContent = toggleMute() ? "🔇 muted" : "🔊 sound";
  });
}

function tryPlay(lane) {
  const s = campaign.state;
  if (campaign.selected < 0) return;
  if (playCard(s, campaign.selected, lane)) {
    sfx.play();
    campaign.selected = -1;
    if (s.foe.hp <= 0) return finishMatch("player");
    renderMatch();
  }
}

function doClash() {
  const s = campaign.state;
  endTurn(s, makeRng(campaign.seed + s.round * 31));
  campaign.selected = -1;
  sfx.clash();
  const worst = s.lastClash.reduce((a, c) => (c.dealt > a.dealt ? c : a), s.lastClash[0]);
  if (worst && worst.dealt >= 5) {
    const legend = s.player.lanes.flat().map(cardById).find((c) => c.legend);
    campaign.clashFx = clashHtml(legend || cardById("solmara"), worst.dealt, s);
    renderMatch();
    app.classList.add("shake");
    setTimeout(() => {
      campaign.clashFx = null;
      app.classList.remove("shake");
      if (s.over) finishMatch(s.over); else renderMatch();
    }, 1250);
    return;
  }
  if (s.over) finishMatch(s.over); else renderMatch();
}

function clashHtml(card, damage, s) {
  return `<div id="clash"><div class="stage pop">
    ${cardHtml(card, "big")}
    <div>
      <div class="boom">CLASH!</div>
      <div class="dmg" style="position:static">-${damage} LIFE</div>
      <div class="hero-title" style="font-size:19px">${card.name} breaks the lane —
        warden at ${Math.max(0, s.foe.hp)} life, you at ${Math.max(0, s.player.hp)}</div>
    </div>
  </div></div>`;
}

function startMatch(wardenIndex) {
  campaign.warden = wardenIndex;
  campaign.state = newMatch(campaign.seed + wardenIndex * 1000, wardenIndex, campaign.deck);
  campaign.selected = -1;
  campaign.clashFx = null;
  campaign.screen = "match";
  sfx.deal();
  renderMatch();
}

function finishMatch(winner) {
  const s = campaign.state;
  if (winner === "player") {
    campaign.wins++;
    sfx.victory();
    if (campaign.warden >= WARDENS.length - 1) return renderEnd(true);
    return renderDraft();
  }
  sfx.defeat();
  renderEnd(false);
}

function renderDraft() {
  campaign.screen = "draft";
  const picks = draftChoices(campaign.seed, campaign.warden);
  app.innerHTML = `<section class="screen">
    <h2>⚔ ${WARDENS[campaign.warden].name} falls! ⚔</h2>
    <p class="sub">Draft <b>one card</b> into your deck before the next warden.
      Legends only appear here — choose the suit your deck is missing.</p>
    ${ladderHtml()}
    <div class="draft-row">${picks.map((id, i) =>
      `<div data-draft="${id}">${cardHtml(cardById(id))}</div>`).join("")}</div>
    <p class="sub">Next: <b>${WARDENS[campaign.warden + 1].name}</b> — ${WARDENS[campaign.warden + 1].title}
      (${WARDENS[campaign.warden + 1].hp} life)</p>
  </section>`;
  app.querySelectorAll("[data-draft]").forEach((el) => {
    el.addEventListener("click", () => {
      campaign.deck.push(el.dataset.draft);
      sfx.draft();
      startMatch(campaign.warden + 1);
    });
  });
}

function renderEnd(won) {
  campaign.screen = won ? "victory" : "defeat";
  const s = campaign.state;
  app.innerHTML = `<section class="screen">
    <div class="sigil">${titleSigil()}</div>
    <h1>${won ? "🏆 CHAMPION OF SIGILS" : "💀 THE LANES GO DARK"}</h1>
    <p class="sub">${won
      ? "All five wardens fall. The Hollow Star closes its eye — for now."
      : `${s.warden.name} keeps the door. Read the face-up intent, resonate your suits, and return.`}</p>
    <div class="end-stats">Wardens beaten: <b>${campaign.wins} / 5</b> ·
      Your life: <b>${Math.max(0, s.player.hp)}</b> · Warden life: <b>${Math.max(0, s.foe.hp)}</b> ·
      Deck: <b>${campaign.deck.length} cards</b></div>
    ${ladderHtml()}
    <button id="again" style="font-size:22px;padding:14px 34px">↺ New campaign (Enter)</button>
  </section>`;
  document.getElementById("again").addEventListener("click", newCampaign);
}

function newCampaign() {
  campaign.seed = (campaign.seed * 1103515245 + 12345) % 2147483647;
  campaign.wins = 0;
  campaign.deck = freshCampaignDeck(campaign.seed);
  startMatch(0);
}

function renderTitle() {
  campaign.screen = "title";
  const kwLegend = Object.entries(KEYWORDS)
    .map(([k, v]) => `<b>${k}</b> ${v}`).join(" · ");
  app.innerHTML = `<section class="screen">
    <div class="sigil" style="width:190px;height:190px">${titleSigil()}</div>
    <h1>EMBER SIGILS II</h1>
    <p class="sub"><b>28 unique cards · 4 suits · 10 keywords · 5 wardens.</b>
      A three-lane card duel where the warden's hand is <b>face-up</b>:
      read the intent, counter the lane, resonate your suits, draft a legend,
      and climb the ladder.</p>
    <div class="rules">
      <div class="rule"><b>1 · Read the intent</b><p>Each round the warden commits
        face-up cards to lanes. You see exactly what is coming — spend energy
        only where it wins.</p></div>
      <div class="rule"><b>2 · Resonate suits</b><p>Two cards of one suit in a lane
        gain +1 power each (Echo doubles it). Lane overflow wounds the hero;
        Pierce doubles the wound.</p></div>
      <div class="rule"><b>3 · Draft &amp; climb</b><p>Beat a warden, draft 1 of 3
        cards — the four Legends live in the draft — then face the next of
        five wardens.</p></div>
    </div>
    <p class="kw-legend">${kwLegend}</p>
    <button id="start" style="font-size:24px;padding:15px 40px">⚔ Face the Ash Warden (Enter)</button>
    <p class="sub" style="font-size:14px">Mouse or keys 1–7 + 1–3 lanes · Enter = clash · M = mute</p>
  </section>`;
  document.getElementById("start").addEventListener("click", () => startMatch(0));
}

// Drifting ember particles behind everything.
function embers() {
  const canvas = document.getElementById("embers");
  const g = canvas.getContext("2d");
  const rng = makeRng(42);
  const dots = Array.from({ length: 90 }, () => ({
    x: rng() * 1280, y: rng() * 720, r: 0.8 + rng() * 2.4,
    vy: 0.25 + rng() * 0.8, vx: (rng() - 0.5) * 0.4,
    hue: ["#ff6a3d", "#ffd75e", "#c07dff", "#3db9ff"][Math.floor(rng() * 4)],
  }));
  (function frame() {
    g.clearRect(0, 0, 1280, 720);
    for (const d of dots) {
      d.y -= d.vy; d.x += d.vx;
      if (d.y < -4) { d.y = 724; d.x = rng() * 1280; }
      g.globalAlpha = 0.5;
      g.fillStyle = d.hue;
      g.beginPath(); g.arc(d.x, d.y, d.r, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    requestAnimationFrame(frame);
  })();
}

document.addEventListener("keydown", (e) => {
  if (e.key === "m" || e.key === "M") { toggleMute(); return; }
  if (campaign.screen === "title" && e.key === "Enter") return startMatch(0);
  if ((campaign.screen === "victory" || campaign.screen === "defeat") && e.key === "Enter") return newCampaign();
  if (campaign.screen !== "match") return;
  if (e.key === "Enter") return doClash();
  const n = Number(e.key);
  if (!n) return;
  if (campaign.selected >= 0 && n >= 1 && n <= 3) return tryPlay(n - 1);
  const i = n - 1;
  if (i < campaign.state.player.hand.length &&
      cardById(campaign.state.player.hand[i]).cost <= campaign.state.player.energy) {
    campaign.selected = i;
    sfx.select();
    renderMatch();
  }
});

// Screenshot presets: real states of the real game, staged for the camera.
function stageShot(kind) {
  if (kind === "title") return renderTitle();
  campaign.wins = kind === "victory" ? 5 : kind === "defeat" ? 2 : 1;
  campaign.deck = [...freshCampaignDeck(campaign.seed), "solmara", "kaizhul"];
  startMatch(kind === "clash" ? 2 : kind === "defeat" ? 3 : 4);
  const s = campaign.state;
  if (kind === "clash") {
    // Mid-duel vs Brother Cindervow: legend down, lanes loaded, intent shown,
    // clash frozen at the breaking moment.
    s.round = 5;
    s.player.hp = 22; s.foe.hp = 17; s.player.shield = 3;
    s.player.energy = 2; s.player.maxEnergy = 7;
    s.player.lanes = [["solmara", "ember-oracle"], ["briar-stag", "seedling"], ["tidal-lancer"]];
    s.foe.lanes = [["magma-brute"], ["root-titan"], []];
    s.intent = [{ cardId: "pyre-knight", lane: 0 }, { cardId: "gloom-acolyte", lane: 2 }];
    s.player.hand = ["cinder-imp", "nerevane", "grove-mender", "umbral-duelist", "foam-sprite"];
    s.foe.hand = ["pyre-knight", "gloom-acolyte", "ash-runner"];
    s.lastClash = [0, 1, 2].map((lane) => {
      const mine = lanePower(s, "player", lane);
      const theirs = lanePower(s, "foe", lane) + s.intent
        .filter((x) => x.lane === lane)
        .reduce((sum, x) => sum + cardById(x.cardId).power, 0);
      return { lane, mine, theirs, dealt: Math.max(0, mine - theirs), taken: Math.max(0, theirs - mine) };
    });
    s.log = [`Round 5 clash: ${s.lastClash.map((c) => `${c.mine}v${c.theirs}`).join(" · ")} — Solmara breaks lane 1!`];
    campaign.clashFx = clashHtml(cardById("solmara"), s.lastClash[0].dealt, s);
    return renderMatch();
  }
  if (kind === "victory") {
    s.player.hp = 14; s.foe.hp = 0;
    return renderEnd(true);
  }
  if (kind === "defeat") {
    s.player.hp = 0; s.foe.hp = 11;
    return renderEnd(false);
  }
  renderMatch();
}

embers();
const shot = params.get("shot");
if (shot) stageShot(shot); else renderTitle();

// Ember Sigils boot and turn orchestration: screens, plays, the Warden's
// reply, lane combat with particles and sound, and the end of the duel.

import { wardenIntent, wardenTakeTurn } from "./ai.js";
import { ensureAudio, isMuted, setMuted, sfx, startDrone } from "./audio.js";
import { burst, floatNumber, initFx, ringPulse, shakeStage } from "./fx.js";
import { bindKeyboard, fitStage } from "./input.js";
import { renderDuel, renderEnd, renderHelp, renderTitle } from "./render.js";
import { beginNextRound, endPlayerTurn, playCard, resolveLaneCombat } from "./rules.js";
import { sceneFromQuery, showcaseCards, wardenShowcaseCards } from "./shots.js";
import { beginTurn, createMatch, startMatch } from "./state.js";

const app = document.getElementById("app");
const stage = document.getElementById("stage");
const floaters = document.getElementById("floaters");
const toast = document.getElementById("toast");

let state = createMatch(7);
let busy = false;
let relicBonus = null;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.hidden = true; }, 1900);
}

function laneCenter(laneIndex, side) {
  return { x: 228 + laneIndex * 412, y: side === "warden" ? 252 : 428 };
}

function heroCenter(side) {
  return side === "warden" ? { x: 170, y: 104 } : { x: 170, y: 618 };
}

function playEventsFx(events) {
  for (const event of events) {
    if (event.type === "face") {
      const at = heroCenter(event.side);
      floatNumber(floaters, at.x, at.y, `-${event.amount}`, "damage");
      burst(at.x, at.y, "#ff5a3c", 30, 3.6);
      sfx.hit();
      shakeStage(stage);
    } else if (event.type === "heal") {
      const at = heroCenter(event.side);
      floatNumber(floaters, at.x, at.y, `+${event.amount}`, "heal");
      sfx.heal();
    } else if (event.type === "resonance") {
      const at = laneCenter(event.lane, event.side);
      ringPulse(at.x, at.y, "#ffd166");
      floatNumber(floaters, at.x, at.y - 40, "RESONANCE +1", "buff");
      sfx.resonance();
    } else if (event.type === "spark") {
      const at = laneCenter(event.lane, event.side);
      burst(at.x, at.y, "#ffe066", 22, 3);
      sfx.spark();
    } else if (event.type === "ward" || event.type === "rally") {
      const at = laneCenter(event.lane, event.side);
      ringPulse(at.x, at.y, event.type === "ward" ? "#2fd4c8" : "#ffd166");
      sfx.ward();
    } else if (event.type === "hit") {
      const at = laneCenter(event.lane, event.side);
      floatNumber(floaters, at.x, at.y, `-${event.amount}`, "damage");
      burst(at.x, at.y, "#ffb15e", 16, 2.6);
    }
  }
}

function draw() {
  const handlers = {
    muted: isMuted(),
    onPlay: startDuel,
    onRestart: startDuel,
    onHelp: () => renderHelp(app, { onCloseHelp: draw }),
    onToggleSound: toggleSound,
    onHandCard: selectCard,
    onLane: playSelectedToLane,
    onEndTurn: finishTurn,
    onRelic: chooseRelic,
  };
  if (state.phase === "title") renderTitle(app, state, handlers, showcaseCards());
  else if (state.phase === "victory" || state.phase === "defeat") {
    renderEnd(app, state, handlers, state.phase === "victory" ? showcaseCards() : wardenShowcaseCards());
  }
  else renderDuel(app, state, handlers);
}

function toggleSound() {
  setMuted(!isMuted());
  if (!isMuted()) { ensureAudio(); startDrone(); }
  draw();
}

function chooseRelic(name) {
  relicBonus = name;
  showToast(`${name} claimed for the next duel.`);
  sfx.resonance();
}

function startDuel() {
  ensureAudio();
  startDrone();
  const seed = Math.floor(Math.random() * 1_000_000) + 1;
  state = createMatch(seed);
  if (relicBonus === "Cinder Crown") {
    state.player.life += 5;
    state.player.maxLife += 5;
  }
  startMatch(state);
  state.intent = wardenIntent(state);
  busy = false;
  sfx.draw();
  draw();
}

function selectCard(uid) {
  if (busy || state.phase !== "duel" || state.turn !== "player") return;
  ensureAudio();
  const card = state.player.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (card.def.cost > state.player.ember) {
    showToast(`${card.def.name} costs ${card.def.cost} Ember — you have ${state.player.ember}.`);
    sfx.denied();
    return;
  }
  state.selectedUid = state.selectedUid === uid ? null : uid;
  sfx.select();
  draw();
}

function playSelectedToLane(laneIndex) {
  if (busy || state.phase !== "duel" || state.turn !== "player") return;
  if (!state.selectedUid) {
    showToast("Pick a card from your hand first.");
    return;
  }
  ensureAudio();
  const result = playCard(state, state.player, state.selectedUid, laneIndex);
  if (!result.ok) {
    showToast(result.reason);
    sfx.denied();
    return;
  }
  state.selectedUid = null;
  sfx.play();
  const at = laneCenter(laneIndex, "player");
  burst(at.x, at.y, "#ffd166", 18, 2.4);
  playEventsFx(result.events);
  draw();
}

async function finishTurn() {
  if (busy || state.phase !== "duel" || state.turn !== "player") return;
  busy = true;
  state.selectedUid = null;
  endPlayerTurn(state);
  beginTurn(state, state.warden);
  draw();
  await wait(650);

  const plays = wardenTakeTurn(state);
  for (const result of plays) {
    sfx.play();
    playEventsFx(result.events);
    draw();
    await wait(620);
    if (state.winner) break;
  }
  if (state.winner) { busy = false; endOfDuel(); return; }

  for (let lane = 0; lane < 3; lane++) {
    const events = resolveLaneCombat(state, lane);
    if (events.length) {
      playEventsFx(events);
      draw();
      await wait(720);
    }
    if (state.winner) break;
  }
  if (state.winner) { busy = false; endOfDuel(); return; }

  beginNextRound(state);
  if (relicBonus === "Tideglass Orb") {
    const { drawCards } = await import("./deck.js");
    drawCards(state.player, 1, () => {});
  }
  state.intent = wardenIntent(state);
  busy = false;
  sfx.draw();
  draw();
}

function endOfDuel() {
  if (state.phase === "victory") {
    sfx.victory();
    for (let i = 0; i < 5; i++) {
      setTimeout(() => burst(240 + i * 200, 220 + (i % 2) * 120, ["#ffd166", "#ff7a2f", "#2fd4c8", "#c792ff", "#b6e34a"][i], 42, 4.2), i * 160);
    }
  } else {
    sfx.defeat();
    shakeStage(stage);
  }
  draw();
}

function boot() {
  fitStage(stage);
  initFx(document.getElementById("fx-canvas"));
  const scene = sceneFromQuery(window.location.search);
  if (scene) {
    state = scene.state;
    draw();
    return;
  }
  bindKeyboard({
    onSelectIndex: (index) => {
      const card = state.player.hand[index];
      if (card) selectCard(card.uid);
    },
    onLane: playSelectedToLane,
    onEndTurn: finishTurn,
    onToggleSound: toggleSound,
    onDeselect: () => { state.selectedUid = null; draw(); },
  });
  draw();
}

boot();

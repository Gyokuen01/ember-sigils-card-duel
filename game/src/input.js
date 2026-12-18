// Keyboard controls for Ember Sigils: number keys pick a card from hand,
// Q / W / E send it to a lane, Space ends the turn, M mutes the court.

export function bindKeyboard(handlers) {
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key >= "1" && key <= "7") {
      handlers.onSelectIndex(Number(key) - 1);
    } else if (key === "q") {
      handlers.onLane(0);
    } else if (key === "w") {
      handlers.onLane(1);
    } else if (key === "e") {
      handlers.onLane(2);
    } else if (key === " " || key === "enter") {
      event.preventDefault();
      handlers.onEndTurn();
    } else if (key === "m") {
      handlers.onToggleSound();
    } else if (key === "escape") {
      handlers.onDeselect();
    }
  });
}

export function fitStage(stageEl) {
  function applyScale() {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stageEl.style.transform = `scale(${scale})`;
    stageEl.style.transformOrigin = "top center";
  }
  window.addEventListener("resize", applyScale);
  applyScale();
}

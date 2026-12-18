// Ember Sigils II — synthesized WebAudio sound, no audio files.
// Short oscillator envelopes: deal, play, clash, hurt, victory, defeat.
let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  deal() { tone(520, 0.09, "triangle", 0.05, 760); },
  play() { tone(340, 0.14, "triangle", 0.09, 560); tone(680, 0.1, "sine", 0.05); },
  select() { tone(880, 0.06, "sine", 0.04); },
  clash() {
    tone(140, 0.32, "sawtooth", 0.12, 55);
    tone(920, 0.18, "square", 0.04, 240);
  },
  hurt() { tone(220, 0.25, "sawtooth", 0.09, 90); },
  heal() { tone(523, 0.16, "sine", 0.06); setTimeout(() => tone(784, 0.2, "sine", 0.06), 90); },
  draft() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.18, "triangle", 0.07), i * 90)); },
  victory() { [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.34, "triangle", 0.09), i * 130)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, "triangle", 0.09), i * 170)); },
};

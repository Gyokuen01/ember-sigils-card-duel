// Synthesised sound: every effect and the court drone are WebAudio oscillators,
// so the game ships no audio files and makes no network request.

let ctx = null;
let muted = false;
let droneNodes = null;

export function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (muted) stopDrone();
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type = "sine", gain = 0.12, when = 0, slideTo = null) {
  if (muted || !ensureAudio()) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur = 0.18, gain = 0.1, when = 0) {
  if (muted || !ensureAudio()) return;
  const t0 = ctx.currentTime + when;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  draw: () => tone(520, 0.09, "triangle", 0.06, 0, 760),
  select: () => tone(660, 0.06, "sine", 0.05),
  play: () => { tone(220, 0.16, "triangle", 0.14, 0, 330); noiseBurst(0.12, 0.05); },
  burn: () => { noiseBurst(0.3, 0.14); tone(140, 0.3, "sawtooth", 0.05, 0, 70); },
  spark: () => tone(1180, 0.12, "square", 0.05, 0, 240),
  ward: () => { tone(392, 0.25, "sine", 0.1); tone(587, 0.3, "sine", 0.08, 0.07); },
  heal: () => { tone(523, 0.2, "sine", 0.09); tone(784, 0.28, "sine", 0.09, 0.1); },
  hit: () => { noiseBurst(0.16, 0.16); tone(96, 0.2, "triangle", 0.16, 0, 55); },
  shatter: () => { noiseBurst(0.35, 0.12); tone(1560, 0.3, "sine", 0.04, 0, 420); },
  resonance: () => { tone(440, 0.35, "sine", 0.08); tone(660, 0.35, "sine", 0.08, 0.08); tone(880, 0.4, "sine", 0.07, 0.16); },
  denied: () => tone(160, 0.14, "square", 0.06, 0, 120),
  victory: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.45, "triangle", 0.13, i * 0.14)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, "triangle", 0.12, i * 0.18)),
};

export function startDrone() {
  if (muted || droneNodes || !ensureAudio()) return;
  const gain = ctx.createGain();
  gain.gain.value = 0.028;
  const oscA = ctx.createOscillator();
  const oscB = ctx.createOscillator();
  oscA.type = "sine"; oscA.frequency.value = 110;
  oscB.type = "sine"; oscB.frequency.value = 164.8;
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.13;
  lfoGain.gain.value = 0.012;
  lfo.connect(lfoGain).connect(gain.gain);
  oscA.connect(gain); oscB.connect(gain);
  gain.connect(ctx.destination);
  oscA.start(); oscB.start(); lfo.start();
  droneNodes = { gain, oscA, oscB, lfo };
}

export function stopDrone() {
  if (!droneNodes) return;
  try {
    droneNodes.oscA.stop(); droneNodes.oscB.stop(); droneNodes.lfo.stop();
    droneNodes.gain.disconnect();
  } catch { /* already stopped */ }
  droneNodes = null;
}

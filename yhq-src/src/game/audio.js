// Ovoz: Kenney CC0 namunalari + WebAudio sintezi (dvigatel, signal, sirena, poyezd, hushtak).
const BASE = import.meta.env.BASE_URL + "sfx/";
let ctx = null, master = null, muted = false;
const buffers = {};
let engine = null;

export function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination);
    ["impact", "hit", "coin", "confirm", "ui", "level_up", "hurt"].forEach(n =>
      fetch(BASE + n + ".mp3").then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(d => { buffers[n] = d; }).catch(() => {}));
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.7; }
export function isMuted() { return muted; }

export function sample(n, vol = 1, rate = 1) {
  const c = audioCtx(); if (!c || !buffers[n]) return;
  const s = c.createBufferSource(); s.buffer = buffers[n]; s.playbackRate.value = rate;
  const g = c.createGain(); g.gain.value = vol; s.connect(g); g.connect(master); s.start();
}

function tone(type, f0, f1, dur, vol = 0.2, at = 0) {
  const c = audioCtx(); if (!c) return;
  const t = c.currentTime + at;
  const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + Math.max(0.021, dur - 0.05)); g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}

function noise(dur, vol = 0.4, freq = 900) {
  const c = audioCtx(); if (!c) return;
  const len = Math.floor(c.sampleRate * dur); const b = c.createBuffer(1, len, c.sampleRate); const d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
  const s = c.createBufferSource(); s.buffer = b;
  const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = freq;
  const g = c.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(master); s.start();
}

export const sfx = {
  crash() { noise(1.2, 0.9, 1400); sample("impact", 1); setTimeout(() => sample("hit", 0.8, 0.7), 120); setTimeout(() => noise(0.6, 0.35, 4000), 160); },
  horn(dur = 0.5) { tone("square", 392, 392, dur, 0.08); tone("square", 494, 494, dur, 0.06); },
  siren(dur = 3) { for (let i = 0; i < dur / 0.6; i++) { tone("sawtooth", 700, 1300, 0.3, 0.05, i * 0.6); tone("sawtooth", 1300, 700, 0.3, 0.05, i * 0.6 + 0.3); } },
  train() { tone("sawtooth", 233, 233, 1.6, 0.09); tone("sawtooth", 294, 294, 1.6, 0.07); tone("sawtooth", 349, 349, 1.6, 0.05); },
  whistle() { for (let i = 0; i < 3; i++) tone("sine", 2800, 3000, 0.18, 0.12, i * 0.25); },
  shutter() { noise(0.08, 0.6, 6000); setTimeout(() => noise(0.06, 0.5, 5000), 90); },
  tick() { tone("square", 1800, 1800, 0.02, 0.05); },
  ding() { sample("coin", 0.8); },
  ok() { sample("confirm", 0.7); },
  win() { sample("level_up", 0.8); },
  ui() { sample("ui", 0.5); },
  bell() { for (let i = 0; i < 2; i++) tone("triangle", 1250, 1250, 0.25, 0.08, i * 0.5); },
  phone() { for (let i = 0; i < 4; i++) { tone("sine", 1320, 1320, 0.08, 0.1, i * 0.16); } },
  brakes() { noise(0.7, 0.18, 2500); }
};

export function engineSound(on) {
  const c = audioCtx(); if (!c) return;
  if (on && !engine) {
    const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = 40;
    const o2 = c.createOscillator(); o2.type = "triangle"; o2.frequency.value = 80;
    const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 380;
    const g = c.createGain(); g.gain.value = 0.0;
    o.connect(f); o2.connect(f); f.connect(g); g.connect(master); o.start(); o2.start();
    engine = { o, o2, g, f };
  } else if (!on && engine) {
    try { engine.o.stop(); engine.o2.stop(); } catch (e) { /* */ }
    engine = null;
  }
}
export function engineUpdate(speed, throttle) {
  if (!engine || !ctx) return;
  const rpm = 38 + speed * 2.2 + throttle * 14;
  engine.o.frequency.setTargetAtTime(rpm, ctx.currentTime, 0.08);
  engine.o2.frequency.setTargetAtTime(rpm * 2, ctx.currentTime, 0.08);
  engine.g.gain.setTargetAtTime(0.035 + throttle * 0.03 + Math.min(speed, 25) * 0.0012, ctx.currentTime, 0.1);
}

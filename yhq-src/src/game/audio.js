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
    ["impact", "hit", "coin", "confirm", "ui", "level_up", "hurt", "shina", "chiyil", "zarba"].forEach(n =>
      fetch(BASE + n + ".mp3").then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(d => { buffers[n] = d; }).catch(() => {}));
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.7; if (vg) vg.gain.value = m ? 0 : 1.15; }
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
  crash() { if (buffers.zarba) { sample("zarba", 1); sample("impact", 0.6); return; } noise(1.2, 0.9, 1400); sample("impact", 1); setTimeout(() => sample("hit", 0.8, 0.7), 120); setTimeout(() => noise(0.6, 0.35, 4000), 160); },
  horn(dur = 0.5) { tone("sawtooth", 400, 398, dur, 0.06); tone("sawtooth", 502, 500, dur, 0.05); },
  siren(dur = 3) { for (let i = 0; i < dur / 0.6; i++) { tone("sawtooth", 700, 1300, 0.3, 0.05, i * 0.6); tone("sawtooth", 1300, 700, 0.3, 0.05, i * 0.6 + 0.3); } },
  train() { tone("sawtooth", 233, 233, 1.6, 0.09); tone("sawtooth", 294, 294, 1.6, 0.07); tone("sawtooth", 349, 349, 1.6, 0.05); },
  whistle() { for (let i = 0; i < 3; i++) tone("sine", 2800, 3000, 0.18, 0.12, i * 0.25); },
  shutter() { noise(0.08, 0.6, 6000); setTimeout(() => noise(0.06, 0.5, 5000), 90); },
  tick() { noise(0.012, 0.22, 2600); setTimeout(() => noise(0.01, 0.12, 1500), 330); },
  ding() { sample("coin", 0.8); },
  ok() { sample("confirm", 0.7); },
  win() { sample("level_up", 0.8); },
  ui() { sample("ui", 0.5); },
  bell() { for (let i = 0; i < 2; i++) { tone("sine", 880, 880, 0.22, 0.06, i * 0.45); tone("sine", 1320, 1320, 0.16, 0.025, i * 0.45); } },
  phone() { for (let i = 0; i < 4; i++) { tone("sine", 1320, 1320, 0.08, 0.1, i * 0.16); } },
  door() { noise(0.09, 0.5, 420); setTimeout(() => noise(0.14, 0.7, 240), 60); },
  bump() { noise(0.22, 0.6, 180); setTimeout(() => noise(0.18, 0.4, 160), 130); }
};

/* ---------- mashina ovozi ----------
   Dvigatel: toʻrt silindrning ketma-ket yonish zarbalari bitta halqaga yoziladi va aylanishlar soniga qarab tezlashadi.
   Alohida qatlamlar: shina shovqini, tormoz kolodkasi va keskin tormozda shina chiyillashi */
let bufs = null;
function carBuffers(c) {
  if (bufs) return bufs;
  const sr = c.sampleRate, f0 = 25, fires = 48, n = Math.round(sr / f0 * fires), e = c.createBuffer(1, n, sr), d = e.getChannelData(0), cyl = [1, 0.86, 0.95, 0.8];
  for (let k = 0; k < fires; k++) {
    const at = Math.round((k + (Math.random() - 0.5) * 0.03) * sr / f0), amp = cyl[k % 4] * (0.94 + Math.random() * 0.12);
    for (let i = 0, L = sr * 0.11; i < L; i++) {
      const t = i / sr, on = Math.min(1, t / 0.0025);
      d[(at + i + n) % n] += amp * on * (Math.sin(6.283 * 52 * t) * Math.exp(-t / 0.03) * 0.75 + Math.sin(6.283 * 104 * t + 0.6) * Math.exp(-t / 0.018) * 0.4 + Math.sin(6.283 * 212 * t) * Math.exp(-t / 0.009) * 0.16 + (Math.random() - 0.5) * Math.exp(-t / 0.006) * 0.14);
    }
  }
  let mx = 0; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] /= mx;
  const m = sr * 3, x = sr * 0.25 | 0, w = c.createBuffer(1, m, sr), q = w.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0; const raw = new Float32Array(m + x);
  for (let i = 0; i < raw.length; i++) { const r = Math.random() * 2 - 1; b0 = 0.997 * b0 + r * 0.03; b1 = 0.963 * b1 + r * 0.075; b2 = 0.57 * b2 + r * 0.3; raw[i] = (b0 + b1 + b2 + r * 0.12) * 0.8; }
  for (let i = 0; i < m; i++) q[i] = i < x ? raw[i] * (i / x) + raw[m + i] * (1 - i / x) : raw[i]; // halqa ulangan joyi eshitilmaydi
  return (bufs = { e, w });
}
const loopOf = (c, buffer) => { const s = c.createBufferSource(); s.buffer = buffer; s.loop = true; return s; };
const filt = (c, type, f, Q = 0.7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; return b; };
const vol = c => { const g = c.createGain(); g.gain.value = 0; return g; };

export function engineSound(on) {
  const c = audioCtx(); if (!c) return;
  if (on && !engine) {
    const { e, w } = carBuffers(c), out = c.createGain(); out.gain.value = 1; out.connect(master);
    const m = loopOf(c, e), mf = filt(c, "lowpass", 420), mg = vol(c); m.connect(mf); mf.connect(mg); mg.connect(out);
    const n = loopOf(c, w), rf = filt(c, "lowpass", 300), rg = vol(c); n.connect(rf); rf.connect(rg); rg.connect(out);
    const pf = filt(c, "lowpass", 130, 1.2), pg = vol(c); n.connect(pf); pf.connect(pg); pg.connect(out); // kolodka: past gʻuvillash
    // shina: haqiqiy yozuvlar (foydalanuvchi bergan) — "chiyil" oʻrtacha tormozda, "shina" gʻildirak sirpanganda
    const sk = {}, tg = c.createGain(); tg.connect(out); for (const k of ["shina", "chiyil"]) { const g = vol(c); g.connect(tg); sk[k] = { g, s: null }; }
    m.start(); n.start(0, Math.random() * 2);
    engine = { m, n, mf, mg, rf, rg, pg, sk, out, gear: 0, rpm: 780, dip: 0 };
  } else if (!on && engine) {
    const e = engine; engine = null; e.out.gain.setTargetAtTime(0, c.currentTime, 0.06);
    try { e.m.stop(c.currentTime + 0.4); e.n.stop(c.currentTime + 0.4); for (const k in e.sk) e.sk[k].s?.stop(c.currentTime + 0.4); } catch { /* toʻxtagan */ }
  }
}
const RATIO = [610, 345, 232, 172, 138]; // har uzatmada 1 m/s ga toʻgʻri keladigan aylanish
/* speed — m/s, throttle va brake 0..1, slip — shina sirpanishi 0..1 */
export function engineUpdate(speed, throttle, brake = 0, slip = 0) {
  if (!engine || !ctx) return;
  const E = engine, t = ctx.currentTime, up = 2300 + throttle * 900, set = (p, v, k = 0.08) => p.setTargetAtTime(v, t, k);
  if (speed * RATIO[E.gear] > up && E.gear < 4) { E.gear++; E.dip = t + 0.22; } else if (E.gear && speed * RATIO[E.gear] < 1150) E.gear--;
  const rpm = Math.max(780 + throttle * (speed < 2 ? 700 : 0), speed * RATIO[E.gear]), load = t < E.dip ? 0.15 : throttle;
  set(E.m.playbackRate, Math.min(5, rpm / 750), 0.09); set(E.mf.frequency, 260 + rpm * 0.12 + load * 650); set(E.mg.gain, 0.13 + load * 0.13 + rpm / 60000);
  set(E.rf.frequency, 160 + speed * 26); set(E.rg.gain, Math.min(0.32, speed * 0.013), 0.15);
  set(E.pg.gain, brake * Math.min(1, speed / 4) * 0.3, 0.1);
  const q = 0.88 + Math.min(speed, 24) * 0.007, mv = Math.min(1, Math.max(0, speed - 0.6) / 3), hard = Math.min(1, Math.max(0, brake - 0.45) / 0.35) * Math.min(1, speed / 7);
  skid(E, t, "shina", slip * mv * 0.62, q); skid(E, t, "chiyil", Math.max(hard * 0.34, slip * 0.2) * mv, q * 1.02);
}
const HALQA = { shina: 1.27, chiyil: 1.47 };
function skid(E, t, k, v, q) {
  const S = E.sk[k]; if (v > 0.02 && !S.s && buffers[k]) { const s = ctx.createBufferSource(); s.buffer = buffers[k]; s.loop = true; s.loopStart = 0.12; s.loopEnd = 0.12 + HALQA[k]; s.connect(S.g); s.start(0, 0.12 + Math.random() * 0.8); S.s = s; }
  if (S.s) { S.g.gain.setTargetAtTime(v, t, v > S.v ? 0.05 : 0.07); S.s.playbackRate.setTargetAtTime(q, t, 0.08); S.v = v; if (v < 0.005) { S.z ??= t; if (t - S.z > 0.6) { S.s.stop(); S.s = null; S.z = null; } } else S.z = null; }
}
document.addEventListener("visibilitychange", () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });

/* Suxandon: matnlar navbat bilan aytiladi, gapirayotganda dvigatel ovozi pasayadi */
const VB = {}; let vg = null, vs = null, vq = [], vgen = 0;
const loadVoice = n => VB[n] ||= fetch(import.meta.env.BASE_URL + "safar/" + n + ".mp3").then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(() => { delete VB[n]; return null; });
export const voice = {
  busy: () => !!vs || vq.length > 0,
  preload(a) { if (audioCtx()) a.forEach(loadVoice); },
  say(n, soft) { if (!audioCtx()) return; if (soft && vq.length) return; vq = vq.filter(x => !x.soft); vq.push({ n, soft }); if (!vs) next(); },
  now(n) { this.stop(); this.say(n); },
  hold(p) { if (ctx) p ? ctx.suspend() : ctx.resume(); },
  stop() { vgen++; vq = []; if (vs && vs.stop) { vs.onended = null; try { vs.stop(); } catch { /* hali boshlanmagan */ } } vs = null; duck(0); }
};
function duck(on) { if (master && !muted) master.gain.setTargetAtTime(on ? 0.26 : 0.7, ctx.currentTime, 0.12); }
async function next() {
  const q = vq.shift(); if (!q) { vs = null; duck(0); return; }
  const gen = vgen; vs = {}; const b = await loadVoice(q.n); if (gen !== vgen) return; if (!b) return next();
  if (!vg) { vg = ctx.createGain(); vg.gain.value = muted ? 0 : 1.15; vg.connect(ctx.destination); }
  vs = ctx.createBufferSource(); vs.buffer = b; vs.connect(vg); vs.onended = () => { if (gen === vgen) next(); }; duck(1); vs.start();
}

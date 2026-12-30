// Andijon shahri: ochiq xarita (Overture Maps, © OpenStreetMap hissadorlari) asosida, mashina atrofidagi boʻlaklar yuklanadi.
// x — sharq, z — janub, metrda. Boʻlak tomoni 256 m.
import * as THREE from "three";
import { Batch, cityMat, load, loadTex, tex, MOBILE, ROAD } from "./assets.js";
import { signTexture } from "./textures.js";
import { JOYLAR, OCHIQ, joyBuild, joyNight } from "./joylar.js";

const BASE = import.meta.env.BASE_URL + "andijon/";
const KY = 0.15; // bordyur balandligi
export const h01 = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const v2 = (x, y) => new THREE.Vector2(x, y);

/* ---------- bino yuzasi: rang, silliqlik va relyef bir xil chizmadan ---------- */
const FW = 1024;
function facade(img, bays, floors, draw, o = {}) {
  const H = Math.round(FW * floors * (o.fh || 3) / (bays * (o.bw || 3)) / 4) * 4, mk = () => { const c = document.createElement("canvas"); c.width = FW; c.height = H; return [c, c.getContext("2d")]; };
  const [cc, g] = mk(), [rc, r] = mk(), [bc, b] = mk(), [ec, eg] = mk(), cw = FW / bays, ch = H / floors;
  g.fillStyle = "#fff"; g.fillRect(0, 0, FW, H); if (img) { g.globalAlpha = o.grain ?? 0.55; for (let x = 0; x < FW; x += 512) for (let y = 0; y < H; y += 512) g.drawImage(img, x, y, 512, 512); g.globalAlpha = 1; }
  r.fillStyle = "rgb(0,235,0)"; r.fillRect(0, 0, FW, H); b.fillStyle = "#808080"; b.fillRect(0, 0, FW, H); eg.fillStyle = "#000"; eg.fillRect(0, 0, FW, H);
  const T = {
    rect(x, y, w, h, col, rough = 0.85, hgt = 0.5, met = 0) { if (col) { g.fillStyle = col; g.fillRect(x, y, w, h); } r.fillStyle = `rgb(0,${rough * 255 | 0},${met * 255 | 0})`; r.fillRect(x, y, w, h); b.fillStyle = `rgb(${hgt * 255 | 0},${hgt * 255 | 0},${hgt * 255 | 0})`; b.fillRect(x, y, w, h); },
    win(x, y, w, h, n = 2, fr = "#e9e9e5", glass = "#1c2830") {
      g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(x - 5, y - 5, w + 12, h + 13); T.rect(x - 3, y - 3, w + 6, h + 6, fr, 0.5, 0.42); const q = Math.max(4, w * 0.045), pw = (w - q * (n + 1)) / n;
      for (let i = 0; i < n; i++) { const X = x + q + i * (pw + q); T.rect(X, y + q, pw, h - 2 * q, glass, 0.08, 0.2, 0.55); const G = g.createLinearGradient(X, y, X + pw, y + h); G.addColorStop(0, "rgba(190,215,235,.34)"); G.addColorStop(0.5, "rgba(120,140,155,.05)"); G.addColorStop(1, "rgba(0,0,0,.2)"); g.fillStyle = G; g.fillRect(X, y + q, pw, h - 2 * q);
        if (h01(x, y) < (o.lit ?? 0.45)) { eg.fillStyle = h01(y, x) < 0.75 ? "#ffc27a" : "#e6ecff"; eg.fillRect(X, y + q, pw, h - 2 * q); } if ((x * 7 + i * 3) % 5 < 2.2) { g.fillStyle = "rgba(226,216,196,.5)"; g.fillRect(X, y + q, pw * 0.36, h - 2 * q); } }
      T.rect(x - 9, y + h + 3, w + 18, 9, "#cfcdc8", 0.7, 0.72); g.fillStyle = "rgba(0,0,0,.22)"; g.fillRect(x - 9, y + h + 12, w + 18, 6);
    }, g, cw, ch
  };
  for (let i = 0; i < bays; i++) for (let j = 0; j < floors; j++) draw(T, i * cw, j * ch, i, j, cw, ch);
  const t = (c, s) => { const q = new THREE.CanvasTexture(c); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.anisotropy = MOBILE ? 4 : 12; if (s) q.colorSpace = THREE.SRGBColorSpace; return q; }, R = t(rc);
  const m = new THREE.MeshStandardMaterial({ map: t(cc, true), roughnessMap: R, metalnessMap: R, bumpMap: t(bc), emissiveMap: t(ec, true), emissive: 0xffffff, emissiveIntensity: 0, bumpScale: 3, roughness: 1, metalness: 1, vertexColors: true, envMapIntensity: 1.1 });
  m.userData = { bays, floors, bw: o.bw || 3, fh: o.fh || 3 }; return m;
}
let FM = null;
async function facades() {
  if (FM) return FM; const [pl, br, co] = await Promise.all(["plaster", "brick", "concrete"].map(n => loadTex(n).then(t => t.image)));
  const line = (T, x, y, w, h, c) => { T.g.fillStyle = c; T.g.fillRect(x, y, w, h); };
  FM = {
    // hovli uy: koʻcha tomoni deyarli oq devor, bittadan deraza
    f0: facade(pl, 4, 1, (T, x, y, i, j, w, h) => { line(T, x, y + h * 0.86, w, h * 0.14, "rgba(70,62,54,.38)"); if (i % 2 === 0) T.win(x + w * 0.24, y + h * 0.24, w * 0.52, h * 0.42, 2, i ? "#f0efe9" : "#7a4a2a"); line(T, x, y, w, 7, "rgba(0,0,0,.25)"); }, { bw: 3.2, fh: 3.1 }),
    // doʻkon pastki qavati
    f1: facade(pl, 4, 1, (T, x, y, i, j, w, h) => { line(T, x, y + h * 0.93, w, h * 0.07, "#77726a"); if (i === 1) { T.win(x + w * 0.2, y + h * 0.26, w * 0.6, h * 0.66, 2, "#3a4046", "#141d23"); } else T.win(x + w * 0.06, y + h * 0.28, w * 0.88, h * 0.55, 3, "#3a4046", "#18232a"); line(T, x, y + h * 0.02, w, h * 0.2, "rgba(40,44,50,.20)"); }, { bw: 3, fh: 3.4 }),
    // panel uy: chok, lodjiya va derazalar
    f2: facade(co, 6, 2, (T, x, y, i, j, w, h) => {
      T.g.strokeStyle = "rgba(60,56,50,.55)"; T.g.lineWidth = 4; T.g.strokeRect(x, y, w, h);
      if (i % 3 === 1) { T.rect(x + w * 0.05, y + h * 0.08, w * 0.9, h * 0.84, "#5b5b58", 0.8, 0.12); T.win(x + w * 0.1, y + h * 0.12, w * 0.8, h * 0.42, 4, (i * 5 + j * 3) % 4 ? "#f2f2ee" : "#8a5a36"); T.rect(x + w * 0.03, y + h * 0.58, w * 0.94, h * 0.34, ["#d9d3c4", "#c3cdd3", "#dcc7a6", "#cfd6c6"][(i + j * 2) % 4], 0.85, 0.85); for (let q = 0; q < 6; q++) line(T, x + w * (0.08 + q * 0.15), y + h * 0.6, 3, h * 0.3, "rgba(0,0,0,.14)"); }
      else { T.win(x + w * 0.22, y + h * 0.2, w * 0.56, h * 0.48, i % 2 ? 2 : 3); if ((i * 3 + j) % 5 === 2) { T.rect(x + w * 0.8, y + h * 0.66, w * 0.17, h * 0.17, "#e6e6e2", 0.5, 0.95); line(T, x + w * 0.825, y + h * 0.69, w * 0.1, h * 0.11, "rgba(0,0,0,.4)"); } }
    }, { bw: 3.1, fh: 2.9 }),
    // idora
    f3: facade(pl, 4, 2, (T, x, y, i, j, w, h) => { T.rect(x, y, w * 0.12, h, null, 0.85, 0.72); line(T, x + w * 0.12, y, 5, h, "rgba(0,0,0,.2)"); T.win(x + w * 0.2, y + h * 0.16, w * 0.72, h * 0.62, 3, "#d9dcde", "#17303c"); line(T, x, y + h * 0.93, w, h * 0.07, "rgba(80,74,66,.35)"); }, { bw: 3.4, fh: 3.4 }),
    // maktab
    f4: facade(pl, 4, 1, (T, x, y, i, j, w, h) => { T.win(x + w * 0.1, y + h * 0.2, w * 0.8, h * 0.52, 3, "#ffffff"); line(T, x, y + h * 0.94, w, h * 0.06, "rgba(255,255,255,.7)"); }, { bw: 3.4, fh: 3.5 }),
    // ombor va sex
    f5: facade(co, 4, 1, (T, x, y, i, j, w, h) => { for (let q = 0; q < 10; q++) line(T, x + q * w / 10, y, 3, h, "rgba(0,0,0,.16)"); if (i !== 2) T.win(x + w * 0.12, y + h * 0.14, w * 0.76, h * 0.2, 4, "#b9bcbd"); else { T.rect(x + w * 0.1, y + h * 0.36, w * 0.8, h * 0.64, "#5f7484", 0.55, 0.35, 0.3); for (let q = 0; q < 9; q++) line(T, x + w * 0.1, y + h * (0.38 + q * 0.07), w * 0.8, 3, "rgba(0,0,0,.3)"); } }, { bw: 5, fh: 5.6 }),
    brick: br
  };
  const std = (o) => new THREE.MeshStandardMaterial(o);
  FM.devor = std({ map: tex("plaster", true), normalMap: tex("plaster_n"), roughness: 0.95, vertexColors: true }); FM.darvoza = std({ roughness: 0.45, metalness: 0.45, vertexColors: true });
  FM.yer = yerMat(); FM.suv = std({ color: 0x3e6670, roughness: 0.08, metalness: 0.1 });
  FM.chiziq = std({ color: 0xe6e6e0, roughness: 0.75, normalMap: tex("asphalt_n"), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  return FM;
}
/* Hovli va boʻsh yerlar: tuproq, oʻt va shagʻal katta dogʻlar bilan aralashadi, takror naqsh koʻrinmaydi */
const OR = ROAD.uOr; // boshlash joyi yaqinidagi koordinata boshi
function yerMat() {
  const m = new THREE.MeshStandardMaterial({ map: tex("grass", true), normalMap: tex("grass_n"), roughness: 1 }), u = { tD: { value: tex("concrete", true) }, tW: { value: tex("yol_w") }, uOr: OR };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; uniform vec2 uOr;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWp = (modelMatrix * vec4(position, 1.0)).xyz - vec3(uOr.x, 0.0, uOr.y);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; uniform sampler2D tD, tW;").replace("#include <map_fragment>", `vec2 w = vWp.xz; vec3 g1 = texture2D(map, w / 5.0).rgb, g2 = texture2D(map, w.yx / 17.3).rgb, d1 = texture2D(tD, w / 3.7).rgb, d2 = texture2D(tD, w.yx / 13.1).rgb; float n = texture2D(tW, w / 83.0).x * 0.6 + texture2D(tW, w.yx / 29.0).z * 0.45 + texture2D(tW, w / 9.0).x * 0.15, k = smoothstep(0.47, 0.68, n);
      vec3 gr = mix(g1, g2, 0.4) * vec3(0.98, 0.96, 0.82), di = (d1 * 0.55 + d2 * 0.45) * mix(vec3(0.62, 0.53, 0.41), vec3(0.50, 0.47, 0.42), smoothstep(0.3, 0.7, texture2D(tW, w / 151.0).z)); diffuseColor.rgb *= mix(di, gr, k);`); };
  return m;
}
const WALLS = [[0.93, 0.88, 0.76], [0.90, 0.90, 0.86], [0.84, 0.74, 0.58], [0.95, 0.92, 0.84], [0.78, 0.82, 0.80], [0.88, 0.76, 0.66], [0.80, 0.70, 0.56], [0.94, 0.86, 0.68]];
const ROOFS = [[0.62, 0.30, 0.22], [0.55, 0.57, 0.60], [0.70, 0.68, 0.64], [0.42, 0.24, 0.19], [0.30, 0.42, 0.36], [0.62, 0.60, 0.56], [0.34, 0.42, 0.52]];
const GATES = [[0.12, 0.30, 0.22], [0.32, 0.16, 0.10], [0.14, 0.22, 0.40], [0.35, 0.36, 0.38], [0.42, 0.10, 0.09]];

/* ---------- svetofor ---------- */
export const CYC = 54; // yashil 22, sariq 3, hammaga qizil 2
export const phase = (t, k) => { const q = ((t + k * CYC / 2) % CYC + CYC) % CYC; return q < 22 ? "g" : q < 25 ? "y" : q > CYC - 2 ? "ry" : "r"; };

export class Shahar {
  constructor(game) { this.g = game; this.tiles = new Map(); this.busy = 0; this.hash = new Map(); this.eh = new Map(); this.R = MOBILE ? 300 : 470; this.lights = []; }
  async init() {
    await facades(); const m = this.m = await (await fetch(BASE + "yol.json")).json(); this.T = m.T; this.K = m.K; this.RD = m.R; this.sig = new Map(); for (let i = 0; i < m.sg.length; i += 2) this.sig.set(m.sg[i], m.sg[i + 1]);
    this.S = m.S.map(([x, z, a], i) => ({ x, z, a, i, off: i * 11.3 })); this.N = new Map(); this.E = new Map(); this.byTile = new Map(); this.has = new Set(); for (let i = 0; i < m.bl.length; i += 2) this.has.add(m.bl[i] + "_" + m.bl[i + 1]); this.B = new Map();
    for (const q of m.e) this.edge(q, m.nm); m.e = m.nm = null;
    this.joy = new Map(); for (const o of JOYLAR) { const k = Math.floor(o.x / this.T) + "_" + Math.floor(o.z / this.T); if (!this.joy.has(k)) this.joy.set(k, []); this.joy.get(k).push(o); }
    this.models = {}; await Promise.all(["d_chinor", "d_terak", "d_tut", "d_archa"].map(async n => { this.models[n] = await load(n); }));
  }
  /* bitta koʻcha boʻlagi; katta yoʻllar doim xotirada, kichiklari fayl bilan kelib ketadi */
  edge(q, nm, blk) {
    const [i, a, b, k, ow, lanes, hw, lim, n, ta, tb, ca, cb, c, juft] = q, P = []; let x = 0, z = 0; for (let j = 0; j < c.length; j += 2) { x += c[j]; z += c[j + 1]; P.push([x / 10, z / 10]); }
    const D = [0]; for (let j = 1; j < P.length; j++) D.push(D[j - 1] + Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]));
    const e = { i, a, b, k, r: [6, 6, 6, 5, 4, 3, 2, 2, 1][k], ow, lanes, hw: hw / 10, lim, name: nm[n], ta: ta / 10, tb: tb / 10, ca, cb, P, D, L: D[D.length - 1], juft, blk }; this.E.set(i, e);
    for (const [id, p] of [[a, P[0]], [b, P[P.length - 1]]]) { let N = this.N.get(id); if (!N) this.N.set(id, N = { x: p[0], z: p[1], sig: this.sig.get(id) ?? -1, e: [] }); N.e.push(e); }
    for (let j = 1; j < P.length; j++) this.put(this.eh, P[j - 1], P[j], [e, j], 24, hw / 10 + 2);
    const m = this.at(e, e.L / 2), t = e.tk = Math.floor(m.x / this.T) + "_" + Math.floor(m.z / this.T); if (!this.byTile.has(t)) this.byTile.set(t, []); this.byTile.get(t).push(e); return e;
  }
  /* 1×1 km fayl: 4×4 boʻlak va ichidagi kichik koʻchalar */
  blk(k) {
    if (!this.has.has(k)) return null; let b = this.B.get(k); if (b) return b.p; b = { p: null }; this.B.set(k, b);
    return b.p = fetch(BASE + k + ".json").then(r => { if (!r.ok) throw new Error(k); return r.json(); }).then(d => { if (this.B.get(k) !== b) return d; b.d = d; b.e = d.e.map(q => this.edge(q, d.nm, k)); d.e = d.nm = null; return d; }).catch(e => { if (this.B.get(k) === b) this.B.delete(k); throw e; });
  }
  unblk(k) {
    const b = this.B.get(k); this.B.delete(k); if (!b?.e) return; const S = new Set(b.e), cells = new Set();
    for (const e of b.e) { this.E.delete(e.i); for (const id of [e.a, e.b]) { const N = this.N.get(id); if (!N) continue; N.e = N.e.filter(q => q !== e); if (!N.e.length) this.N.delete(id); } const l = this.byTile.get(e.tk); if (l) { const q = l.filter(o => !S.has(o)); if (q.length) this.byTile.set(e.tk, q); else this.byTile.delete(e.tk); } for (let j = 1; j < e.P.length; j++) this.put({ has: () => true, get: c => ({ push: () => cells.add(c) }) }, e.P[j - 1], e.P[j], 0, 24, e.hw + 2); }
    for (const c of cells) { const l = this.eh.get(c); if (!l) continue; const q = l.filter(v => !S.has(v[0])); if (q.length) this.eh.set(c, q); else this.eh.delete(c); }
  }
  blkAt(x, z) { const C = this.T * this.K; return Math.floor(x / C) + "_" + Math.floor(z / C); }
  night(k) { joyNight(k); for (const n of ['f0', 'f1', 'f2', 'f3', 'f4', 'f5']) FM[n].emissiveIntensity = k * (n === 'f1' ? 1.1 : 0.75); }
  put(H, a, b, v, C, pad = 0) {
    const x0 = Math.floor((Math.min(a[0], b[0]) - pad) / C), x1 = Math.floor((Math.max(a[0], b[0]) + pad) / C), z0 = Math.floor((Math.min(a[1], b[1]) - pad) / C), z1 = Math.floor((Math.max(a[1], b[1]) + pad) / C);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x * 100003 + z; if (!H.has(k)) H.set(k, []); H.get(k).push(v); }
  }
  /* chekka boʻylab s masofadagi nuqta va yoʻnalish */
  at(e, s) {
    s = Math.max(0, Math.min(e.L, s)); let j = 1; while (j < e.D.length - 1 && e.D[j] < s) j++;
    const a = e.P[j - 1], b = e.P[j], l = Math.max(1e-6, e.D[j] - e.D[j - 1]), t = (s - e.D[j - 1]) / l; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l };
  }
  /* eng yaqin koʻcha: masofa, yon siljish (oʻng musbat), yoʻnalish. head berilsa shu yoʻnalishga mosi afzal */
  near(x, z, hx = 0, hz = 0) {
    let best = null; for (const [e, j] of this.eh.get(Math.floor(x / 24) * 100003 + Math.floor(z / 24)) || []) {
      const a = e.P[j - 1], b = e.P[j], l = e.D[j] - e.D[j - 1]; if (l < 0.01) continue; const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; let t = (x - a[0]) * dx + (z - a[1]) * dz; const o = Math.max(0, Math.min(l, t));
      const d = Math.hypot(x - a[0] - dx * o, z - a[1] - dz * o), al = Math.abs(dx * hx + dz * hz), c = d - e.hw + (hx || hz ? (1 - al) * 5 : 0) - e.r * 0.15; if (!best || c < best.c) best = { c, e, d, s: e.D[j - 1] + o, off: -(x - a[0]) * dz + (z - a[1]) * dx, dx, dz };
    } return best;
  }
  onRoad(x, z) { for (const [e, j] of this.eh.get(Math.floor(x / 24) * 100003 + Math.floor(z / 24)) || []) { const a = e.P[j - 1], b = e.P[j], l = e.D[j] - e.D[j - 1] || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, o = Math.max(0, Math.min(l, (x - a[0]) * dx + (z - a[1]) * dz)); if (Math.hypot(x - a[0] - dx * o, z - a[1] - dz * o) < e.hw + 0.15) return true; } return false; }
  walls(x, z) { return this.hash.get(Math.floor(x / 12) * 100003 + Math.floor(z / 12)) || []; }

  /* ---------- boʻlaklarni yuklash va olib tashlash ---------- */
  async around(x, z, all = false, onP) {
    if (Math.hypot(x - OR.value.x, z - OR.value.y) > 6000) OR.value.set(Math.round(x), Math.round(z));
    { const C = this.T * this.K, r = this.R + 330, D = (i, j) => Math.hypot(Math.max(i * C - x, 0, x - (i + 1) * C), Math.max(j * C - z, 0, z - (j + 1) * C)), l = []; for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) if (D(i, j) < r) l.push(i + "_" + j);
      for (const k of [...this.B.keys()]) { const [i, j] = k.split("_").map(Number); if (D(i, j) > r + 300 && k !== this.pin) this.unblk(k); } const q = l.map(k => this.blk(k)); if (all) await Promise.all(q); else q.forEach(p => p?.catch(() => {})); }
    const T = this.T, R = this.R, want = []; for (let i = Math.floor((x - R) / T); i <= Math.floor((x + R) / T); i++) for (let j = Math.floor((z - R) / T); j <= Math.floor((z + R) / T); j++) {
      const d = Math.hypot(Math.max(i * T - x, 0, x - (i + 1) * T), Math.max(j * T - z, 0, z - (j + 1) * T)); if (d < R) want.push([d, i + "_" + j, i, j]); }
    want.sort((a, b) => a[0] - b[0]);
    for (const [k, t] of this.tiles) { const d = Math.hypot(Math.max(t.i * T - x, 0, x - (t.i + 1) * T), Math.max(t.j * T - z, 0, z - (t.j + 1) * T)); if (d > R + 90) this.drop(k); }
    const need = want.filter(w => !this.tiles.has(w[1]));
    if (all) { let n = 0; await Promise.all(need.map(w => this.tile(w[1], w[2], w[3]).then(() => onP?.(++n / need.length)))); return; }
    if (need.length && this.busy < 1) { this.busy++; this.tile(need[0][1], need[0][2], need[0][3]).finally(() => { this.busy--; }); }
  }
  drop(k) {
    const t = this.tiles.get(k); this.tiles.delete(k); if (!t.grp) return; this.g.scene.remove(t.grp); t.grp.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.geometry && !o.userData.keep) o.geometry.dispose(); });
    for (const c of t.cells || []) { const l = this.hash.get(c); if (l) { const q = l.filter(w => w.k !== k); if (q.length) this.hash.set(c, q); else this.hash.delete(c); } } this.lights = this.lights.filter(l => l.k !== k); if (this.spin) this.spin = this.spin.filter(l => l.k !== k);
  }
  async tile(k, i, j) {
    const t = { i, j }; this.tiles.set(k, t); let d;
    try { d = (await this.blk(Math.floor(i / this.K) + "_" + Math.floor(j / this.K)))?.t[k]; } catch { /* internet uzildi: keyin qayta uriniladi */ if (this.tiles.get(k) === t) this.tiles.delete(k); return; }
    if (this.g.disposed || this.tiles.get(k) !== t) return;
    const grp = t.grp = new THREE.Group(); grp.matrixAutoUpdate = false; t.cells = new Set(); this.build(k, i * this.T, j * this.T, d, grp, t); this.g.scene.add(grp); const ok = () => !this.g.disposed && this.tiles.get(k) === t;
    for (const o of this.joy.get(k) || []) { const g = await joyBuild(o, this, k, t, ok); if (g && ok()) grp.add(g); }
  }
  wall(k, t, ax, az, bx, bz, r = 0) {
    const w = { k, ax, az, bx, bz, r }, C = 12, x0 = Math.floor((Math.min(ax, bx) - 2) / C), x1 = Math.floor((Math.max(ax, bx) + 2) / C), z0 = Math.floor((Math.min(az, bz) - 2) / C), z1 = Math.floor((Math.max(az, bz) + 2) / C);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const c = x * 100003 + z; if (!this.hash.has(c)) this.hash.set(c, []); this.hash.get(c).push(w); t.cells.add(c); }
  }
  build(k, ox, oz, d, grp, t) {
    const B = new Batch(), T = this.T; this.fx = Math.round(ox / 8400) * 8400; this.fz = Math.round(oz / 8400) * 8400; // 5, 2,4, 7, 8 va 3 m ga karrali
    if (!d) { B.top("ground", "yer", ox, ox + T, oz, oz + T, 0.12, 6); this.flush(B, grp); return; }
    const rings = r => r.map(q => { const o = []; for (let a = 0; a < q.length; a += 2) o.push(v2(ox + q[a] / 20, oz + q[a + 1] / 20)); return o; });
    const flat = (list, key, mt, y, tile) => { const s = B.slot(key, mt); for (const p of list) this.poly(s, rings(p), y, tile); };
    B.top("groundq", "yer", ox - 0.2, ox + T + 0.2, oz - 0.2, oz + T + 0.2, -0.1, 6); flat(d.a, "ground", "asphalt", 0, 5); flat(d.w, "groundw", "paver", KY, 2.4); flat(d.g, "groundg", "grass", KY, 5); flat(d.e, "grounde", "yer", KY - 0.02, 7); flat(d.s, "grounds", "suv", 0.06, 8);
    // bordyur
    { const s = B.slot("groundk", "curb"); for (const p of d.a) for (const [ri, q] of rings(p).entries()) {
      let A = 0; for (let a = 0, n = q.length; a < n; a++) { const c = q[(a + 1) % n]; A += q[a].x * c.y - c.x * q[a].y; } const sg = (A > 0) === (ri === 0) ? 1 : -1;
      for (let a = 0, n = q.length; a < n; a++) { let b = q[a], c = q[(a + 1) % n]; const on = (u, w, o) => (Math.abs(u - o) < 0.06 && Math.abs(w - o) < 0.06) || (Math.abs(u - o - T) < 0.06 && Math.abs(w - o - T) < 0.06); if (on(b.x, c.x, ox) || on(b.y, c.y, oz)) continue;
        const L = b.distanceTo(c); if (L < 0.05) continue; if (sg < 0) [b, c] = [c, b]; const nx = -(c.y - b.y) / L, nz = (c.x - b.x) / L; // asfalt tomonga
        const f = [[b.x, 0, b.y], [c.x, 0, c.y], [c.x, KY + 0.012, c.y], [b.x, KY + 0.012, b.y]], w = 0.17, h = [[b.x, KY + 0.012, b.y], [c.x, KY + 0.012, c.y], [c.x - nx * w, KY + 0.012, c.y - nz * w], [b.x - nx * w, KY + 0.012, b.y - nz * w]];
        this.quad(s, f, [nx, 0, nz], [[0, 0], [L / 2, 0], [L / 2, 0.1], [0, 0.1]]); this.quad(s, h, [0, 1, 0], [[0, 0], [L / 2, 0], [L / 2, 0.1], [0, 0.1]]); }
    } }
    for (const [n, b] of d.b.entries()) this.house(B, b, ox, oz, k, t, n);
    // hovli devorlari va darvozalar
    for (const w of d.d) {
      const c = WALLS[Math.floor(h01(w[1] + ox, w[2]) * 8)], H = w[0] ? 2.3 : 1.9 + h01(w[2], ox) * 0.5, s = B.slot("devor", "devor"), g = B.slot("devor", "darvoza");
      for (let a = 1; a < w.length - 2; a += 2) {
        const x0 = ox + w[a] / 20, z0 = oz + w[a + 1] / 20, x1 = ox + w[a + 2] / 20, z1 = oz + w[a + 3] / 20, L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.2) continue; const u = [(x1 - x0) / L, (z1 - z0) / L], n = [-u[1] * 0.11, u[0] * 0.11];
        this.wall(k, t, x0, z0, x1, z1, 0.1);
        for (const q of [1, -1]) { const a0 = [x0 + n[0] * q, 0.1, z0 + n[1] * q], b0 = [x1 + n[0] * q, 0.1, z1 + n[1] * q], N = [n[0] * q / 0.11, 0, n[1] * q / 0.11]; this.quad(s, q > 0 ? [a0, b0, [b0[0], H, b0[2]], [a0[0], H, a0[2]]] : [b0, a0, [a0[0], H, a0[2]], [b0[0], H, b0[2]]], N, [[0, 0], [L / 2.5, 0], [L / 2.5, H / 2.5], [0, H / 2.5]], c); }
        this.quad(s, [[x0 + n[0] * 1.6, H, z0 + n[1] * 1.6], [x1 + n[0] * 1.6, H, z1 + n[1] * 1.6], [x1 - n[0] * 1.6, H, z1 - n[1] * 1.6], [x0 - n[0] * 1.6, H, z0 - n[1] * 1.6]], [0, 1, 0], [[0, 0], [1, 0], [1, 0.1], [0, 0.1]], c);
        for (let q = 2.2 + h01(x0, z0) * 5; q < L - 2; q += 11 + h01(q, x0) * 9) { const gc = GATES[Math.floor(h01(q, z0) * 5)]; for (const m of [1, -1]) { const A = [x0 + u[0] * (q - 1.6) + n[0] * 1.35 * m, 0, z0 + u[1] * (q - 1.6) + n[1] * 1.35 * m], C = [x0 + u[0] * (q + 1.6) + n[0] * 1.35 * m, 0, z0 + u[1] * (q + 1.6) + n[1] * 1.35 * m], y = H + 0.12, [P, Q] = m > 0 ? [A, C] : [C, A]; this.quad(g, [[P[0], 0.12, P[2]], [Q[0], 0.12, Q[2]], [Q[0], y, Q[2]], [P[0], y, P[2]]], [n[0] * m / 0.11, 0, n[1] * m / 0.11], [[0, 0], [1, 0], [1, 1], [0, 1]], gc); } }
      }
    }
    this.marks(B, k, grp, t);
    // chiroq ustunlari
    if (d.l.length) { const [pg, hg] = lampG(), im = new THREE.InstancedMesh(pg, cityMat("metalx"), d.l.length), ih = new THREE.InstancedMesh(hg, cityMat("lamp"), d.l.length), m = new THREE.Matrix4(); d.l.forEach(([x, z, a], n) => { const X = ox + x / 20, Z = oz + z / 20; m.makeRotationY(-a * Math.PI / 180).setPosition(X, KY, Z); im.setMatrixAt(n, m); ih.setMatrixAt(n, m); this.wall(k, t, X, Z, X, Z, 0.12); }); im.castShadow = !MOBILE; for (const q of [im, ih]) { q.computeBoundingSphere(); grp.add(q); } }
    // daraxtlar
    const G = [[], [], [], []]; d.t.forEach(([x, z, q]) => { const X = ox + x / 20, Z = oz + z / 20, r = h01(X, Z); if ((MOBILE && r < 0.3) || this.S.some(c => Math.abs(c.x - X) < 46 && Math.abs(c.z - Z) < 46) || OCHIQ.some(c => Math.hypot(c[0] - X, c[1] - Z) < c[2])) return; G[q].push([X, Z, r]); this.wall(k, t, X, Z, X, Z, 0.2); });
    G.forEach((l, q) => { if (!l.length) return; const M = this.models[["d_chinor", "d_terak", "d_tut", "d_archa"][q]], m = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color(); M.scene.updateMatrixWorld(true);
      M.scene.traverse(o => { if (!o.isMesh) return; const im = new THREE.InstancedMesh(o.geometry, cityMat(o.material.name), l.length); im.castShadow = im.receiveShadow = true; l.forEach(([x, z, r], n) => { const s = 0.62 + r * 0.38; m.compose(new THREE.Vector3(x, 0.1, z), Q.setFromAxisAngle(Y, r * 40), new THREE.Vector3(s, s, s)).multiply(o.matrixWorld); im.setMatrixAt(n, m); if (o.material.name !== "bark") im.setColorAt(n, c.setRGB(0.86 + 0.26 * h01(z, x), 0.96, 0.9)); }); im.computeBoundingSphere(); grp.add(im); }); });
    this.flush(B, grp);
  }
  flush(B, grp) { B.build(grp, { mat: n => FM[n] || cityMat(n) }); }
  quad(s, p, n, uv, c = [1, 1, 1]) { for (let i = 0; i < 4; i++) { s.P.push(...p[i]); s.N.push(...n); s.U.push(...uv[i]); s.C.push(...c); }
    // yoʻnalish normalga mos kelishi uchun tekshiriladi
    const a = p[0], b = p[1], d = p[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], f = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2], k = s.n; if (f >= 0) s.I.push(k, k + 1, k + 2, k, k + 2, k + 3); else s.I.push(k, k + 2, k + 1, k, k + 3, k + 2); s.n += 4; }
  poly(s, R, y, tile, c = [1, 1, 1]) {
    const F = THREE.ShapeUtils.triangulateShape(R[0], R.slice(1)), A = R.flat(); for (const p of A) { s.P.push(p.x, y, p.y); s.N.push(0, 1, 0); s.U.push((p.x - this.fx) / tile, -(p.y - this.fz) / tile); s.C.push(...c); }
    for (const [a, b, d] of F) { const f = (A[b].x - A[a].x) * (A[d].y - A[a].y) - (A[b].y - A[a].y) * (A[d].x - A[a].x); if (f < 0) s.I.push(s.n + a, s.n + b, s.n + d); else s.I.push(s.n + a, s.n + d, s.n + b); } s.n += A.length;
  }
  /* Bino: poydevor shakli haqiqiy, balandligi va yuzasi turiga qarab */
  house(B, b, ox, oz, k, t, idx) {
    const [ty, fl, ins, main] = b, P = []; for (let i = 4; i < b.length; i += 2) P.push([ox + b[i] / 20, oz + b[i + 1] / 20]); const n = P.length, r = h01(P[0][0], P[0][1]), r2 = h01(P[0][1], P[0][0]);
    let A = 0; for (let i = 0; i < n; i++) { const c = P[(i + 1) % n]; A += P[i][0] * c[1] - c[0] * P[i][1]; } if (A < 0) P.reverse(); // endi tashqi normal (dz, -dx)
    const mk = ["f0", "f1", "f2", "f3", "f4", "f5", "f4"][ty], M = FM[mk].userData, col = ty === 2 ? [[0.86, 0.84, 0.78], [0.90, 0.86, 0.76], [0.80, 0.80, 0.78], [0.93, 0.89, 0.82]][Math.floor(r * 4)] : ty === 5 ? [0.80, 0.80, 0.78] : ty === 4 ? [0.96, 0.88, 0.66] : ty === 6 ? [0.95, 0.90, 0.78] : WALLS[Math.floor(r * 8)];
    const base = 0.1, H1 = ty === 1 ? 3.4 : M.fh, H = base + (ty === 1 ? H1 + (fl - 1) * 3.2 : fl * M.fh) + (ins ? 0 : 0.45), key = "b"; let long = 0, li = 0;
    for (let i = 0; i < n; i++) {
      const p = P[i], q = P[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.05) continue; const N = [(q[1] - p[1]) / L, 0, -(q[0] - p[0]) / L]; this.wall(k, t, p[0], p[1], q[0], q[1]); if (L > long) { long = L; li = i; }
      const band = (mat, y0, y1, fls, o) => { const m = FM[mat].userData, nb = Math.round(L / m.bw); // tor devorda deraza yoʻq
        if (nb < 1 || L < m.bw * 0.62) { const s = B.slot(key, "devor"); this.quad(s, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], N, [[0, 0], [L / 2.5, 0], [L / 2.5, (y1 - y0) / 2.5], [0, (y1 - y0) / 2.5]], col); return; }
        const s = B.slot(key, mat), u0 = Math.floor(o * m.bays) / m.bays, u1 = u0 + nb / m.bays, v1 = fls / m.floors, yy = y0 + fls * (ty === 1 && mat === "f3" ? 3.2 : m.fh * ((mat === "f1" ? 3.4 : m.fh) / m.fh)), yt = Math.min(yy, y1);
        this.quad(s, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], yt, q[1]], [p[0], yt, p[1]]], N, [[u1, 0], [u0, 0], [u0, v1], [u1, v1]], col);
        if (y1 - yt > 0.05) { const w = B.slot(key, "devor"); this.quad(w, [[p[0], yt, p[1]], [q[0], yt, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], N, [[0, 0], [L / 2.5, 0], [L / 2.5, 0.2], [0, 0.2]], col); } };
      if (ty === 1) { band("f1", base, fl > 1 ? base + 3.4 : H, 1, h01(i, r)); if (fl > 1) band("f3", base + 3.4, H, fl - 1, 0); }
      else band(mk, base, H, fl, h01(i, r));
    }
    const pts = P.map(p => v2(p[0], p[1]));
    if (ins) { // nishab tom, chetga 0,35 m chiqib turadi
      const d = ins / 20, c = ROOFS[Math.floor(r2 * 7)], s = B.slot(key, "roof"), up = H + d * (0.42 + r * 0.16), of = (D) => P.map((p, i) => { const a = P[(i + n - 1) % n], e = P[(i + 1) % n], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(e[0] - p[0], e[1] - p[1]) || 1, n1 = [-(p[1] - a[1]) / l1, (p[0] - a[0]) / l1], n2 = [-(e[1] - p[1]) / l2, (e[0] - p[0]) / l2], q = Math.max(0.3, 1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + (n1[0] + n2[0]) / q * D, p[1] + (n1[1] + n2[1]) / q * D]; });
      const O = of(-0.35), I = of(d), lo = H - 0.12;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, L = Math.hypot(O[j][0] - O[i][0], O[j][1] - O[i][1]); if (L < 0.05) continue; const nx = (O[j][1] - O[i][1]) / L, nz = -(O[j][0] - O[i][0]) / L, sl = Math.hypot(d + 0.35, up - lo), N = [nx * (up - lo) / sl, (d + 0.35) / sl, nz * (up - lo) / sl]; this.quad(s, [[O[i][0], lo, O[i][1]], [O[j][0], lo, O[j][1]], [I[j][0], up, I[j][1]], [I[i][0], up, I[i][1]]], N, [[0, 0], [L / 2, 0], [L / 2, sl / 2], [0, sl / 2]], c);
        const w = B.slot(key, "devor"); this.quad(w, [[O[i][0], lo - 0.14, O[i][1]], [O[j][0], lo - 0.14, O[j][1]], [O[j][0], lo, O[j][1]], [O[i][0], lo, O[i][1]]], [nx, 0, nz], [[0, 0], [1, 0], [1, 0.1], [0, 0.1]], [0.5, 0.42, 0.34]); }
      this.poly(s, [I.map(p => v2(p[0], p[1]))], up, 2, c);
    } else { this.poly(B.slot(key, ty === 5 ? "roof" : "devor"), [pts], H - 0.35, 3, ty === 5 ? [0.66, 0.67, 0.68] : [0.30, 0.29, 0.28]); }
    if ((ty === 1 || (ty === 3 && main)) && long > 5) { // peshlavha
      const p = P[li], q = P[(li + 1) % n], w = Math.min(6.5, long * 0.6), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], u = [(q[0] - p[0]) / long, (q[1] - p[1]) / long], N = [u[1], 0, -u[0]], y = base + 2.72, i = Math.floor(h01(idx, r) * 20), cx = (i % 2) * 0.5, cy = 1 - (Math.floor(i / 2) + 1) * 102 / 1024, X = s => [m[0] + u[0] * w / 2 * s + N[0] * 0.1, m[1] + u[1] * w / 2 * s + N[2] * 0.1], a = X(1), e = X(-1);
      this.quad(B.slot(key, "signm"), [[a[0], y, a[1]], [e[0], y, e[1]], [e[0], y + 0.85, e[1]], [a[0], y + 0.85, a[1]]], N, [[cx, cy], [cx + 0.5, cy], [cx + 0.5, cy + 102 / 1024], [cx, cy + 102 / 1024]]);
    }
  }
  /* Yoʻl chiziqlari, svetofor va belgilar */
  marks(B, k, grp, t) {
    const s = B.slot("ground", "chiziq"), strip = (e, off, s0, s1, w = 0.13, dash = 0) => {
      for (let q = s0; q < s1 - 0.2; q += dash ? 9 : 6) { const z = Math.min(s1, q + (dash || 6)), a = this.at(e, q), b = this.at(e, z), c = (p, o) => [p.x - p.dz * o, 0.014, p.z + p.dx * o]; this.quad(s, [c(a, off - w / 2), c(b, off - w / 2), c(b, off + w / 2), c(a, off + w / 2)], [0, 1, 0], [[0, 0], [1, 0], [1, 0.1], [0, 0.1]]); } };
    for (const e of this.byTile.get(k) || []) {
      const s0 = e.ta + (e.ca === 2 ? 5.4 : 0), s1 = e.L - e.tb - (e.cb === 2 ? 5.4 : 0), lw = e.ow ? 2 * e.hw / e.lanes : e.hw / e.lanes; if (e.r >= 4 && s1 - s0 > 2) {
        const sol = (c) => c === 2 ? 24 : 0;
        if (e.ow) { for (let i = 1; i < e.lanes; i++) { const o = -e.hw + i * lw; strip(e, o, s0, Math.max(s0, s1 - sol(e.cb)), 0.13, 3); if (e.cb === 2) strip(e, o, Math.max(s0, s1 - 24), s1); } strip(e, -e.hw + (e.juft ? 0.1 : 0.25), s0, s1); strip(e, e.hw - 0.25, s0, s1); }
        else { const a = s0 + sol(e.ca), b = s1 - sol(e.cb); if (e.lanes > 1) { strip(e, -0.13, s0, s1); strip(e, 0.13, s0, s1); for (const g of [1, -1]) for (let i = 1; i < e.lanes; i++) strip(e, g * i * lw, s0, s1, 0.13, 3); } else { if (b > a) strip(e, 0, a, b, 0.13, 3); if (e.ca === 2) strip(e, 0, s0, Math.min(a, s1)); if (e.cb === 2) strip(e, 0, Math.max(b, s0), s1); } if (e.hw > 3.8) for (const g of [1, -1]) strip(e, g * (e.hw - 0.22), s0, s1); }
      }
      for (const [c, end] of [[e.ca, 0], [e.cb, 1]]) {
        if (!c || (e.ow && !end && c === 1)) continue; const tr = end ? e.tb : e.ta, in_ = !e.ow || end; if (e.L < tr + 9) continue;
        const pos = (d) => { const p = this.at(e, end ? e.L - d : d); return end ? p : { ...p, dx: -p.dx, dz: -p.dz }; }; // shu chorrahaga qaragan yoʻnalish
        const lo = e.ow ? -e.hw : 0, R = (p, o) => [p.x - p.dz * o, p.z + p.dx * o];
        if (c === 2) {
          const a = pos(tr + 0.6), b = pos(tr + 4.2); for (let o = -e.hw + 0.35; o < e.hw - 0.4; o += 1) { const q = [R(a, o), R(a, o + 0.5), R(b, o + 0.5), R(b, o)]; this.quad(s, q.map(v => [v[0], 0.015, v[1]]), [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
          if (in_) { const l = pos(tr + 5.1), m = pos(tr + 5.5), q = [R(l, lo + 0.1), R(l, e.hw - 0.2), R(m, e.hw - 0.2), R(m, lo + 0.1)]; this.quad(s, q.map(v => [v[0], 0.015, v[1]]), [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]); this.lamp(k, grp, t, e, pos(tr + 4.7), this.N.get(end ? e.b : e.a).sig); }
        } else if (in_ && e.r >= 2 && !(MOBILE && e.r < 4)) { const p = pos(tr + 1.6), q = R(p, e.hw + 0.55); this.sign(grp, "yield", {}, q, Math.atan2(-p.dx, -p.dz), k, t); }
      }
      if (e.r >= 4 && e.L > 130 && h01(e.i) < 0.4) { const p = this.at(e, e.L * 0.45), q = [p.x - p.dz * (e.hw + 0.6), p.z + p.dx * (e.hw + 0.6)]; this.sign(grp, "speed", { n: e.lim }, q, Math.atan2(-p.dx, -p.dz), k, t); }
    }
  }
  sign(grp, type, o, [x, z], ry, k, t) {
    const g = new THREE.Group(), [pg, sg, bg] = signG(), mk = type + (o.n || ""); this.sm ??= new Map(); if (!this.sm.has(mk)) this.sm.set(mk, new THREE.MeshStandardMaterial({ map: signTexture(type, o), transparent: true, alphaTest: 0.4, roughness: 0.5 }));
    const a = new THREE.Mesh(pg, cityMat("metalx")), b = new THREE.Mesh(sg, this.sm.get(mk)), c = new THREE.Mesh(bg, cityMat("metalx")); b.position.set(0, 2.5, 0.05); c.position.set(0, 2.5, 0.03); c.rotation.y = Math.PI; g.add(a, b); g.position.set(x, KY, z); g.rotation.y = ry; g.children.forEach(q => { q.castShadow = true; q.userData.keep = true; }); grp.add(g); this.wall(k, t, x, z, x, z, 0.06);
  }
  lamp(k, grp, t, e, p, si) {
    const S = this.S[si]; if (!S) return; const [x, z] = [p.x - p.dz * (e.hw + 0.6), p.z + p.dx * (e.hw + 0.6)], a = Math.atan2(p.dz, p.dx) - S.a, gr = Math.abs(Math.cos(a)) > 0.7 ? 0 : 1, G = tlG(), g = new THREE.Group(), add = (m, mt, q) => { const o = new THREE.Mesh(m, mt); o.position.set(...q); o.userData.keep = true; o.castShadow = true; g.add(o); return o; };
    add(G.pole, cityMat("metalx"), [0, 0, 0]); const heads = [[0, 3.1]]; if (e.hw > 4.5) { add(G.arm, cityMat("metalx"), [-2.6, 5.7, 0]); heads.push([-4.6, 5.4]); } const M = { r: [], y: [], g: [] };
    for (const [hx, hy] of heads) { add(G.box, cityMat("dark"), [hx, hy, 0]); ["r", "y", "g"].forEach((c, i) => { const m = add(G.disc, OFF[c], [hx, hy + 0.32 - i * 0.32, 0.15]); m.castShadow = false; M[c].push(m); }); }
    g.position.set(x, KY, z); g.rotation.y = Math.atan2(-p.dx, -p.dz); grp.add(g); this.wall(k, t, x, z, x, z, 0.1); this.lights.push({ k, S, gr, M, st: "" });
  }
  /* svetofor holati: yoʻnalish boʻyicha */
  color(si, dx, dz, t) { const S = this.S[si]; if (!S) return "g"; return phase(t + S.off, Math.abs(Math.cos(Math.atan2(dz, dx) - S.a)) > 0.7 ? 0 : 1); }
  tick(t) { for (const s of this.spin || []) s.f(t); for (const l of this.lights) { const c = phase(t + l.S.off, l.gr); if (c === l.st) continue; l.st = c; for (const q of ["r", "y", "g"]) for (const m of l.M[q]) m.material = c.includes(q) ? ON[q] : OFF[q]; } }
}
const ON = {}, OFF = {}; for (const [k, c, d] of [["r", 0xff2a1c, 0x300806], ["y", 0xffb300, 0x33240a], ["g", 0x18f080, 0x062a18]]) { ON[k] = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2.6 }); OFF[k] = new THREE.MeshStandardMaterial({ color: d, roughness: 0.3 }); }
const memo = f => { let v; return () => v || (v = f()); };
const merge = (l) => { const P = [], N = [], U = []; for (const g of l) { const q = g.toNonIndexed(); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); U.push(...q.attributes.uv.array); } const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); o.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); o.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); return o; };
const lampG = memo(() => [merge([new THREE.CylinderGeometry(0.06, 0.1, 8, 7).translate(0, 4, 0), new THREE.CylinderGeometry(0.14, 0.17, 0.7, 7).translate(0, 0.35, 0), new THREE.CylinderGeometry(0.04, 0.05, 2, 6).rotateZ(Math.PI / 2 - 0.2).translate(0.95, 8.2, 0), new THREE.BoxGeometry(0.75, 0.1, 0.26).translate(2.1, 8.42, 0)]), new THREE.BoxGeometry(0.6, 0.02, 0.2).translate(2.1, 8.36, 0)]);
const signG = memo(() => [new THREE.CylinderGeometry(0.035, 0.035, 2.9, 7).translate(0, 1.45, 0), new THREE.PlaneGeometry(0.75, 0.75), new THREE.PlaneGeometry(0.5, 0.5)]);
const tlG = memo(() => ({ pole: new THREE.CylinderGeometry(0.075, 0.1, 5.8, 9).translate(0, 2.9, 0), arm: new THREE.CylinderGeometry(0.05, 0.06, 5.2, 7).rotateZ(Math.PI / 2), box: new THREE.BoxGeometry(0.36, 1.06, 0.26), disc: new THREE.CircleGeometry(0.125, 18) }));

// KM.17 3D yoʻl simulyatori: har bir xatoning oqibati koʻrsatiladi.
// Koordinatalar: oʻyinchi -Z yoʻnalishida harakatlanadi, d = -z (start chizigʻidan masofa). Oʻng tomonlama harakat.
import * as THREE from "three";
import { AVTO_FILES, makeVehicle, makePerson, preload, CARS, BIG, PEOPLE, KIDS, VEHICLE_FILES, MOBILE, tex, setCarEnv } from "./assets.js";
import { buildCity, cityFiles, setupSky, moveSun } from "./city.js";
import { signTexture } from "./textures.js";
import { sfx, engineSound, engineUpdate, audioCtx } from "./audio.js";
import { applyMood, moodTick, headlights, GRIP } from "./mood.js";
import { VIOL } from "./rules.js";
import { Post, softShadows } from "./post.js";
import { makeSalon } from "./salon.js";

softShadows(MOBILE ? 8 : 14);
/* Sifat: 2 — yuqori, 1 — oʻrta, 0 — past; "auto" kadr tezligiga qarab oʻzi moslashadi */
export const quality = {
  get() { try { return localStorage.getItem("yhq_sifat") || "auto"; } catch { return "auto"; } },
  set(v) { try { localStorage.setItem("yhq_sifat", v); localStorage.removeItem("yhq_sifat_a"); } catch { /* xotira yopiq */ } }
};

const W = 3.5;               // boʻlak kengligi
const KMH = 3.6;
const DIRS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
const HEAD = { N: 0, S: Math.PI, E: -Math.PI / 2, W: Math.PI / 2 };

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const MAT = {};
function mat(key, make) { return MAT[key] || (MAT[key] = make()); }
const white = () => mat("white", () => new THREE.MeshStandardMaterial({ color: 0xe4e4df, roughness: 0.75, normalMap: tex("asphalt_n"), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
const yellowM = () => mat("yel", () => new THREE.MeshStandardMaterial({ color: 0xf5c400, roughness: 0.6 }));
const darkM = () => mat("dark", () => new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.5, metalness: 0.3 }));
const poleM = () => mat("pole", () => new THREE.MeshStandardMaterial({ color: 0x8a9099, roughness: 0.4, metalness: 0.6 }));

function box(w, h, d, m) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.castShadow = true; o.receiveShadow = true; return o; }
function flat(w, d, m, y = 0.012) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.position.y = y; o.receiveShadow = true; return o; }

/* ===================== Oʻyin ===================== */
export class Game {
  constructor(canvas, level, hooks = {}) {
    this.canvas = canvas; this.L = level; this.hooks = hooks;
    this.opts = level.opts || {};
    this.nL = level.lanes || 1;
    this.parking = !!level.parking;
    this.roadHalf = this.nL * W + (this.parking ? 2.6 : 0.6);
    this.length = level.length || 500;
    this.limit = level.limit || 70;
    this.features = [];
    this.npcs = []; this.peds = [];
    this.t = 0; this.state = "loading"; this.timeScale = 1;
    this.keys = { gas: 0, brake: 0 };
    this.fines = []; this.warns = []; this.score = 100;
    this.belt = !level.belt; // kamar talab qilinsa, boshida taqilmagan
    this.signal = 0; this.msgs = [];
    this.demo = !!level.demo;
    this.auto = this.demo ? { mode: "smart" } : null;
    this.raf = 0; this.disposed = false;
    this.shake = 0; this.flash = 0;
  }

  /* ---------- tayyorlash ---------- */
  async init(onProgress) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: "high-performance" });
    this.setDpr(this.demo ? 1.5 : 2);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.CustomToneMapping;
    r.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.15, 1600);
    await setupSky(this);
    const feats = (this.L.features || []).map(f => f.type), cop = feats.some(t => t === "post" || t === "regulator");
    await preload([...(/^(malibu|tracker|traverse)/.test(this.L.playerCar || "") ? AVTO_FILES : []), ...VEHICLE_FILES, ...PEOPLE.map(n => "h_" + n), ...KIDS.map(n => "h_" + n), ...(cop ? ["h_ypx"] : []), ...cityFiles(this.L)], onProgress);
    if (this.disposed) return;
    await this.buildWorld();
    applyMood(this, this.L.weather); this.setQuality(quality.get());
    await this.buildFeatures();
    this.signs = []; this.scene.children.forEach(o => { const q = o.userData.sign; if (q && o.position.x > 0 && Math.abs(o.rotation.y) < 0.1) this.signs.push({ ...q, id: q.type + (q.o.n || ""), z: o.position.z }); });
    this.player = await this.makePlayer(this.L.paint);
    // saqlangan joydan davom etish: orqada qolgan vaziyatlar qayta ishlamaydi
    if (this.L.from) { const p = this.player; p.z = -this.L.from; p.obj.position.z = p.z; for (const f of this.features) if (f.d < this.L.from && f.type !== "belgi") { if (f.type === "limit") this.limit = f.n || this.L.limit || 70; f.update = null; f.stopLine = null; f.slow = 0; f.lane = null; } }
    this.resize();
    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize); this._ro = new ResizeObserver(this._onResize); this._ro.observe(this.canvas);
    this.state = this.demo ? "drive" : "ready";
    moveSun(this, this.player.x, 0);
    await this.ambientPeds(); if (this.disposed) return;
    if (this.steps()[this.step].few) this.peds.forEach(p => { if (p.ambient) p.obj.visible = false; });
    this.captureEnv();
    this.updateCamera(1, true);
    this.render();
    this.loop();
  }

  resize() {
    const c = this.canvas; const w = c.clientWidth || 800, h = c.clientHeight || 450; if (this.disposed) return;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    const k = w / h; // tik ekranda yoʻl cheti va belgilar ham koʻrinishi uchun koʻrish burchagi kengayadi
    this.camera.fov = k < 1 ? clamp(2 * Math.atan(Math.tan(0.42) / k) * 57.3, 54, 82) : this._in ? 66 : 54; this.camera.updateProjectionMatrix();
  }

  setDpr(k) { this.dpr = k; this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, k)); }
  /* Sifat pogʻonalari: avval koʻrinmaydigan ishlar qisqaradi, tiniqlik (dpr) eng oxirida pasayadi.
     lv — kadr ishlovi, dpr — piksel zichligi, sh — soya necha kadrda bir yangilanadi, peds — manzaradagi odamlar */
  steps() {
    return MOBILE
      ? [{ lv: 1, dpr: 2, sh: 1 }, { lv: 1, dpr: 2, sh: 2 }, { lv: 0, dpr: 2, sh: 2 }, { lv: 0, dpr: 1.75, sh: 2 }, { lv: 0, dpr: 1.5, sh: 3, few: 1 }, { lv: 0, dpr: 1.3, sh: 4, few: 1 }]
      : [{ lv: 2, dpr: 2, sh: 1 }, { lv: 2, dpr: 1.5, sh: 2 }, { lv: 1, dpr: 1.5, sh: 2 }, { lv: 1, dpr: 1.25, sh: 2 }, { lv: 0, dpr: 1.25, sh: 2 }, { lv: 0, dpr: 1, sh: 3, few: 1 }];
  }
  setQuality(q) {
    this.autoQ = q === "auto"; const S = this.steps(); let i = 0;
    if (this.autoQ) { try { i = Math.min(S.length - 2, +(localStorage.getItem("yhq_pogona") || 0)); } catch { /* xotira yopiq */ } if (this.demo) i = Math.max(i, S.findIndex(x => x.lv < 2)); }
    else i = q === "2" ? 0 : q === "1" ? S.findIndex(x => x.lv < 2) : S.length - 1;
    this.applyStep(i);
  }
  applyStep(i) {
    const x = this.steps()[i]; this.step = i; this.lv = x.lv; this.shEvery = x.sh; this.setDpr(this.demo ? Math.min(1.5, x.dpr) : x.dpr);
    if (x.lv > 0) {
      this.post = this.post || new Post(this, x.lv); this.post.lv = x.lv; this.post.wet = this.L.weather === "rain";
      if (this.scene.fog) this.post.u.uSky.value.copy(this.scene.fog.color); this.post.u.uBloom.value = ["night", "dusk"].includes(this.L.weather) ? 0.075 : 0.035;
    } else if (this.post) { this.post.dispose(); this.post = null; }
    this.peds.forEach(p => { if (p.ambient) p.obj.visible = !x.few; });
    this._ts = []; this._wait = performance.now() + 2500; // oʻzgarishdan keyin shader tayyorlanishi oʻlchovga kirmaydi
  }
  /* Kadr vaqtining medianasi boʻyicha pogʻonani tanlaydi: bir martalik tiqilishlar sifatni tushirmaydi */
  adapt(now) {
    const T = this._ts, d = now - (this._fp || now); this._fp = now;
    if (!this.autoQ || document.hidden || now < this._wait || !d || d > 400 || (this.state !== "drive" && !this.demo)) return;
    if (T.push(d) < 90) return;
    const m = T.sort((a, b) => a - b)[45]; this._ts = [];
    const last = this.steps().length - 1, save = () => { if (!this.demo) try { localStorage.setItem("yhq_pogona", this.step); } catch { /* xotira yopiq */ } };
    if (m > 36 && this.step < last) { this._cap = this.step + 1; this.applyStep(m > 70 ? Math.min(last, this.step + 2) : this.step + 1); this.resize(); save(); this._ok = 0; }
    else if (m < 19 && this.step > (this._cap ?? 0)) { if (++this._ok >= 3) { this._ok = 0; this.applyStep(this.step - 1); this.resize(); save(); } }
  }
  /* Kuzov va oynalarda haqiqiy koʻcha aks etishi uchun shaharning 360° surati bir marta olinadi */
  captureEnv() {
    if (this.demo && MOBILE) return;
    const r = this.renderer, rt = new THREE.WebGLCubeRenderTarget(MOBILE ? 128 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(0.4, 700, rt); cc.position.set(this.laneX(0), 1.7, -(this.length * 0.12 + 8)); this.scene.add(cc);
    const vis = [this.player.obj, ...this.npcs.map(n => n.obj)]; vis.forEach(o => { o.visible = false; }); const tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; cc.update(r, this.scene); r.toneMapping = tm; vis.forEach(o => { o.visible = true; }); this.scene.remove(cc);
    const pm = new THREE.PMREMGenerator(r); this.carRT = pm.fromCubemap(rt.texture); pm.dispose(); rt.dispose(); setCarEnv(this.carRT.texture);
  }

  start() {
    if (this.state !== "ready") return;
    audioCtx(); engineSound(true);
    this.state = "drive";
    if (this.L.belt && !this.belt) this.msg(MOBILE ? "Avval xavfsizlik kamarini taqing: «Kamar» tugmasi" : "Avval xavfsizlik kamarini taqing: B tugmasi", "warn", 5);
  }

  dispose() {
    this.disposed = true; cancelAnimationFrame(this.raf);
    engineSound(false);
    window.removeEventListener("resize", this._onResize); this._ro?.disconnect();
    if (this.renderer) {
      this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      this.envRT && this.envRT.dispose(); this.skyTex && this.skyTex.dispose();
      this.post && this.post.dispose(); this.carRT && this.carRT.dispose(); setCarEnv(null);
      this.renderer.dispose();
    }
  }

  /* ---------- yordamchilar ---------- */
  laneX(i) { return i >= 0 ? W * (i + 0.5) : W * (i + 0.5); }
  centerAt(d) {
    for (const s of this.L.center || []) if (d >= s.from && d <= s.to) return s.type;
    return this.L.centerDefault || "dashed";
  }
  msg(t, kind = "info", dur = 3.5) {
    this.msgs = this.msgs.filter(m => m.t !== t);
    this.msgs.push({ t, kind, until: this.t + dur });
    this.hud(true);
  }
  addFine(key, note) {
    const v = VIOL[key];
    if (this.fines.some(f => f.key === key && f.note === note)) return;
    this.fines.push({ key, note, fine: v && v.fine });
    this.score -= 12;
    this.msg("Qoidabuzarlik: " + (v ? v.title : key), "bad", 4);
    this.hooks.onFine && this.hooks.onFine(key);
  }
  warn(key) {
    if (this.warns.includes(key)) return;
    this.warns.push(key); this.score -= 5;
    const v = VIOL[key]; this.msg((v ? v.title : key) + " (−5 ball)", "warn", 4);
  }

  /* ---------- dunyo ---------- */
  async buildWorld() {
    const sc = this.scene, len = this.length, R = rng(this.L.seed || 7);
    const rain = this.L.weather === "rain";
    // kesishmalar (koʻndalang yoʻllar)
    this.cross = (this.L.features || []).filter(f => ["light", "stop", "yield", "regulator", "junction", "yon", "teng", "burilma"].includes(f.type)).map(f => f.d);
    this.rails = (this.L.features || []).filter(f => f.type === "rail").map(f => f.d);
    const crossHalf = W + 0.6;
    this.crossHalf = crossHalf;
    await buildCity(this, R);
    if (this.disposed) return;
    // barcha chiziqlar bitta meshda
    const LQ = []; const quad = (x, z, w, d) => LQ.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
    for (const d of this.cross) {
      // koʻndalang yoʻl chiziqlari
      for (let x = -240; x < 240; x += 9) {
        if (Math.abs(x) < this.roadHalf + 2) continue;
        quad(x, -d, 3, 0.15);
      }
    }
    const inCross = (d, pad = 0) => this.cross.some(c => Math.abs(c - d) < crossHalf + pad) || this.rails.some(c => Math.abs(c - d) < 4 + pad);
    this.inCross = inCross; this.crossHalf = crossHalf;
    // chiziqlar
    const step = 0.5;
    const edge = this.nL * W;
    const lineMesh = (x, d0, d1, wdt = 0.15) => { quad(x, -(d0 + d1) / 2, wdt, d1 - d0); };
    // markazni boʻlaklarga ajratib chizamiz
    let segStart = -60, segType = null;
    const flush = (dEnd) => {
      if (segType == null) return;
      const d0 = segStart, d1 = dEnd;
      if (segType === "dashed") {
        for (let d = Math.ceil(d0 / 9) * 9; d < d1; d += 9) { const e = Math.min(d + 3, d1); if (e > d) lineMesh(0, d, e); }
      } else if (segType === "solid") lineMesh(0, d0, d1);
      else if (segType === "double") { lineMesh(-0.18, d0, d1); lineMesh(0.18, d0, d1); }
      else if (segType === "mixed") { lineMesh(-0.18, d0, d1); for (let d = Math.ceil(d0 / 9) * 9; d < d1; d += 9) lineMesh(0.18, d, Math.min(d + 3, d1)); }
    };
    for (let d = -60; d < len + 150; d += step) {
      const tp = inCross(d) ? null : this.centerAt(d);
      if (tp !== segType) { flush(d); segStart = d; segType = tp; }
    }
    flush(len + 150);
    // boʻlaklar orasidagi va chekka chiziqlar
    for (let side of [1, -1]) {
      for (let i = 1; i < this.nL; i++) {
        for (let d = -60; d < len + 150; d += 9) { if (!inCross(d) && !inCross(d + 3)) lineMesh(side * i * W, d, d + 3); }
      }
      let s0 = -60;
      for (let d = -60; d <= len + 150; d += step) {
        const c = inCross(d);
        if (c && s0 != null) { lineMesh(side * (edge + 0.1), s0, d, 0.12); s0 = null; }
        else if (!c && s0 == null) s0 = d;
      }
      if (s0 != null) lineMesh(side * (edge + 0.1), s0, len + 150, 0.12);
    }
    {
      const g = new THREE.BufferGeometry(), P = [], N = [], U = [], I = [];
      LQ.forEach(([a, b, c, e], i) => { P.push(a, 0.012, e, b, 0.012, e, b, 0.012, c, a, 0.012, c); for (let q = 0; q < 4; q++) N.push(0, 1, 0); U.push(a / 5, -e / 5, b / 5, -e / 5, b / 5, -c / 5, a / 5, -c / 5); const k = i * 4; I.push(k, k + 1, k + 2, k, k + 2, k + 3); });
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
      const m = new THREE.Mesh(g, white()); m.receiveShadow = true; sc.add(m);
    }
    // finish darvozasi
    const fin = new THREE.Group();
    const fm = new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x0b5f2a, emissiveIntensity: 0.4 });
    const p1 = box(0.4, 6, 0.4, fm), p2 = p1.clone(); p1.position.set(-this.roadHalf - 0.5, 3, 0); p2.position.set(this.roadHalf + 0.5, 3, 0);
    const c = document.createElement("canvas"); c.width = 1024; c.height = 128; const cg = c.getContext("2d");
    for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { cg.fillStyle = (i + j) % 2 ? "#111" : "#fff"; cg.fillRect(i * 32, j * 32, 32, 32); }
    cg.fillStyle = "rgba(22,163,74,.92)"; cg.fillRect(256, 16, 512, 96); cg.fillStyle = "#fff"; cg.font = "bold 72px Arial"; cg.textAlign = "center"; cg.textBaseline = "middle"; cg.fillText("MARRA", 512, 66);
    const bt = new THREE.CanvasTexture(c); bt.colorSpace = THREE.SRGBColorSpace;
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(this.roadHalf * 2 + 1, 1.3), new THREE.MeshBasicMaterial({ map: bt, side: THREE.DoubleSide }));
    banner.position.y = 5.4; fin.add(p1, p2, banner); fin.position.z = -len; sc.add(fin);
    if (false) {
      const n = 2500, gpos = new Float32Array(n * 6);
      for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 60, y = Math.random() * 25, z = (Math.random() - 0.5) * 60; gpos.set([x, y, z, x + 0.05, y - 0.6, z], i * 6); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(gpos, 3));
      this.rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xc8d4e2, transparent: true, opacity: 0.45 }));
      sc.add(this.rain);
    }
  }

  /* ---------- oʻyinchi ---------- */
  async makePlayer(paint) {
    const o = await makeVehicle(this.L.playerCar || "player", paint, true);
    o.position.set(this.laneX(0), 0, 0);
    this.scene.add(o); if (["night", "dusk", "rain", "fog", "snow"].includes(this.L.weather)) headlights(o, { beam: this.L.weather === "night", haze: { night: 0.13, fog: 0.16, rain: 0.09, dusk: 0.05, snow: 0.07 }[this.L.weather] });
    // burilish koʻrsatkichlari
    const sm = new THREE.MeshStandardMaterial({ color: 0x553300, emissive: 0xffa000, emissiveIntensity: 0 });
    const dims = o.userData.dims; const sig = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const b = box(0.14, 0.1, 0.1, sx < 0 ? sm : sm.clone()); b.castShadow = false; b.visible = false;
      b.position.set(sx * dims.x * 0.40, dims.y * 0.43, sz * dims.z * 0.487); o.add(b); sig.push({ sx, m: b.material, b });
    }
    if (!dims.z || dims.z < 6) { this.salon = makeSalon(o.userData.paint); this.salon.group.visible = false; o.add(this.salon.group); }
    const front = o.userData.wheels.filter(w => { let z = 0; for (let q = w; q && q !== o; q = q.parent) z += q.position.z; return z < 0; });
    front.forEach(w => { w.rotation.order = "YXZ"; });
    o.rotation.order = "YXZ";
    const p = { front, vx: 0, rul: 0, st: 0, w: 0, back: 0, obj: o, x: this.laneX(0), z: 0, v: (this.L.startSpeed || 0) / KMH, lane: 0, len: dims.z, wid: dims.x, dir: "N", sig, yaw: 0, wheels: o.userData.wheels, brakeMat: o.userData.brakeMat, player: true, signalUsed: 0, laneTimer: 0 };
    return p;
  }

  setKey(k, v) { this.keys[k] = v ? 1 : 0; }
  /* Rul: tugma bosib turilganda mashina ravon buriladi (dir: -1 chapga, 1 oʻngga, 0 qoʻyib yuborildi) */
  steer(dir) { this.rul = dir; }
  /* Mashina markazi boʻlak chizigʻini kesganda: ishora va chiziq qoidalari tekshiriladi */
  crossLane(nl) {
    const p = this.player, from = p.lane, dir = Math.sign(nl - from);
    p.lane = nl; this._chg = true;
    const signaled = this.signal === dir || (this.t - p.signalUsed < 4 && p.lastSignal === dir);
    if (!signaled) this.warn("noSignal");
    // markaz chizigʻini kesib oʻtish
    if ((from >= 0) !== (nl >= 0)) this.onCenterCross(from >= 0 && nl < 0);
    // bir xil yoʻnalishdagi boʻlaklar orasidagi uzluksiz chiziq
    if (this.L.laneSolid && from >= 0 && nl >= 0) this.addFine("oncomingFine", "marking");
  }
  /* Haqiqiy avtomobil kabi burilish: rul oldingi gʻildiraklarni buradi, mashina yoy boʻylab yuradi.
     Rul qoʻyib yuborilsa, burun yoʻl yoʻnalishiga oʻzi toʻgʻrilanadi. Avtopilot boʻlak oʻrtasini ushlaydi */
  sideways(dt) {
    const p = this.player, free = this.state === "drive" && !this.auto && !this.demo, r = free ? this.rul || 0 : 0;
    const v = p.v - (p.back || 0), d = -p.z, H = this.roadHalf, CH = this.crossHalf;
    const c = this.cross.find(q => Math.abs(q - d) < CH + 4), side = Math.abs(p.x) > H - 1;
    const k = Math.sign(r - p.st) === Math.sign(r) && r ? 5.6 : 7;
    p.st += clamp(r - p.st, -k * dt, k * dt);
    const grip = (GRIP[this.L.weather]?.[0] ?? 7.5) / 7.5, curv = Math.min(0.62 / (p.len * 0.58), 5.4 * grip / Math.max(1, p.v * p.v));
    let w = -p.st * curv * v;
    if (!r && Math.abs(p.st) < 0.25) {
      this._idle = (this._idle || 0) + dt;
      const home = c != null || side ? Math.round(p.yaw / (Math.PI / 2)) * Math.PI / 2 : 0;
      const mid = this.laneX(p.lane) - p.x, hold = home === 0 && !side && (!free || this._idle > 0.5);
      const want = home - (hold ? clamp(Math.atan(mid / (8 + p.v * (free ? 2.2 : 1.1))), -0.3, 0.3) * (free ? 0.6 : 1) : 0);
      if (!free || Math.abs(want - p.yaw) < 0.62) w += clamp((want - p.yaw) * (free ? 1.9 : 3), -curv * v, curv * v);
    } else this._idle = 0;
    p.w += (w - p.w) * (1 - Math.exp(-dt * 11));
    p.yaw = clamp(p.yaw + p.w * dt, -1.9, 1.9);
    p.vx = -Math.sin(p.yaw) * v; p.x += p.vx * dt; p.z -= Math.cos(p.yaw) * v * dt;
    p.rul += (clamp(r || Math.abs(p.st) > 0.05 ? -p.st * 0.5 / (1 + p.v * 0.03) : p.w * 0.8 / Math.max(1, p.v * 0.4), -0.5, 0.5) - p.rul) * (1 - Math.exp(-dt * 12));
    this.kerb(dt);
    if (!free) return;
    if (c == null || !this.inCross(-p.z)) {
      const at = clamp(Math.floor(p.x / W), -this.nL, this.nL - 1), line = W * Math.max(at, p.lane);
      if (at !== p.lane && Math.abs(p.x - line) > 0.12) this.crossLane(p.lane + Math.sign(at - p.lane));
    } else if (Math.abs(p.yaw) > 0.55 && !p._turn) { // chorrahada burilish: ishora yoqilganmi
      p._turn = true; const dir = -Math.sign(p.yaw);
      if (!(this.signal === dir || (this.t - p.signalUsed < 6 && p.lastSignal === dir))) this.warn("noSignal");
    }
    if (p._turn && Math.abs(p.yaw) < 0.2) { p._turn = false; this.signal = 0; }
    if (this._chg && this.signal && Math.abs(this.laneX(p.lane) - p.x) < 0.7 && Math.abs(p.yaw) < 0.05) { this.signal = 0; this._chg = false; }
    if (Math.abs(p.x) > H + 34) this.backToRoute(c ?? d);
  }
  /* Bordyur: mashina burchaklari qatnov qismidan chiqmaydi. Yonlama tegsa sirgʻalib toʻgʻrilanadi, tik urilsa toʻxtaydi */
  kerb(dt) {
    const p = this.player, H = this.roadHalf - 0.05, CH = this.crossHalf - 0.05, R = 3.2, s = Math.sin(p.yaw), co = Math.cos(p.yaw), L = p.len / 2 - 0.15, B = p.wid / 2; let hit = null;
    for (const [f, q] of [[L, B], [L, -B], [-L, B], [-L, -B]]) {
      const x = p.x - s * f + co * q, z = p.z - co * f - s * q, ux = Math.abs(x) - H; if (ux <= 0) continue;
      const c = this.cross.reduce((a, b) => Math.abs(b + z) < Math.abs(a + z) ? b : a, 1e9), uz = Math.abs(c + z) - CH; if (uz <= 0) continue;
      if (ux < R && uz < R && (R - ux) ** 2 + (R - uz) ** 2 >= R * R) continue; // chorraha burchagi yumaloq
      if (ux <= uz) { p.x -= Math.sign(x) * ux; hit = { t: 0, n: Math.abs(s) }; }
      else { p.z -= Math.sign(c + z) * uz; hit = { t: Math.PI / 2 * Math.sign(p.yaw), n: co }; }
    }
    if (!hit) return;
    const e = hit.t - p.yaw; if (Math.abs(e) < 1.1 && p.v > 0.2) p.yaw += e * (1 - Math.exp(-dt * 9));
    const v0 = p.v; p.v *= Math.max(0, 1 - hit.n ** 2 * dt * 9); p.back = (p.back || 0) * Math.max(0, 1 - hit.n * dt * 9);
    if (v0 * hit.n > 1.2 && this.t - (this._kt || -9) > 2.5) { this._kt = this.t; this.shake = Math.max(this.shake, 0.3); this.msg("Bordyurga tegdingiz: rulni yoʻl tomonga buring", "warn", 2.5); }
  }
  /* Yon koʻchaga chiqib ketsa, topshiriq yoʻliga qaytariladi */
  backToRoute(c) {
    const p = this.player; let d = c + this.crossHalf + 9;
    for (let i = 0; i < 6 && this.npcs.some(n => Math.abs(n.x - this.laneX(0)) < 2.4 && Math.abs(-n.z - d) < 9); i++) d += 9;
    Object.assign(p, { x: this.laneX(0), z: -d, yaw: 0, w: 0, st: 0, vx: 0, rul: 0, v: Math.min(p.v, 4), back: 0, lane: 0, _turn: false }); this.signal = 0; this.rul = 0; this._cam = 0;
    this.score -= 3; this.msg("Topshiriq yoʻli toʻgʻriga davom etadi. Sizni yoʻlga qaytardik", "info", 4);
  }
  toggleSignal(dir) {
    if (this.state !== "drive" && this.state !== "ready") return;
    this.signal = this.signal === dir ? 0 : dir;
    if (this.signal) { this.player.signalUsed = this.t; this.player.lastSignal = dir; }
  }
  toggleBelt() {
    this.belt = !this.belt;
    if (this.belt) { sfx.ok(); this.msg("Xavfsizlik kamari taqildi ✓", "good", 2); }
  }

  onCenterCross(outward) {
    if (!outward) return;
    const d = -this.player.z;
    const tp = this.centerAt(d + 2);
    const noOv = this.features.find(f => f.type === "noOvertake" && d > f.d - 2 && d < f.d + f.len);
    if (tp === "solid" || tp === "double") {
      // qarshi tomondan avtomobil — toʻqnashuv xavfi
      this.violation("oncoming", { scripted: "headon" });
    } else if (noOv) {
      this.addFine("noOvertake");
    }
  }

  /* ---------- NPC ---------- */
  async spawnCar(dir, laneOff, s, v, opt = {}) {
    const name = opt.name || pick(Math.random, opt.big ? BIG : CARS);
    const o = await makeVehicle(name);
    if (this.disposed) return null;
    const [dx, dz] = DIRS[dir];
    // laneOff: yoʻnalishning oʻng tomonidagi siljish (musbat)
    const rx = -dz, rz = dx; // oʻng vektor
    const n = { obj: o, dir, dx, dz, x: 0, z: 0, v, vt: opt.vt ?? v, len: o.userData.dims.z, wid: o.userData.dims.x, wheels: o.userData.wheels, brakeMat: o.userData.brakeMat, ...opt };
    n.x = dx * s + rx * laneOff + (opt.ox || 0); n.z = dz * s + rz * laneOff + (opt.oz || 0);
    n.laneOff = laneOff;
    o.position.set(n.x, 0, n.z); o.rotation.y = HEAD[dir];
    this.scene.add(o); this.npcs.push(n);
    if (["night", "dusk", "rain", "fog", "snow"].includes(this.L.weather) && !opt.off) headlights(o, { high: opt.high && this.L.weather === "night", haze: { night: 0.24, fog: 0.26, rain: 0.13, dusk: 0.08, snow: 0.1 }[this.L.weather] });
    if (opt.police) this.addPoliceLights(n);
    return n;
  }
  addPoliceLights(n) {
    const d = n.obj.userData.dims;
    const r = new THREE.MeshStandardMaterial({ color: 0x440000, emissive: 0xff0000, emissiveIntensity: 2 });
    const b = new THREE.MeshStandardMaterial({ color: 0x000044, emissive: 0x2255ff, emissiveIntensity: 2 });
    const l1 = box(0.45, 0.16, 0.25, r), l2 = box(0.45, 0.16, 0.25, b);
    l1.position.set(-0.28, d.y + 0.05, 0); l2.position.set(0.28, d.y + 0.05, 0);
    n.obj.add(l1, l2); n.siren = [r, b];
  }
  removeNpc(n) { this.scene.remove(n.obj); this.npcs = this.npcs.filter(x => x !== n); }

  async spawnPerson(x, z, opt = {}) {
    const kid = opt.h && opt.h < 1.45, nm = opt.name || pick(Math.random, kid ? KIDS : PEOPLE);
    const o = await makePerson(nm, kid ? opt.h : 0);
    if (this.disposed) return null;
    o.position.set(x, opt.y ?? 0.16, z);
    this.scene.add(o);
    const p = { obj: o, x, z, vx: 0, vz: 0, ...opt, ud: o.userData };
    o.userData.play(opt.anim || "idle");
    this.peds.push(p);
    return p;
  }

  /* Trotuarda yurgan odamlar (faqat koʻrinish uchun) */
  async ambientPeds() {
    const n = MOBILE ? 4 : 9;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, x = side * (this.roadHalf + 2.1 + Math.random() * 1.5), d = 12 + i * 11 + Math.random() * 6, dir = Math.random() < 0.5 ? 1 : -1;
      if (this.inCross(d, 8)) continue;
      const p = await this.spawnPerson(x, -d, { anim: "walk", safe: true, ambient: true, name: PEOPLE[(i * 5 + (this.L.seed || 0)) % PEOPLE.length] });
      if (!p) return;
      p.vz = dir * (0.95 + Math.random() * 0.25);
      p.script = (q) => {
        const pd = -this.player.z, dd = -q.z;
        if (this.inCross(dd - Math.sign(q.vz) * 1.5, 1.5) && !q.turn) { q.vz = -q.vz; q.turn = 60; } if (q.turn) q.turn--;
        if (dd < pd - 25) { let nd = pd + 70 + Math.random() * 50; while (this.inCross(nd, 5)) nd += 6; q.z = -nd; }
      };
    }
  }

  sOf(n) { return n.x * n.dx + n.z * n.dz; }

  /* Transport vositasi uchun eng yaqin toʻsiqqacha masofa */
  obstacleAhead(n) {
    let best = Infinity, bv = 0;
    const s = this.sOf(n);
    const rx = -n.dz, rz = n.dx;
    const lat = n.x * rx + n.z * rz;
    const others = this.player ? [...this.npcs, this.player] : this.npcs;
    for (const o of others) {
      if (o === n || o.dead) continue;
      const od = o.dx !== undefined ? o : { dx: 0, dz: -1 };
      if (od.dx !== n.dx || od.dz !== n.dz) continue;
      const olat = o.x * rx + o.z * rz;
      if (Math.abs(olat - lat) > 1.8) continue;
      const os = o.x * n.dx + o.z * n.dz;
      const gap = os - s - (o.len + n.len) / 2;
      if (gap > -1 && gap < best) { best = gap; bv = o.v; }
    }
    // toʻxtash chiziqlari
    if (!n.ignore) for (const f of this.features) {
      if (!f.stopLine) continue;
      const sl = f.stopLine(n);
      if (sl == null) continue;
      const gap = sl - (s + n.len / 2);
      if (gap > -0.5 && gap < best) { best = gap; bv = 0; }
    }
    return [best, bv];
  }

  updateNpc(n, dt) {
    if (n.crashed) {
      n.x += n.cvx * dt; n.z += n.cvz * dt; n.obj.rotation.y += n.spin * dt;
      n.cvx *= Math.pow(0.25, dt); n.cvz *= Math.pow(0.25, dt); n.spin *= Math.pow(0.3, dt);
      if (n.lift) { n.lifty = (n.lifty || 0); n.liftv = (n.liftv ?? n.lift) - 9.8 * dt; n.lifty = Math.max(0, n.lifty + n.liftv * dt); n.obj.position.y = n.lifty; n.obj.rotation.z += n.roll * dt * (n.lifty > 0 ? 1 : 0); }
      n.obj.position.x = n.x; n.obj.position.z = n.z;
      return;
    }
    if (n.script) n.script(n, dt);
    let target = n.vt;
    if (!n.ignore) {
      const [gap, ov] = this.obstacleAhead(n);
      if (gap < Infinity) {
        const safe = Math.max(0, gap - 2.5);
        const vAllowed = Math.sqrt(2 * 5 * safe) + Math.min(ov, safe * 0.4);
        target = Math.min(target, vAllowed);
      }
    }
    const acc = target > n.v ? 2.5 : -Math.min(9, (n.v - target) * 3 + 2);
    n.v = Math.max(0, n.v + acc * dt);
    if (target >= n.v - 0.01 && acc > 0) n.v = Math.min(n.v, target);
    n.braking = acc < -1;
    n.x += n.dx * n.v * dt; n.z += n.dz * n.v * dt;
    n.obj.position.x = n.x + (n.offX || 0); n.obj.position.z = n.z;
    n.wheels.forEach(w => { w.rotation.x -= n.v * dt / 0.35; });
    if (n.brakeMat) n.brakeMat.emissiveIntensity = n.braking || n.v < 0.3 ? 2.2 : 0.15;
    if (n.siren) { const on = Math.floor(this.t * 6) % 2; n.siren[0].emissiveIntensity = on ? 1.3 : 0.05; n.siren[1].emissiveIntensity = on ? 0.05 : 1.6; }
  }

  /* ---------- xususiyatlar (svetofor, piyoda, poyezd...) ---------- */
  async buildFeatures() {
    for (const f of this.L.features || []) {
      const F = FEATURES[f.type];
      if (!F) continue;
      const inst = Object.assign({}, F, f, { g: this, state: {} });
      this.features.push(inst);
      if (inst.build) await inst.build();
    }
  }

  /* Qoidabuzarlik: fatal boʻlsa oqibat sahnasi boshlanadi */
  violation(key, info = {}) {
    if (this.state !== "drive" && this.state !== "decision") return;
    const v = VIOL[key];
    if (!v) return;
    if (this.demo) return;
    if (!v.fatal) { this.addFine(key, info.note); return; }
    if (this.pendingViolation) return;
    this.pendingViolation = { key, ...info };
    this.auto = { mode: "doom", v: Math.max(this.player.v, 8) };
    this.msg("⚠ " + v.title, "bad", 6);
    if (info.scripted === "headon") this.scriptHeadOn();
    if (info.onDoom) info.onDoom();
  }

  async scriptHeadOn() {
    const p = this.player;
    const t = 1.6; const vv = 15;
    const s = -p.z + (p.v + vv) * t; // oʻyinchi oldida
    sfx.horn(1.2);
    const n = await this.spawnCar("S", W * (-p.lane - 0.5) - W * 0 + 0, -s, vv, { big: true, ignore: true });
    if (n) { n.x = p.x; n.obj.position.x = p.x; n.x = this.laneX(p.lane); n.obj.position.x = n.x; n.headon = true; }
  }

  crash(other, kind = "car") {
    if (this.state === "crash" || this.state === "done") return;
    const p = this.player;
    this.state = "crash"; this.crashT = this.t; this.timeScale = 0.35; this.shake = 1;
    sfx.crash(); engineSound(false);
    this.crashPoint = new THREE.Vector3((p.x + other.x) / 2, 0.8, (p.z + other.z) / 2);
    // impulslar
    const pv = new THREE.Vector2(0, -p.v);
    const ov = other.dx !== undefined ? new THREE.Vector2(other.dx * other.v, other.dz * other.v) : new THREE.Vector2(0, 0);
    const mo = other.big || (other.len || 0) > 6 ? 2.5 : 1;
    const vfx = (pv.x + ov.x * mo) / (1 + mo), vfz = (pv.y + ov.y * mo) / (1 + mo);
    p.crashed = true; p.cvx = vfx * 1.2 + (Math.random() - 0.5) * 2; p.cvz = vfz * 1.2; p.spin = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.abs(ov.x) * 0.25 + Math.abs(ov.y - pv.y) * 0.1);
    if (other.dx !== undefined && !other.person && !other.train) {
      other.crashed = true; other.cvx = vfx * 0.8; other.cvz = vfz * 0.8; other.spin = -p.spin * 0.6;
    }
    if (other.train) { this.crashR = 20; this.crashPoint.set(p.x, 1, p.z + 6); p.cvx = other.dx * other.v * 0.9; p.cvz = 0; p.spin = 6; p.lift = 3.5; p.roll = 3; }
    if (kind === "person") {
      const ped = other;
      ped.dead = true; ped.ud.play("die", 0.05, true);
      ped.vz = -Math.max(p.v, 6) * 0.5; ped.vx = (ped.x - p.x) * 1.2; ped.vy = 2.4;
      this.crashPoint = new THREE.Vector3(ped.x, 0.6, ped.z - 3);
      p.cvx = 0; p.cvz = -p.v * 0.4; p.spin = 0.4;
      this.flash = 0.8;
    }
    const pv0 = this.pendingViolation;
    const key = pv0 ? pv0.key : (kind === "person" ? (other.isKid ? "child" : "pedestrian") : (other.lead ? "distance" : other.parked ? "crash" : "crash"));
    this.endKey = key;
    setTimeout(() => this.finish(false), 3200);
  }

  finish(ok) {
    if (this.state === "done") return;
    const prev = this.state;
    this.state = "done"; engineSound(false);
    if (ok) {
      if (this.L.belt && this.unbelted && !this.fines.some(f => f.key === "seatbelt")) this.fines.push({ key: "seatbelt", fine: "seatbelt" });
      sfx.win();
    }
    const res = {
      ok, key: ok ? null : (this.endKey || "crash"), fines: this.fines, warns: this.warns,
      score: ok ? Math.max(10, Math.min(100, this.score)) : 0, unbelted: !!this.unbelted && !!this.L.belt, prev
    };
    this.hooks.onEnd && this.hooks.onEnd(res);
  }

  /* qaror (vaziyatli savol) */
  answer(i, miss = 0) {
    const f = this.decisionF; if (!f) return;
    const o = f.options[i]; this.score -= miss * 5;
    this.decisionF = null; this.state = "drive"; this.timeScale = 1;
    f.state.answered = true;
    if (o.ok) { sfx.ding(); this.score += 0; this.msg("Toʻgʻri! " + (o.why || ""), "good", 4); }
    else { this.msg("Notoʻgʻri: " + (o.why || ""), "bad", 5); this.score -= 15; }
    if (o.auto) { this.auto = { mode: o.auto, until: f.until ?? (f.d + 40), f }; }
    if (!o.ok && o.fatalKey) this.wrongKey = o.fatalKey;
  }

  /* ---------- asosiy sikl ---------- */
  loop = () => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    let dt = Math.min(0.05, (now - (this.last || now)) / 1000); this.last = now;
    if (this.state === "decision") dt *= 0.0;
    dt *= this.timeScale;
    if (this.state === "drive" || this.state === "crash" || this.state === "decision") this.update(dt);
    else if (this.state === "ready") { this.peds.forEach(p => p.ud.mixer.update(dt)); }
    if (this.state === "decision") engineUpdate(0, 0);
    this.updateCamera(Math.min(0.05, (now - (this.lastC || now)) / 1000)); this.lastC = now;
    this.render(Math.min(0.05, (now - (this.lastR || now)) / 1000)); this.lastR = now;
    this.adapt(now);
  };

  render(dt) {
    const sm = this.renderer.shadowMap, n = this.shEvery || 1; this._sf = (this._sf || 0) + 1;
    sm.autoUpdate = n < 2; if (n > 1 && (this._sf < 3 || this._sf % n === 0)) sm.needsUpdate = true;
    if (this.post) this.post.render(dt); else { this.renderer.setRenderTarget(null); this.renderer.render(this.scene, this.camera); }
  }

  update(dt) {
    this.t += dt;
    const p = this.player, dark = this.L.weather === "night" || this.L.weather === "dusk";
    if (this.state === "crash") {
      if (this.t - this.crashT > 0.6) this.timeScale = Math.min(1, this.timeScale + dt * 0.8);
    }
    // ---- oʻyinchi boshqaruvi ----
    if (!p.crashed) {
      let thr = this.keys.gas, brk = this.keys.brake;
      if (this.state === "crash") { thr = 0; brk = 1; }
      else if (this.auto) [thr, brk] = this.autopilot(dt);
      const wet = this.features.some(f => f.type === "wet" && -p.z > f.d && -p.z < f.d + f.len);
      const bmax = GRIP[this.L.weather]?.[0] ?? (wet ? 3.6 : 7.5);
      const amax = p.v < 14 ? 3.2 : 2.0;
      // pedal birdan emas, bosib borilgan sari kuchayadi: qisqa bosish yengil sekinlatadi, ushlab turish toʻliq tormozlaydi
      if (this.auto || this.state === "crash") { p.bp = brk; p.gp = thr; }
      else { p.bp = brk ? Math.min(1, Math.max(p.bp || 0, 0.22) + dt * (p.bp > 0.6 ? 0.9 : 1.6)) : Math.max(0, (p.bp || 0) - dt * 6); p.gp = thr ? Math.min(1, (p.gp || 0) + dt * 2.6) : Math.max(0, (p.gp || 0) - dt * 5); }
      const stop = brk && p.v < 1.6 && !this.auto ? 0.45 + 0.34 * p.v : 1; // toʻxtash oldidan tormoz yumshaydi
      let a = p.gp * amax - p.bp * bmax * stop - (thr ? 0.1 + 0.0005 * p.v * p.v : 0.45 + 0.0012 * p.v * p.v);
      const slip = p.bp > 0.8 && p.v > 5 ? Math.min(1, (p.bp - 0.8) * 5) * Math.min(1, (p.v - 5) / 5) : 0;
      // orqaga yurish: toʻxtab turganda tormoz qayta bosilsa
      if (!brk) p._br = 0; else if (!p._br) { p._br = 1; p._rev = p.v < 0.15 && this.state === "drive" && !this.auto; }
      if (p._rev && brk && !thr) { a = 0; p.back = Math.min(2.4, p.back + 1.8 * dt); } else p.back = Math.max(0, p.back - 6 * dt);
      if (p.back > 0) a = Math.min(a, 0);
      p.v = clamp(p.v + a * dt, 0, (this.L.maxSpeed || 110) / KMH); // kuzov osmada: tormozda burun choʻkadi, toʻxtaganda bir tebranib joyiga qaytadi
      { const q = clamp((p.v > 0.05 ? a : 0) * 0.0042, -0.032, 0.014), h = Math.min(dt, 0.033); p.pw = (p.pw || 0) + ((q - (p.pit || 0)) * 95 - (p.pw || 0) * 9) * h; p.pit = (p.pit || 0) + p.pw * h; }
      p.braking = brk > 0.1;
      if (thr || p.v > 0.3) { if (!this.belt && this.L.belt && !this._beltWarned && p.v > 1) { this._beltWarned = true; this.msg(MOBILE ? "🔔 Kamar taqilmagan!" : "🔔 Kamar taqilmagan! (B)", "warn", 4); sfx.bell(); } }
      if (!this.belt && this.L.belt && p.v > 1) this.unbelted = true;
      this.sideways(dt);
      engineUpdate(p.v || p.back, p.gp, p.bp, Math.max(slip, Math.abs(p.w * p.v) > 5 && p.v > 7 ? 0.35 : 0));
    } else {
      p.x += p.cvx * dt; p.z += p.cvz * dt; p.obj.rotation.y += p.spin * dt;
      p.cvx *= Math.pow(0.3, dt); p.cvz *= Math.pow(0.3, dt); p.spin *= Math.pow(0.35, dt);
      if (p.lift) { p.liftv = (p.liftv ?? p.lift) - 9.8 * dt; p.lifty = Math.max(0, (p.lifty || 0) + p.liftv * dt); p.obj.position.y = p.lifty; if (p.lifty > 0) p.obj.rotation.z += p.roll * dt; }
    }
    p.obj.position.x = p.x; p.obj.position.z = p.z;
    if (!p.crashed) { p.obj.rotation.y = p.yaw; p.obj.rotation.z = clamp(-p.w * p.v * 0.008, -0.045, 0.045); p.obj.rotation.x = p.pit || 0; p.front.forEach(w => { w.rotation.y = p.rul || 0; }); }
    p.wheels.forEach(w => { w.rotation.x -= (p.v - (p.crashed ? 0 : p.back)) * dt / 0.33; });
    p.brakeMat.emissiveIntensity = p.braking ? 5 : dark ? 1.1 : 0.22;
    if (this.salon) { const on = this.view === 2 && this.state !== "crash" && !p.crashed && !this.demo && this.state !== "decision"; this.salon.group.visible = on; p.obj.userData.pivot.visible = !on; p.obj.userData.beams?.forEach(b => { b.visible = !on; }); if (on !== this._in) { this._in = on; this.resize(); } if (on) this.salon.tick(p.v * KMH, this.limit, this.signal && Math.floor(this.t * 3) % 2 === 0 ? this.signal : 0, clamp((p.rul || 0) * 4, -1.6, 1.6)); }
    const blink = Math.floor(this.t * 3) % 2 === 0;
    p.sig.forEach(s => { s.m.emissiveIntensity = this.signal && Math.sign(s.sx) === this.signal && blink ? 3 : 0; s.b.visible = s.m.emissiveIntensity > 0; });
    if (this.signal && blink !== this._blk) { this._blk = blink; if (blink) sfx.tick(); }

    // ---- xususiyatlar ----
    for (const f of this.features) if (f.update) f.update(dt);
    // ---- NPC ----
    for (const n of [...this.npcs]) {
      this.updateNpc(n, dt);
      const far = Math.abs(n.z - p.z) > 260 || Math.abs(n.x) > 260;
      if (far && !n.keep) this.removeNpc(n);
    }
    for (const ped of this.peds) this.updatePed(ped, dt);
    // ---- toʻqnashuvlar ----
    if (!p.crashed && this.state !== "crash") {
      for (const n of this.npcs) {
        if (n.crashed && !n.train) continue;
        if (this.hitTest(p, n)) { this.crash(n, n.train ? "train" : "car"); break; }
      }
      for (const ped of this.peds) {
        if (ped.dead || ped.safe) continue;
        const ex = ped.x - p.x, ez = ped.z - p.z, sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
        const hx = Math.abs(ex * cy - ez * sy) < p.wid / 2 + 0.25, hz = Math.abs(ex * sy + ez * cy) < p.len / 2 + 0.25;
        if (hx && hz && p.v > 0.8) { this.crash(ped, "person"); break; }
      }
    }
    // NPC-NPC (oqibat sahnasida)
    // ---- marra ----
    if (this.state === "drive" && -p.z >= this.length) {
      if (this.demo) { this.resetDemo(); }
      else if (!this.pendingViolation) this.finish(true);
    }
    moodTick(this, dt, p.x, p.z);
    moveSun(this, p.x, p.z);
    this.shake = Math.max(0, this.shake - dt * 1.2);
    this.flash = Math.max(0, this.flash - dt * 1.5);
    if (this.msgs.length && this.msgs[0].until < this.t) this.msgs = this.msgs.filter(m => m.until >= this.t);
    this.hud();
  }

  /* Ikki mashina toʻqnashuvi: burilib turgan mashinalar uchun ham aniq (ajratuvchi oʻqlar usuli) */
  hitTest(a, b) {
    const dir = o => o.player ? [-Math.sin(o.yaw), -Math.cos(o.yaw)] : [o.dx, o.dz], A = dir(a), B = dir(b), dx = b.x - a.x, dz = b.z - a.z;
    for (const [ux, uz] of [A, [-A[1], A[0]], B, [-B[1], B[0]]]) {
      const ext = (o, D) => Math.abs(D[0] * ux + D[1] * uz) * o.len / 2 + Math.abs(-D[1] * ux + D[0] * uz) * o.wid / 2;
      if (Math.abs(dx * ux + dz * uz) >= ext(a, A) + ext(b, B) - 0.1) return false;
    }
    return true;
  }

  updatePed(ped, dt) {
    if (Math.abs(ped.z - this.player.z) < 90) ped.ud.mixer.update(dt);
    if (ped.dead) {
      if (ped.vy !== undefined) {
        ped.vy -= 9.8 * dt; ped.obj.position.y = Math.max(0.0, ped.obj.position.y + ped.vy * dt);
        if (ped.obj.position.y <= 0.0) { ped.vy = 0; ped.vx *= 0.8; ped.vz *= 0.8; }
      }
      ped.x += ped.vx * dt; ped.z += ped.vz * dt; ped.vx *= Math.pow(0.4, dt); ped.vz *= Math.pow(0.4, dt);
      ped.obj.position.x = ped.x; ped.obj.position.z = ped.z;
      return;
    }
    if (ped.script) ped.script(ped, dt);
    ped.x += ped.vx * dt; ped.z += ped.vz * dt;
    ped.obj.position.x = ped.x; ped.obj.position.z = ped.z;
    if (Math.abs(ped.vx) + Math.abs(ped.vz) > 0.05) ped.obj.rotation.y = Math.atan2(-ped.vx, -ped.vz);
  }

  /* Avtopilot: demo (qoidaga rioya qiladi) yoki qaror natijasi */
  autopilot() {
    const p = this.player, A = this.auto;
    const d = -p.z;
    if (A.until && d > A.until && A.mode !== "doom") { this.auto = this.demo ? { mode: "smart" } : null; return [0, 0]; }
    let vt = (this.limit - (this.limit <= 30 ? 3 : 8)) / KMH; const ln = A.mode === "smart" && this.features.find(f => f.lane?.(d)); if (A.mode === "smart" && !this.demo) this.p_lane(ln ? -1 : 0);
    if (A.mode === "doom") vt = A.v;
    else if (A.mode === "go") vt = Math.max(13, p.v);
    else if (A.mode === "slow") vt = 5;
    if (A.mode === "smart" || A.mode === "stop" || A.mode === "slow") {
      const fake = { x: p.x, z: p.z, dx: 0, dz: -1, len: p.len, wid: p.wid, v: p.v, player: true };
      let [gap] = this.obstacleAheadP(fake);
      if (gap < Infinity) { const safe = Math.max(0, gap - 2.2); const wet = this.features.some(f => f.type === "wet" && d > f.d - 40 && d < f.d + f.len); vt = Math.min(vt, Math.sqrt(2 * (GRIP[this.L.weather]?.[1] ?? (wet ? 2.2 : 4.5)) * safe)); }
    }
    if (A.mode !== "doom" && A.mode !== "go") for (const f of this.features) if (f.slow && f.d > d - 1) vt = Math.min(vt, Math.sqrt((f.slow / KMH) ** 2 + 2.4 * Math.max(0, f.d - d - 2)));
    const e = vt - p.v;
    return e > 0.2 ? [clamp(e * 0.6, 0, 1), 0] : e < -0.2 ? [0, clamp(-e * 0.5, 0, 1)] : [0, 0];
  }
  p_lane(l) { const p = this.player; if (p.lane === l) return; this.signal = l < 0 ? -1 : 1; p.signalUsed = this.t; p.lastSignal = this.signal; p.lane = l; this._sig = this.t + 1.6; }
  obstacleAheadP(fake) {
    let best = Infinity;
    const s = -fake.z;
    for (const o of this.npcs) {
      if (o.dx !== 0 || o.dz !== -1 || o.crashed) continue;
      if (Math.abs(o.x - fake.x) > 1.8) continue;
      const gap = (-o.z) - s - (o.len + fake.len) / 2;
      if (gap > -1 && gap < best) best = gap;
    }
    for (const f of this.features) {
      if (!f.stopLine) continue;
      const sl = f.stopLine(fake, true);
      if (sl == null) continue;
      const gap = sl - (s + fake.len / 2);
      if (gap > -0.5 && gap < best) best = gap;
    }
    return [best];
  }

  resetDemo() {
    this.player.z = 0; this.npcs.forEach(n => this.scene.remove(n.obj)); this.npcs = [];
    this.features.forEach(f => { f.state = { spawnT: 0, phase: "idle", braked: [], t: 0, i: 0, t0: 0 }; f.reset && f.reset(); });
  }

  updateCamera(dt, snap = false) {
    const p = this.player; if (!p || this.debugCam) return;
    const cam = this.camera;
    let pos, look, chase = 0;
    if (this.state === "crash" || (this.state === "done" && this.crashPoint)) {
      const a = (this.t - this.crashT) * 0.5 + 0.6;
      const c = this.crashPoint;
      const R = this.crashR || 10;
      pos = new THREE.Vector3(c.x + Math.sin(a) * R, R > 12 ? 8 : 4.5, c.z + Math.cos(a) * R);
      pos.x = clamp(pos.x, -this.roadHalf - 3.2, this.roadHalf + 3.2);
      look = c.clone();
    } else if (this.state === "decision" && this.decisionF) {
      const f = this.decisionF;
      pos = new THREE.Vector3(p.x * 0.4 - 1, 9, p.z + 13);
      look = new THREE.Vector3(0, 0, Math.max(-(f.focus ?? f.d), p.z - 60));
    } else if (this.demo) {
      const a = this.t * 0.05;
      pos = new THREE.Vector3(p.x - 3.5 + Math.sin(a) * 1.5, 5.2, p.z + 11);
      look = new THREE.Vector3(p.x + 1.5, 1, p.z - 18);
    } else {
      // kamera mashina ortidan ergashadi va burilganda silliq aylanadi
      this._cam = (this._cam || 0) + (p.yaw - (this._cam || 0)) * (snap ? 1 : 1 - Math.exp(-dt * 4.2));
      const v = this.view || 0, a = this._cam, S = Math.sin(a), C = Math.cos(a), at = (f, q, y) => new THREE.Vector3(p.x - S * f + C * q, y, p.z - C * f - S * q);
      this._near = snap ? 1 : Math.min(1, (this._near || 0) + dt / 0.9); chase = v === 2 ? 1 : this._near ** 2;
      if (v === 1) { pos = at(-14, 0, 26); look = at(14, 0, 0); }
      else if (v === 2) { const s1 = Math.sin(p.yaw), c1 = Math.cos(p.yaw), q = -0.36; pos = new THREE.Vector3(p.x + c1 * q, 1.19, p.z - s1 * q); look = new THREE.Vector3(pos.x - s1 * 20, 0.62, pos.z - c1 * 20); }
      else { const b = 7 + Math.min(1.5, p.v * 0.07); pos = at(-b, 0, 2.7); look = at(13, 0, 1.25); }
    }
    if (!chase) this._near = 0;
    let k = snap ? 1 : 1 - Math.pow(0.0015, dt); k += (1 - k) * chase;
    cam.position.lerp(pos, k);
    if (this.shake > 0) cam.position.add(new THREE.Vector3((Math.random() - 0.5) * this.shake * 0.6, (Math.random() - 0.5) * this.shake * 0.6, 0));
    this._look = this._look ? this._look.lerp(look, k) : look;
    cam.lookAt(this._look);
  }

  /* Oldindagi eng yaqin belgi: ekranda kattalashtirib koʻrsatiladi */
  nearSign() {
    let b = null, m = 90; for (const q of this.signs || []) { const d = this.player.z - q.z; if (d > 2 && d < m) { m = d; b = q; } }
    return b && { id: b.id, type: b.type, o: b.o, dist: Math.round(m) };
  }

  hud(force) {
    if (!this.hooks.onHud) return;
    if (!force && this.t - (this._hudT || 0) < 0.08) return;
    this._hudT = this.t;
    const p = this.player; const d = -p.z;
    const next = this.features.filter(f => f.hint && f.d > d - 2).sort((a, b) => a.d - b.d)[0];
    let lead = null;
    const ld = this.npcs.find(n => n.lead && !n.crashed);
    if (ld) { const gap = (-ld.z) - d - (ld.len + p.len) / 2; lead = { gap, sec: p.v > 1 ? gap / p.v : 9 }; }
    this.hooks.onHud({
      speed: Math.round((p.v || p.back) * KMH), limit: this.limit, d: Math.round(d), len: this.length, belt: this.belt, needBelt: !!this.L.belt,
      signal: this.signal, msgs: this.msgs.map(m => ({ t: m.t, kind: m.kind })), fines: this.fines.length, score: this.score, state: this.state,
      next: next ? { t: next.hint, dist: Math.round(next.d - d) } : null, lead, flash: this.flash, sign: this.nearSign(), lane: p.lane, auto: !!this.auto && !this.demo
    });
  }
}

/* ===================== Xususiyatlar ===================== */
function trafficLightHead(states = 3) {
  const g = new THREE.Group(), H = 0.38 * states + 0.12, y0 = 0.38 - 0.19 * (states - 1);
  const rr = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return s; };
  const plate = new THREE.Mesh(new THREE.ShapeGeometry(rr(0.66, H + 0.24, 0.09), 6), mat("tlrim", () => new THREE.MeshStandardMaterial({ color: 0xf2f3f2, roughness: 0.45, side: THREE.DoubleSide }))), plate2 = new THREE.Mesh(new THREE.ShapeGeometry(rr(0.6, H + 0.18, 0.07), 6), darkM());
  plate.position.set(0, y0, 0.02); plate2.position.set(0, y0, 0.028); g.add(plate, plate2);
  const housing = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(0.42, H, 0.06), { depth: 0.24, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 5 }), darkM()); housing.position.set(0, y0, -0.1); housing.castShadow = true; g.add(housing);
  const lamps = [], cols = [0xff2015, 0xffb000, 0x10e070], off = [0x3a0705, 0x3a2803, 0x04301a], hood = mat("tlhood", () => new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.7, side: THREE.DoubleSide }));
  for (let i = 0; i < states; i++) {
    const y = 0.38 - i * 0.38, m = new THREE.MeshStandardMaterial({ name: "tlamp", color: off[i], emissive: cols[i], emissiveIntensity: 0.05, roughness: 0.2 });
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 8, 0, Math.PI * 2, 0, 0.456), m); l.rotation.x = Math.PI / 2; l.position.set(0, y, 0.165 - 0.305); g.add(l);
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.162, 0.17, 24, 1, true, Math.PI * 0.32, Math.PI * 1.36), hood); v.rotation.set(-Math.PI / 2, 0, 0); v.position.set(0, y, 0.235); v.castShadow = true; g.add(v);
    lamps.push(m);
  }
  return { g, lamps };
}
function poleWith(h = 3) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, h, 10), poleM()); p.position.y = h / 2; p.castShadow = true; return p; }

function signPost(type, o = {}, h = 3, size = MOBILE ? 1.5 : 1.3) {
  const g = new THREE.Group(); g.userData.sign = { type, o };
  g.add(poleWith(h));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: signTexture(type, o), transparent: true, alphaTest: 0.3, roughness: 0.5, side: THREE.FrontSide }));
  m.position.set(0, h - size / 2 + 0.15, 0.1); g.add(m);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.95, size * 0.95), mat("signback", () => new THREE.MeshStandardMaterial({ color: 0x9aa0a6, side: THREE.BackSide })));
  back.position.copy(m.position); back.position.z = 0.09; g.add(back);
  return g;
}

const cone = (x, z) => { const g = new THREE.Group(), m = mat("cone", () => new THREE.MeshStandardMaterial({ color: 0xff6a13, roughness: 0.6 })); const c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.62, 16), m), r = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.135, 0.12, 16), white()), b = box(0.44, 0.05, 0.44, m); c.position.y = 0.34; r.position.y = 0.36; b.position.y = 0.03; c.castShadow = true; g.add(c, r, b); g.position.set(x, 0, z); return g; };
const triangle = (x, z) => { const g = new THREE.Group(), m = mat("tri", () => new THREE.MeshStandardMaterial({ color: 0xe5252a, emissive: 0xa00808, emissiveIntensity: 0.7 })); for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3, b = box(0.95, 0.1, 0.05, m); b.position.set(Math.sin(a) * 0.27, 0.36 - Math.cos(a) * 0.27, 0); b.rotation.z = a; g.add(b); } g.position.set(x, 0.05, z); return g; };

function stopLineMesh(g, d, side = 1) {
  const m = flat(g.nL * W - 0.2, 0.4, white(), 0.017);
  m.position.set(side * (g.nL * W / 2), 0.017, -d); g.scene.add(m);
}
function zebra(g, d, half = g.roadHalf) {
  for (let x = -half + 0.6; x < half - 0.4; x += 1.1) { const m = flat(0.6, 4, white(), 0.016); m.position.set(x + 0.3, 0.016, -d); g.scene.add(m); }
}

const crossSpawn = (g, f, dirName) => {
  const off = W / 2;
  const s = -60 - Math.random() * 20;
  // E yoʻnalish: x = s (manfiy), z = -f.d + off ; W yoʻnalish: x = -s, z = -f.d - off
  return g.spawnCar(dirName, off, s, 11, { oz: dirName === "E" ? -f.d : 0, ox: dirName === "W" ? 0 : 0 }).then(n => {
    if (!n) return;
    if (dirName === "E") { n.z = -f.d + off; } else { n.z = -f.d - off; n.x = -s; }
    n.obj.position.set(n.x, 0, n.z); n.crossOf = f;
    return n;
  });
};

/* Svetofor (chorraha) */
const FEATURES = {
  light: {
    hint: "Svetofor",
    async build() {
      const g = this.g, d = this.d;
      const ph = this.phases || { g: 7, y: 3, r: 8 };
      this.cycle = ph.g + ph.y + ph.r + ph.y;
      this.heads = [];
      const mk = (x, z, rot) => {
        const grp = new THREE.Group();
        grp.add(poleWith(3.2));
        const h = trafficLightHead(); h.g.position.set(0, 3.6, 0); h.g.scale.setScalar(1.25); grp.add(h.g);
        grp.position.set(x, 0.16, z); grp.rotation.y = rot; g.scene.add(grp);
        return h.lamps;
      };
      const hw = g.crossHalf;
      // oʻyinchi yoʻnalishi uchun (oʻng va chap tomonda)
      this.heads.push({ axis: "NS", lamps: mk(g.roadHalf + 0.6, -d + hw + 0.8, 0) });
      this.heads.push({ axis: "NS", lamps: mk(-g.roadHalf - 0.6, -d + hw + 0.8, 0) });
      this.heads.push({ axis: "NS", lamps: mk(-g.roadHalf - 0.6, -d - hw - 0.8, Math.PI) });
      this.heads.push({ axis: "EW", lamps: mk(-g.roadHalf - 0.6, -d + hw + 0.8, -Math.PI / 2) });
      this.heads.push({ axis: "EW", lamps: mk(g.roadHalf + 0.6, -d - hw - 0.8, Math.PI / 2) });
      // yoʻl ustidagi konsol svetofor: haydovchiga uzoqdan koʻrinadi
      const mast = new THREE.Group(), reach = 0.9 + W * 0.75, top = trafficLightHead(), arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, reach, 10), poleM());
      mast.add(poleWith(6.2)); arm.rotation.z = Math.PI / 2; arm.position.set(-reach / 2, 6.05, 0); arm.castShadow = true; mast.add(arm);
      top.g.position.set(-reach, 5.6, 0.12); top.g.scale.setScalar(1.35); mast.add(top.g); mast.position.set(g.roadHalf + 0.9, 0.16, -d - hw - 0.9); g.scene.add(mast);
      this.heads.push({ axis: "NS", lamps: top.lamps });
      stopLineMesh(g, d - hw - 0.6);
      if (this.zebra !== false) { zebra(g, d - hw - 3); }
      this.offset = this.offset ?? 0;
      this.state = { spawnT: 0 };
    },
    phase(t) {
      const ph = this.phases || { g: 7, y: 3, r: 8 };
      // NS: yashil -> sariq -> qizil (EW yashil) -> sariq (EW) ...
      let tt = (t + this.offset) % this.cycle; if (tt < 0) tt += this.cycle;
      if (this.startAt != null && !this.started) return { ns: this.startAt, ew: this.startAt === "g" ? "r" : "g" };
      if (tt < ph.g) return { ns: "g", ew: "r", left: ph.g - tt };
      if (tt < ph.g + ph.y) return { ns: "y", ew: "r", left: ph.g + ph.y - tt };
      if (tt < ph.g + ph.y + ph.r) return { ns: "r", ew: "g", left: ph.g + ph.y + ph.r - tt };
      return { ns: "r", ew: "y", left: this.cycle - tt };
    },
    update(dt) {
      const g = this.g, p = g.player, d = this.d, hw = g.crossHalf;
      const pd = -p.z;
      // svetofor oʻyinchi yaqinlashganda ishga tushadi (triggerda)
      if (this.trigger != null && !this.started && pd > d - this.trigger) { this.started = true; this.t0 = g.t; this.offset = -g.t + (this.startOffset || 0); }
      if (this.trigger == null) this.started = true;
      const ph = this.phase(g.t);
      this.cur = ph;
      const flashG = ph.ns === "g" && ph.left < 3 && Math.floor(g.t * 2.5) % 2 === 0;
      for (const h of this.heads) {
        const st = h.axis === "NS" ? ph.ns : ph.ew;
        h.lamps[0].emissiveIntensity = st === "r" ? 3 : 0.05;
        h.lamps[1].emissiveIntensity = st === "y" ? 3 : 0.05;
        h.lamps[2].emissiveIntensity = st === "g" && !(h.axis === "NS" && flashG) ? 3 : 0.05;
      }
      // koʻndalang oqim
      if (this.cross !== false) {
        this.state.spawnT -= dt;
        if (ph.ew === "g" && this.state.spawnT <= 0 && Math.abs(pd - d) < 160) {
          this.state.spawnT = 2.2 + Math.random() * 1.8;
          crossSpawn(g, this, Math.random() < 0.5 ? "E" : "W");
        }
      }
      // qoidabuzarlik
      const line = d - hw - 0.6;
      const front = pd + p.len / 2;
      if (!this.state.passed && front > line + 0.3 && !p.crashed) {
        this.state.passed = true;
        if (ph.ns === "r") {
          g.violation("redLight", { onDoom: () => this.doom() });
        } else if (ph.ns === "y" && !g.demo) {
          const stopDist = p.v * p.v / (2 * 7.5);
          if (stopDist < (this.state.yDist ?? 99) - 2) g.warn("yellowLight");
        }
      }
      if (ph.ns === "y" && this.state.yDist == null) this.state.yDist = line - front;
      if (ph.ns !== "y") this.state.yDist = null;
    },
    doom() {
      const g = this.g, p = g.player;
      const tHit = Math.max(0.6, (this.d - (-p.z)) / Math.max(p.v, 8));
      const vv = 13;
      crossSpawn(g, this, "E").then((n) => {
        if (!n) return;
        n.ignore = true; n.v = vv; n.vt = vv;
        n.x = p.x - vv * tHit; n.z = -this.d + 0.3; n.obj.position.set(n.x, 0, n.z);
        sfx.horn(0.8);
      });
    },
    stopLine(n, isPlayer) {
      const ph = this.cur || this.phase(this.g.t); const hw = this.g.crossHalf;
      if (n.dx === 0 && n.dz === -1) { // N
        if (ph.ns === "g") return null;
        const line = this.d - hw - 0.6;
        const s = -n.z;
        if (ph.ns === "y" && line - (s + n.len / 2) < (n.v * n.v) / 13) return null; // endi toʻxtab ulgurmaydi
        if (s + n.len / 2 > line + 0.5) return null;
        return line;
      }
      if (n.dz === 1) { if (ph.ns === "g") return null; const line = -this.d + hw + 0.6; if (n.z + n.len / 2 > line + 0.5) return null; return line; }
      if (n.dx === 1 && n.crossOf === this) { if (ph.ew === "g") return null; const line = -this.g.roadHalf - 1.5; if (n.x + n.len / 2 > line + 0.5) return null; return line; }
      if (n.dx === -1 && n.crossOf === this) { if (ph.ew === "g") return null; const line = -(this.g.roadHalf + 1.5); if (-n.x + n.len / 2 > line + 0.5) return null; return line; }
      return null;
    }
  },

  /* Tartibga solinmagan piyodalar oʻtish joyi */
  crosswalk: {
    hint: "Piyodalar oʻtish joyi",
    async build() {
      const g = this.g, d = this.d;
      zebra(g, d);
      if (this.signs !== false) {
        const s1 = signPost("crosswalk"); s1.position.set(g.roadHalf + 0.7, 0.16, -d + 2.5); g.scene.add(s1);
        const s2 = signPost("crosswalk"); s2.position.set(-g.roadHalf - 0.7, 0.16, -d - 2.5); s2.rotation.y = Math.PI; g.scene.add(s2);
      }
      const side = this.from === "left" ? -1 : 1;
      this.ped = await g.spawnPerson(side * (g.roadHalf + 1.2), -d, { name: this.who, h: this.child ? 1.2 : 1.75 });
      this.side = side;
      this.state = {};
    },
    reset() { const g = this.g; if (this.ped) { this.ped.x = this.side * (g.roadHalf + 1.2); this.ped.z = -this.d; this.ped.vx = 0; this.ped.dead = false; this.ped.ud.play("idle"); this.ped.obj.position.y = 0.16; } },
    update() {
      const g = this.g, p = g.player, ped = this.ped, d = this.d;
      if (!ped || ped.dead) return;
      const pd = -p.z;
      const trig = this.trigger ?? 55;
      if (!this.state.walking && !this.state.done && pd > d - trig) {
        this.state.walking = true; ped.vx = -this.side * (this.speed || 1.35); ped.ud.play("walk");
      }
      if (this.state.walking && Math.abs(ped.x) > g.roadHalf + 1.4 && Math.sign(ped.x) === -this.side) {
        this.state.walking = false; this.state.done = true; ped.vx = 0; ped.ud.play("idle"); ped.safe = true;
      }
      ped.obj.position.y = Math.abs(ped.x) < g.roadHalf ? 0.0 : 0.16;
      // qoidabuzarlik: piyoda yoʻlda boʻlganda oʻtish joyiga kirish
      const front = pd + p.len / 2;
      const onRoad = this.state.walking && Math.abs(ped.x) < g.roadHalf + 0.5;
      if (!this.state.checked && front > d - 2.2 && !p.crashed) {
        this.state.checked = true;
        if (onRoad) {
          g.violation("pedestrian", {
            onDoom: () => {
              // piyoda oʻyinchi boʻlagiga yetib boradigan qilib tezlashadi
              const tt = Math.max(0.25, (d - front + 1) / Math.max(p.v, 6));
              ped.vx = clamp((p.x - ped.x) / tt, -4, 4);
              if (Math.abs(ped.vx) < 0.4) ped.vx = 0;
            }
          });
        }
      }
    },
    stopLine(n, isPlayer) {
      if (!this.ped || this.state.done || this.ped.dead) return null;
      const walking = this.state.walking || (isPlayer && Math.abs(-n.z - this.d) < 40);
      if (!walking) return null;
      if (n.dz === -1) { const line = this.d - 2.6; if (-n.z + n.len / 2 > line + 0.5) return null; return line; }
      if (n.dz === 1) { const line = -this.d + 2.6; if (n.z + n.len / 2 > line + 0.5) return null; return line; }
      return null;
    }
  },

  /* Toʻxtab turgan avtomobil ortidan bola yugurib chiqadi */
  child: {
    hint: "Bolalar hududi",
    async build() {
      const g = this.g, d = this.d;
      for (let i = 0; i < (this.parked || 3); i++) {
        const n = await g.spawnCar("N", 0, d - 7 + i * 6.5, 0, { vt: 0, ignore: true, keep: true });
        if (n) { n.x = g.nL * W + 1.25; n.z = -(d - 3 + i * 6.2); n.obj.position.set(n.x, 0, n.z); n.parked = true; }
      }
      this.kid = await g.spawnPerson(g.nL * W + 1.6, -d - 0.3, { name: "bola", h: 1.2, y: 0 });
      this.kid.isKid = true;
      // toʻp
      this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshStandardMaterial({ color: 0xff3b30, roughness: 0.5 }));
      this.ball.position.set(g.nL * W + 1.4, 0.16, -d + 0.5); this.ball.castShadow = true; g.scene.add(this.ball);
      this.state = {};
    },
    update(dt) {
      const g = this.g, p = g.player, kid = this.kid, d = this.d;
      if (!kid || kid.dead) return;
      const pd = -p.z;
      if (!this.state.ball && pd > d - (this.trigger || 34) - 14) { this.state.ball = true; }
      const bx = g.laneX(0) + 0.2;
      if (this.state.ball && this.ball.position.x > bx) { this.ball.position.x -= dt * 3.2; this.ball.rotation.z += dt * 18; }
      if (!this.state.run && pd > d - (this.trigger || 34)) { this.state.run = true; kid.vx = -2.8; kid.ud.play("sprint"); }
      if (this.state.run && !this.state.picked && kid.x <= bx + 0.45) {
        this.state.picked = true; this.state.pickT = g.t; kid.vx = 0; kid.ud.play("pick-up", 0.1, true);
      }
      if (this.state.picked && !this.state.go && g.t - this.state.pickT > 2.2) { this.state.go = true; this.ball.visible = false; kid.vx = -2.6; kid.ud.play("sprint"); }
      if (this.state.go && kid.x < -g.roadHalf - 1) { kid.vx = 0; kid.ud.play("idle"); kid.safe = true; this.state.run = false; this.state.done = true; }
    },
    stopLine(n, isPlayer) {
      if (!this.state.run || this.state.done || !isPlayer) return null;
      const line = this.d - 2.5; if (-n.z + n.len / 2 > line + 0.5) return null; return line;
    }
  },

  /* STOP belgisi bilan chorraha */
  stop: {
    hint: "STOP belgisi",
    async build() {
      const g = this.g, d = this.d, hw = g.crossHalf;
      const s = signPost("stop"); s.position.set(g.roadHalf + 0.7, 0.16, -d + hw + 1.2); g.scene.add(s);
      stopLineMesh(g, d - hw - 0.6);
      const s2 = signPost("main"); s2.position.set(-g.roadHalf - 1.5, 0.16, -d - hw - 1.5); s2.rotation.y = -Math.PI / 2; g.scene.add(s2);
      this.state = { spawnT: 0.5, stopped: false };
    },
    update(dt) {
      const g = this.g, p = g.player, d = this.d, hw = g.crossHalf; const pd = -p.z;
      this.state.spawnT -= dt;
      if (this.state.spawnT <= 0 && Math.abs(pd - d) < 150) { this.state.spawnT = this.gap || 3.2 + Math.random() * 2; crossSpawn(g, this, Math.random() < 0.5 ? "E" : "W").then((n) => { if (n) n.ignore = true; }); }
      const line = d - hw - 0.6; const front = pd + p.len / 2;
      if (front > line - 6 && front < line + 0.4 && p.v < 0.4) { if (!this.state.stopped) { this.state.stopped = true; g.msg("Toʻxtadingiz ✓ Endi koʻndalang yoʻlni tekshiring", "good", 2.5); } }
      if (!this.state.passed && front > line + 0.4 && !p.crashed) {
        this.state.passed = true;
        if (!this.state.stopped) g.violation("stopSign", { onDoom: () => FEATURES.light.doom.call(this) });
        else {
          // yoʻl berish: yaqin koʻndalang avtomobil bormi
          const danger = g.npcs.some(n => n.crossOf === this && Math.abs(n.x - p.x) / Math.max(n.v, 1) < 2.2 && Math.sign(p.x - n.x) === n.dx);
          if (danger) g.pendingViolation = { key: "yield" };
        }
      }
    },
    stopLine(n, isPlayer) {
      if (!(n.dz === -1)) return null;
      const line = this.d - this.g.crossHalf - 0.6;
      if (-n.z + n.len / 2 > line + 0.5) return null;
      if (this.state.stopped && isPlayer) {
        const busy = this.g.npcs.some(c => c.crossOf === this && Math.abs(c.x) < 40 && Math.sign(-c.x) === c.dx);
        return busy ? line : null;
      }
      return line;
    }
  },

  /* «Yoʻl bering» belgisi: koʻndalang asosiy yoʻlda uzluksiz oqim */
  yield: {
    hint: "«Yoʻl bering» belgisi",
    async build() {
      const g = this.g, d = this.d, hw = g.crossHalf;
      const s = signPost("yield"); s.position.set(g.roadHalf + 0.7, 0.16, -d + hw + 1.2); g.scene.add(s);
      const m = flat(g.nL * W - 0.2, 0.3, white(), 0.017); m.position.set(g.nL * W / 2, 0.017, -d + hw + 0.6);
      // uzuq-uzuq toʻxtash chizigʻi (koʻndalang)
      for (let x = 0.2; x < g.nL * W; x += 0.9) { const t = flat(0.5, 0.3, white(), 0.017); t.position.set(x + 0.25, 0.017, -d + hw + 0.6); g.scene.add(t); }
      this.state = { spawnT: 0 };
    },
    update(dt) {
      const g = this.g, p = g.player, d = this.d, hw = g.crossHalf; const pd = -p.z;
      this.state.spawnT -= dt;
      if (this.state.spawnT <= 0 && Math.abs(pd - d) < 150) { const k = this.state.k = (this.state.k || 0) + 1; this.state.spawnT = this.gap || (k % 4 ? 1.6 + Math.random() * 2.6 : 10); /* har 4 mashinadan keyin oʻtish uchun ochiq oraliq */ crossSpawn(g, this, Math.random() < 0.55 ? "E" : "W").then((n) => { if (n) { n.ignore = true; n.v = n.vt = 12; } }); }
      const line = d - hw - 0.6; const front = pd + p.len / 2;
      if (!this.state.passed && front > line + 0.4 && !p.crashed) {
        this.state.passed = true;
        const danger = g.npcs.some(n => n.crossOf === this && !n.crashed && ((n.dx === 1 && n.x < p.x && (p.x - n.x) / n.v < 2.4) || (n.dx === -1 && n.x > p.x && (n.x - p.x) / n.v < 2.4)));
        if (danger) g.violation("yield");
      }
    },
    stopLine(n, isPlayer) {
      if (n.dz !== -1) return null;
      const g = this.g; const line = this.d - g.crossHalf - 0.6;
      if (-n.z + n.len / 2 > line + 0.5) return null;
      const busy = g.npcs.some(c => c.crossOf === this && ((c.dx === 1 && c.x < 4 && c.x > -45) || (c.dx === -1 && c.x > -4 && c.x < 45)));
      return busy ? line : null;
    }
  },

  /* Oddiy chorraha (faqat koʻndalang yoʻl) */
  junction: { async build() { } },

  /* Belgi (bezak yoki eslatma) */
  sign: {
    async build() {
      const g = this.g;
      const s = signPost(this.sign, this.o || {});
      const left = this.side === "left";
      s.position.set((left ? -1 : 1) * (g.roadHalf + 0.7), 0.16, -this.d); if (left) s.rotation.y = 0;
      g.scene.add(s);
      if (this.sign2) { const s2 = signPost(this.sign2, this.o2 || {}); s2.position.set(-(g.roadHalf + 0.7), 0.16, -this.d); g.scene.add(s2); }
      this.state = {};
    },
    update() {
      const g = this.g; const pd = -g.player.z;
      if (!this.state.seen && pd > this.d - 30 && this.say) { this.state.seen = true; g.msg(this.say, this.kind || "info", 4); }
    }
  },

  /* Tezlik cheklovi zonasi */
  limit: {
    async build() {
      const g = this.g;
      if (this.post !== false) for (const side of [1, -1]) {
        const s = signPost(this.n ? "speed" : "speedEnd", { n: this.n || this.prev || 40 });
        s.position.set(side * (g.roadHalf + 0.7), 0.16, -this.d); g.scene.add(s);
        if (this.extra) { const s2 = signPost(this.extra, {}, 3.6); s2.position.set(side * (g.roadHalf + 0.7), 0.16, -this.d - 0.05); g.scene.add(s2); }
        if (side === 1 && !this.both) break;
      }
      this.state = {};
    },
    update() {
      const g = this.g; const pd = -g.player.z;
      if (!this.state.on && pd > this.d) {
        this.state.on = true; g.limit = this.n || g.L.limit || 70;
        g.msg(this.n ? `Tezlik cheklovi: ${this.n} km/soat` : "Tezlik cheklovi tugadi", "info", 3);
      }
    }
  },

  /* Foto-video qayd etish kamerasi */
  camera: {
    hint: "Tezlik kamerasi",
    async build() {
      const g = this.g; const grp = new THREE.Group();
      grp.add(poleWith(5));
      const arm = box(0.15, 0.15, 0.1, poleM()); arm.scale.set(1, 1, 1);
      const cam = box(0.5, 0.35, 0.8, mat("cam", () => new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.4 }))); cam.position.set(-0.6, 5, 0); grp.add(cam);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x2244ff, emissiveIntensity: 0.6 })); lens.position.set(-0.6, 5, 0.41); grp.add(lens);
      grp.position.set(g.roadHalf + 0.9, 0.16, -this.d); g.scene.add(grp);
      const s = signPost("camera"); s.position.set(g.roadHalf + 0.7, 0.16, -this.d + 60); g.scene.add(s);
      this.state = {};
    },
    update() {
      const g = this.g, p = g.player; const pd = -p.z;
      if (!this.state.done && pd > this.d - 12) {
        this.state.done = true;
        const sp = p.v * KMH, over = sp - g.limit;
        if (over > 0.5 && !g.demo) {
          sfx.shutter(); g.flash = 1;
          const key = over <= 20 ? "speed20" : over <= 40 ? "speed40" : "speed40p";
          g.fines.push({ key: "speed", fine: key, note: `${Math.round(sp)} km/soat (cheklov ${g.limit})` }); g.score -= 12;
          g.msg(`📸 Kamera: ${Math.round(sp)} km/soat, cheklov ${g.limit}. Jarima!`, "bad", 4.5);
        } else if (!g.demo) g.msg("Kamera: tezlik meʼyorda ✓", "good", 2.5);
      }
    }
  },

  /* Oldinda ketayotgan va keskin tormozlaydigan avtomobil */
  lead: {
    hint: null,
    async build() {
      const g = this.g;
      this.car = await g.spawnCar("N", 0, this.start || 25, (this.v || 12), { vt: this.v || 12, lead: true, keep: true, ignore: true, name: this.name || "taxi" });
      if (this.car) { this.car.x = g.laneX(0); this.car.obj.position.x = this.car.x; this.car.z = -(this.start || 25); this.car.obj.position.z = this.car.z; this.car.ignore = false; }
      this.state = { braked: [] };
    },
    update() {
      const g = this.g, c = this.car; if (!c || c.crashed) return;
      const cd = -c.z;
      for (const [i, b] of (this.brakes || []).entries()) {
        if (!this.state.braked[i] && cd > b.at) { this.state.braked[i] = true; c.vt = b.to ?? 0; c.hard = true; if (b.resume) this.state.goAt = g.t + b.resume + 1.5; }
      }
      if (this.state.goAt && g.t > this.state.goAt) { this.state.goAt = 0; c.vt = this.v || 12; }
      if (cd > g.length + 40) c.vt = 0;
    }
  },

  /* Sekin yuk mashinasi (quvib oʻtish uchun) */
  truck: {
    async build() {
      const g = this.g;
      this.car = await g.spawnCar("N", 0, this.start || 40, this.v || 7, { vt: this.v || 7, big: true, keep: true, name: this.name || "truck", ignore: true });
      if (this.car) { this.car.x = g.laneX(0); this.car.obj.position.x = this.car.x; this.car.z = -(this.start || 40); }
    },
    update() {
      const c = this.car; if (!c || c.crashed) return;
      if (-c.z > this.stopAt) c.vt = 0;
    }
  },

  /* Qarshi oqim */
  oncoming: {
    async build() { this.state = { t: 0.5 }; },
    update(dt) {
      const g = this.g, p = g.player; const pd = -p.z;
      if (pd < this.from - 120 || pd > this.to) return;
      this.state.t -= dt;
      if (this.state.t <= 0) {
        this.state.t = this.every || (3 + Math.random() * 3);
        const s = Math.min(pd + 150 + Math.random() * 40, g.length + 140);
        g.spawnCar("S", W / 2, -s, 13, { vt: 13 }).then(n => { if (n) { n.x = -W / 2 - (g.nL > 1 && Math.random() < 0.5 ? W : 0); n.obj.position.x = n.x; n.z = -s; n.obj.position.z = n.z; } });
      }
    }
  },

  /* Bir yoʻnalishdagi qoʻshni boʻlak oqimi */
  sideTraffic: {
    async build() { this.state = { t: 0 }; },
    update(dt) {
      const g = this.g, p = g.player; const pd = -p.z;
      if (pd > this.to) return;
      this.state.t -= dt;
      if (this.state.t <= 0) {
        this.state.t = this.every || 4;
        const s = pd + 70 + Math.random() * 40;
        g.spawnCar("N", 0, s, 10, { vt: 10 }).then(n => { if (n) { n.x = g.laneX(1); n.obj.position.x = n.x; n.z = -s; } });
      }
    }
  },

  /* Hoʻl/sirpanchiq qism */
  wet: {
    hint: "Sirpanchiq yoʻl",
    async build() {
      const g = this.g;
      const s = signPost("slippery"); s.position.set(g.roadHalf + 0.7, 0.16, -this.d + 80); g.scene.add(s);
      const m = flat(g.roadHalf * 2 - 0.4, this.len, new THREE.MeshStandardMaterial({ color: 0x2c3a4a, roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.55 }), 0.013);
      m.position.z = -(this.d + this.len / 2); g.scene.add(m);
      this.state = {};
    },
    update() { const g = this.g; const pd = -g.player.z; if (!this.state.m && pd > this.d - 10) { this.state.m = true; g.msg("Sirpanchiq yoʻl: tormoz yoʻli 2 barobar uzayadi!", "warn", 4); } }
  },

  /* «Quvib oʻtish taqiqlangan» zonasi */
  noOvertake: {
    hint: "Quvib oʻtish taqiqlangan",
    async build() {
      const g = this.g; if (this.post === false) return; const s = signPost("noOvertake"); s.position.set(g.roadHalf + 0.7, 0.16, -this.d); g.scene.add(s);
      const s2 = signPost("noOvertake"); s2.position.set(-g.roadHalf - 0.7, 0.16, -this.d); g.scene.add(s2);
    }
  },

  /* Temir yoʻl kesishmasi */
  rail: {
    hint: "Temir yoʻl kesishmasi",
    async build() {
      const g = this.g, d = this.d;
      const railM = mat("rail", () => new THREE.MeshStandardMaterial({ color: 0x6b6f75, metalness: 0.8, roughness: 0.35 }));
      const sleepM = mat("sleep", () => new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.9 }));
      const ballast = flat(500, 4.2, mat("ballast", () => new THREE.MeshStandardMaterial({ color: 0x77736c, roughness: 1 })), 0.006); ballast.position.z = -d; g.scene.add(ballast);
      for (const dz of [-0.76, 0.76]) { const r = box(500, 0.14, 0.09, railM); r.position.set(0, 0.08, -d + dz); g.scene.add(r); }
      for (let x = -240; x < 240; x += 0.9) { if (Math.abs(x) < g.roadHalf) continue; const sl = box(0.25, 0.06, 2.6, sleepM); sl.position.set(x, 0.03, -d); sl.castShadow = false; g.scene.add(sl); }
      const deck = flat(g.roadHalf * 2, 3, mat("deck", () => new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.8 })), 0.02); deck.position.z = -d; g.scene.add(deck);
      // ogohlantiruvchi belgi
      const s0 = signPost(this.barrier === false ? "railNoBarrier" : "railBarrier"); s0.position.set(g.roadHalf + 0.7, 0.16, -d + 120); g.scene.add(s0);
      // svetofor (2 qizil) + Andreyev xochi + shlagbaum
      this.lamps = []; this.arms = [];
      for (const side of [1, -1]) {
        const grp = new THREE.Group();
        grp.add(poleWith(3.4));
        const cb = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshStandardMaterial({ map: signTexture("crossbuck"), transparent: true, alphaTest: 0.3 }));
        cb.position.set(0, 3.2, 0.12); grp.add(cb);
        const plate = box(1.0, 0.4, 0.1, darkM()); plate.position.set(0, 2.4, 0.05); grp.add(plate);
        for (const lx of [-0.3, 0.3]) {
          const m = new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff1010, emissiveIntensity: 0.05 });
          const l = new THREE.Mesh(new THREE.CircleGeometry(0.14, 18), m); l.position.set(lx, 2.4, 0.11); grp.add(l); this.lamps.push({ m, lx });
        }
        grp.position.set(side * (g.roadHalf + 0.8), 0.16, side > 0 ? -d + 5 : -d - 5); grp.rotation.y = side > 0 ? 0 : Math.PI;
        g.scene.add(grp);
        if (this.barrier !== false) {
          const pivot = new THREE.Group(); pivot.position.set(side * (g.roadHalf + 0.5), 1.0, side > 0 ? -d + 6.5 : -d - 6.5);
          const armLen = g.roadHalf + 0.2;
          const arm = new THREE.Group();
          for (let i = 0; i < 8; i++) { const seg = box(armLen / 8, 0.12, 0.08, i % 2 ? white() : mat("redbar", () => new THREE.MeshStandardMaterial({ color: 0xd71920 }))); seg.position.x = -side * (armLen / 8) * (i + 0.5); arm.add(seg); }
          pivot.add(arm); pivot.add(box(0.3, 1.0, 0.3, poleM()));
          pivot.children[1].position.y = -0.5;
          arm.rotation.z = side * 1.45;
          g.scene.add(pivot); this.arms.push({ arm, side });
        }
      }
      const st = new THREE.Group(); st.position.z = -d; g.scene.add(st);
      this.state = { phase: "idle" };
    },
    async makeTrain() {
      const g = this.g; const grp = new THREE.Group();
      const bodyM = new THREE.MeshStandardMaterial({ color: 0x1f6f3f, roughness: 0.5, metalness: 0.2 });
      const stripe = new THREE.MeshStandardMaterial({ color: 0xf2c200 });
      const roof = new THREE.MeshStandardMaterial({ color: 0x3a3f45 });
      const glass = new THREE.MeshStandardMaterial({ color: 0x1b2836, metalness: 0.6, roughness: 0.15 });
      for (let i = 0; i < 4; i++) {
        const car = new THREE.Group();
        const L = i === 0 ? 17 : 20;
        const b = box(L, 3.0, 3.0, i === 0 ? bodyM : mat("wagon", () => new THREE.MeshStandardMaterial({ color: 0x8b2e1f, roughness: 0.7 }))); b.position.y = 2.4; car.add(b);
        const r = box(L - 0.2, 0.3, 2.8, roof); r.position.y = 4.05; car.add(r);
        const s = box(L + 0.02, 0.25, 3.04, stripe); s.position.y = 1.6; car.add(s);
        if (i === 0) { const w = box(0.1, 1.0, 2.4, glass); w.position.set(L / 2 + 0.01, 3.1, 0); car.add(w); const hl = box(0.1, 0.3, 0.3, new THREE.MeshStandardMaterial({ emissive: 0xffffcc, emissiveIntensity: 3, color: 0xffffff })); hl.position.set(L / 2 + 0.02, 1.7, 0); car.add(hl); }
        for (let k = -1; k <= 1; k += 2) { const bg = box(2.6, 0.7, 2.6, darkM()); bg.position.set(k * L * 0.32, 0.55, 0); car.add(bg); }
        car.position.x = -i * 21; grp.add(car);
      }
      grp.position.set(-250, 0.1, -this.d); g.scene.add(grp);
      // obj.x = n.x + 31.75 (oldi: n.x + 40, dumi: n.x - 40)
      const n = { obj: grp, dir: "E", dx: 1, dz: 0, x: -282, z: -this.d, v: 0, vt: 0, len: 80, wid: 3, wheels: [], train: true, ignore: true, keep: true, big: true, offX: 31.75 };
      g.npcs.push(n);
      this.train = n;
      return n;
    },
    update(dt) {
      const g = this.g, p = g.player, d = this.d; const pd = -p.z;
      const st = this.state;
      if (st.phase === "idle" && pd > d - (this.trigger || 110)) { st.phase = "warn"; st.t0 = g.t; sfx.bell(); this.makeTrain(); g.msg("Kesishmada qizil chiroqlar miltillamoqda — toʻxtang!", "warn", 4); }
      const on = st.phase !== "idle" && st.phase !== "clear";
      const bl = Math.floor(g.t * 2.2) % 2;
      this.lamps.forEach((l, i) => { l.m.emissiveIntensity = on ? ((i % 2) === bl ? 3.2 : 0.05) : 0.05; });
      if (on && g.t - (st.bellT || 0) > 1.2) { st.bellT = g.t; sfx.bell(); }
      const tr = this.train;
      if (tr) {
        if ((g.t - st.t0 > (this.trainDelay || 7) || tr.forced) && !st.horn) {
          st.horn = true; sfx.train(); if (!tr.forced) { tr.v = tr.vt = this.trainV || 22; }
        }
        if (tr.x - 40 > g.roadHalf + 6 && st.phase === "warn") { st.phase = "clear"; g.msg("Poyezd oʻtdi. Harakatni davom ettirish mumkin", "good", 3); }
      }
      // shlagbaum
      const target = st.phase === "warn" && g.t - st.t0 > 2.5 ? 0 : 1.45;
      this.arms.forEach(a => { const cur = Math.abs(a.arm.rotation.z); const nv = cur + clamp(target - cur, -dt * 0.9, dt * 0.9); a.arm.rotation.z = a.side * nv; });
      // qoidabuzarlik
      const front = pd + p.len / 2;
      if (!st.passed && front > d - 3 && !p.crashed) {
        st.passed = true;
        if (on) {
          g.violation("rail", {
            onDoom: () => {
              const tHit = Math.max(0.5, (d - pd) / Math.max(p.v, 8));
              tr.forced = true; tr.v = tr.vt = 24;
              tr.x = p.x - tr.v * tHit - 40 + 1;
            }
          });
        }
      }
    },
    stopLine(n) {
      const st = this.state; if (st.phase !== "warn") return null;
      if (n.dz === -1) { const line = this.d - 7.5; if (-n.z + n.len / 2 > line + 0.5) return null; return line; }
      if (n.dz === 1) { const line = -this.d + 7.5; if (n.z + n.len / 2 > line + 0.5) return null; return line; }
      return null;
    }
  },

  /* YPX inspektori toʻxtatadi (hujjat tekshiruvi) */
  post: {
    hint: "YPX posti",
    async build() {
      const g = this.g, d = this.d;
      const booth = new THREE.Group();
      const b = box(3, 2.8, 3, mat("booth", () => new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.6 }))); b.position.y = 1.4; booth.add(b);
      const st = box(3.1, 0.35, 3.1, mat("boothS", () => new THREE.MeshStandardMaterial({ color: 0x1a5fb4 }))); st.position.y = 2.55; booth.add(st);
      const win = box(3.04, 1.05, 2.4, mat("boothG", () => new THREE.MeshPhysicalMaterial({ color: 0x0c1216, roughness: 0.05, ior: 2 }))), win2 = box(2.4, 1.05, 3.04, win.material); win.position.y = win2.position.y = 1.65; booth.add(win, win2);
      const roof = box(3.6, 0.14, 3.6, white()); roof.position.y = 2.85; booth.add(roof);
      const bc = document.createElement("canvas"); bc.width = 256; bc.height = 32; const bg = bc.getContext("2d"); bg.fillStyle = "#1a5fb4"; bg.fillRect(0, 0, 256, 32); bg.fillStyle = "#fff"; bg.font = "bold 26px Arial"; bg.textAlign = "center"; bg.textBaseline = "middle"; bg.fillText("YPX  ·  DYHXX", 128, 17);
      const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; for (const a of [0, -Math.PI / 2]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.34), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.5 })); t.position.set(a ? -1.56 : 0, 2.55, a ? 0 : 1.56); t.rotation.y = a; booth.add(t); }
      booth.position.set(g.roadHalf + 5.6, 0.16, -d - 4); g.scene.add(booth);
      const s = signPost("police"); s.position.set(g.roadHalf + 0.7, 0.16, -d + 150); g.scene.add(s);
      const s40 = signPost("speed", { n: 40 }); s40.position.set(g.roadHalf + 0.7, 0.16, -d + 100); g.scene.add(s40);
      this.cop = await g.spawnPerson(g.roadHalf + 0.9, -d, { name: "ypx" });
      this.cop.obj.rotation.y = 2.3;
      this.state = {};
    },
    update(dt) {
      const g = this.g, p = g.player, d = this.d, st = this.state; const pd = -p.z;
      if (pd > d - 100 && !st.lim) { st.lim = true; g.limit = 40; }
      if (!st.signal && pd > d - (this.trigger || 90)) { st.signal = true; sfx.whistle(); this.cop.ud.play("signal"); g.msg("👮 Inspektor tayoqcha bilan ishora qilmoqda: oʻng chetga toʻxtang!", "warn", 6); }
      const front = pd + p.len / 2;
      if (st.signal && !st.ok && !st.failed && p.v < 0.3 && front > d - 35 && front < d + 1 && p.lane === g.nL - 1) {
        st.ok = true; g.state = "check"; engineSound(false);
        const res = { belt: g.belt, docs: g.opts.docs || null };
        g.hooks.onCheck && g.hooks.onCheck(res, (fines) => {
          (fines || []).forEach(k => { g.fines.push({ key: k, fine: VIOL[k]?.fine || k }); g.score -= 12; });
          g.state = "drive"; engineSound(true); g.limit = g.L.limit || 70; sfx.whistle();
          g.msg("Inspektor: «Yoʻlingiz bexatar boʻlsin!»", "good", 3);
          this.cop.ud.play("idle");
        });
      }
      if (st.signal && !st.ok && !st.failed && front > d + 4) {
        st.failed = true;
        g.violation("police", { onDoom: () => this.chase() });
      }
    },
    async chase() {
      const g = this.g, p = g.player;
      sfx.siren(5);
      const n = await g.spawnCar("N", 0, -p.z - 40, p.v + 9, { name: "police_car", police: true, ignore: true, keep: true });
      if (!n) return;
      n.x = g.laneX(-1); n.obj.position.x = n.x;
      g.auto = { mode: "doom", v: Math.max(p.v, 8) };
      n.script = (c) => {
        const ahead = (-c.z) - (-p.z);
        if (ahead > 9) { c.vt = 0; c.x += (g.laneX(0) - c.x) * 0.06; g.auto.v = 0; if (p.v < 0.5 && !this._end) { this._end = true; g.endKey = "police"; g.crashPoint = new THREE.Vector3(p.x, 0.8, p.z - 5); g.crashT = g.t; g.state = "crash"; setTimeout(() => g.finish(false), 2600); } }
        else c.vt = p.v + 8;
      };
    },
    stopLine(n, isPlayer) { return null; }
  },

  /* Tartibga soluvchi (regulyator) */
  regulator: {
    hint: "Tartibga soluvchi",
    async build() {
      const g = this.g, d = this.d;
      const plat = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.25, 24), mat("plat", () => new THREE.MeshStandardMaterial({ color: 0xf0f0f0 })));
      plat.position.set(0, 0.12, -d); plat.receiveShadow = true; g.scene.add(plat);
      const stripes = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.22, 0.1, 24), mat("platR", () => new THREE.MeshStandardMaterial({ color: 0xd71920 }))); stripes.position.set(0, 0.2, -d); g.scene.add(stripes);
      this.cop = await g.spawnPerson(0, -d, { name: "ypx", y: 0.25 });
      this.cop.ud.mixer.stopAllAction();
      stopLineMesh(g, d - g.crossHalf - 0.6);
      this.seq = this.seq || [{ pose: "side", face: "player", t: 6 }, { pose: "up", t: 2.5 }, { pose: "side", face: "side", t: 8 }, { pose: "up", t: 2.5 }];
      this.state = { i: 0, t0: 0, spawnT: 0, started: false };
    },
    signal() { // oʻyinchi uchun: "go" | "stop"
      const s = this.seq[this.state.i];
      if (s.pose === "side") return s.face === "side" ? "go" : "stop";
      if (s.pose === "forward") return s.face === "leftside" ? "go" : "stop";
      return "stop";
    },
    update(dt) {
      const g = this.g, p = g.player, d = this.d, st = this.state; const pd = -p.z;
      if (!st.started && pd > d - (this.trigger || 90)) { st.started = true; st.t0 = g.t; }
      if (st.started && g.t - st.t0 > this.seq[st.i].t) { st.i = (st.i + 1) % this.seq.length; st.t0 = g.t; if (Math.abs(d - pd) < 60) sfx.whistle(); }
      const s = this.seq[st.i];
      const face = s.face === "side" ? Math.PI / 2 : s.face === "leftside" ? -Math.PI / 2 : Math.PI;
      this.cop.obj.rotation.y = THREE.MathUtils.lerp(this.cop.obj.rotation.y, face, 0.15);
      const A = this.cop.ud.setArm, q = 0.12, side = Math.PI / 2;
      if (s.pose === "side") { A("left", side, 0, q); A("right", side, 0, q); }
      else if (s.pose === "up") { A("left", 0.12, 0, q); A("right", 2.95, 0, q); }
      else if (s.pose === "forward") { A("left", 0.12, 0, q); A("right", 0.1, 1.55, q); }
      // koʻndalang oqim (oʻyinchi uchun "stop" boʻlganda)
      st.spawnT -= dt;
      if (this.signal() === "stop" && s.pose === "side" && st.spawnT <= 0 && Math.abs(pd - d) < 140) { st.spawnT = 2.6; crossSpawn(g, this, Math.random() < 0.5 ? "E" : "W"); }
      const line = d - g.crossHalf - 0.6; const front = pd + p.len / 2;
      if (!st.passed && front > line + 0.4 && !p.crashed) {
        st.passed = true;
        if (this.signal() === "stop") g.violation("regulator", { onDoom: () => FEATURES.light.doom.call(this) });
      }
    },
    stopLine(n) {
      const g = this.g; const go = this.signal() === "go";
      if (n.dz === -1) { if (go) return null; const line = this.d - g.crossHalf - 0.6; if (-n.z + n.len / 2 > line + 0.5) return null; return line; }
      if (n.dz === 1) { if (go) return null; const line = -this.d + g.crossHalf + 0.6; if (n.z + n.len / 2 > line + 0.5) return null; return line; }
      if (n.crossOf === this) { if (!go && this.seq[this.state.i].pose === "side") return null; const line = -(g.roadHalf + 1.5); const s = n.dx === 1 ? n.x : -n.x; if (s + n.len / 2 > line + 0.5) return null; return line; }
      return null;
    }
  },

  /* Telefon qoʻngʻirogʻi (chalgʻish) */
  phone: {
    async build() { this.state = {}; },
    update() {
      const g = this.g; const pd = -g.player.z;
      if (!this.state.ring && pd > this.d) {
        this.state.ring = true; sfx.phone(); setTimeout(() => sfx.phone(), 900);
        g.hooks.onPhone && g.hooks.onPhone((answered) => {
          if (answered) {
            g.addFine("phone");
            g.distracted = true;
            const lead = g.features.find(f => f.type === "lead");
            if (lead && lead.car && !lead.car.crashed) { lead.car.vt = 0; }
            setTimeout(() => { g.distracted = false; }, (this.dur || 3.5) * 1000);
          } else { g.score += 5; sfx.ding(); g.msg("Toʻgʻri qaror: telefon kutadi, hayot kutmaydi ✓", "good", 3.5); }
        });
      }
    }
  },

  /* Qatordagi toʻsiq: buzilgan avtomobil yoki yoʻl ishlari — boshqa boʻlakdan aylanib oʻtiladi */
  obstacle: {
    hint: "Toʻsiq",
    async build() {
      const g = this.g, d = this.d, L = this.lane ?? g.nL - 1, x = g.laneX(L); this.L = L;
      this.car = await g.spawnCar("N", 0, d, 0, { vt: 0, ignore: true, keep: true, still: true, name: this.name || "hatch" });
      if (this.car) {
        this.car.x = x; this.car.obj.position.x = x; const D = this.car.obj.userData.dims, m = this.blink = new THREE.MeshBasicMaterial({ color: 0xffa21a, toneMapped: false });
        for (const s of [-1, 1]) for (const q of [-1, 1]) { const b = box(0.2, 0.12, 0.08, m); b.castShadow = false; b.position.set(s * D.x * 0.42, D.y * 0.42, q * D.z * 0.49); this.car.obj.add(b); }
      }
      if (this.cones !== false) for (let i = 0; i < 4; i++) g.scene.add(cone(x - W / 2 + 0.5 + i * 0.75, -d + 12 - i * 1.6));
      g.scene.add(triangle(x, -d + (this.tri || 22)));
      if (this.who !== false) await g.spawnPerson(g.roadHalf + 1, -d + 2, { name: this.who || "erkak1" });
    },
    update() { if (this.blink) this.blink.color.setHex(this.g.t % 0.8 < 0.4 ? 0xffa21a : 0x3a2200); }
  },

  /* Qoʻshni boʻlakdan keskin kesib kiradigan avtomobil */
  cutin: {
    async build() { this.state = {}; },
    update(dt) {
      const g = this.g, p = g.player, s = this.state;
      if (!s.on && -p.z > this.d) {
        s.on = true; const at = -p.z + 24, v = Math.max(p.v, 11);
        g.spawnCar("N", 0, at, v, { vt: v, keep: true, name: this.name || "suv" }).then(n => { if (!n) return; s.car = n; n.x = g.laneX(p.lane === 0 ? 1 : 0); n.z = -at; s.x = p.x; g.msg("Qoʻshni boʻlakdagi avtomobil oldingizga kirmoqda", "warn", 3); });
      }
      const c = s.car; if (c && !c.crashed) { const dx = clamp(s.x - c.x, -1.9 * dt, 1.9 * dt); c.x += dx; c.obj.rotation.y = -dx / dt * 0.07; if (Math.abs(dx) < 1e-4) { s.k = (s.k || 0) + dt; c.vt = s.k > 3 ? 15 : 9.5; } }
    }
  },

  /* YTH joyi: toʻqnashgan mashinalar, avariya belgisi, jabrlanuvchi */
  incident: {
    hint: "YTH joyi",
    async build() {
      const g = this.g, d = this.d, X = g.roadHalf;
      const put = async (name, x, dd, a) => { const o = await makeVehicle(name); o.position.set(x, 0.05, -dd); o.rotation.y = a; g.scene.add(o); };
      await put("hatch", X + 1.3, d, 0.35); await put("taxi", X + 1.5, d + 5.4, -0.9);
      g.scene.add(triangle(X - 0.5, -d + (this.tri || 25)), cone(X - 0.4, -d + 6), cone(X - 0.4, -d));
      if (this.hurt !== false) { const v = await g.spawnPerson(X + 3, -d + 4.5, { name: "yigit" }); if (v) { v.ud.play("die", 0, true); v.ud.mixer.setTime(1); v.still = true; } }
      await g.spawnPerson(X + 3.4, -d - 1.5, { name: this.who || "ayol1" });
    }
  },

  /* Sunʼiy notekislik: 25 km/soatdan tez oʻtilsa — zarba */
  hump: {
    hint: "Notekislik",
    async build() { const g = this.g; for (let x = -g.nL * W; x < g.nL * W; x += 0.7) { const b = box(0.7, 0.07, 0.9, Math.round(x / 0.7) % 2 ? yellowM() : darkM()); b.position.set(x + 0.35, 0.03, -this.d); g.scene.add(b); } },
    update() { const g = this.g, p = g.player; if (!this.state.on && -p.z > this.d) { this.state.on = true; const v = p.v * KMH; if (v > 27 && !g.demo) { g.shake = 0.9; g.score -= 6; sfx.bump(); g.msg(`Notekislikka ${Math.round(v)} km/soatda chiqdingiz: osma va shinalar zarar koʻrdi (−6)`, "bad", 4); } else g.msg("Notekislikdan silliq oʻtdingiz ✓", "good", 2.5); } },
    slow: 22
  },

  /* Vaziyatli savol: sahna toʻxtaydi, oʻquvchi qaror qabul qiladi */
  decision: {
    async build() { this.state = {}; },
    update() {
      const g = this.g; const pd = -g.player.z;
      if (!this.state.asked && pd > this.d - (this.ahead || 30)) {
        this.state.asked = true;
        g.decisionF = this; g.state = "decision";
        g.hooks.onDecision && g.hooks.onDecision({ q: this.q, options: this.options.map(o => ({ t: o.t })), order: this.order, img: this.img, sign: this.signImg });
      }
    }
  }
};

export { FEATURES, W, signPost, cone, crossSpawn, box, white, poleM, darkM, mat };

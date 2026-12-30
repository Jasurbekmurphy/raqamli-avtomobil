// Erkin haydash: haqiqiy Andijon koʻchalari. Mashina istalgan joyga yuradi, urilganda mashinalar itariladi, qoidabuzarlik jarimaga yoziladi.
import * as THREE from "three";
import { Game, quality } from "./Engine.js";
import { makePerson, makeVehicle, preload, PEOPLE, VEHICLE_FILES, MOBILE, setCarEnv, ROAD } from "./assets.js";
import { setupSky } from "./city.js";
import { applyMood, headlights } from "./mood.js";
import { Shahar, h01 } from "./shahar.js";
import { FINES, BHM } from "../data/fines.js";
import { sfx, engineSound, engineUpdate, audioCtx } from "./audio.js";

const KMH = 3.6, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ang = a => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + Math.random() * (b - a);
//           nomi, tezlanish, eng yuqori tezlik, tormoz, burilish, massa
export const CARS = [
  { id: "sedan", t: "Cobalt turi", a: 3.4, max: 170, b: 7.8, turn: 1, m: 1.2, paint: 0xf1f1ee }, { id: "gentra", t: "Gentra turi", a: 3.6, max: 180, b: 7.8, turn: 1, m: 1.25, paint: 0x15171a }, { id: "hatch", t: "Spark turi", a: 3.1, max: 155, b: 7.6, turn: 1.12, m: 1, paint: 0x7d1016 }, { id: "suv", t: "Tracker turi", a: 3.7, max: 180, b: 7.4, turn: 0.95, m: 1.9, paint: 0x15171a },
  { id: "van", t: "Damas turi", a: 2.5, max: 130, b: 7, turn: 1, m: 1.3, paint: 0xe9e9e6 }, { id: "taxi", t: "Taksi", a: 3.4, max: 165, b: 7.8, turn: 1, m: 1.2, paint: 0xf2b705 }, { id: "delivery_van", t: "Furgon", a: 2.2, max: 125, b: 6.4, turn: 0.85, m: 2.4, paint: 0xf1f1ee },
  { id: "truck", t: "Yuk mashinasi", a: 1.7, max: 100, b: 5.4, turn: 0.8, m: 7, paint: 0x1f4f8a }, { id: "bus", t: "Avtobus", a: 1.6, max: 95, b: 5.2, turn: 0.8, m: 9, paint: 0x1f7a4a }
];
export const COLORS = [0xf1f1ee, 0x15171a, 0xa2a7ab, 0x0d3f8f, 0x7d1016, 0x23422f, 0xb7a98a, 0xd9680f];
const RULE = {
  red: { t: "Qizil chiroqdan oʻtdingiz", f: "redLight" }, speed: { t: "Tezlik oshirildi", f: "speed20" }, onc: { t: "Qarama-qarshi boʻlakda ketyapsiz", f: "oncoming" }, ow: { t: "Bir tomonlama yoʻlda teskari ketyapsiz", f: "oncoming" },
  ped: { t: "Piyodani urib yubordingiz", f: "injury" }, crash: { t: "Yoʻl-transport hodisasi", f: "damage" }, wall: { t: "Toʻsiqqa urildingiz", f: "damage" }, walk: { t: "Trotuarda haydash taqiqlanadi" }, sig: { t: "Burilish chirogʻisiz burildingiz" }
};
const START = [330, 0]; // Oʻzbekiston koʻchasi, Bobur shoh maydoni yaqini

export class Erkin extends Game {
  constructor(cv, opt, hooks) { super(cv, { weather: opt.weather || "day", seed: 7, lanes: 2, length: 9e9, opts: {}, belt: false, maxSpeed: 200 }, hooks); this.opt = opt; this.car = CARS.find(c => c.id === opt.car) || CARS[0]; this.sum = 0; this.log = []; this.hits = 0; this.km = 0; this.top = 0; }
  async init(onP) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: "high-performance" });
    this.setDpr(2); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.CustomToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(55, 1, 0.2, 2400); await setupSky(this);
    this.W = new Shahar(this); await Promise.all([this.W.init(), preload([...VEHICLE_FILES, ...PEOPLE.map(n => "h_" + n)], k => onP?.(k * 0.6))]); if (this.disposed) return;
    let [x, z] = this.opt.at || START; let bd = 1e9, e, s; for (const f of this.W.E.values()) if (f.r > 4 && f.L > 40) for (const k of [0.3, 0.5, 0.7]) { const a = this.W.at(f, f.L * k), d = Math.hypot(a.x - x, a.z - z); if (d < bd) { bd = d; e = f; s = f.L * k; } } const p0 = this.W.at(e, s), o = e.ow ? e.hw - 1.8 : e.hw / 2; x = p0.x - p0.dz * o; z = p0.z + p0.dx * o;
    await this.W.around(x, z, true, k => onP?.(0.6 + k * 0.4)); if (this.disposed) return;
    this.lamps = []; applyMood(this, this.L.weather); ROAD.uHalf.value = 0; ROAD.uOr.value.set(Math.round(x), Math.round(z)); this.W.night({ day: 0, dusk: 0.55, night: 1 }[this.L.weather] ?? 0); const R = this.W.R; if (this.L.weather === "day") { this.scene.fog.near = R * 0.32; this.scene.fog.far = R * 1.06; } this.setQuality(quality.get()); this.signs = [];
    this.player = await this.makePlayer(x, z, Math.atan2(-p0.dx, -p0.dz)); this.resize(); this._onResize = () => this.resize(); window.addEventListener("resize", this._onResize); this._ro = new ResizeObserver(this._onResize); this._ro.observe(this.canvas);
    this.W.tick(0); this.sunAt(); await this.people(); if (this.disposed) return; for (let i = 0; i < (MOBILE ? 9 : 20); i++) await this.traffic(true); if (this.disposed) return;
    this.captureEnv(); this.state = "ready"; this.updateCamera(1, true); this.render(); this.loop();
  }
  async makePlayer(x, z, yaw) {
    const old = this.player; this.L.playerCar = this.car.id; this.laneX = () => 0; const p = await super.makePlayer(this.opt.paint ?? this.car.paint); if (old) this.scene.remove(old.obj);
    Object.assign(p, { x, z, yaw, y: 0, kx: 0, kz: 0, kw: 0, mass: this.car.m, player: true }); p.obj.position.set(x, 0, z); p.obj.rotation.y = yaw; this._cam = yaw; return p;
  }
  /* Tanlash oynasida mashina joyida almashadi */
  async setCar(id, paint) { this.car = CARS.find(c => c.id === id) || this.car; this.opt.paint = paint; const n = this._sc = (this._sc || 0) + 1, p = this.player, q = await this.makePlayer(p.x, p.z, p.yaw); if (n !== this._sc) { this.scene.remove(q.obj); return; } this.player = q; this._in = false; }
  steps() { return super.steps().map(s => ({ ...s, few: 0 })); }
  captureEnv() {
    const r = this.renderer, rt = new THREE.WebGLCubeRenderTarget(MOBILE ? 128 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(0.4, 700, rt), p = this.player; cc.position.set(p.x, 1.7, p.z); this.scene.add(cc);
    const v = [p.obj, ...this.npcs.map(n => n.obj)]; v.forEach(o => { o.visible = false; }); const tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; cc.update(r, this.scene); r.toneMapping = tm; v.forEach(o => { o.visible = true; }); this.scene.remove(cc);
    const pm = new THREE.PMREMGenerator(r); this.carRT?.dispose(); this.carRT = pm.fromCubemap(rt.texture); pm.dispose(); rt.dispose(); setCarEnv(this.carRT.texture);
  }
  sunAt() { const p = this.player, a = this._cam ?? p.yaw, f = MOBILE ? 17 : 26, q = 2, x = Math.round((p.x - Math.sin(a) * f) / q) * q, z = Math.round((p.z - Math.cos(a) * f) / q) * q; this.sun.target.position.set(x, 0, z); this.sun.position.set(x, 0, z).addScaledVector(this.sunDir, 110); }
  start() { if (this.state !== "ready") return; audioCtx(); engineSound(true); this.state = "drive"; this._near = 0; this.msg("Andijonga xush kelibsiz! Xohlagan tomonga haydang", "good", 5); }
  pause(on) { if (on && this.state === "drive") { this.state = "pause"; engineSound(false); } else if (!on && this.state === "pause") { this.state = "drive"; if (!this.player.foot) engineSound(true); } }

  /* ---------- jarimalar: oʻyin toʻxtamaydi ---------- */
  rule(k, note = "", cd = 12, fk) {
    this._rt ??= {}; if (this.t < (this._rt[k] ?? -1)) return; this._rt[k] = this.t + cd; const r = RULE[k], f = FINES[fk || r.f], s = f ? f.bhm * BHM : 0; this.sum += s; this.log.unshift({ t: r.t + (note ? ": " + note : ""), s, w: f?.t });
    this.msg(r.t + (note ? ": " + note : "") + (s ? ` · ${f.upto ? "≤ " : ""}${(s / 1e6).toFixed(2).replace(".", ",")} mln soʻm` : ""), s ? "bad" : "warn", 4.5); if (s) { this.flash = Math.max(this.flash, 0.35); sfx.shutter(); }
  }

  /* ---------- asosiy qadam ---------- */
  update(dt) {
    this.t += dt; const p = this.player, C = this.car, W = this.W;
    if (p.foot) { if (this.state === "drive") this.foot(dt); }
    else if (this.state === "drive") {
      const thr = this.keys.gas, brk = this.keys.brake, off = p.off ? 1 : 0;
      p.bp = brk ? Math.min(1, Math.max(p.bp || 0, 0.22) + dt * (p.bp > 0.6 ? 0.9 : 1.6)) : Math.max(0, (p.bp || 0) - dt * 6); p.gp = thr ? Math.min(1, (p.gp || 0) + dt * 2.6) : Math.max(0, (p.gp || 0) - dt * 5);
      const vm = C.max / KMH, pow = C.a * (1 - (p.v / vm) ** 1.6), stop = brk && p.v < 1.6 ? 0.45 + 0.34 * p.v : 1; let a = p.gp * pow - p.bp * C.b * stop - (thr ? 0.05 : 0.5 + 0.0012 * p.v * p.v) - off * (0.25 + p.v * 0.07);
      if (!brk) p._br = 0; else if (!p._br) { p._br = 1; p._rev = p.v < 0.15; }
      if (p._rev && brk && !thr) { a = 0; p.back = Math.min(5, p.back + 2.4 * dt); } else p.back = Math.max(0, p.back - 7 * dt); if (p.back > 0) a = Math.min(a, 0);
      p.v = clamp(p.v + a * dt, 0, vm); const slip = p.bp > 0.8 && p.v > 5 ? Math.min(1, (p.bp - 0.8) * 5) * Math.min(1, (p.v - 5) / 5) : 0;
      { const q = clamp((p.v > 0.05 ? a : 0) * 0.0042, -0.032, 0.014), h = Math.min(dt, 0.033); p.pw = (p.pw || 0) + ((q - (p.pit || 0)) * 95 - (p.pw || 0) * 9) * h; p.pit = (p.pit || 0) + p.pw * h; }
      p.braking = brk && !p._rev;
      const n = Math.max(1, Math.ceil((Math.max(p.v, p.back) + Math.hypot(p.kx, p.kz)) * dt / 0.45)); for (let i = 0; i < n; i++) { this.move(dt / n); this.solid(p); }
      this.km += p.v * dt / 1000; this.top = Math.max(this.top, p.v * KMH); this.ground(dt); this.laws(dt);
      engineUpdate(p.v || p.back, p.gp, p.bp, Math.max(slip, Math.abs(p.w * p.v) > 6 && p.v > 7 ? 0.4 : 0));
    }
    p.obj.position.set(p.x, p.y, p.z); p.obj.rotation.y = p.yaw; p.obj.rotation.z = clamp(-p.w * p.v * 0.008, -0.05, 0.05) + (p.rl || 0); p.obj.rotation.x = p.pit || 0; p.front.forEach(w => { w.rotation.y = p.rul || 0; });
    p.wheels.forEach(w => { w.rotation.x -= (p.v - p.back) * dt / 0.33; }); p.brakeMat.emissiveIntensity = p.braking ? 5 : 0.22;
    if (this.salon) { const on = this.view === 2 && this.state === "drive"; this.salon.group.visible = on; p.obj.userData.pivot.visible = !on; p.obj.userData.beams?.forEach(b => { b.visible = !on; }); if (on !== this._in) { this._in = on; this.resize(); } if (on) this.salon.tick(p.v * KMH, this.limit, this.signal && Math.floor(this.t * 3) % 2 === 0 ? this.signal : 0, clamp((p.rul || 0) * 4, -1.6, 1.6), { nav: this.navDraw, street: this.street, brake: p.braking, rev: p.back > 0.2, t: this.t, goal: this.goal && this.pathL ? (this.pathL / 1000).toFixed(1).replace('.', ',') + ' km' : null }); }
    const bl = Math.floor(this.t * 3) % 2 === 0; p.sig.forEach(s => { s.m.emissiveIntensity = this.signal && Math.sign(s.sx) === this.signal && bl ? 3 : 0; s.b.visible = s.m.emissiveIntensity > 0; }); if (this.signal && bl !== this._blk) { this._blk = bl; if (bl) sfx.tick(); }
    for (const n of [...this.npcs]) this.drive(n, dt); this.bump(); for (const q of this.peds) this.walk(q, dt);
    { const d = Math.hypot(p.x, p.z), m = W.RD; if (d > m) { p.x *= m / d; p.z *= m / d; p.v *= 0.9; if (this.t > (this._ch || 0)) { this._ch = this.t + 6; this.msg('Xarita shu yerda tugaydi, orqaga buriling', 'warn', 4); } } }
    W.tick(this.t); this.sunAt(); this._wt = (this._wt || 0) - dt; if (this._wt < 0) { this._wt = 0.25; W.around(p.x, p.z); this.traffic(); if (this.goal) { this._rq = (this._rq || 0) + 1; if (Math.hypot(this.goal.x - p.x, this.goal.z - p.z) < 18) { this.setGoal(null); sfx.win(); this.msg("Manzilga yetib keldingiz!", "good", 5); } else if (this._rq % 6 === 0) this.route(); } }
    if (this.fall) { const u = this.fall.u; u.uT.value = this.t; u.uC.value.copy(this.camera.position); u.uPx.value = this.canvas.height; }
    this.shake = Math.max(0, this.shake - dt * 1.4); this.flash = Math.max(0, this.flash - dt * 1.8); if (this.msgs.length && this.msgs[0].until < this.t) this.msgs = this.msgs.filter(m => m.until >= this.t); this.hud();
  }
  /* ---------- mashinadan tushish, piyoda yurish, boshqa mashinaga oʻtirish ---------- */
  async exit() {
    const p = this.player; if (p.foot || this._busy || this.state !== "drive") return; if (Math.max(p.v, p.back) > 1.5) { this.msg("Avval mashinani toʻxtating", "warn", 2.5); return; }
    this._busy = true; const o = await makePerson("yigit"); this._busy = false; if (this.disposed) return; const c = Math.cos(p.yaw), s = Math.sin(p.yaw), d = p.wid / 2 + 0.6; let x = p.x - c * d, z = p.z + s * d; if (this.blocked(x, z, 0.3)) { x = p.x + c * d; z = p.z - s * d; }
    if (this.salon) { this.salon.group.visible = false; p.obj.remove(this.salon.group); this.salon = null; } p.obj.userData.pivot.visible = true; p.obj.userData.beams?.forEach(b => { b.visible = true; }); p.sig.forEach(q => { q.m.emissiveIntensity = 0; q.b.visible = false; }); p.brakeMat.emissiveIntensity = 0.2; p.obj.rotation.x = 0;
    this.mine = { ...p, player: false, nm: this.car.id, v: 0, back: 0, kx: 0, kz: 0, kw: 0, free: this.t, parked: true, own: true, k: 1, wait: 0, dx: -s, dz: -c, e: null }; this.npcs = this.npcs.filter(n => { if (n.own) n.own = false; return true; }); this.npcs.push(this.mine);
    o.position.set(x, 0.14, z); this.scene.add(o); this.player = { foot: true, obj: o, ud: o.userData, x, z, y: 0.14, yaw: p.yaw, v: 0, back: 0, kx: 0, kz: 0, kw: 0, w: 0, len: 0.55, wid: 0.55, mass: 0.09, wheels: [], front: [], sig: [], brakeMat: {} }; o.userData.play("idle");
    engineSound(false); sfx.door(); this.signal = 0; this.light = null; this.goal && this.route(); if (this._in) { this._in = false; this.resize(); } this.msg("Mashina yoniga borib, istalganiga oʻtirishingiz mumkin", "info", 4.5);
  }
  blocked(x, z, r) { for (const w of this.W.walls(x, z)) { const ux = w.bx - w.ax, uz = w.bz - w.az, l = ux * ux + uz * uz, t = l ? clamp(((x - w.ax) * ux + (z - w.az) * uz) / l, 0, 1) : 0; if (Math.hypot(x - w.ax - ux * t, z - w.az - uz * t) < r + w.r) return true; } return false; }
  gap(n, x, z) { const s = Math.sin(n.yaw), c = Math.cos(n.yaw), dx = x - n.x, dz = z - n.z; return Math.hypot(Math.max(0, Math.abs(-dx * s - dz * c) - n.len / 2), Math.max(0, Math.abs(dx * c - dz * s) - n.wid / 2)); }
  async enter() {
    const p = this.player, n = this.nearCar; if (!p.foot || !n || this._busy || p.down || this.state !== "drive") return; this._busy = true; const own = n.parked, ds = n.obj.userData.paint?.color?.getHex?.();
    if (!own) { const c = Math.cos(n.yaw), s = Math.sin(n.yaw), d = n.wid / 2 + 0.7, x = n.x - c * d, z = n.z + s * d, e = this.W.near(x, z), q = await this.spawnPerson(x, z, { anim: "walk", name: PEOPLE[Math.floor(Math.random() * PEOPLE.length)], y: 0.14 }); if (this.disposed) return; if (q && e) Object.assign(q, { e: e.e, s: e.s, dir: 1, sd: e.off >= 0 ? 1 : -1, o: e.e.hw + (e.e.r > 3 ? 2.1 : 0.7), vy: 0, run: 0 }); }
    const base = CARS.find(k => k.id === n.nm) || { ...(CARS.find(k => k.id === ({ suv_luxury: "suv", truck_flat: "truck" })[n.nm]) || CARS[0]), id: n.nm }; this.car = base; if (ds != null) this.opt.paint = ds; const v = n.free ? 0 : n.v; this.removeNpc(n);
    const q = await this.makePlayer(n.x, n.z, n.yaw); this._busy = false; if (this.disposed) return; q.v = v * 0.3; q.y = this.W.onRoad(q.x, q.z) ? 0 : 0.14; this.player = q; this.nearCar = null; this._in = false; engineSound(true); sfx.door(); this.msg(own ? "Yoʻlga chiqdik!" : "Haydovchi sizga joy berdi. Oq yoʻl!", "good", 3.5);
  }
  foot(dt) {
    const p = this.player, W = this.W; let v = 0; if (p.down) { if (this.t - p.down > 3.4) { p.down = 0; p.ud.play("idle"); this.msg("Ehtiyot boʻling: yoʻlda mashinalar bor", "warn", 3); } }
    else { p.hold = this.keys.gas ? (p.hold || 0) + dt : 0; v = this.keys.gas ? (p.hold > 0.9 ? 5 : 1.9) : this.keys.brake ? -1.4 : 0; p.yaw -= (this.rul || 0) * 2.5 * dt; }
    p.v = Math.max(0, p.v + clamp(v - p.v, -14 * dt, 9 * dt)); p.back = v < 0 && !p.v ? 1.4 : 0; const u = p.v - p.back, k = Math.exp(-dt * 4); p.x += (-Math.sin(p.yaw) * u + p.kx) * dt; p.z += (-Math.cos(p.yaw) * u + p.kz) * dt; p.kx *= k; p.kz *= k; this.solid(p); p.kw = 0;
    const y = W.onRoad(p.x, p.z) ? 0 : 0.14; p.y += (y - p.y) * (1 - Math.exp(-dt * 14)); const an = p.down ? "die" : p.v > 3.2 ? "sprint" : Math.abs(u) > 0.25 ? "walk" : "idle"; if (an !== p.an) { p.an = an; if (an !== "die") p.ud.play(an, 0.18); } p.ud.mixer.update(dt * (an === "walk" ? Math.abs(u) / 1.35 : 1));
    this.nearCar = null; let bd = 1.7; for (const n of this.npcs) { const g = this.gap(n, p.x, p.z); if (g < bd && n.v < 7) { bd = g; this.nearCar = n; } if (g > 0.28) continue; // kuzovga tegsa surilib chiqadi, tez kelayotgan mashina yiqitadi
      const s = Math.sin(n.yaw), c = Math.cos(n.yaw), dx = p.x - n.x, dz = p.z - n.z, f = -dx * s - dz * c, l = dx * c - dz * s, pf = n.len / 2 + 0.28 - Math.abs(f), pl = n.wid / 2 + 0.28 - Math.abs(l), sp = n.free ? Math.hypot(n.kx, n.kz) : n.v; if (pl < pf) { const q = pl * Math.sign(l || 1); p.x += c * q; p.z -= s * q; } else { const q = pf * Math.sign(f || 1); p.x -= s * q; p.z -= c * q; }
      if (sp > 3.5 && !p.down) { p.down = this.t; p.v = 0; p.kx = -s * sp * 0.7; p.kz = -c * sp * 0.7; p.ud.play("die", 0.05, true); sfx.bump(); this.shake = 0.4; this.flash = 0.3; } }
    const q = this._nr = W.near(p.x, p.z); if (q?.e.name && q.d < q.e.hw + 12) this.street = q.e.name; this.km += 0;
  }
  /* Velosiped modeli: oldingi gʻildirak buriladi, tezlikda burilish yoyi kengayadi */
  move(dt) {
    const p = this.player, r = this.rul || 0, v = p.v - p.back, k = Math.sign(r - p.st) === Math.sign(r) && r ? 5.2 : 7.5; p.st += clamp(r - p.st, -k * dt, k * dt);
    const cu = Math.min(0.62 / (p.len * 0.58), 6.4 / Math.max(1, p.v * p.v)) * this.car.turn; let w = -p.st * cu * v;
    if (!r && Math.abs(p.st) < 0.2 && this._nr && p.v > 4) { // rul qoʻyib yuborilsa, koʻcha boʻylab toʻgʻrilanadi
      const q = this._nr, h = Math.atan2(-q.dx, -q.dz), e = ang(h - p.yaw), e2 = Math.abs(e) > Math.PI / 2 ? ang(e + Math.PI) : e; if (Math.abs(e2) < 0.3) w += clamp(e2 * 1.5, -cu * v, cu * v); }
    p.w += (w - p.w) * (1 - Math.exp(-dt * 11)); p.yaw += (p.w + p.kw) * dt; const s = Math.sin(p.yaw), c = Math.cos(p.yaw);
    p.x += (-s * v + p.kx) * dt; p.z += (-c * v + p.kz) * dt; const d = Math.exp(-dt * 3.2); p.kx *= d; p.kz *= d; p.kw *= Math.exp(-dt * 3.6); p.rul += (clamp(-p.st * 0.5 / (1 + p.v * 0.03), -0.5, 0.5) - p.rul) * (1 - Math.exp(-dt * 12));
  }
  /* Bordyur va yer: trotuarga chiqsa kuzov silkinadi, tuproqda sekinlaydi */
  ground(dt) {
    const p = this.player, s = Math.sin(p.yaw), c = Math.cos(p.yaw), F = p.len * 0.33, B = p.wid * 0.42, hh = [[F, B], [F, -B], [-F, B], [-F, -B]].map(([f, q]) => this.W.onRoad(p.x - s * f + c * q, p.z - c * f - s * q) ? 0 : 0.14), av = (hh[0] + hh[1] + hh[2] + hh[3]) / 4, h = Math.min(dt, 0.033);
    p.vy = (p.vy || 0) + ((av - p.y) * 190 - (p.vy || 0) * 15) * h; p.y += p.vy * h; p.rl = (p.rl || 0) + (Math.atan2(hh[0] + hh[2] - hh[1] - hh[3], p.wid * 2) - (p.rl || 0)) * (1 - Math.exp(-dt * 14));
    const n = hh.filter(Boolean).length; if (n !== p._hn) { if (p._hn != null && Math.max(p.v, p.back) > 2 && this.t - (p._bt || -1) > 0.16) { p._bt = this.t; sfx.bump(); this.shake = Math.max(this.shake, Math.min(0.28, p.v * 0.018)); p.pw = (p.pw || 0) + 0.12; } p._hn = n; } p.off = n >= 3;
  }
  /* Bino, devor, daraxt va ustunlar: mashina uchta doira bilan ifodalanadi */
  solid(o) {
    const s = Math.sin(o.yaw), c = Math.cos(o.yaw), R = o.wid / 2, L = Math.max(0.3, o.len / 2 - R), K = o.len > 6 ? [-L, -L / 2, 0, L / 2, L] : [-L, 0, L]; let hit = 0;
    for (const f of K) { const X = o.x - s * f, Z = o.z - c * f;
      for (const w of this.W.walls(X, Z)) { const ux = w.bx - w.ax, uz = w.bz - w.az, l = ux * ux + uz * uz, t = l ? clamp(((X - w.ax) * ux + (Z - w.az) * uz) / l, 0, 1) : 0; let nx = X - w.ax - ux * t, nz = Z - w.az - uz * t; const d = Math.hypot(nx, nz), m = R + w.r; if (d >= m || d < 1e-5) continue; nx /= d; nz /= d;
        o.x += nx * (m - d); o.z += nz * (m - d); const v = o.v - (o.back || 0), vx = -s * v + o.kx, vz = -c * v + o.kz, vn = -(vx * nx + vz * nz); if (vn <= 0) continue; hit = Math.max(hit, vn);
        const fr = Math.abs(s * nx + c * nz); // tik urilsa toʻxtaydi, yonlasa sirgʻaladi
        o.v *= Math.max(0, 1 - fr * fr * 1.15); if (o.back) o.back *= Math.max(0, 1 - fr); const kn = o.kx * nx + o.kz * nz; if (kn < 0) { o.kx -= kn * nx * 1.3; o.kz -= kn * nz * 1.3; } if (vn > 2.5) { o.kx += nx * vn * 0.28; o.kz += nz * vn * 0.28; } o.kw += clamp((f * (-c * nx + s * nz)) * vn * 0.13, -1.6, 1.6);
      } }
    if (hit > 2.2 && o.player) this.bang(hit, "wall"); return hit;
  }
  bang(v, k) { const now = this.t; if (now - (this._bg ?? -9) < 0.45) return; this._bg = now; this.shake = Math.max(this.shake, Math.min(1, v * 0.09)); if (v > 6) { sfx.crash(); this.hits++; if (k) this.rule(k, "", 5); } else { sfx.bump(); } this.dent = Math.min(100, (this.dent || 0) + v * v * 0.12); }
  /* Mashinalar toʻqnashuvi: impuls va burilish */
  bump() {
    const all = this.player.foot ? [...this.npcs] : [this.player, ...this.npcs]; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j], dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > ((a.len + b.len) / 2 + 1) ** 2) continue; if (!a.player && !a.free && !b.free) continue;
      const A = [-Math.sin(a.yaw), -Math.cos(a.yaw)], D = [-Math.sin(b.yaw), -Math.cos(b.yaw)]; let mn = 1e9, N = null; for (const [ux, uz] of [A, [-A[1], A[0]], D, [-D[1], D[0]]]) { const ex = (o, q) => Math.abs(q[0] * ux + q[1] * uz) * o.len / 2 + Math.abs(-q[1] * ux + q[0] * uz) * o.wid / 2, d = dx * ux + dz * uz, pen = ex(a, A) + ex(b, D) - Math.abs(d); if (pen <= 0) { N = null; mn = -1; break; } if (pen < mn) { mn = pen; N = d >= 0 ? [ux, uz] : [-ux, -uz]; } } if (mn < 0 || !N) continue;
      const V = (o, q) => { const v = (o.v || 0) - (o.back || 0); return [q[0] * v + (o.kx || 0), q[1] * v + (o.kz || 0)]; }, va = V(a, A), vb = V(b, D), rel = (va[0] - vb[0]) * N[0] + (va[1] - vb[1]) * N[1], ma = a.mass || 1.2, mb = b.mass || 1.2, sh = mb / (ma + mb);
      a.x -= N[0] * mn * sh; a.z -= N[1] * mn * sh; b.x += N[0] * mn * (1 - sh); b.z += N[1] * mn * (1 - sh); if (rel <= 0) continue; const J = 1.3 * rel / (1 / ma + 1 / mb), cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
      for (const [o, sg, m, q] of [[a, -1, ma, A], [b, 1, mb, D]]) { const ix = N[0] * J * sg / m, iz = N[1] * J * sg / m, f = ix * q[0] + iz * q[1]; if (o.player) { const nv = o.v - o.back + f; o.v = Math.max(0, nv); if (nv < 0) o.back = Math.min(3, -nv); o.kx += (ix - f * q[0]); o.kz += (iz - f * q[1]); } else { if (!o.free && (rel > 1.4)) this.loose(o); if (o.free) { o.kx += ix; o.kz += iz; } else o.v = Math.max(0, o.v + f); }
        const rx = cx + N[0] * 0.4 - o.x, rz = cz + N[1] * 0.4 - o.z; o.kw = clamp((o.kw || 0) + (rz * ix - rx * iz) / (o.len * o.len * 0.14), -3.6, 3.6); }
      if (a.player || b.player) { const n = a.player ? b : a; if (rel > 1) this.bang(rel, rel > 3 ? "crash" : null); n.angry = this.t + 1; if (rel > 1) setTimeout(() => !this.disposed && sfx.horn(0.7), 500); }
    }
  }
  /* zarbadan keyin mashina boshqaruvsiz sirgʻaladi */
  loose(n) { n.free = this.t; n.kx = (n.kx || 0) - Math.sin(n.yaw) * n.v; n.kz = (n.kz || 0) - Math.cos(n.yaw) * n.v; n.v = 0; }

  /* ---------- boshqa mashinalar ---------- */
  async traffic(init) {
    const p = this.player, W = this.W, R = Math.min(W.R - 40, MOBILE ? 190 : 270), max = MOBILE ? 9 : 22; for (const n of [...this.npcs]) if (!n.own && Math.hypot(n.x - p.x, n.z - p.z) > R + 60) this.removeNpc(n); if (this.npcs.length >= max || this._sp) return;
    const f = [-Math.sin(p.yaw), -Math.cos(p.yaw)]; let q = null; for (let k = 0; k < 14 && !q; k++) { const a = Math.random() * 6.283, d = init ? rnd(25, R) : rnd(R * 0.62, R), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, c = W.near(x, z); if (!c || c.d > 30 || c.e.L < 18 || c.e.r < 2 || (c.e.r < 4 && Math.random() < 0.75)) continue;
      const dir = c.e.ow || Math.random() < 0.5 ? 1 : -1, s = clamp(c.s, c.e.ta + 3, c.e.L - c.e.tb - 3), l = Math.floor(Math.random() * c.e.lanes), P = this.lane(c.e, s, dir, l); if (Math.hypot(P.x - p.x, P.z - p.z) < 22 || this.npcs.some(n => Math.hypot(n.x - P.x, n.z - P.z) < 12)) continue; if (!init && Math.hypot(P.x - p.x, P.z - p.z) < 110 && (P.x - p.x) * f[0] + (P.z - p.z) * f[1] > 0) continue; q = { e: c.e, s, dir, l, P }; }
    if (!q) return; this._sp = true; const big = q.e.r >= 5 && Math.random() < 0.12, nm = big ? ["bus", "truck", "truck_flat"][Math.floor(Math.random() * 3)] : ["sedan", "sedan", "gentra", "gentra", "hatch", "hatch", "suv", "van", "taxi", "sedan", "delivery_van", "suv_luxury"][Math.floor(Math.random() * 12)], o = await makeVehicle(nm); this._sp = false; if (this.disposed) return;
    const D = o.userData.dims, n = { obj: o, nm, e: q.e, s: q.s, dir: q.dir, l: q.l, x: q.P.x, z: q.P.z, yaw: Math.atan2(-q.P.dx, -q.P.dz), dx: q.P.dx, dz: q.P.dz, v: 6, k: rnd(0.8, 1.05), len: D.z, wid: D.x, wheels: o.userData.wheels, brakeMat: o.userData.brakeMat, mass: big ? 7 : 1.25, kx: 0, kz: 0, kw: 0, wait: 0 }; o.position.set(n.x, 0, n.z); o.rotation.order = "YXZ"; o.rotation.y = n.yaw; if (this.L.weather !== "day") headlights(o, { haze: 0.12 }); this.scene.add(o); this.npcs.push(n);
  }
  /* boʻlak oʻrtasi: s — chekka boshidan masofa, dir — yurish tomoni */
  lane(e, s, dir, l) { const q = this.W.at(e, s), i = Math.min(l, e.lanes - 1), o = e.ow ? -e.hw + (i + 0.5) * 2 * e.hw / e.lanes : e.hw * (i + 0.5) / e.lanes, dx = q.dx * dir, dz = q.dz * dir; return { x: q.x - dz * o, z: q.z + dx * o, dx, dz }; }
  next(n) {
    const W = this.W, e = n.e, nd = n.dir > 0 ? e.b : e.a, at = W.at(e, n.dir > 0 ? e.L : 0), hx = at.dx * n.dir, hz = at.dz * n.dir, C = []; for (const f of W.N.get(nd)?.e || []) { if (f === e) continue; const d = f.a === nd ? 1 : -1; if (d < 0 && f.ow) continue; const q = W.at(f, d > 0 ? 0 : f.L), c = q.dx * d * hx + q.dz * d * hz; if (c < -0.6) continue; C.push([(0.15 + Math.max(0, c + 0.2)) * [0.02, 0.05, 0.25, 0.6, 1.4, 2, 2.6][f.r], f, d]); }
    if (!C.length) return e.ow ? null : [e, -n.dir]; let r = Math.random() * C.reduce((a, b) => a + b[0], 0); for (const c of C) if ((r -= c[0]) <= 0) return [c[1], c[2]]; return [C[0][1], C[0][2]];
  }
  drive(n, dt) {
    const W = this.W, p = this.player;
    if (n.free) { // zarba yegan mashina
      const f = Math.exp(-dt * 1.7); n.x += n.kx * dt; n.z += n.kz * dt; n.kx *= f; n.kz *= f; n.yaw += n.kw * dt; n.kw *= Math.exp(-dt * 2.1); this.solid(n); if (!n.own && this.t - n.free > (n.parked ? 60 : 9) && Math.hypot(n.x - p.x, n.z - p.z) > 45) { this.removeNpc(n); return; } n.obj.position.set(n.x, W.onRoad(n.x, n.z) ? 0 : 0.14, n.z); n.obj.rotation.y = n.yaw; n.brakeMat.emissiveIntensity = !n.parked && Math.floor(this.t * 2) % 2 ? 2.5 : 0.2; return; }
    if (!W.E.has(n.e.i) || (n.nx && !W.E.has(n.nx[0].i))) { this.removeNpc(n); return; } // koʻchasi xotiradan olingan
    const e = n.e; let vt = (n.cur ? 5.5 : Math.min(e.lim / KMH, [3.5, 5, 6, 8, 12, 14.5, 16][e.r]) * n.k), rem = 1e9;
    if (!n.cur) { const end = n.dir > 0 ? e.L - e.tb : e.ta, ctl = n.dir > 0 ? e.cb : e.ca; rem = (end - n.s) * n.dir; if (!n.nx) n.nx = this.next(n) || 0; if (!n.nx) { if (rem < 3) { this.removeNpc(n); return; } } else { const q = W.at(n.nx[0], n.nx[1] > 0 ? 0 : n.nx[0].L), c = q.dx * n.nx[1] * n.dx + q.dz * n.nx[1] * n.dz, tv = c > 0.85 ? 13 : 4.6; vt = Math.min(vt, Math.sqrt(tv * tv + 2 * 2.2 * Math.max(0, rem))); }
      let hold = false; const nd = n.dir > 0 ? e.b : e.a, sl = rem - n.len / 2; if (ctl === 2) { const c = W.color(W.N.get(nd)?.sig, n.dx, n.dz, this.t), st = sl - 5.9; if (c !== "g" && st > -1.5 && !(c === "y" && st < n.v * n.v / 7)) { vt = Math.min(vt, Math.sqrt(2 * 3 * Math.max(0, st - 0.4))); hold = true; } }
      else if (ctl === 1 && sl < 16) { const N = W.N.get(nd), busy = [p, ...this.npcs].some(o => o !== n && !o.free && (o.e !== e) && Math.hypot(o.x - N.x, o.z - N.z) < 9 + o.v * 1.7 && ((N.x - o.x) * (o.player ? -Math.sin(o.yaw) : o.dx) + (N.z - o.z) * (o.player ? -Math.cos(o.yaw) : o.dz)) > -3 && o.v > 1); if (busy && n.wait < 7 && sl > -1) { vt = Math.min(vt, Math.sqrt(2 * 3 * Math.max(0, sl - 0.8))); n.wait += dt; hold = true; } else vt = Math.min(vt, 5); }
      if (rem <= 0.05 && n.nx && !hold) { const [f, d] = n.nx, l = Math.min(n.l, f.lanes - 1), s = d > 0 ? f.ta : f.L - f.tb, B = this.lane(f, s, d, l), A = { x: n.x, z: n.z }, L = Math.hypot(B.x - A.x, B.z - A.z); n.cur = L < 0.8 ? null : { A, a: [A.x + n.dx * L * 0.4, A.z + n.dz * L * 0.4], b: [B.x - B.dx * L * 0.4, B.z - B.dz * L * 0.4], B, L: L * 1.08, u: 0 }; Object.assign(n, { e: f, dir: d, l, s, nx: null, wait: 0 }); } }
    // oldindagi mashina, oʻyinchi va piyoda
    let gap = 1e9, gv = 0; const see = (o, r, v) => { const ex = o.x - n.x, ez = o.z - n.z, f = ex * n.dx + ez * n.dz; if (f < 0 || f > 34) return; const lat = Math.abs(-ex * n.dz + ez * n.dx); if (lat > 1.15 + r + f * 0.012) return; const g = f - n.len / 2 - (o.len || 0.6) / 2; if (g < gap) { gap = g; gv = v; } };
    for (const o of this.npcs) if (o !== n) { const c = o.dx * n.dx + o.dz * n.dz; if (o.free || c > 0.35 || o.v < 0.5) see(o, 0.75, o.free ? 0 : Math.max(0, o.v * c)); } see(p, 0.8, Math.max(0, p.v * (-Math.sin(p.yaw) * n.dx - Math.cos(p.yaw) * n.dz))); for (const q of this.peds) if (!q.dead && q.road) see(q, 0.5, 0);
    if (gap < 1e8) { const s = Math.max(0, gap - 2.2); vt = Math.min(vt, Math.sqrt(2 * 4.5 * s) + Math.min(gv, s * 0.5)); if (gap < 3.5 && n.v < 0.4) { n.stuck = (n.stuck || 0) + dt; if (n.stuck > 14 && Math.hypot(n.x - p.x, n.z - p.z) > 60) { this.removeNpc(n); return; } } else n.stuck = 0; }
    const ac = vt > n.v ? 2.3 : -Math.min(8, (n.v - vt) * 3 + 1.5); n.v = Math.max(0, n.v + ac * dt); if (ac > 0) n.v = Math.min(n.v, vt); const st = n.v * dt; let P;
    if (n.cur) { const c = n.cur; c.u += st / c.L; if (c.u >= 1) { n.s += 0; n.cur = null; P = this.lane(n.e, n.s, n.dir, n.l); } else { const u = c.u, w = 1 - u, q = (i, A, a, b, B) => w * w * w * A + 3 * w * w * u * a + 3 * w * u * u * b + u * u * u * B, dq = (A, a, b, B) => 3 * w * w * (a - A) + 6 * w * u * (b - a) + 3 * u * u * (B - b), dx = dq(c.A.x, c.a[0], c.b[0], c.B.x), dz = dq(c.A.z, c.a[1], c.b[1], c.B.z), l = Math.hypot(dx, dz) || 1; P = { x: q(0, c.A.x, c.a[0], c.b[0], c.B.x), z: q(0, c.A.z, c.a[1], c.b[1], c.B.z), dx: dx / l, dz: dz / l }; } }
    else { n.s += st * n.dir; P = this.lane(n.e, n.s, n.dir, n.l); }
    n.x = P.x; n.z = P.z; n.dx = P.dx; n.dz = P.dz; const h = Math.atan2(-P.dx, -P.dz); n.yaw += ang(h - n.yaw) * (1 - Math.exp(-dt * 9)); n.obj.position.set(n.x, 0, n.z); n.obj.rotation.y = n.yaw; n.wheels.forEach(w => { w.rotation.x -= st / 0.33; }); n.brakeMat.emissiveIntensity = ac < -1 || n.v < 0.2 ? 2.4 : 0.2;
  }

  /* ---------- piyodalar ---------- */
  async people() { for (let i = 0; i < (MOBILE ? 5 : 12); i++) { const p = await this.spawnPerson(0, 0, { anim: "walk", name: PEOPLE[i % PEOPLE.length], y: 0.14 }); if (!p) return; this.place(p, true); } }
  place(q, init) {
    const p = this.player; q.dead = false; q.run = 0; for (let i = 0; i < 12; i++) { const a = Math.random() * 6.283, d = init ? rnd(8, 70) : rnd(55, 90), c = this.W.near(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d); if (!c || c.e.r < 2 || c.d > 40 || c.e.L < 20) continue; q.e = c.e; q.s = c.s; q.dir = Math.random() < 0.5 ? 1 : -1; q.sd = Math.random() < 0.5 || c.e.r > 4 ? 1 : -1; q.o = c.e.hw + (c.e.r > 3 ? 2.1 : 0.7); const P = this.W.at(q.e, q.s); q.x = P.x - P.dz * q.o * q.sd; q.z = P.z + P.dx * q.o * q.sd; if (!this.W.walls(q.x, q.z).some(w => { const ux = w.bx - w.ax, uz = w.bz - w.az, l = ux * ux + uz * uz, t = l ? clamp(((q.x - w.ax) * ux + (q.z - w.az) * uz) / l, 0, 1) : 0; return Math.hypot(q.x - w.ax - ux * t, q.z - w.az - uz * t) < 0.4; }) && !this.W.onRoad(q.x, q.z)) break; }
    q.obj.position.set(q.x, 0.14, q.z); q.obj.rotation.set(0, 0, 0); q.vy = 0; q.ud.play("walk");
  }
  walk(q, dt) {
    const p = this.player, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < 80) q.ud.mixer.update(dt); if (!q.e) return;
    if (q.dead) { q.vy -= 9.8 * dt; q.obj.position.y = Math.max(0.05, q.obj.position.y + q.vy * dt); if (q.obj.position.y <= 0.05) { q.vy = 0; q.vx *= 0.86; q.vz *= 0.86; } q.x += q.vx * dt; q.z += q.vz * dt; q.obj.position.x = q.x; q.obj.position.z = q.z; if (this.t - q.dead > 8 && d > 40) this.place(q); return; }
    if (d > 110) { this.place(q); return; }
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw), f = -dx * s - dz * c, l = dx * c - dz * s; // mashinaga nisbatan old va yon
    if (!p.foot && p.v > 3 && f > 0 && f < p.v * 1.3 + 3 && Math.abs(l) < p.wid / 2 + 0.9 && !q.run) { q.run = this.t + 1.3; const g = l >= 0 ? 1 : -1; q.vx = c * g * 4.4; q.vz = -s * g * 4.4; q.ud.play("sprint", 0.08); }
    if (!p.foot && Math.abs(l) < p.wid / 2 + 0.2 && Math.abs(f) < p.len / 2 + 0.2 && Math.max(p.v, p.back) > 1.5) { q.dead = this.t; q.ud.play("die", 0.05, true); q.vx = -s * p.v * 0.6 + c * Math.sign(l) * 1.5; q.vz = -c * p.v * 0.6 - s * Math.sign(l) * 1.5; q.vy = 2.6; p.v *= 0.8; sfx.crash(); this.shake = 0.5; this.hits++; this.rule("ped", "hushyor boʻling", 3); return; }
    if (q.run) { q.x += q.vx * dt; q.z += q.vz * dt; if (this.t > q.run) { q.run = 0; q.back = 1; q.ud.play("walk"); } }
    else { q.s += q.dir * 1.15 * dt; if (q.s < q.e.ta + 1 || q.s > q.e.L - q.e.tb - 1) { q.dir *= -1; q.s = clamp(q.s, q.e.ta + 1.1, Math.max(q.e.ta + 1.2, q.e.L - q.e.tb - 1.1)); } const P = this.W.at(q.e, q.s), X = P.x - P.dz * q.o * q.sd, Z = P.z + P.dx * q.o * q.sd, m = Math.hypot(X - q.x, Z - q.z); const k = Math.min(1, 1.5 * dt / Math.max(m, 1e-3)); q.vx = (X - q.x) * k / dt || 0; q.vz = (Z - q.z) * k / dt || 0; q.x += (X - q.x) * k; q.z += (Z - q.z) * k; }
    q.road = this.W.onRoad(q.x, q.z); q.obj.position.set(q.x, q.road ? 0 : 0.14, q.z); if (Math.abs(q.vx) + Math.abs(q.vz) > 0.05) { const h = Math.atan2(-q.vx, -q.vz); q.obj.rotation.y += ang(h - q.obj.rotation.y) * (1 - Math.exp(-dt * 10)); }
  }

  /* ---------- qoidalar ---------- */
  laws(dt) {
    const p = this.player, W = this.W, hx = -Math.sin(p.yaw), hz = -Math.cos(p.yaw), q = this._nr = W.near(p.x, p.z, hx, hz); if (!q) { this.limit = 60; this.street = ""; return; }
    const e = q.e, on = q.d < e.hw + 0.4, al = q.dx * hx + q.dz * hz, dir = al >= 0 ? 1 : -1; if (on) { this.limit = e.lim; if (e.name) this.street = e.name; else if (e !== this._le) this.street = e.r >= 2 ? "Mahalla koʻchasi" : ""; }
    // qizil chiroq: toʻxtash chizigʻini kesish
    { const c = dir > 0 ? e.cb : e.ca, r = (dir > 0 ? e.L - e.tb - q.s : q.s - e.ta) - p.len / 2 - 5.1; if (on && c === 2 && Math.abs(al) > 0.8 && !(e.ow && dir < 0)) { const nd = W.N.get(dir > 0 ? e.b : e.a), cl = W.color(nd.sig, hx, hz, this.t); this.light = r < 90 && r > -3 ? { c: cl, d: Math.max(0, Math.round(r)) } : null; if (this._lr && this._lr.e === e && this._lr.r > 0 && r <= 0 && p.v > 1.5 && (cl === "r" || cl === "ry")) this.rule("red", "", 6); this._lr = { e, r }; } else { this.light = null; this._lr = null; } }
    // tezlik
    const ov = p.v * KMH - this.limit; this._ov = on && ov > 8 ? (this._ov || 0) + dt : 0; if (this._ov > 2.5) { this._ov = 0; this.rule("speed", `${Math.round(p.v * KMH)} km/soat, ruxsat ${this.limit}`, 14, ov > 40 ? "speed40p" : ov > 20 ? "speed40" : "speed20"); }
    // qarama-qarshi boʻlak
    const mid = q.s > e.ta + 6 && q.s < e.L - e.tb - 6, wr = on && mid && e.r >= 4 && p.v > 3 && Math.abs(al) > 0.85 && (e.ow ? dir < 0 : q.off * dir < -0.9); this._wr = wr ? (this._wr || 0) + dt : 0; if (this._wr > 2.2) { this._wr = 0; this.rule(e.ow ? "ow" : "onc", "", 14); }
    // trotuar
    this._tr = p.off && p.v > 4 && e.r >= 4 && q.d < e.hw + 5 ? (this._tr || 0) + dt : 0; if (this._tr > 1.6) { this._tr = 0; this.rule("walk", "piyodalarga yoʻl bering", 18); }
    // burilish chirogʻi
    if (on && Math.abs(al) > 0.9 && mid) { const h = Math.atan2(hz, hx); if (this._le && this._le !== e && this._lh != null) { const t = ang(h - this._lh); if (Math.abs(t) > 0.9 && Math.abs(t) < 2.3 && e.r >= 3) { const dr = Math.sign(t); if (!(this.signal === dr || (this.t - (p.signalUsed ?? -9) < 9 && p.lastSignal === dr))) this.rule("sig", "", 10); this.signal = 0; } } this._le = e; this._lh = h; }
  }
  /* salon koʻzgusi: orqa tomon har uch kadrda bir marta kichik oʻlchamda chiziladi */
  render(dt) {
    if (this._in && this.salon && !MOBILE && (this._mk = (this._mk || 0) + 1) % 3 === 1) {
      const r = this.renderer, p = this.player; this.mrt ??= new THREE.WebGLRenderTarget(448, 118, { type: THREE.HalfFloatType, samples: 0 }); this.mcam ??= new THREE.PerspectiveCamera(17, 448 / 118, 0.5, 320); if (this.salon.mt !== this.mrt) { this.salon.mt = this.mrt; const t = this.mrt.texture; t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; this.salon.setMirror(t); }
      const s = Math.sin(p.yaw), c = Math.cos(p.yaw), k = p.len / 2 + 0.1; this.mcam.position.set(p.x + s * k, 1.25, p.z + c * k); this.mcam.lookAt(p.x + s * 40, 0.9, p.z + c * 40); const o = p.obj.visible, tm = r.toneMapping, sh = r.shadowMap.autoUpdate; p.obj.visible = false; r.toneMapping = THREE.NoToneMapping; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.mrt); r.render(this.scene, this.mcam); r.setRenderTarget(null); r.toneMapping = tm; r.shadowMap.autoUpdate = sh; p.obj.visible = o;
    }
    super.render(dt);
  }
  footCam(dt) {
    const p = this.player, c = this.camera.position; this._cam = p.yaw + ang((this._cam ?? p.yaw) - p.yaw) * Math.exp(-dt * 6); const S = Math.sin(this._cam), C = Math.cos(this._cam), v = this.view || 0; if (v === 1) { c.set(p.x + S * 6, 14, p.z + C * 6); this.camera.lookAt(p.x, 1, p.z); this._look = null; return; }
    let R = v === 2 ? 2.2 : 4; for (let r = 0.4; r <= R; r += 0.3) if (this.blocked(p.x + S * r, p.z + C * r, 0.12)) { R = Math.max(0.7, r - 0.35); break; } this._fr = Math.min(R, (this._fr ?? R) + dt * 3); c.set(p.x + S * this._fr + C * 0.45, p.y + 1.95 + this._fr * 0.08, p.z + C * this._fr - S * 0.45); this.camera.lookAt(p.x - S * 5 + C * 0.3, p.y + 1.15, p.z - C * 5 - S * 0.3); this._look = null; this._near = 0; this._ck = 1;
  }
  updateCamera(dt, snap) {
    if (this.state === "ready" && !this.debugCam) { const p = this.player, a = performance.now() / 9000 + 0.7, R = Math.max(6, p.len * 1.25), c = this.camera; c.position.set(p.x + Math.sin(p.yaw + a) * R, 1.9 + p.len * 0.12, p.z + Math.cos(p.yaw + a) * R); c.lookAt(p.x, 0.85, p.z); this._look = null; return; }
    if (this.state === "pause") return; if (this.player.foot && !this.debugCam) { this.footCam(dt, snap); return; } if (this.view === 2 && !this.salon) this.view = 0; const p = this.player; if (this.debugCam) return; this._cam = p.yaw + ang((this._cam ?? p.yaw) - p.yaw); super.updateCamera(dt, snap);
    // uzun mashinada kamera uzoqroq, devor orqasiga oʻtib ketmasin
    if (!this.view) { const c = this.camera.position; if (p.len > 6) { const s = Math.sin(this._cam), k = Math.cos(this._cam); c.x += s * 5; c.z += k * 5; c.y += 1.6; this.camera.lookAt(this._look); } const dx = c.x - p.x, dz = c.z - p.z; let t = 1; for (let i = 2; i <= 12; i++) { const X = p.x + dx * i / 12, Z = p.z + dz * i / 12; for (const w of this.W.walls(X, Z)) { if (w.r) continue; const ux = w.bx - w.ax, uz = w.bz - w.az, den = dx * uz - dz * ux; if (Math.abs(den) < 1e-6) continue; const a = ((w.ax - p.x) * uz - (w.az - p.z) * ux) / den, b = ((w.ax - p.x) * dz - (w.az - p.z) * dx) / den; if (a > 0.05 && a < t && b >= 0 && b <= 1) t = a; } } if (t < 1) { const k = Math.max(0.25, t - 0.06); this._ck = Math.min(this._ck ?? 1, k); } this._ck = Math.min(1, (this._ck ?? 1) + dt * 0.7); if (this._ck < 1) { c.x = p.x + dx * this._ck; c.z = p.z + dz * this._ck; c.y += (1 - this._ck) * 1.4; this.camera.lookAt(this._look); } }
  }
  hud(force) {
    if (!this.hooks.onHud || (!force && this.t - (this._hudT || 0) < 0.08)) return; this._hudT = this.t; const p = this.player; this.hooks.onHud({ speed: Math.round((p.v || p.back) * KMH), limit: this.limit, street: this.street, light: this.light, signal: this.signal, msgs: this.msgs.map(m => ({ t: m.t, kind: m.kind })), sum: this.sum, n: this.log.length, flash: this.flash, state: this.state, dent: this.dent || 0, foot: !!p.foot, can: p.foot ? (this.nearCar && !p.down ? "kir" : null) : Math.max(p.v, p.back) < 1.5 ? "chiq" : null, goal: this.goal ? Math.round(Math.hypot(this.goal.x - p.x, this.goal.z - p.z)) : null }); this.map?.();
  }
  /* Navigator: xaritada bosilgan joygacha eng qisqa ruxsat etilgan yoʻl */
  async setGoal(x, z) {
    this.goal = this.path = null; this.pathL = 0; const n = this._gn = (this._gn || 0) + 1, W = this.W; if (x == null) { W.pin = null; return; }
    W.pin = W.blkAt(x, z); try { await W.blk(W.pin); } catch { /* faqat katta yoʻllar boʻyicha */ } if (n !== this._gn || this.disposed) return;
    for (const r of [0, 4]) { let b = null; for (const e of W.E.values()) { if (e.r < r || Math.abs(e.P[0][0] - x) > 6000 || Math.abs(e.P[0][1] - z) > 6000) continue; for (let i = 0; i <= 4; i++) { const q = W.at(e, e.L * i / 4), d = Math.hypot(q.x - x, q.z - z) + (e.r < 2 ? 12 : 0); if (!b || d < b.d) b = { d, e, x: q.x, z: q.z, s: e.L * i / 4 }; } } if (!b) continue; this.goal = { x: b.x, z: b.z, e: b.e, s: b.s }; this.route(); if (this.path) return; }
  }
  nearest(x, z) { let b = null; for (const e of this.W.E.values()) for (const k of [0, 0.5, 1]) { const q = this.W.at(e, e.L * k), d = Math.hypot(q.x - x, q.z - z); if (!b || d < b.d) b = { d, e, s: e.L * k, dx: q.dx, dz: q.dz }; } return b; }
  route() {
    const G = this.goal, W = this.W, p = this.player, q = W.near(p.x, p.z, -Math.sin(p.yaw), -Math.cos(p.yaw)) || this.nearest(p.x, p.z); if (!G || !q) return; const D = new Map(), F = new Map(), dd = i => D.get(i) ?? 1e12, Q = [], push = (d, i) => { let k = Q.length; Q.push([d, i]); while (k) { const u = (k - 1) >> 1; if (Q[u][0] <= Q[k][0]) break; [Q[u], Q[k]] = [Q[k], Q[u]]; k = u; } }, pop = () => { const t = Q[0], l = Q.pop(); if (Q.length) { Q[0] = l; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= Q.length) break; if (c + 1 < Q.length && Q[c + 1][0] < Q[c][0]) c++; if (Q[c][0] >= Q[k][0]) break; [Q[c], Q[k]] = [Q[k], Q[c]]; k = c; } } return t; };
    const al = -q.dx * Math.sin(p.yaw) - q.dz * Math.cos(p.yaw), set = (i, d) => { if (d < dd(i)) { D.set(i, d); push(d, i); } }; set(q.e.b, q.e.L - q.s + (al < 0 ? 40 : 0)); if (!q.e.ow) set(q.e.a, q.s + (al > 0 ? 40 : 0)); const K = [0, 2.2, 1.5, 1.35, 1.1, 1, 1];
    while (Q.length) { const [d, i] = pop(); if (d > dd(i)) continue; if (i === G.e.a) break; for (const e of W.N.get(i)?.e || []) { const j = e.a === i ? e.b : e.ow ? -1 : e.a; if (j < 0) continue; const nd = d + e.L * K[e.r]; if (nd < dd(j)) { D.set(j, nd); F.set(j, e.i); push(nd, j); } } }
    if (dd(G.e.a) > 1e11) { this.path = null; return; } const P = [[G.x, G.z]]; let i = G.e.a, L = G.s; for (let j = G.e.P.length - 1; j >= 0; j--) if (G.e.D[j] < G.s) P.push(G.e.P[j]); while (F.has(i)) { const e = W.E.get(F.get(i)); L += e.L; const l = e.b === i ? [...e.P].reverse() : e.P; P.push(...l); i = e.b === i ? e.a : e.b; } P.push([p.x, p.z]); this.path = P.reverse(); this.pathL = L;
  }
  /* yaqin atrofdagi katta yoʻlga qaytarish */
  rescue() { const p = this.player, W = this.W; let b = null; for (const e of W.E.values()) { if (e.r < 4 || e.L < 30) continue; const q = W.at(e, e.L / 2), d = Math.hypot(q.x - p.x, q.z - p.z); if (!b || d < b.d) b = { d, e }; } const P = this.lane(b.e, b.e.L / 2, 1, 0); Object.assign(p, { x: P.x, z: P.z, yaw: Math.atan2(-P.dx, -P.dz), v: 0, back: 0, kx: 0, kz: 0, kw: 0, w: 0 }); this._cam = p.yaw; this.dent = 0; for (const n of [...this.npcs]) if (Math.hypot(n.x - p.x, n.z - p.z) < 9) this.removeNpc(n); }
}

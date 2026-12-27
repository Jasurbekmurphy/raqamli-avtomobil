// KM.17 3D yoʻl simulyatori: har bir xatoning oqibati koʻrsatiladi.
// Koordinatalar: oʻyinchi -Z yoʻnalishida harakatlanadi, d = -z (start chizigʻidan masofa). Oʻng tomonlama harakat.
import * as THREE from "three";
import { makeVehicle, makePerson, makeStatic, preload, CARS, BIG, BUILDINGS, TREES, PEOPLE } from "./assets.js";
import { signTexture, surfaceTextures } from "./textures.js";
import { sfx, engineSound, engineUpdate, audioCtx } from "./audio.js";
import { VIOL } from "./rules.js";

const W = 3.5;               // boʻlak kengligi
const KMH = 3.6;
const DIRS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
const HEAD = { N: 0, S: Math.PI, E: -Math.PI / 2, W: Math.PI / 2 };

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const MAT = {};
function mat(key, make) { return MAT[key] || (MAT[key] = make()); }
const white = () => mat("white", () => new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.6 }));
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
    r.setPixelRatio(Math.min(window.devicePixelRatio, this.demo ? 1.5 : 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.outputColorSpace = THREE.SRGBColorSpace;
    const sc = this.scene = new THREE.Scene();
    const rain = this.L.weather === "rain";
    const sky = rain ? 0x8e99a6 : 0xa9d4f5;
    sc.background = new THREE.Color(sky);
    sc.fog = new THREE.Fog(sky, 90, rain ? 210 : 330);
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.1, 600);
    const hemi = new THREE.HemisphereLight(0xdfefff, 0x5b6b4a, rain ? 1.4 : 1.25); sc.add(hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xfff1dc, rain ? 1.1 : 2.4);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    const sh = sun.shadow.camera; sh.left = -45; sh.right = 45; sh.top = 45; sh.bottom = -45; sh.near = 1; sh.far = 160;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    sc.add(sun); sc.add(sun.target);
    await preload(undefined, onProgress);
    if (this.disposed) return;
    await this.buildWorld();
    await this.buildFeatures();
    this.player = await this.makePlayer();
    this.resize();
    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize);
    this.state = this.demo ? "drive" : "ready";
    this.updateCamera(1, true);
    this.render();
    this.loop();
  }

  resize() {
    const c = this.canvas; const w = c.clientWidth || 800, h = c.clientHeight || 450;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 72 : 58; this.camera.updateProjectionMatrix();
  }

  start() {
    if (this.state !== "ready") return;
    audioCtx(); engineSound(true);
    this.state = "drive";
    if (this.L.belt && !this.belt) this.msg("Avval xavfsizlik kamarini taqing — B tugmasi yoki 🔒 belgisi", "warn", 5);
  }

  dispose() {
    this.disposed = true; cancelAnimationFrame(this.raf);
    engineSound(false);
    window.removeEventListener("resize", this._onResize);
    if (this.renderer) {
      this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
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
    const tx = surfaceTextures();
    const rain = this.L.weather === "rain";
    const zA = 60, zB = -(len + 140), roadLen = zA - zB, zMid = (zA + zB) / 2;
    // yer
    const g = tx.grass.clone(); g.needsUpdate = true; g.repeat.set(60, roadLen / 8);
    const ground = flat(500, roadLen + 200, new THREE.MeshStandardMaterial({ map: g, roughness: 1 }), -0.02);
    ground.position.z = zMid; sc.add(ground);
    // yoʻl qoplamasi
    const a = tx.asphalt.clone(); a.needsUpdate = true; a.repeat.set(this.roadHalf / 2, roadLen / 4);
    this.roadMat = new THREE.MeshStandardMaterial({ map: a, roughness: rain ? 0.35 : 0.92, metalness: rain ? 0.25 : 0 });
    const road = flat(this.roadHalf * 2, roadLen, this.roadMat, 0); road.position.z = zMid; sc.add(road);
    // kesishmalar (koʻndalang yoʻllar)
    this.cross = (this.L.features || []).filter(f => ["light", "stop", "yield", "regulator", "junction"].includes(f.type)).map(f => f.d);
    this.rails = (this.L.features || []).filter(f => f.type === "rail").map(f => f.d);
    const crossHalf = W + 0.6;
    for (const d of this.cross) {
      const cr = flat(500, crossHalf * 2, this.roadMat, 0.004); cr.position.z = -d; sc.add(cr);
      // koʻndalang yoʻl chiziqlari
      for (let x = -240; x < 240; x += 9) {
        if (Math.abs(x) < this.roadHalf + 2) continue;
        const m = flat(3, 0.15, white(), 0.016); m.position.set(x, 0.016, -d); sc.add(m);
      }
    }
    const inCross = (d, pad = 0) => this.cross.some(c => Math.abs(c - d) < crossHalf + pad) || this.rails.some(c => Math.abs(c - d) < 4 + pad);
    this.inCross = inCross; this.crossHalf = crossHalf;
    // chiziqlar
    const step = 0.5;
    const edge = this.nL * W;
    const lineMesh = (x, d0, d1, wdt = 0.15) => { const m = flat(wdt, d1 - d0, white(), 0.014); m.position.set(x, 0.014, -(d0 + d1) / 2); sc.add(m); };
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
    for (let d = -60; d < len + 140; d += step) {
      const tp = inCross(d) ? null : this.centerAt(d);
      if (tp !== segType) { flush(d); segStart = d; segType = tp; }
    }
    flush(len + 140);
    // boʻlaklar orasidagi va chekka chiziqlar
    for (let side of [1, -1]) {
      for (let i = 1; i < this.nL; i++) {
        for (let d = -60; d < len + 140; d += 9) { if (!inCross(d) && !inCross(d + 3)) lineMesh(side * i * W, d, d + 3); }
      }
      let s0 = -60;
      for (let d = -60; d <= len + 140; d += step) {
        const c = inCross(d);
        if (c && s0 != null) { lineMesh(side * (edge + 0.1), s0, d, 0.12); s0 = null; }
        else if (!c && s0 == null) s0 = d;
      }
      if (s0 != null) lineMesh(side * (edge + 0.1), s0, len + 140, 0.12);
    }
    // trotuarlar
    const sw = tx.sidewalk.clone(); sw.needsUpdate = true;
    const swMat = new THREE.MeshStandardMaterial({ map: sw, roughness: 0.95 });
    const curbMat = mat("curb", () => new THREE.MeshStandardMaterial({ color: 0xb9b6ae, roughness: 0.8 }));
    const swW = 4;
    for (const side of [1, -1]) {
      let s0 = -60;
      const put = (d0, d1) => {
        if (d1 - d0 < 1) return;
        const t2 = sw.clone(); t2.needsUpdate = true; t2.repeat.set(1, (d1 - d0) / 4);
        const m = new THREE.Mesh(new THREE.BoxGeometry(swW, 0.16, d1 - d0), new THREE.MeshStandardMaterial({ map: t2, roughness: 0.95 }));
        m.position.set(side * (this.roadHalf + swW / 2), 0.08, -(d0 + d1) / 2); m.receiveShadow = true; sc.add(m);
        const c = box(0.25, 0.2, d1 - d0, curbMat); c.position.set(side * (this.roadHalf + 0.12), 0.1, -(d0 + d1) / 2); sc.add(c);
      };
      for (let d = -60; d <= len + 140; d += step) {
        const c = this.cross.some(x => Math.abs(x - d) < crossHalf);
        if (c && s0 != null) { put(s0, d); s0 = null; } else if (!c && s0 == null) s0 = d;
      }
      if (s0 != null) put(s0, len + 140);
    }
    swMat.dispose();
    // binolar va daraxtlar
    const jobs = [];
    const bx = this.roadHalf + swW + 1;
    for (const side of [1, -1]) {
      let d = -50 + R() * 10;
      while (d < len + 130) {
        const wdt = 12 + R() * 8;
        if (!inCross(d, 10) && !inCross(d + wdt, 10) && !(this.L.open && d > this.L.open[0] && d < this.L.open[1])) {
          const nm = pick(R, BUILDINGS);
          const sky = nm.startsWith("sky");
          const dd = d + wdt / 2, sd = side;
          jobs.push(makeStatic(nm, sky ? 14 : wdt * 0.9).then(o => {
            o.position.set(sd * (bx + o.userData.size.x / 2 + R() * 3), 0, -dd);
            o.rotation.y = sd > 0 ? -Math.PI / 2 : Math.PI / 2;
            const s = o.userData.size; o.position.x = sd * (bx + Math.max(s.x, s.z) / 2 + 0.5);
            sc.add(o);
          }));
        }
        d += wdt + 2 + R() * 6;
      }
      for (let d2 = -40; d2 < len + 130; d2 += 14 + R() * 10) {
        if (inCross(d2, 4)) continue;
        const nm = pick(R, TREES), dd = d2, sd = side;
        jobs.push(makeStatic(nm, 5 + R() * 2.5, "y").then(o => { o.position.set(sd * (this.roadHalf + swW - 0.8), 0.16, -dd); sc.add(o); }));
      }
    }
    await Promise.all(jobs);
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
    // yomgʻir
    if (rain) {
      const n = 2500, gpos = new Float32Array(n * 6);
      for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 60, y = Math.random() * 25, z = (Math.random() - 0.5) * 60; gpos.set([x, y, z, x + 0.05, y - 0.6, z], i * 6); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(gpos, 3));
      this.rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xc8d4e2, transparent: true, opacity: 0.45 }));
      sc.add(this.rain);
    }
  }

  /* ---------- oʻyinchi ---------- */
  async makePlayer() {
    const o = await makeVehicle(this.L.playerCar || "hatchback_sports", 4.2);
    o.position.set(this.laneX(0), 0, 0);
    this.scene.add(o);
    // burilish koʻrsatkichlari
    const sm = new THREE.MeshStandardMaterial({ color: 0x553300, emissive: 0xffa000, emissiveIntensity: 0 });
    const dims = o.userData.dims; const sig = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const b = box(0.14, 0.1, 0.1, sx < 0 ? sm : sm.clone()); b.castShadow = false;
      b.position.set(sx * dims.x * 0.47, dims.y * 0.42, sz * dims.z * 0.49); o.add(b); sig.push({ sx, m: b.material });
    }
    const p = { obj: o, x: this.laneX(0), z: 0, v: (this.L.startSpeed || 0) / KMH, lane: 0, len: dims.z, wid: dims.x, dir: "N", sig, yaw: 0, wheels: o.userData.wheels, brakeMat: o.userData.brakeMat, player: true, signalUsed: 0, laneTimer: 0 };
    return p;
  }

  setKey(k, v) { this.keys[k] = v ? 1 : 0; }
  steer(dir) {
    if (this.state !== "drive" || this.auto) return;
    const p = this.player;
    const nl = clamp(p.lane + dir, -this.nL, this.nL - 1);
    if (nl === p.lane) return;
    if (p.v < 0.5) { this.msg("Joyidan qoʻzgʻalmay turib qator oʻzgartirib boʻlmaydi", "info", 2); return; }
    const signaled = this.signal === dir || (this.t - p.signalUsed < 4 && p.lastSignal === dir);
    if (!signaled && !this.demo) this.warn("noSignal");
    const from = p.lane;
    p.lane = nl;
    // markaz chizigʻini kesib oʻtish
    if ((from >= 0) !== (nl >= 0)) this.onCenterCross(from >= 0 && nl < 0);
    // bir xil yoʻnalishdagi boʻlaklar orasidagi uzluksiz chiziq
    if (this.L.laneSolid && from >= 0 && nl >= 0) this.addFine("oncomingFine", "marking");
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
    const o = await makeVehicle(name, opt.len || (opt.big || BIG.includes(name) ? 7.5 : 4.3));
    if (this.disposed) return null;
    const [dx, dz] = DIRS[dir];
    // laneOff: yoʻnalishning oʻng tomonidagi siljish (musbat)
    const rx = -dz, rz = dx; // oʻng vektor
    const n = { obj: o, dir, dx, dz, x: 0, z: 0, v, vt: opt.vt ?? v, len: o.userData.dims.z, wid: o.userData.dims.x, wheels: o.userData.wheels, brakeMat: o.userData.brakeMat, ...opt };
    n.x = dx * s + rx * laneOff + (opt.ox || 0); n.z = dz * s + rz * laneOff + (opt.oz || 0);
    n.laneOff = laneOff;
    o.position.set(n.x, 0, n.z); o.rotation.y = HEAD[dir];
    this.scene.add(o); this.npcs.push(n);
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
    const nm = opt.name || pick(Math.random, PEOPLE);
    const o = await makePerson(nm, opt.h || 1.75);
    if (this.disposed) return null;
    o.position.set(x, opt.y ?? 0.16, z);
    this.scene.add(o);
    const p = { obj: o, x, z, vx: 0, vz: 0, ...opt, ud: o.userData };
    o.userData.play(opt.anim || "idle");
    this.peds.push(p);
    return p;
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
    if (n.siren) { const on = Math.floor(this.t * 6) % 2; n.siren[0].emissiveIntensity = on ? 3 : 0.1; n.siren[1].emissiveIntensity = on ? 0.1 : 3; }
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
  answer(i) {
    const f = this.decisionF; if (!f) return;
    const o = f.options[i];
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
    this.updateCamera(Math.min(0.05, (now - (this.lastC || now)) / 1000)); this.lastC = now;
    this.render();
  };

  render() { this.renderer.render(this.scene, this.camera); }

  update(dt) {
    this.t += dt;
    const p = this.player;
    if (this.state === "crash") {
      if (this.t - this.crashT > 0.6) this.timeScale = Math.min(1, this.timeScale + dt * 0.8);
    }
    // ---- oʻyinchi boshqaruvi ----
    if (!p.crashed) {
      let thr = this.keys.gas, brk = this.keys.brake;
      if (this.state === "crash") { thr = 0; brk = 1; }
      else if (this.auto) [thr, brk] = this.autopilot(dt);
      const wet = this.features.some(f => f.type === "wet" && -p.z > f.d && -p.z < f.d + f.len) || this.L.weather === "rain";
      const bmax = wet ? 3.6 : 7.5;
      const amax = p.v < 14 ? 3.2 : 2.0;
      let a = thr * amax - brk * bmax - (0.25 + 0.0012 * p.v * p.v) * (thr ? 0.4 : 1);
      p.v = clamp(p.v + a * dt, 0, (this.L.maxSpeed || 110) / KMH);
      p.braking = brk > 0.1;
      if (brk > 0.5 && p.v > 12 && !p._sk) { p._sk = true; sfx.brakes(); } if (brk < 0.1) p._sk = false;
      if (thr || p.v > 0.3) { if (!this.belt && this.L.belt && !this._beltWarned && p.v > 1) { this._beltWarned = true; this.msg("🔔 Kamar taqilmagan! (B)", "warn", 4); sfx.bell(); } }
      if (!this.belt && this.L.belt && p.v > 1) this.unbelted = true;
      // yon harakat
      const tx = this.laneX(p.lane);
      const ls = clamp(p.v * 0.2, 0, 3.2);
      const dx = clamp(tx - p.x, -ls * dt, ls * dt);
      p.x += dx; p.yaw = THREE.MathUtils.lerp(p.yaw, -Math.atan2(dx / Math.max(dt, 1e-4), Math.max(p.v, 1)) , 0.15);
      p.z -= p.v * dt;
      if (Math.abs(tx - p.x) < 0.05 && this.signal && Math.abs(dx) < 1e-4 && this._chg) { this.signal = 0; this._chg = false; }
      if (Math.abs(dx) > 1e-4) this._chg = true;
      engineUpdate(p.v, thr);
    } else {
      p.x += p.cvx * dt; p.z += p.cvz * dt; p.obj.rotation.y += p.spin * dt;
      p.cvx *= Math.pow(0.3, dt); p.cvz *= Math.pow(0.3, dt); p.spin *= Math.pow(0.35, dt);
      if (p.lift) { p.liftv = (p.liftv ?? p.lift) - 9.8 * dt; p.lifty = Math.max(0, (p.lifty || 0) + p.liftv * dt); p.obj.position.y = p.lifty; if (p.lifty > 0) p.obj.rotation.z += p.roll * dt; }
    }
    p.obj.position.x = p.x; p.obj.position.z = p.z;
    if (!p.crashed) p.obj.rotation.y = p.yaw;
    p.wheels.forEach(w => { w.rotation.x -= p.v * dt / 0.33; });
    p.brakeMat.emissiveIntensity = p.braking ? 2.4 : 0.15;
    const blink = Math.floor(this.t * 3) % 2 === 0;
    p.sig.forEach(s => { s.m.emissiveIntensity = this.signal && Math.sign(s.sx) === this.signal && blink ? 3 : 0; });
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
        const hx = Math.abs(ped.x - p.x) < p.wid / 2 + 0.25, hz = Math.abs(ped.z - p.z) < p.len / 2 + 0.25;
        if (hx && hz && p.v > 0.8) { this.crash(ped, "person"); break; }
      }
    }
    // NPC-NPC (oqibat sahnasida)
    // ---- marra ----
    if (this.state === "drive" && -p.z >= this.length) {
      if (this.demo) { this.resetDemo(); }
      else if (!this.pendingViolation) this.finish(true);
    }
    if (this.rain) this.rain.position.set(p.x, 0, p.z - 10), this.rain.material.opacity = 0.4;
    this.sun.position.set(p.x + 30, 60, p.z + 20); this.sun.target.position.set(p.x, 0, p.z - 10);
    this.shake = Math.max(0, this.shake - dt * 1.2);
    this.flash = Math.max(0, this.flash - dt * 1.5);
    if (this.msgs.length && this.msgs[0].until < this.t) this.msgs = this.msgs.filter(m => m.until >= this.t);
    this.hud();
  }

  hitTest(a, b) {
    const ad = a.player ? [0, -1] : [a.dx, a.dz], bd = [b.dx, b.dz];
    const ahx = Math.abs(ad[0]) > 0.5 ? a.len / 2 : a.wid / 2, ahz = Math.abs(ad[0]) > 0.5 ? a.wid / 2 : a.len / 2;
    const bhx = Math.abs(bd[0]) > 0.5 ? b.len / 2 : b.wid / 2, bhz = Math.abs(bd[0]) > 0.5 ? b.wid / 2 : b.len / 2;
    return Math.abs(a.x - b.x) < ahx + bhx - 0.1 && Math.abs(a.z - b.z) < ahz + bhz - 0.1;
  }

  updatePed(ped, dt) {
    ped.ud.mixer.update(dt);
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
    let vt = (this.limit - 8) / KMH;
    if (A.mode === "doom") vt = A.v;
    else if (A.mode === "go") vt = Math.max(13, p.v);
    else if (A.mode === "slow") vt = 5;
    if (A.mode === "smart" || A.mode === "stop" || A.mode === "slow") {
      const fake = { x: p.x, z: p.z, dx: 0, dz: -1, len: p.len, wid: p.wid, v: p.v, player: true };
      let [gap] = this.obstacleAheadP(fake);
      if (gap < Infinity) { const safe = Math.max(0, gap - 2.2); vt = Math.min(vt, Math.sqrt(2 * 4.5 * safe)); }
    }
    const e = vt - p.v;
    return e > 0.2 ? [clamp(e * 0.6, 0, 1), 0] : e < -0.2 ? [0, clamp(-e * 0.5, 0, 1)] : [0, 0];
  }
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
    let pos, look;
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
      const v = this.view || 0;
      if (v === 1) { pos = new THREE.Vector3(p.x, 26, p.z + 14); look = new THREE.Vector3(p.x, 0, p.z - 14); }
      else if (v === 2) { pos = new THREE.Vector3(p.x - 0.35, 1.25, p.z - 0.2); look = new THREE.Vector3(p.x - 0.35, 1.1, p.z - 20); }
      else { pos = new THREE.Vector3(p.x * 0.8, 3.6, p.z + 8.2); look = new THREE.Vector3(p.x * 0.85, 1.2, p.z - 12); }
    }
    const k = snap ? 1 : 1 - Math.pow(0.0015, dt);
    cam.position.lerp(pos, (this.view === 2 && this.state === "drive") ? 1 : k);
    if (this.shake > 0) cam.position.add(new THREE.Vector3((Math.random() - 0.5) * this.shake * 0.6, (Math.random() - 0.5) * this.shake * 0.6, 0));
    this._look = this._look ? this._look.lerp(look, (this.view === 2 && this.state === "drive") ? 1 : k) : look;
    cam.lookAt(this._look);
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
      speed: Math.round(p.v * KMH), limit: this.limit, d: Math.round(d), len: this.length, belt: this.belt, needBelt: !!this.L.belt,
      signal: this.signal, msgs: this.msgs.map(m => ({ t: m.t, kind: m.kind })), fines: this.fines.length, score: this.score, state: this.state,
      next: next ? { t: next.hint, dist: Math.round(next.d - d) } : null, lead, flash: this.flash, lane: p.lane, auto: !!this.auto && !this.demo
    });
  }
}

/* ===================== Xususiyatlar ===================== */
function trafficLightHead(states = 3) {
  const g = new THREE.Group();
  const housing = box(0.42, 1.25, 0.32, darkM()); housing.position.y = 0; g.add(housing);
  const lamps = [];
  const cols = [0xff2a2a, 0xffbb00, 0x22dd55];
  for (let i = 0; i < states; i++) {
    const m = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: cols[i], emissiveIntensity: 0.05 });
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.15, 20), m);
    l.position.set(0, 0.38 - i * 0.38, 0.165); g.add(l);
    const visor = box(0.36, 0.04, 0.18, darkM()); visor.position.set(0, 0.55 - i * 0.38, 0.25); g.add(visor);
    lamps.push(m);
  }
  return { g, lamps };
}
function poleWith(h = 3) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, h, 10), poleM()); p.position.y = h / 2; p.castShadow = true; return p; }

function signPost(type, o = {}, h = 2.6, size = 0.9) {
  const g = new THREE.Group();
  g.add(poleWith(h));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: signTexture(type, o), transparent: true, alphaTest: 0.3, roughness: 0.5, side: THREE.FrontSide }));
  m.position.set(0, h - size / 2 + 0.15, 0.1); g.add(m);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.95, size * 0.95), mat("signback", () => new THREE.MeshStandardMaterial({ color: 0x9aa0a6, side: THREE.BackSide })));
  back.position.copy(m.position); back.position.z = 0.09; g.add(back);
  return g;
}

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
        const h = trafficLightHead(); h.g.position.set(0, 3.6, 0); grp.add(h.g);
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
        if (ph.ns === "y" && line - (s + n.len / 2) < (n.v * n.v) / 8) return null;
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
      this.kid = await g.spawnPerson(g.nL * W + 1.6, -d - 0.3, { name: "mini_male_c", h: 1.15, y: 0 });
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
      if (this.state.spawnT <= 0 && Math.abs(pd - d) < 150) { this.state.spawnT = this.gap || (1.6 + Math.random() * 3.2); crossSpawn(g, this, Math.random() < 0.55 ? "E" : "W").then((n) => { if (n) { n.ignore = true; n.v = n.vt = 12; } }); }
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
      for (const side of [1, -1]) {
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
        if (!this.state.braked[i] && cd > b.at) { this.state.braked[i] = true; c.vt = b.to ?? 0; c.hard = true; if (b.resume) setTimeout(() => { c.vt = this.v || 12; }, b.resume * 1000); }
      }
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
        const s = pd + 150 + Math.random() * 40;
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
      const g = this.g; const s = signPost("noOvertake"); s.position.set(g.roadHalf + 0.7, 0.16, -this.d); g.scene.add(s);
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
      const st = box(3.1, 0.35, 3.1, mat("boothS", () => new THREE.MeshStandardMaterial({ color: 0x1a5fb4 }))); st.position.y = 2.2; booth.add(st);
      booth.position.set(g.roadHalf + 6, 0.16, -d - 4); g.scene.add(booth);
      const s = signPost("police"); s.position.set(g.roadHalf + 0.7, 0.16, -d + 150); g.scene.add(s);
      const s40 = signPost("speed", { n: 40 }); s40.position.set(g.roadHalf + 0.7, 0.16, -d + 100); g.scene.add(s40);
      this.cop = await g.spawnPerson(g.roadHalf + 0.9, -d, { name: "mini_male_d" });
      dressCop(this.cop);
      this.cop.obj.rotation.y = 2.3;
      this.state = {};
    },
    update(dt) {
      const g = this.g, p = g.player, d = this.d, st = this.state; const pd = -p.z;
      if (pd > d - 100 && !st.lim) { st.lim = true; g.limit = 40; }
      if (!st.signal && pd > d - (this.trigger || 90)) { st.signal = true; sfx.whistle(); g.msg("👮 Inspektor tayoqcha bilan ishora qilmoqda: oʻng chetga toʻxtang!", "warn", 6); }
      if (st.signal && !st.ok) { const arm = this.cop.ud.bones["arm-right"]; if (arm) arm.rotation.x = -1.4 + Math.sin(g.t * 3) * 0.25; }
      const front = pd + p.len / 2;
      if (st.signal && !st.ok && !st.failed && p.v < 0.3 && front > d - 35 && front < d + 1 && p.lane === g.nL - 1) {
        st.ok = true; g.state = "check"; engineSound(false);
        const res = { belt: g.belt, docs: g.opts.docs || null };
        g.hooks.onCheck && g.hooks.onCheck(res, (fines) => {
          (fines || []).forEach(k => { g.fines.push({ key: k, fine: VIOL[k]?.fine || k }); g.score -= 12; });
          g.state = "drive"; engineSound(true); g.limit = g.L.limit || 70; sfx.whistle();
          g.msg("Inspektor: «Yoʻlingiz bexatar boʻlsin!»", "good", 3);
          const arm = this.cop.ud.bones["arm-right"]; if (arm) arm.rotation.x = 0;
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
      this.cop = await g.spawnPerson(0, -d, { name: "mini_male_d", y: 0.25 });
      dressCop(this.cop);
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
      if (st.started && g.t - st.t0 > this.seq[st.i].t) { st.i = (st.i + 1) % this.seq.length; st.t0 = g.t; sfx.whistle(); }
      const s = this.seq[st.i];
      const B = this.cop.ud.bones;
      const face = s.face === "side" ? Math.PI / 2 : s.face === "leftside" ? -Math.PI / 2 : Math.PI;
      this.cop.obj.rotation.y = THREE.MathUtils.lerp(this.cop.obj.rotation.y, face, 0.15);
      const al = B["arm-left"], ar = B["arm-right"];
      if (al && ar) {
        if (s.pose === "side") { al.rotation.set(0, 0, 1.5); ar.rotation.set(0, 0, -1.5); }
        else if (s.pose === "up") { al.rotation.set(0, 0, 0); ar.rotation.set(0, 0, -2.95); }
        else if (s.pose === "forward") { al.rotation.set(0, 0, 0); ar.rotation.set(-1.5, 0, 0); }
      }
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

  /* Vaziyatli savol: sahna toʻxtaydi, oʻquvchi qaror qabul qiladi */
  decision: {
    async build() { this.state = {}; },
    update() {
      const g = this.g; const pd = -g.player.z;
      if (!this.state.asked && pd > this.d - (this.ahead || 30)) {
        this.state.asked = true;
        g.decisionF = this; g.state = "decision";
        g.hooks.onDecision && g.hooks.onDecision({ q: this.q, options: this.options.map(o => ({ t: o.t })), img: this.img, sign: this.signImg });
      }
    }
  }
};

function dressCop(cop) {
  cop.obj.updateMatrixWorld(true);
  const B = cop.ud.bones;
  const headM = B["head-mesh"], bodyM = B["body-mesh"];
  if (!headM || !bodyM) return;
  const hb = new THREE.Box3().setFromObject(headM), bb = new THREE.Box3().setFromObject(bodyM);
  const hs = hb.getSize(new THREE.Vector3()), bs = bb.getSize(new THREE.Vector3());
  if (!isFinite(hs.x) || !isFinite(bs.x)) return;
  const attach = (bone, mesh, worldPos) => {
    const ws = bone.getWorldScale(new THREE.Vector3()).x || 1;
    mesh.scale.multiplyScalar(1 / ws);
    mesh.position.copy(bone.worldToLocal(worldPos.clone()));
    bone.add(mesh);
  };
  const capM = new THREE.MeshStandardMaterial({ color: 0x1f3a5f, roughness: 0.6 });
  const cap = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(hs.x * 0.55, hs.x * 0.5, hs.y * 0.22, 20), capM); top.position.y = hs.y * 0.09; cap.add(top);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(hs.x * 0.51, hs.x * 0.51, hs.y * 0.07, 20), new THREE.MeshStandardMaterial({ color: 0xd71920 })); cap.add(band);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(hs.x * 0.7, hs.y * 0.03, hs.z * 0.35), capM); visor.position.set(0, -hs.y * 0.02, hs.z * 0.52); cap.add(visor);
  const hc = hb.getCenter(new THREE.Vector3());
  // qahramon -Z ga qaragan (inner π burilgan) — kozirek oldinga
  cap.rotation.y = Math.PI;
  attach(B["head"] || headM, cap, new THREE.Vector3(hc.x, hb.max.y - hs.y * 0.06, hc.z));
  const vest = new THREE.Mesh(new THREE.BoxGeometry(bs.x * 0.86, bs.y * 0.3, bs.z * 1.12), new THREE.MeshStandardMaterial({ color: 0xd8ff2e, emissive: 0x445500, emissiveIntensity: 0.35, roughness: 0.6 }));
  const bc = bb.getCenter(new THREE.Vector3());
  attach(B["torso"] || bodyM, vest, new THREE.Vector3(bc.x, bb.max.y - bs.y * 0.2, bc.z));
  const sleeveM = new THREE.MeshStandardMaterial({ color: 0x1f3a5f, roughness: 0.7 });
  const gloveM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  const L = bs.y * 0.62, R = bs.x * 0.11;
  for (const nm of ["arm-left", "arm-right"]) {
    const arm = B[nm]; if (!arm) continue;
    const g = new THREE.Group();
    const sl = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 10), sleeveM); sl.position.y = -L / 2; g.add(sl);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(R * 1.35, 12, 10), gloveM); gl.position.y = -L - R * 0.6; g.add(gl);
    if (nm === "arm-right") {
      for (let i = 0; i < 4; i++) { const sg = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.55, R * 0.55, L * 0.22, 8), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x111111 : 0xffffff })); sg.position.y = -L - R - L * 0.11 - i * L * 0.22; g.add(sg); }
    }
    const ap = arm.getWorldPosition(new THREE.Vector3());
    attach(arm, g, ap);
  }
}

export { FEATURES, W };

// Darslik rasmlari studiyasi: o'yin dunyosida vaziyat qurib, strelka, o'lcham va yozuvlar bilan kadr oladi (faqat ishlab chiqishda).
import * as THREE from "three";
import { Game, signPost } from "./Engine.js";
import { makeVehicle, makePerson, cityMat } from "./assets.js";
const LIGHT = (d) => ({ type: "light", d, cross: false });
const BASES = {
  A: { at: 90, L: { length: 420, seed: 3, features: [] } }, A2: { at: 90, L: { length: 420, seed: 4, features: [] } }, A3: { at: 90, L: { length: 420, seed: 5, features: [] } }, A4: { at: 90, L: { length: 420, seed: 18, features: [] } },
  B: { at: 90, L: { length: 420, seed: 7, lanes: 2, features: [] } }, B2: { at: 90, L: { length: 420, seed: 6, lanes: 2, features: [] } }, B3: { at: 90, L: { length: 420, seed: 9, lanes: 3, features: [] } },
  O: { at: 200, L: { length: 420, seed: 11, open: [-99, 900], features: [] } }, OS: { at: 200, L: { length: 420, seed: 14, open: [-99, 900], centerDefault: "solid", features: [] } }, OM: { at: 200, L: { length: 420, seed: 14, open: [-99, 900], centerDefault: "mixed", features: [] } }, OD: { at: 200, L: { length: 420, seed: 17, open: [-99, 900], lanes: 2, centerDefault: "double", features: [] } },
  P: { at: 120, L: { length: 420, seed: 8, parking: true, features: [] } }, P2: { at: 120, L: { length: 420, seed: 10, parking: true, features: [] } },
  X: { at: 150, L: { length: 420, seed: 3, features: [{ type: "junction", d: 150 }] } }, X2: { at: 150, L: { length: 420, seed: 5, features: [{ type: "junction", d: 150 }] } }, X3: { at: 150, L: { length: 420, seed: 7, features: [{ type: "junction", d: 150 }] } },
  XL: { at: 150, L: { length: 420, seed: 13, features: [LIGHT(150)] } }, XL2: { at: 150, L: { length: 420, seed: 7, lanes: 2, features: [LIGHT(150)] } }, XL3: { at: 150, L: { length: 420, seed: 9, features: [LIGHT(150)] } },
  Z: { at: 150, L: { length: 420, seed: 3, features: [{ type: "crosswalk", d: 150 }] } }, Z2: { at: 150, L: { length: 420, seed: 11, features: [{ type: "crosswalk", d: 150 }] } }, Z3: { at: 150, L: { length: 420, seed: 7, lanes: 2, features: [{ type: "crosswalk", d: 150 }] } },
  R: { at: 200, L: { length: 420, seed: 5, open: [-99, 900], features: [{ type: "rail", d: 200 }] } }, R2: { at: 200, L: { length: 420, seed: 41, features: [{ type: "rail", d: 200, barrier: false }] } },
  G: { at: 150, L: { length: 420, seed: 4, features: [{ type: "regulator", d: 150 }] } }, G2: { at: 150, L: { length: 420, seed: 11, features: [{ type: "regulator", d: 150 }] } },
  Y: { at: 200, L: { length: 420, seed: 13, features: [{ type: "post", d: 200 }] } },
};
let busy = false; THREE.DefaultLoadingManager.onStart = () => { busy = true; }; THREE.DefaultLoadingManager.onLoad = () => { busy = false; };
let g = null, base = null, add = [], amb = [];
const V = (x, y, d) => new THREE.Vector3(x, y, -(base.at + d));
const put = (o) => { g.scene.add(o); add.push(o); return o; };
const COL = { r: 0xe5252a, g: 0x1fae4b, y: 0xffc21a, b: 0x2580ff, w: 0xffffff, k: 0x15181c, o: 0xff7a1a };
const mat = (c, a = 0.9) => new THREE.MeshBasicMaterial({ color: COL[c] ?? 0xffffff, transparent: a < 1, opacity: a, side: THREE.DoubleSide, depthWrite: a >= 1, toneMapped: false, fog: false });
function ribbon(pts, w, c, head = true) {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], 0.06, p[1])), false, "centripetal"), L = cv.getLength(), hl = head ? Math.min(1.7, L * 0.35) : 0, n = 40, P = [], I = [], up = new THREE.Vector3(0, 1, 0);
  const at = (s) => { const u = Math.max(0, Math.min(1, s / L)), p = cv.getPointAt(u), t = cv.getTangentAt(u), r = new THREE.Vector3().crossVectors(t, up).normalize(); return [p, r]; };
  for (let i = 0; i <= n; i++) { const [p, r] = at((L - hl) * i / n); P.push(...p.clone().addScaledVector(r, w / 2), ...p.clone().addScaledVector(r, -w / 2)); if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  if (head) { const [p, r] = at(L - hl), e = at(L)[0], k = P.length / 3; P.push(...p.clone().addScaledVector(r, w * 1.25), ...p.clone().addScaledVector(r, -w * 1.25), ...e); I.push(k, k + 1, k + 2); }
  const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); const m = put(new THREE.Mesh(q, mat(c, 0.92))); m.renderOrder = 5; return m;
}
function label(t, x, y, d, s = 1, c = "k") {
  const cv = document.createElement("canvas"), q = cv.getContext("2d"), f = "800 64px Inter, Arial, sans-serif"; q.font = f; const w = q.measureText(t).width + 60; cv.width = w; cv.height = 100; q.font = f;
  q.fillStyle = c === "k" ? "rgba(17,24,39,.93)" : "#" + COL[c].toString(16).padStart(6, "0"); q.beginPath(); q.roundRect(0, 0, w, 100, 24); q.fill(); q.fillStyle = c === "y" || c === "w" ? "#111827" : "#fff"; q.textBaseline = "middle"; q.textAlign = "center"; q.fillText(t, w / 2, 54);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const o = put(new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, sizeAttenuation: false, toneMapped: false, fog: false }))); const h = 0.052 * s; o.scale.set(h * w / 100, h, 1); o.position.copy(V(x, y, d)); o.renderOrder = 20; return o;
}
const FN = {
  async car([n, x, d, dir = "N", ...f]) {
    const o = await makeVehicle(n), u = o.userData; o.position.copy(V(+x, 0, +d)); const ex = f.find(q => /^@/.test(q)); o.rotation.y = { N: 0, S: Math.PI, E: -Math.PI / 2, W: Math.PI / 2 }[dir] + (ex ? +ex.slice(1) * Math.PI / 180 : 0); u.brakeMat.emissiveIntensity = f.includes("br") ? 2.2 : 0.15; put(o); const D = u.dims;
    const amber = (s) => { for (const z of [-1, 1]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffa21a, toneMapped: false })); m.scale.set(1.2, 0.6, 0.5); m.position.set(s * D.x * 0.43, D.y * 0.47, z * D.z * 0.485); o.add(m); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xff9a1a, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); gl.scale.setScalar(0.9); gl.position.copy(m.position); gl.position.z *= 1.05; o.add(gl); } };
    if (f.includes("L") || f.includes("H")) amber(-1); if (f.includes("R") || f.includes("H")) amber(1);
    if (f.includes("hl") || f.includes("hh")) { const hi = f.includes("hh"); for (const s of [-1, 1]) { const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xfff4d8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); gl.scale.setScalar(hi ? 2.8 : 1.4); gl.position.set(s * D.x * 0.36, D.y * 0.46, -D.z * 0.5 - 0.1); o.add(gl); const l = new THREE.SpotLight(0xfff0d0, hi ? 900 : 420, hi ? 140 : 60, hi ? 0.32 : 0.42, 0.7, 1.7); l.position.set(s * D.x * 0.36, D.y * 0.46, -D.z * 0.5 - 0.15); l.target.position.set(s * 0.6, hi ? 0.6 : -0.4, -D.z / 2 - (hi ? 40 : 14)); o.add(l, l.target); } }
    if (f.includes("tl")) u.brakeMat.emissiveIntensity = 1;
    if (f.includes("sir")) { g.addPoliceLights({ obj: o }); }
    const ro = f.find(q => /^roll/.test(q)); if (ro) { o.rotation.z = +ro.slice(4) * Math.PI / 180; o.position.y = Math.abs(o.rotation.z) > 2 ? D.y : Math.abs(o.rotation.z) > 1 ? D.x / 2 : 0; }
  },
  async ped([n, x, d, face = "N", anim = "idle", t = 0.3, y]) { const o = await makePerson(n), u = o.userData; o.position.copy(V(+x, 0, +d)); o.position.y = y != null ? +y : Math.abs(+x) > g.roadHalf ? 0.155 : 0; o.rotation.y = isNaN(+face) ? { N: 0, S: Math.PI, E: -Math.PI / 2, W: Math.PI / 2 }[face] : +face * Math.PI / 180; put(o); u.play(anim, 0, true); u.mixer.setTime(+t); if (anim === "die") { u.setArm("left", 0.2, 0); u.setArm("right", 0.2, 0); } return o; },
  async arm([n, x, d, face, l, r, lf = 0, rf = 0]) { const o = await FN.ped([n, x, d, face, "idle", 0]); o.userData.setArm("left", +l * Math.PI / 180, +lf * Math.PI / 180); o.userData.setArm("right", +r * Math.PI / 180, +rf * Math.PI / 180); },
  sign([t, x, d, face = "S", n, h]) { const o = signPost(t, n && n !== "-" ? { n: +n } : {}, +h || 2.8); o.position.copy(V(+x, 0.1, +d)); o.rotation.y = { S: 0, N: Math.PI, E: Math.PI / 2, W: -Math.PI / 2 }[face]; put(o); },
  arr([c, ...p]) { ribbon(p.map(q => q.split(",").map(Number)), 0.55, c); },
  line([c, ...p]) { ribbon(p.map(q => q.split(",").map(Number)), 0.28, c, false); },
  zone([c, ...p]) { const s = new THREE.Shape(p.map(q => { const [x, d] = q.split(",").map(Number); return new THREE.Vector2(x, d); })), m = put(new THREE.Mesh(new THREE.ShapeGeometry(s), mat(c, 0.38))); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.045, -base.at); m.renderOrder = 4; },
  circ([c, x, d, r]) { const m = put(new THREE.Mesh(new THREE.RingGeometry(+r * 0.88, +r, 48), mat(c, 0.95))); m.rotation.x = -Math.PI / 2; m.position.copy(V(+x, 0.06, +d)); m.renderOrder = 5; },
  dim([c, x, d0, d1, ...t]) { ribbon([[+x, (+d0 + +d1) / 2], [+x, +d0]], 0.16, c); ribbon([[+x, (+d0 + +d1) / 2], [+x, +d1]], 0.16, c); label(t.join(" "), +x, 0.75, (+d0 + +d1) / 2, 1, c); },
  dimx([c, d, x0, x1, ...t]) { ribbon([[(+x0 + +x1) / 2, +d], [+x0, +d]], 0.16, c); ribbon([[(+x0 + +x1) / 2, +d], [+x1, +d]], 0.16, c); label(t.join(" "), (+x0 + +x1) / 2, 0.75, +d, 1, c); },
  lab([c, x, y, d, ...t]) { label(t.join(" "), +x, +y, +d, 1.05, c); },
  num([c, x, y, d, t]) { label(t, +x, +y, +d, 1.35, c); },
  tri([x, d]) { const s = new THREE.Shape([new THREE.Vector2(-0.3, 0), new THREE.Vector2(0.3, 0), new THREE.Vector2(0, 0.52)]); s.holes.push(new THREE.Path([new THREE.Vector2(-0.17, 0.08), new THREE.Vector2(0, 0.37), new THREE.Vector2(0.17, 0.08)])); const m = put(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xe0161c, emissive: 0xc00f14, emissiveIntensity: 0.5 }))); m.position.copy(V(+x, 0.04, +d)); m.scale.setScalar(1.25); m.castShadow = true; },
  cone([x, d]) { for (const [r0, r1, y, h, c] of [[0.05, 0.17, 0.32, 0.56, 0xff5a12], [0.09, 0.115, 0.36, 0.13, 0xf5f5f5]]) { const m = put(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1 + (c === 0xf5f5f5 ? 0.015 : 0), h, 16), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }))); m.position.copy(V(+x, y, +d)); m.castShadow = true; } const b = put(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), new THREE.MeshStandardMaterial({ color: 0x1b1b1b }))); b.position.copy(V(+x, 0.03, +d)); },
  box([c, x, d, w, h, l]) { const m = put(new THREE.Mesh(new THREE.BoxGeometry(+w, +h, +l), new THREE.MeshStandardMaterial({ color: /^#/.test(c) ? c : COL[c], roughness: 0.75 }))); m.position.copy(V(+x, +h / 2 + (Math.abs(+x) > g.roadHalf ? 0.155 : 0), +d)); m.castShadow = m.receiveShadow = true; },
  hump([d]) { const m = put(new THREE.Mesh(new THREE.CylinderGeometry(3, 3, g.roadHalf * 2, 40, 1, false, -0.32, 0.64), new THREE.MeshStandardMaterial({ color: 0xe8b422, roughness: 0.8 }))); m.rotation.set(0, 0, Math.PI / 2); m.rotation.order = "YXZ"; m.position.copy(V(0, -2.88, +d)); },
  wet([x0, x1, d0, d1]) { const m = put(new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ color: 0x1a232c, roughness: 0.03, metalness: 0.4, transparent: true, opacity: 0.82 }))); m.rotation.x = -Math.PI / 2; m.scale.set((x1 - x0) / 2, (d1 - d0) / 2, 1); m.position.copy(V((+x0 + +x1) / 2, 0.018, (+d0 + +d1) / 2)); },
  hole([x, d, r]) { for (const [k, c, y] of [[1, 0x2a2826, 0.019], [0.82, 0x0b0b0b, 0.021]]) { const s = new THREE.Shape(); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, q = +r * k * (0.8 + 0.25 * Math.sin(i * 2.3)); s[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q); } const m = put(new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshStandardMaterial({ color: c, roughness: 1 }))); m.rotation.x = -Math.PI / 2; m.position.copy(V(+x, y, +d)); } },
  skid([...p]) { for (const s of [-0.7, 0.7]) { const m = ribbon(p.map(q => { const [x, d] = q.split(",").map(Number); return [x + s, d]; }), 0.2, "k", false); m.material.opacity = 0.75; m.position.y = -0.04; } },
  smoke([x, y, d, s = 1]) { for (let i = 0; i < 9; i++) { const o = put(new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0x9aa0a6, transparent: true, opacity: 0.5, depthWrite: false }))); o.position.copy(V(+x + Math.sin(i * 2.1) * 0.4 * s, +y + i * 0.28 * s, +d + Math.cos(i * 1.7) * 0.4 * s)); o.scale.setScalar((0.8 + i * 0.28) * s); } },
  tl([s]) { const f = g.features.find(q => q.type === "light"); const st = { g: ["g", "r"], y: ["y", "r"], r: ["r", "g"], ry: ["ry", "r"], by: ["y", "y"], off: ["", ""] }[s]; f.heads.forEach(h => { const q = h.axis === "NS" ? st[0] : st[1]; h.lamps[0].emissiveIntensity = /r/.test(q) ? 3 : 0.05; h.lamps[1].emissiveIntensity = /y/.test(q) ? 3 : 0.05; h.lamps[2].emissiveIntensity = /g/.test(q) ? 3 : 0.05; }); },
  reg([face, l, r, lf = 0, rf = 0]) { const c = g.features.find(q => q.type === "regulator").cop, R = Math.PI / 180; c.obj.visible = true; c.obj.rotation.y = +face * R; c.ud.setArm("left", +l * R, +lf * R); c.ud.setArm("right", +r * R, +rf * R); },
  async cop([face, anim = "signal", t = 0.4]) { const c = g.features.find(q => q.type === "post").cop; c.obj.visible = true; c.obj.rotation.y = +face * Math.PI / 180; c.ud.play(anim, 0); c.ud.mixer.setTime(+t); },
  async train([x]) { const f = g.features.find(q => q.type === "rail"); if (!f.train) { await f.makeTrain(); } f.train.obj.visible = true; f.train.obj.position.x = +x; },
  bar([s]) { const f = g.features.find(q => q.type === "rail"), on = s === "1"; f.arms.forEach(a => { a.arm.rotation.z = a.side * (on ? 0 : 1.45); }); f.lamps.forEach((l, i) => { l.m.emissiveIntensity = on && i % 2 === 0 ? 3.2 : 0.05; }); },
};
let gl_ = null; function glow() { if (gl_) return gl_; const c = document.createElement("canvas"); c.width = c.height = 64; const q = c.getContext("2d"), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.25, "rgba(255,255,255,.55)"); r.addColorStop(1, "rgba(255,255,255,0)"); q.fillStyle = r; q.fillRect(0, 0, 64, 64); return gl_ = new THREE.CanvasTexture(c); }
const M0 = {};
function mood(m, look) {
  const sc = g.scene, s = g.sun, r = g.renderer, as = cityMat("asphalt"), gr = cityMat("grass"), pv = cityMat("paver"), rf = cityMat("roof"); const keep = (k, v) => M0[k] ?? (M0[k] = v);
  const S = { day: [1, 0.72, 4.3, "rgb(214,227,239)", 110, 520, 0.82], rain: [0.42, 0.5, 0.25, "rgb(128,138,148)", 12, 170, 0.85], fog: [0.9, 0.9, 0.5, "rgb(196,202,207)", 4, 62, 0.8], snow: [0.75, 0.95, 0.9, "rgb(212,220,228)", 25, 210, 0.85], night: [0.018, 0.05, 0.12, "rgb(8,11,18)", 20, 200, 1.05], dusk: [0.62, 0.6, 2.0, "rgb(190,160,138)", 60, 380, 1.0] }[m];
  sc.backgroundIntensity = S[0]; sc.environmentIntensity = S[1]; s.intensity = S[2]; s.color.set(m === "night" ? 0x8fa8d8 : m === "dusk" ? 0xffa860 : 0xfff0d8); sc.fog.color.set(S[3]); sc.fog.near = S[4]; sc.fog.far = S[5]; r.toneMappingExposure = S[6];
  if (m === "fog" || m === "rain" || m === "snow") { sc.backgroundIntensity = 1; sc.background = new THREE.Color(S[3]); } else sc.background = g.skyTex;
  keep("as", as.map); as.map = m === "snow" ? null : M0.as; as.color.setScalar(m === "snow" ? 0.62 : m === "rain" ? 1.25 : 2.1); as.roughness = m === "rain" ? 0.32 : 1; as.needsUpdate = true;
  for (const [k, q] of [["gr", gr], ["pv", pv], ["rf", rf]]) { keep(k, q.map); q.map = m === "snow" ? null : M0[k]; q.color.set(m === "snow" ? 0xeef2f6 : 0xffffff); q.needsUpdate = true; }
  sc.children.forEach(o => { if (/^l-?\d+\|/.test(o.name)) o.visible = m === "night"; });
  const N = { rain: 2600, snow: 2200 }[m]; if (N) { const P = [], c = look; let q = 7; const R = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < N; i++) { const x = c.x + (R() - 0.5) * 34, y = R() * 12, z = c.z + (R() - 0.5) * 34; if (m === "rain") P.push(x, y, z, x + 0.03, y - 0.42, z); else P.push(x, y, z); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); put(m === "rain" ? new THREE.LineSegments(bg, new THREE.LineBasicMaterial({ color: 0xdfe8f2, transparent: true, opacity: 0.3 })) : new THREE.Points(bg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.07, transparent: true, opacity: 0.9 }))); }
  if (m === "night") { let n = 0; for (let d = Math.ceil((base.at - 30) / 32) * 32; n < 4; d += 32, n++) { const l = put(new THREE.SpotLight(0xffd9a0, 260, 30, 1.0, 0.8, 1.6)); l.position.set(g.roadHalf - 1.3, 8.2, -d); const t = put(new THREE.Object3D()); t.position.set(g.roadHalf - 1.6, 0, -d); l.target = t; if (window.__nolamp) l.intensity = 0; } }
}
window.__base = async (k) => {
  if (g) g.dispose(); add = []; base = BASES[k]; const cv = document.getElementById("c"), c2 = cv.cloneNode(); cv.replaceWith(c2); g = new Game(c2, { belt: false, ...base.L }, {}); g.ambientPeds = async () => {}; window.__stop = 0; g.loop = () => {};
  await g.init(); g.player.obj.visible = false; g.peds.forEach(p => { p.obj.visible = false; }); g.npcs.forEach(n => { n.obj.visible = false; }); g.renderer.setPixelRatio(1); g.renderer.setSize(1280, 720, false); g.camera.aspect = 16 / 9; amb = g.peds.slice(); window.__g = g; do { await new Promise(r => setTimeout(r, 400)); } while (busy); return true;
};
window.__shot = async ({ mood: m = "day", cam, at = 0, acts, q = 0.82 }) => {
  add.forEach(o => { g.scene.remove(o); o.traverse(x => { x.dispose && x.isLight && x.dispose(); }); }); add = []; amb.forEach(p => { p.obj.visible = false; }); const f = g.features.find(x => x.type === "rail"); if (f && f.train) f.train.obj.visible = false; const a0 = base.at; base = { ...base, at: a0 + at };
  const [x, y, d, lx, ly, ld, fov = 50] = cam; g.camera.fov = fov; g.camera.near = 0.08; g.camera.updateProjectionMatrix(); g.camera.position.copy(V(x, y, d)); const lk = V(lx, ly, ld); g.camera.lookAt(lk);
  const err = []; for (const [k, ...a] of acts) { try { await FN[k](a); } catch (e) { err.push(k + " " + a.join(" ") + ": " + e.message); } }
  const mid = V(x + (lx - x) * 0.3, 0, d + (ld - d) * 0.3); mood(m, V(x + (lx - x) * 0.4, 0, d + (ld - d) * 0.4));
  g.sun.target.position.set(mid.x, 0, mid.z - 14); g.sun.position.copy(g.sun.target.position).addScaledVector(g.sunDir, 110); g.scene.updateMatrixWorld(true); g.render(); base = { ...base, at: a0 };
  return { u: g.canvas.toDataURL("image/webp", q), err };
};
window.__ok = 1;

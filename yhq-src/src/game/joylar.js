// Andijonning mashhur joylari: suratlarga qarab, oddiy shakllardan yasalgan modellar (surat va tayyor 3D nusxa ishlatilmagan). Oʻrni va oʻlchami ochiq xaritadan.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { cityMat, load, tex, MOBILE } from "./assets.js";

const PI = Math.PI, C = (h) => new THREE.Color(h);
let M = null;
const cnv = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MOBILE ? 4 : 12; return t; };
const srgb = t => { t.colorSpace = THREE.SRGBColorSpace; return t; };
const rn = (a, b = 0) => { const s = Math.sin(a * 91.7 + b * 47.3) * 9871.13; return s - Math.floor(s); };
/* sakkiz qirrali yulduzli naqsh */
function star(g, x, y, r, a, b, c) { g.fillStyle = a; g.beginPath(); for (let i = 0; i < 16; i++) { const q = i * PI / 8, k = i % 2 ? r * 0.72 : r; g.lineTo(x + Math.cos(q) * k, y + Math.sin(q) * k); } g.fill(); g.fillStyle = b; g.beginPath(); for (let i = 0; i < 8; i++) { const q = i * PI / 4 + PI / 8; g.lineTo(x + Math.cos(q) * r * 0.52, y + Math.sin(q) * r * 0.52); } g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, r * 0.2, 0, 7); g.fill(); }
function mats() {
  if (M) return M; const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const bricks = (hz) => (g, w, h) => { g.fillStyle = "#b09468"; g.fillRect(0, 0, w, h); const nx = 8, ny = 24, bw = w / nx, bh = h / ny; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = rn(i, j), x = (i + (j % 2) / 2) * bw, d = hz && ((i + j) % 8 === 0 || (i - j + 64) % 8 === 0); g.fillStyle = d ? (k < 0.6 ? "#2b8f9c" : "#235f96") : `hsl(${35 + k * 6},${36 + k * 12}%,${62 + k * 12}%)`; for (const X of [x, x - w]) g.fillRect(X + 1.5, j * bh + 1.5, bw - 3, bh - 3); } };
  const bump = cnv(512, 512, (g, w, h) => { g.fillStyle = "#555"; g.fillRect(0, 0, w, h); for (let j = 0; j < 24; j++) for (let i = -1; i < 8; i++) { g.fillStyle = `hsl(0,0%,${62 + rn(i, j) * 25}%)`; g.fillRect((i + (j % 2) / 2) * 64 + 2, j * h / 24 + 2, 60, h / 24 - 4); } });
  const kosh = cnv(512, 512, (g, w, h) => { g.fillStyle = "#1c5f8e"; g.fillRect(0, 0, w, h); for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { star(g, i * 128, j * 128, 60, "#35aeb4", "#f0ead4", "#14416e"); if (i < 4 && j < 4) star(g, i * 128 + 64, j * 128 + 64, 34, "#e8dcb8", "#14416e", "#35aeb4"); } });
  const panj = (f, b) => cnv(256, 256, (g, w, h) => { g.fillStyle = b; g.fillRect(0, 0, w, h); g.strokeStyle = f; g.lineWidth = 9; for (let i = -4; i < 9; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 256, 256); g.moveTo(i * 64, 0); g.lineTo(i * 64 - 256, 256); g.stroke(); } g.lineWidth = 6; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); } });
  M = {
    gisht: std({ map: srgb(cnv(512, 512, bricks(false))), bumpMap: bump, bumpScale: 1.5, roughness: 0.92 }), hazor: std({ map: srgb(cnv(512, 512, bricks(true))), bumpMap: bump, bumpScale: 1.2, roughness: 0.7 }), koshin: std({ map: srgb(kosh), roughness: 0.28, metalness: 0.05, envMapIntensity: 1.1 }),
    panjara: std({ map: srgb(panj("#d8c7a0", "#1c1712")), roughness: 0.8, emissiveMap: srgb(panj("#000", "#ffb866")), emissive: 0xffffff, emissiveIntensity: 0 }), fir: std({ color: 0x1b8d96, roughness: 0.24, metalness: 0.12, envMapIntensity: 1.3 }), tilla: std({ color: 0xd9a53a, roughness: 0.25, metalness: 0.9 }),
    oyna: std({ color: 0x1b4a72, roughness: 0.06, metalness: 0.55, envMapIntensity: 1.5, emissive: 0xffdca8, emissiveIntensity: 0 }), rom: std({ color: 0xdfe4e8, roughness: 0.4, metalness: 0.4 }), yog: std({ color: 0x6d4526, roughness: 0.75 }), marmar: std({ map: tex("plaster", true), color: 0xe9dfcb, roughness: 0.55 }),
    granit: std({ map: tex("concrete", true), color: 0x9d8078, roughness: 0.42 }), bronza: std({ vertexColors: false, color: 0x8a5e34, roughness: 0.46, metalness: 0.4 }), tosh: std({ map: tex("paver", true), normalMap: tex("paver_n"), roughness: 0.85 }), suv: std({ color: 0x3f8fa0, roughness: 0.05, metalness: 0.2 }), sachr: std({ color: 0xffffff, transparent: true, opacity: 0.32, roughness: 0.3, depthWrite: false }),
    maysa: cityMat("grass"), och: std({ color: 0xffffff, roughness: 0.6 })
  };
  return M;
}
export function joyNight(k) { mats(); M.panjara.emissiveIntensity = k * 0.8; M.oyna.emissiveIntensity = k * 0.35; for (const h of Object.values(HARF)) h.emissiveIntensity = 0.25 + k * 2; }
const HARF = {};
const harf = (s) => HARF[s] ??= (() => { const t = srgb(cnv(1024, 192, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = "900 170px Barlow, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1a6fd0"; g.fillText([...s].join("\u200a"), w / 2, h / 2 + 8, w - 20); })); return new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25 }); })();

/* ---------- quruvchi: mahalliy oʻqlar x — old tomondan oʻngga, y — tepa, z — koʻchaga ---------- */
class Q {
  constructor() { this.g = {}; this.col = []; this.x = []; }
  add(mat, g, c, s = 2) {
    g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2), k = new Float32Array(p.count * 3), q = C(c ?? 0xffffff);
    for (let i = 0; i < p.count; i++) { if (s) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); if (ay > 0.75) { u[i * 2] = p.getX(i) / s; u[i * 2 + 1] = p.getZ(i) / s; } else if (ax > az) { u[i * 2] = p.getZ(i) / s; u[i * 2 + 1] = p.getY(i) / s; } else { u[i * 2] = p.getX(i) / s; u[i * 2 + 1] = p.getY(i) / s; } } else { u[i * 2] = g.attributes.uv.getX(i); u[i * 2 + 1] = g.attributes.uv.getY(i); } k[i * 3] = q.r; k[i * 3 + 1] = q.g; k[i * 3 + 2] = q.b; }
    const o = new THREE.BufferGeometry(); o.setAttribute("position", p); o.setAttribute("normal", n); o.setAttribute("uv", new THREE.BufferAttribute(u, 2)); o.setAttribute("color", new THREE.BufferAttribute(k, 3)); (this.g[mat] ??= []).push(o); return this;
  }
  box(mat, x, y, z, w, h, d, c, s) { return this.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c, s); }
  cyl(mat, x, y, z, r0, r1, h, n = 24, c, s = 2) { const g = new THREE.CylinderGeometry(r1, r0, h, n, 1).toNonIndexed(), u = g.attributes.uv, nr = g.attributes.normal; for (let i = 0; i < u.count; i++) if (Math.abs(nr.getY(i)) < 0.75) u.setXY(i, Math.round(u.getX(i) * n) / n * Math.max(1, Math.round(2 * PI * (r0 + r1) / 2 / s)), u.getY(i) * h / s); else u.setXY(i, g.attributes.position.getX(i) / s, g.attributes.position.getZ(i) / s); return this.add(mat, g.translate(x, y + h / 2, z), c, 0); }
  /* qirrali gumbaz: prof — [radius, balandlik] */
  lathe(mat, x, y, z, prof, n = 40, rib = 0, c) {
    const P = [], I = [], U = [], m = prof.length; for (let j = 0; j < m; j++) for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, r = prof[j][0] * (1 - (rib ? 0.05 * Math.abs(Math.cos(a * rib / 2)) : 0)); P.push(x + Math.sin(a) * r, y + prof[j][1], z + Math.cos(a) * r); U.push(i / n * 8, j / m * 4); }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return this.add(mat, g, c, 0);
  }
  dome(x, y, z, r, o = {}) {
    const h = r * (o.k || 1.15), n = MOBILE ? 24 : 48, pr = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = t * PI / 2; pr.push([Math.max(0.02, r * (Math.cos(a) ** 0.85) * (1 + 0.09 * Math.sin(Math.min(1, t * 2.2) * PI))), h * (Math.sin(a) * 0.86 + 0.14 * t ** 3)]); }
    if (o.drum) { this.cyl(o.dm || "gisht", x, y, z, r * 0.97, r * 0.97, o.drum, n / 2); this.cyl("koshin", x, y + o.drum * 0.62, z, r, r, o.drum * 0.3, n / 2, 0xffffff, 1.6); y += o.drum; }
    this.lathe(o.mat || "fir", x, y, z, pr, n, o.rib ?? 24, o.c); this.cyl("tilla", x, y + h * 0.98, z, 0.05 * r ** 0.5, 0.03 * r ** 0.5, r * 0.28, 6); this.add("tilla", new THREE.SphereGeometry(0.1 * r ** 0.6, 8, 6).translate(x, y + h + r * 0.08, z)); return this;
  }
  arch(x, y, w, h) { const p = new THREE.Path(), s = Math.max(0.1, h - w * 0.6), a = w / 2; p.moveTo(x - a, y); p.lineTo(x + a, y); p.lineTo(x + a, y + s); p.bezierCurveTo(x + a, y + s + w * 0.3, x + a * 0.42, y + h - w * 0.1, x, y + h); p.bezierCurveTo(x - a * 0.42, y + h - w * 0.1, x - a, y + s + w * 0.3, x - a, y + s); p.closePath(); return p; }
  /* ravoqli devor: A = [x, y, eni, boʻyi, orqa yuzasi] ; f = -1 boʻlsa orqa tomonga qaraydi */
  wall(mat, x0, x1, y0, y1, z, d, A = [], c, f = 1) {
    const s = new THREE.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath(); for (const a of A) s.holes.push(this.arch(a[0], Math.max(a[1], y0 + 0.02), a[2], a[3]));
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: MOBILE ? 3 : 6 }); if (f < 0) g.rotateY(PI).translate(x0 + x1, 0, z + d); else g.translate(0, 0, z - d); this.add(mat, g, c);
    for (const a of A) { if (!a[4]) continue; const p = new THREE.PlaneGeometry(a[2] + 0.1, a[3] + 0.1).translate(0, a[1] + a[3] / 2, 0); if (f < 0) p.rotateY(PI).translate(x0 + x1 - a[0], 0, z + d * 0.9); else p.translate(a[0], 0, z - d * 0.9); this.add(a[4], p, a[5], a[4] === "panjara" ? 1.1 : 2); } return this;
  }
  /* peshtoq: baland ravoqli old qism, chetida koshin hoshiya */
  peshtoq(x, z, w, h, d, aw, ah, o = {}) {
    const b = Math.min(1.5, (w - aw) / 4), f = o.f || 1, zz = v => z + v * f; this.wall(o.mat || "gisht", x - w / 2, x + w / 2, 0, h, z, d * 0.55, [[x, 0, aw, ah]], o.c, f); this.box(o.mat || "gisht", x, 0, zz(-d * 0.8), w, h, d * 0.4, o.c);
    for (const s of [-1, 1]) this.box("koshin", x + s * (w / 2 - b * 0.8), 1.2, zz(0.03), b * 0.8, h - 2.2, 0.08, null, 1.4); this.box("koshin", x, h - 1.9, zz(0.03), w - b * 2.6, 1.05, 0.08, null, 1.4); this.box("koshin", x, ah + 0.7, zz(0.02), aw * 1.02, Math.max(0.3, h - ah - 2.9), 0.06, null, 1.4);
    this.wall(o.mat || "gisht", x - aw / 2, x + aw / 2, 0, ah, zz(-d * 0.56), 0.5, [[x, 0, aw * 0.42, ah * 0.42, "yog", 0x9a7a5a], [x, ah * 0.5, aw * 0.4, ah * 0.3, "panjara"]], o.c, f); this.box("marmar", x, h, zz(-d / 2), w + 0.5, 0.35, d + 0.5); return this;
  }
  fonar(x, y, z, r, h, o = {}) { // ravoqli guldasta
    const n = 8; this.cyl("gisht", x, y, z, r * 1.12, r * 1.12, 0.3, 16); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 * PI; this.cyl("gisht", x + Math.sin(a) * r * 0.92, y + 0.3, z + Math.cos(a) * r * 0.92, r * 0.13, r * 0.13, h - 0.6, 6); } this.cyl("panjara", x, y + 0.3, z, r * 0.72, r * 0.72, h - 0.6, 12, 0x8a7a66, 1); this.cyl("gisht", x, y + h - 0.35, z, r * 1.02, r * 1.2, 0.45, 16); this.dome(x, y + h + 0.1, z, r * 0.98, { k: o.k || 1, rib: 12, mat: o.mat, c: o.c }); return this;
  }
  minora(x, z, H, r0, r1, bands, o = {}) {
    const hb = H * 0.09, top = H * 0.13, L = H - hb - top; this.cyl("gisht", x, 0, z, r0 * 1.25, r0 * 1.2, hb, 8); this.cyl("marmar", x, hb, z, r0 * 1.28, r0 * 1.28, 0.25, 8); const R = t => r0 + (r1 - r0) * t, y = t => hb + L * t; this.cyl("gisht", x, hb, z, r0, r1, L, 28);
    for (const [t, h, m] of bands) this.cyl(m, x, y(t), z, R(t) + 0.07, R(Math.min(1, t + h / L)) + 0.07, h, 28, null, 1.6); for (const t of o.gal || []) { this.cyl("gisht", x, y(t) - 0.9, z, R(t), R(t) * 1.4, 0.9, 20); this.cyl("koshin", x, y(t), z, R(t) * 1.42, R(t) * 1.42, 1, 20, null, 1.2); }
    this.cyl("gisht", x, y(1) - 0.2, z, r1, r1 * 1.38, 1, 24); this.fonar(x, y(1) + 0.8, z, r1 * 1.12, top * 0.62, o); this.col.push([x, z, r0 * 1.2]); return this;
  }
  ustun(x, z, h, r = 0.2) { this.cyl("marmar", x, 0, z, 0.38, 0.3, 0.55, 8); this.cyl("yog", x, 0.55, z, r * 1.25, r * 0.8, h - 1.1, 10); this.cyl("yog", x, h - 0.6, z, r * 0.8, r * 2.3, 0.5, 8, 0xb98a56); return this; }
  rect(x0, x1, z0, z1) { this.col.push([x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]); return this; }
  harf(s, x, y, z, w, f = 1) { this.x.push([s, x, y, z, w, f]); return this; }
  done() {
    const m = mats(), G = new THREE.Group(); for (const k in this.g) { const o = new THREE.Mesh(mergeGeometries(this.g[k]), m[k]); o.castShadow = k !== "sachr" && k !== "tosh" && k !== "maysa"; o.receiveShadow = true; o.geometry.computeBoundingSphere(); G.add(o); }
    for (const [s, x, y, z, w, f] of this.x) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 192 / 1024), harf(s)); o.position.set(x, y, z); if (f < 0) o.rotation.y = PI; G.add(o); } G.userData.col = this.col; return G;
  }
}
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i));

/* ---------- joylar ---------- */
const JOM = { // Jome madrasasi: 123 m, 26 ravoq
  jome() {
    const q = new Q(), L = 62, D = 7.6, H = 8.8, P = 7.5, st = (L - 4.5 - P) / 13; for (const f of [1, -1]) for (const s of [-1, 1]) { const x0 = s > 0 ? P : -L, x1 = s > 0 ? L : -P, A = []; for (let i = 0; i < 13; i++) { const x = s * (P + st * (i + 0.5)); A.push([x, 0.5, st * 0.68, 4.3, i % 2 && f > 0 ? "panjara" : "gisht", 0xb9a888], [x, 5.6, st * 0.42, 2, "panjara"]); } q.wall("gisht", x0, x1, 0, H, f * D, 0.9, A, null, f); }
    q.box("gisht", 0, 0.1, 0, L * 2, H - 0.4, D * 2 - 1.8); q.box("marmar", 0, H, D, L * 2 + 0.5, 0.35, 1.3); q.box("marmar", 0, H, -D, L * 2 + 0.5, 0.35, 1.3); q.box("hazor", 0, H - 0.75, D + 0.03, L * 2, 0.6, 0.1); for (const s of [-1, 1]) q.box("gisht", s * L, 0, 0, 0.6, H, D * 2);
    q.peshtoq(0, D + 2.4, 15, 14.5, 6, 7.6, 10.8); q.peshtoq(0, -D - 1.2, 13, 12.5, 4, 6.4, 9, { f: -1 }); for (const s of [-1, 1]) { q.cyl("hazor", s * 7.6, 0, D + 1.7, 0.95, 0.85, 14.6, 16); q.fonar(s * 7.6, 14.6, D + 1.7, 0.95, 2.3); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { q.cyl("gisht", a * L, 0, b * D, 2.9, 2.6, H + 0.6, 16); q.fonar(a * L, H + 0.6, b * D, 2.3, 3, { mat: "hazor", k: 1.05 }); } return q.rect(-L - 1.5, L + 1.5, -D - 1, D + 1).rect(-7.5, 7.5, -D - 1.4, D + 2.6).done();
  },
  ayvon(L = 64, D = 4) { const q = new Q(), H = 5.6, n = Math.round(L * 2 / 4.4), st = L * 2 / n; q.wall("gisht", -L, L, 0, H, D - 4, 0.6, rep(n, i => [-L + st * (i + 0.5), 0.2, 2, 3.4, i % 2 ? "panjara" : "yog", 0xb08a60])); q.box("gisht", 0, 0, -D / 2 - 0.2, L * 2, H, D - 0.6); for (let i = 0; i <= n; i++) q.ustun(-L + st * i, D - 0.4, H - 0.2); q.box("yog", 0, H - 0.2, 0.4, L * 2 + 1.4, 0.45, D * 2 + 1.6, 0xb98a56); q.box("marmar", 0, H + 0.25, 0.4, L * 2 + 1.6, 0.3, D * 2 + 1.8, 0x9a9a94); return q.rect(-L, L, -D, D).done(); },
  masjid() { // xonaqoh: yogʻoch ustunli keng ayvon
    const q = new Q(), L = 48, D = 14, H = 7.6, n = 20, st = L * 2 / n; q.wall("gisht", -L, L, 0, H, -1, 0.8, rep(n, i => [-L + st * (i + 0.5), 0.2, 2.6, 5.2, i % 3 === 1 ? "koshin" : "panjara"])); q.box("gisht", 0, 0, -8, L * 2, H, 12.4); for (let i = 0; i <= n; i++) for (const z of [4.5, 9, 13.4]) q.ustun(-L + st * i, z, H - 0.2, 0.22); q.box("yog", 0, H - 0.2, 6.6, L * 2 + 1.6, 0.6, 16, 0xa8683a); q.box("marmar", 0, H + 0.4, 0, L * 2 + 2, 0.35, D * 2 + 2, 0x8f938f); q.box("marmar", 0, 0, 6.6, L * 2 + 1, 0.3, 15.4); q.dome(0, H + 0.6, -7, 5, { drum: 2.4 }); return q.rect(-L, L, -D, D).done();
  },
  minora() { return new Q().minora(0, 0, 32, 3.7, 2.35, [[0.02, 0.7, "hazor"], [0.46, 1.5, "hazor"], [0.86, 2.6, "koshin"]], { mat: "gisht", k: 0.9 }).done(); },
  devona() { // Devonaboy bosh jome masjidi: 54 metrli ikki minora, firuza gumbaz
    const q = new Q(), W = 31, H = 13.5; const A = s => rep(5, i => { const x = s * (9.6 + i * 4.4); return [[x, 0.6, 2.9, 5.2, "panjara"], [x, 7.4, 2.9, 4.4, i % 2 ? "panjara" : "koshin"]]; }).flat(); q.wall("gisht", -W, -7.2, 0, H, 12, 1, A(-1)); q.wall("gisht", 7.2, W, 0, H, 12, 1, A(1)); q.box("gisht", 0, 0, 7, W * 2, H - 0.3, 8); for (const y of [6.5, H - 0.9]) q.box("koshin", 0, y, 12.03, W * 2, 0.6, 0.08, null, 1.4); q.box("marmar", 0, H, 7.4, W * 2 + 0.8, 0.45, 10);
    q.peshtoq(0, 14.6, 15, 19.5, 6, 8.6, 14.6); for (const s of [-1, 1]) { q.cyl("koshin", s * 7.6, 0, 14, 0.8, 0.7, 20, 14); q.fonar(s * 7.6, 20, 14, 0.8, 1.9); q.minora(s * (W + 2.6), 7, 54, 3.2, 2, [[0.18, 1.6, "hazor"], [0.34, 2.4, "koshin"], [0.55, 1.4, "hazor"], [0.84, 3.6, "koshin"]], { gal: [0.42, 0.72] }); }
    for (const [x0, x1, f] of [[-28, 28, -1]]) q.wall("gisht", x0, x1, 0, 15, -64, 1, rep(11, i => [x0 + 5.1 * (i + 0.5), 1, 2.8, 10.5, "panjara"]), null, f); const S = new Q(); q.box("gisht", 0, 0, -30, 56, 15, 66); for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { q.box("panjara", s * 28.02, 1.6, -5 - i * 5.3, 0.08, 9, 2.6, null, 1.1); q.box("koshin", s * 28.03, 11.2, -5 - i * 5.3, 0.08, 1.6, 3, null, 1.4); } q.box("marmar", 0, 15, -30, 57, 0.5, 69); q.box("gisht", 0, 15.5, -26, 25, 3, 25); q.dome(0, 18.5, -26, 9.4, { drum: 5.5, rib: 32, k: 1.12 }); for (const a of [-1, 1]) for (const b of [-1, 1]) q.dome(a * 20, 15.5, -28 + b * 24, 3.2, { drum: 2, rib: 16 });
    q.box("tosh", 0, 0.14, 30, 70, 0.04, 34, 0xe9e2d6, 2.4); return q.rect(-W, W, 2, 12.5).rect(-28, 28, -64, 3).rect(-7.5, 7.5, 12, 14.8).done();
  },
  vokzal() {
    const q = new Q(), D = 11, W = 30, H = 12.6, s0 = 0xf1eee8; for (const f of [1, -1]) {
      for (const s of [-1, 1]) { q.wall("marmar", s > 0 ? 8 : -W, s > 0 ? W : -8, 0, 8.4, f * D, 0.7, rep(3, i => [s * (11.8 + i * 7), 0.5, 5, 7, "oyna"]), s0, f); q.box("oyna", s * 19, 8.4, f * (D - 0.35), 22, H - 8.4, 0.3); for (let i = 0; i < 9; i++) q.box("rom", s * (8.6 + i * 2.62), 8.4, f * (D - 0.18), 0.14, H - 8.4, 0.14); for (let i = 0; i < 3; i++) { q.box("rom", s * (11.8 + i * 7), 0.5, f * (D - 0.5), 0.1, 6.8, 0.1); q.box("rom", s * (11.8 + i * 7), 4, f * (D - 0.5), 5, 0.1, 0.1); } }
      const z = f * (D + 1.6); q.wall("marmar", -8, 8, 0, 16.6, z, 1.4, [[0, 0.3, 9.4, 13.6, "oyna"]], s0, f); for (const x of [-3, -1, 1, 3]) q.box("rom", x, 0.3, z - f * 1.1, 0.13, 11.4, 0.12); for (const y of [3.4, 6.4, 9.4]) q.box("rom", 0, y, z - f * 1.1, 9.3, 0.13, 0.12); for (const s of [-1, 1]) { q.box("koshin", s * 6.4, 1, z + f * 0.02, 1, 13.6, 0.08, 0xb9c4d6, 1.2); q.box("marmar", s * 7.8, 0, z - f * 0.6, 1.4, 17.4, 2.4, 0xf2eadb); } q.box("koshin", 0, 14.9, z + f * 0.02, 11, 0.9, 0.08, 0xb9c4d6, 1.2); }
    q.box("marmar", 0, 16.6, 0, 16.8, 0.7, D * 2 + 4.6, 0xf2eadb); q.box("marmar", 0, 0, 0, W * 2 - 1.6, H, D * 2 - 1.8, s0); q.box("marmar", 0, H, 0, W * 2 + 3.4, 1, D * 2 + 3.4, 0xf4eee2); for (const s of [-1, 1]) { q.box("marmar", s * (W - 0.4), 0, 0, 0.9, H, D * 2, s0);
      for (const f of [1, -1]) q.wall("marmar", s > 0 ? W : -73, s > 0 ? 73 : -W, 0, 6.6, f * (D - 2), 0.6, rep(9, i => [s * (32.6 + i * 4.75), 0.5, 3, 4.8, "oyna"]), s0, f); q.box("marmar", s * 51.5, 0, 0, 42.6, 6.4, D * 2 - 5.4, s0); q.box("marmar", s * 51.5, 6.6, 0, 44.4, 0.6, D * 2 - 2.8, 0xf4eee2); }
    q.harf("ANDIJON", -19, H + 2.3, D + 1, 14).harf("VOKZAL", 0, 18.6, D + 2.4, 13).harf("ANDIJON", 19, H + 2.3, D + 1, 14); q.box("tosh", 0, 0.14, D + 21, 84, 0.04, 38, 0xe6e0d8, 2.4); return q.rect(-W, W, -D - 0.5, D + 0.5).rect(-8.5, 8.5, -D - 1.8, D + 1.8).rect(-73, 73, -D + 2, D - 2).done();
  },
  bobur() { // otliq haykal: granit poydevor, bronza
    const q = new Q(); q.cyl("tosh", 0, 0.13, 0, 15, 15, 0.05, 48, 0xe2cfc2, 2.4); for (const [r, y] of [[8, 0.18], [7.2, 0.45], [6.4, 0.72]]) q.box("granit", 0, y, 0, r * 2, 0.28, r * 1.7, 0xd9b9aa); q.box("maysa", 0, 0.99, 0, 11.6, 0.04, 9.6); q.box("granit", 0, 1, 0, 4.4, 0.6, 7.4); { const g = new THREE.CylinderGeometry(2.05, 2.35, 5, 4, 1).rotateY(PI / 4).scale(1, 1, 1.75).translate(0, 4.1, 0).toNonIndexed(); g.computeVertexNormals(); q.add("granit", g, 0xe0b8a8); }; q.box("granit", 0, 6.6, 0, 3.2, 0.3, 5.4); return q.rect(-8, 8, -6.8, 6.8).done();
  },
  favvora(r = 7) { const q = new Q(); q.cyl("tosh", 0, 0.13, 0, r * 1.5, r * 1.5, 0.05, 40, 0xe2d2c2, 2.4); q.lathe("granit", 0, 0.1, 0, [[r, 0], [r, 0.7], [r * 0.93, 0.7], [r * 0.93, 0.35]], 36, 0, 0xc9a890); q.cyl("suv", 0, 0.1, 0, r * 0.95, r * 0.95, 0.42, 32); q.cyl("granit", 0, 0.3, 0, 0.5, 0.7, 1.1, 14); q.lathe("granit", 0, 1.4, 0, [[0.6, 0], [r * 0.3, 0.55], [r * 0.32, 0.65], [r * 0.29, 0.6]], 24); q.cyl("sachr", 0, 1.6, 0, 0.5, 0.05, r * 0.6, 10); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, k = r * 0.66; q.add("sachr", new THREE.TorusGeometry(r * 0.3, 0.05, 4, 10, PI).rotateY(-a).translate(Math.cos(a) * k, 0.5, Math.sin(a) * k).toNonIndexed()); } q.col.push([0, 0, r]); return q.done(); },
  charx(r = 13) { // sayr charxi
    const q = new Q(), h = r + 3; for (const s of [-1, 1]) for (const k of [-1, 1]) q.add("rom", new THREE.CylinderGeometry(0.16, 0.24, Math.hypot(h, 5.5), 8).rotateZ(k * Math.atan2(5.5, h)).translate(k * 2.75, h / 2, s * 1.5)); q.rect(-6, 6, -2.4, 2.4); const G = q.done(), w = new Q(); for (const s of [-1, 1]) { w.add("rom", new THREE.TorusGeometry(r, 0.11, 6, 48).translate(0, 0, s * 1.1), 0xffd0d0); for (let i = 0; i < 8; i++) w.add("rom", new THREE.BoxGeometry(r * 2, 0.1, 0.1).rotateZ(i * PI / 8).translate(0, 0, s * 1.1)); } w.add("rom", new THREE.CylinderGeometry(0.4, 0.4, 3.6, 12).rotateX(PI / 2)); const W = w.done(); W.position.y = h; G.add(W); const cab = []; for (let i = 0; i < 16; i++) { const c = new Q().box("och", 0, -2, 0, 1.7, 1, 1.6, [0xd23c32, 0xf0b429, 0x2f7fd0, 0x3aa65a][i % 4]).box("och", 0, -0.35, 0, 1.9, 0.12, 1.8, 0xf4f4f0).box("rom", 0, -1, 0, 0.08, 0.7, 0.08).done(); G.add(c); cab.push(c); }
    G.userData.tick = t => { const a = t * 0.12; W.rotation.z = a; cab.forEach((c, i) => { const b = a + i * PI / 8; c.position.set(Math.cos(b) * r, h + Math.sin(b) * r, 0); }); }; G.userData.tick(0); return G;
  },
  arena() { // stadion: maydon va qator oʻrindiqlar
    const q = new Q(), n = MOBILE ? 48 : 96, P = [], N = (t, a, b) => { const c = Math.cos(t), s = Math.sin(t), e = 0.72; return [Math.sign(c) * Math.abs(c) ** e * a, Math.sign(s) * Math.abs(s) ** e * b]; }, band = (mat, a0, b0, y0, a1, b1, y1, col) => { const p = [], m = []; for (let i = 0; i < n; i++) { const A = N(i / n * 2 * PI, a0, b0), B = N((i + 1) / n * 2 * PI, a0, b0), D = N((i + 1) / n * 2 * PI, a1, b1), E = N(i / n * 2 * PI, a1, b1); p.push(A[0], y0, A[1], E[0], y1, E[1], B[0], y0, B[1], B[0], y0, B[1], E[0], y1, E[1], D[0], y1, D[1]); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); q.add(mat, g, col, 3); };
    q.box("maysa", 0, 0.16, 0, 68, 0.05, 105); band("tosh", 34, 54, 0.18, 46, 70, 0.18, 0xb0604a); for (let i = 0; i < 10; i++) { const a = 46 + i * 2.6, b = 70 + i * 2.6, y = 1.6 + i * 1.15; band("och", a, b, y, a + 2.6, b + 2.6, y, i % 4 === 3 ? 0xe8e8ea : [0x1f5fae, 0x2b74c8][i % 2]); band("marmar", a, b, y - 1.15, a, b, y, 0xb9bcc0); }
    band("marmar", 72, 96, 13, 73, 97, 13, 0xe8e8e8); band("oyna", 74, 98, 9.5, 74, 98, 13); band("marmar", 74, 98, 0, 74, 98, 9.5, 0xe8e4da); band("och", 74, 98, 21, 56, 80, 22.5, 0xf2f4f6); band("och", 56, 80, 22.4, 74, 98, 20.9, 0xdfe3e6); for (let i = 0; i < 40; i++) { const [x, z] = N(i / 40 * 2 * PI, 75, 99); q.box("rom", x, 0, z, 0.7, 21, 0.7); }
    const m = 32; for (let i = 0; i < m; i++) { const a = N(i / m * 2 * PI, 75, 99), b = N((i + 1) / m * 2 * PI, 75, 99); q.col.push([a[0], a[1], b[0], b[1]]); } const G = q.done(); G.traverse(o => { if (o.isMesh) o.castShadow = !MOBILE; }); return G;
  }
};
//   turi, nomi, x, z, old tomoni (nx, nz), qoʻshimcha
export const JOYLAR = [
  { k: "jome", n: "Jome majmuasi", x: 172.4, z: -568, f: [0.992, 0.125], tag: 1, go: [240, -505] }, { k: "ayvon", x: 108.2, z: -634.4, f: [-0.106, 0.994] }, { k: "masjid", x: 17, z: -584, f: [0.994, 0.1] }, { k: "minora", x: 0, z: -513, f: [1, 0] },
  { k: "devona", n: "Devonaboy jome masjidi", x: -286, z: -542, f: [0, 1], tag: 1, go: [-286, -480] }, { k: "vokzal", n: "Temir yoʻl vokzali", x: 557.8, z: 2244.7, f: [0.679, 0.734], tag: 1, go: [600, 2305] }, { k: "bobur", n: "Bobur haykali", x: 660.7, z: 2362, f: [-0.8, -0.6], tag: 1, go: [610, 2345] },
  { k: "arena", n: "Bobur Arena stadioni", x: -1249, z: -3406.6, f: [0.369, 0.929], tag: 1, go: [-1330, -3290] }, { k: "charx", n: "Navoiy bogʻi", x: 912, z: -93, f: [0, 1], tag: 1 }, { k: "charx", x: 1155, z: 1934, f: [0, 1] }, { k: "charx", n: "Bobur bogʻi", x: 7924, z: 8478, f: [0, 1], tag: 1, a: 15, go: [7600, 7900] },
  ...[[590, 2276, 6], [210, -560, 7], [404, -430, 7], [469, -102, 6], [-1051, 8, 5], [-1167, -3492, 6], [-1129, -3395, 6], [-1150, -3443, 6], [-1022, -3082, 5], [-2048, -3165, 5]].map(([x, z, r]) => ({ k: "favvora", x, z, f: [0, 1], a: r }))
];
export const OCHIQ = [[-286, -512, 36], [660.7, 2362, 16], [585, 2272, 30], [215, -568, 26], [-1249, -3406, 104]]; // daraxtsiz maydonlar
/* boʻlak yuklanganda shu boʻlakdagi joylar qoʻyiladi */
const cache = new Map();
export async function joyBuild(o, W, key, t, ok) {
  mats(); const id = o.k + (o.a || ""); if (!cache.has(id)) cache.set(id, JOM[o.k](o.a)); const src = cache.get(id), G = new THREE.Group(), a = Math.atan2(o.f[0], o.f[1]);
  const st = o.k === "bobur" ? await load("haykal") : null; if (!ok()) return null;
  if (o.k === "charx") { const c = JOM.charx(o.a); G.add(c); (W.spin ??= []).push({ k: key, f: c.userData.tick }); } else G.add(...src.children.map(c => c.clone()));
  if (st) { const s = st.scene.clone(); s.traverse(q => { if (q.isMesh) { q.material = M.bronza; q.castShadow = q.receiveShadow = true; } }); s.position.y = 6.9; G.add(s); }
  G.position.set(o.x, 0, o.z); G.rotation.y = a; G.traverse(q => { q.userData.keep = true; }); const c = Math.cos(a), s = Math.sin(a), T = (x, z) => [o.x + x * c + z * s, o.z - x * s + z * c]; for (const w of src.userData.col) { if (w.length === 3) { const [x, z] = T(w[0], w[1]); W.wall(key, t, x, z, x, z, w[2]); } else W.wall(key, t, ...T(w[0], w[1]), ...T(w[2], w[3])); } return G;
}

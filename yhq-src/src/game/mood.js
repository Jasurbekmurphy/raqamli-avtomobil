// Ob-havo va yorug'lik: kunduz, yomg'ir, qor, tuman, tun, g'ira-shira.
import * as THREE from "three";
import { cityMat, MOBILE } from "./assets.js";

//        fon, IBL, quyosh, tuman rangi, yaqin, uzoq, ekspozitsiya
const SET = {
  day: [1, 0.72, 4.3, "rgb(214,227,239)", 110, 520, 0.82], rain: [1, 0.55, 0.3, "rgb(134,144,154)", 16, 210, 0.88], fog: [1, 0.9, 0.5, "rgb(196,202,207)", 5, 78, 0.8],
  snow: [1, 0.95, 0.9, "rgb(212,220,228)", 28, 230, 0.85], night: [0.03, 0.13, 0.22, "rgb(8,11,18)", 20, 220, 1.1], dusk: [0.62, 0.6, 2, "rgb(190,160,138)", 60, 380, 1]
};
// Tormoz kuchi (m/s²) va avtopilot uchun xotirjam sekinlashuv
export const GRIP = { rain: [3.6, 2.2], snow: [2.4, 1.4] };
const maps = {};

export function applyMood(g, m = "day") {
  const S = SET[m] || SET.day, sc = g.scene, sun = g.sun;
  sc.environmentIntensity = S[1]; sun.intensity = S[2]; sun.color.set(m === "night" ? 0x8fa8d8 : m === "dusk" ? 0xffa860 : 0xfff0d8);
  sc.fog.color.set(S[3]); sc.fog.near = S[4]; sc.fog.far = S[5]; g.renderer.toneMappingExposure = S[6]; sc.backgroundIntensity = S[0];
  if (m === "fog" || m === "rain" || m === "snow") sc.background = new THREE.Color(S[3]);
  const as = cityMat("asphalt"); maps.asphalt ??= as.map; as.map = m === "snow" ? null : maps.asphalt; as.color.setScalar(m === "snow" ? 0.62 : m === "rain" ? 1.25 : 2.1); as.roughness = m === "rain" ? 0.32 : 1; as.needsUpdate = true;
  for (const k of ["grass", "paver", "roof"]) { const q = cityMat(k); maps[k] ??= q.map; q.map = m === "snow" ? null : maps[k]; q.color.set(m === "snow" ? 0xeef2f6 : 0xffffff); q.needsUpdate = true; }
  if (m === "rain" || m === "snow") {
    const n = MOBILE ? 1200 : 2400, P = [], w = m === "rain" ? 0.6 : 0;
    for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 60, y = Math.random() * 20, z = (Math.random() - 0.5) * 60; P.push(x, y, z); if (w) P.push(x + 0.05, y - w, z); }
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    const o = w ? new THREE.LineSegments(q, new THREE.LineBasicMaterial({ color: 0xc8d4e2, transparent: true, opacity: 0.6 })) : new THREE.Points(q, new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.9 }));
    o.frustumCulled = false; sc.add(o); g.fall = { o, v: w ? 22 : 2.2 };
  }
  if (m === "night" && !g.L.dark) g.street = [0, 1, 2].map(() => { const l = new THREE.SpotLight(0xffd9a0, 260, 30, 1, 0.8, 1.6), t = new THREE.Object3D(); l.target = t; sc.add(l, t); return l; });
}
// Tunda har bir mashina farasi: nur dog'i, o'yinchida haqiqiy yorug'lik
let glow_ = null;
function glow() {
  if (glow_) return glow_; const c = document.createElement("canvas"); c.width = c.height = 64; const q = c.getContext("2d"), r = q.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "#fff"); r.addColorStop(0.25, "rgba(255,255,255,.5)"); r.addColorStop(1, "rgba(255,255,255,0)"); q.fillStyle = r; q.fillRect(0, 0, 64, 64); return glow_ = new THREE.CanvasTexture(c);
}
export function headlights(o, { beam = false, high = false } = {}) {
  const D = o.userData.dims;
  for (const s of [-1, 1]) {
    const add = (color, size, z) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); p.scale.setScalar(size); p.position.set(s * D.x * 0.36, D.y * 0.46, z); o.add(p); };
    if (!beam) add(0xfff4d8, high ? 4.2 : 1.5, -D.z / 2 - 0.12); add(0xff3020, 0.5, D.z / 2 + 0.08);
    if (beam) { const l = new THREE.SpotLight(0xfff0d0, 190, 75, 0.42, 0.75, 1.35); l.position.set(s * D.x * 0.36, D.y * 0.5, -D.z / 2); l.target.position.set(s * D.x * 0.5 + 0.5, -1.1, -D.z / 2 - 22); o.add(l, l.target); }
  }
}
export function moodTick(g, dt, x, z) {
  if (g.fall) { const { o, v } = g.fall; o.position.set(x, -((g.t * v) % 2.4), z - 12); }
  if (g.street) g.street.forEach((l, i) => { const k = Math.ceil((-z - 8) / 32) + i, r = g.roadHalf; l.position.set(r - 1.3, 8.2, -k * 32); l.target.position.set(r - 1.6, 0, -k * 32); });
}

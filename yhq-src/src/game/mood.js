// Ob-havo va yorugʻlik: kunduz, yomgʻir, qor, tuman, tun, gʻira-shira. Yomgʻir va qor faqat missiyada kerak boʻlsa yoqiladi.
import * as THREE from "three";
import { cityMat, MOBILE, ROAD, LIT } from "./assets.js";

//        fon, IBL, quyosh, tuman rangi, yaqin, uzoq, ekspozitsiya, deraza nuri
const SET = {
  day: [1, 0.62, 5.2, "rgb(206,220,234)", 120, 560, 1.12, 0], rain: [1, 0.55, 0.25, "rgb(84,94,108)", 26, 250, 1.12, 1.0], fog: [1, 0.9, 0.5, "rgb(186,193,199)", 5, 80, 1.05, 0.25],
  snow: [1, 0.85, 0.9, "rgb(196,206,217)", 28, 230, 1.05, 0.3], night: [1, 0.55, 0.45, "rgb(17,20,34)", 40, 320, 1.5, 1.5], dusk: [1, 0.62, 4.2, "rgb(214,158,118)", 70, 520, 1.15, 0.9]
};
// Tormoz kuchi (m/s²) va avtopilot uchun xotirjam sekinlashuv
export const GRIP = { rain: [3.6, 2.2], snow: [2.4, 1.4] };
const maps = {};

export function applyMood(g, m = "day") {
  const S = SET[m] || SET.day, sc = g.scene, sun = g.sun;
  sc.environmentIntensity = S[1]; sun.intensity = S[2]; sun.color.set(m === "night" ? 0x8fa8d8 : m === "dusk" ? 0xff9a50 : m === "day" ? 0xffe6c4 : 0xfff0e0);
  sc.fog.color.set(S[3]); sc.fog.near = S[4]; sc.fog.far = S[5]; g.exposure = S[6]; g.renderer.toneMappingExposure = S[6]; sc.backgroundIntensity = S[0];
  if (m === "fog" || m === "rain" || m === "snow") sc.background = new THREE.Color(S[3]);
  ROAD.uOr.value.set(0, 0); ROAD.uHalf.value = g.nL * 3.5 + 0.5; ROAD.uWet.value = m === "rain" ? 1 : 0; ROAD.uSnow.value = m === "snow" ? 1 : 0; LIT.uLit.value = S[7];
  const as = cityMat("asphalt"); as.color.setScalar(m === "rain" ? 2.0 : 2.35); if (m === "fog") as.color.setRGB(3.1, 2.75, 2.45); /* tuman: moviy osmon aksi asfaltni koʻkartirmasin */
  for (const k of ["grass", "paver", "roof"]) { const q = cityMat(k); maps[k] ??= q.map; q.map = m === "snow" ? null : maps[k]; q.color.set(m === "snow" ? 0xe3e9f0 : m === "rain" && k === "paver" ? 0x8b8d94 : 0xffffff); if (k === "paver") q.roughness = m === "rain" ? 0.62 : 0.9; q.needsUpdate = true; }
  const lit = m === "night" ? 1 : m === "dusk" ? 0.7 : m === "rain" ? 0.55 : 0, sg = cityMat("signm"), lm = cityMat("lamp"); sg.emissiveIntensity = lit ? 0.9 : 0.12; lm.emissive.set(0xffc98a); lm.emissiveIntensity = lit * 9;
  if (m === "rain" || m === "snow") fall(g, m);
  if (lit && g.lamps?.length && !g.L.dark) lampLight(g, lit);
}

/* Yomgʻir tomchilari va qor zarralari: har biri oʻz tezligida, kamera atrofidagi qutida aylanadi */
function fall(g, m) {
  const snow = m === "snow", n = MOBILE ? 1400 : snow ? 5200 : 3400, P = [], A = [];
  for (let i = 0; i < n; i++) { const x = Math.random() * 44, y = Math.random() * 18, z = Math.random() * 44, r = Math.random(), s = Math.random(); if (snow) { P.push(x, y, z); A.push(r, s, 0); } else for (const e of [0, 1]) { P.push(x, y, z); A.push(r, s, e); } }
  const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); q.setAttribute("aR", new THREE.Float32BufferAttribute(A, 3));
  const u = { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uPx: { value: 600 } };
  const M = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: snow ? `attribute vec3 aR; uniform float uT, uPx; uniform vec3 uC; varying float vA; void main(){ vec3 B = vec3(44., 18., 44.); vec3 p = position; p.y -= uT * (0.9 + 1.5 * aR.x); p.x += sin(uT * (.6 + aR.y) + aR.x * 40.) * .7 + uT * .35; p.z += cos(uT * (.5 + aR.x) + aR.y * 40.) * .6; vec3 o = uC - B * vec3(.5, .12, .5); p = o + mod(p - o, B); vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; float s = .022 + .05 * aR.y * aR.y; gl_PointSize = clamp(uPx * s / -v.z, 1., 26.); vA = smoothstep(.4, 1.6, -v.z) * (1.0 - smoothstep(12., 24., -v.z)); }`
      : `attribute vec3 aR; uniform float uT; uniform vec3 uC; varying float vA; void main(){ vec3 B = vec3(44., 18., 44.); vec3 p = position; p.y -= uT * (15. + 5. * aR.x); p.x += uT * 1.1; vec3 o = uC - B * vec3(.5, .12, .5); p = o + mod(p - o, B); p += aR.z * vec3(-.035, .55 + .35 * aR.y, 0.); vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; vA = (1. - aR.z * .8) * smoothstep(1., 4., -v.z) * (1.0 - smoothstep(8., 24., -v.z)); }`,
    fragmentShader: snow ? `varying float vA; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1.5), vA * (1.0 - smoothstep(.25, 1., r)) * .9); }` : `varying float vA; void main(){ gl_FragColor = vec4(.78, .85, .95, vA * .62); }`
  });
  const o = snow ? new THREE.Points(q, M) : new THREE.LineSegments(q, M); o.frustumCulled = false; o.renderOrder = 5; g.scene.add(o); g.fall = { o, u };
  if (snow) return;
  // yoʻldagi tomchi halqalari
  const k = MOBILE ? 90 : 220, rg = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `uniform float uT; uniform vec3 uC; varying vec2 vU; varying float vK; void main(){ vU = uv * 2. - 1.; float id = instanceMatrix[3][1], c = uT * 1.9 + id * 7.13, f = floor(c); vK = fract(c); vec2 h = fract(sin(vec2(f + id * 13.7, f * 1.7 + id * 31.1)) * 43758.5); vec3 p = vec3(uC.x + (h.x - .5) * 22., .03, uC.z - 2. - h.y * 26.); p.xz += position.xz * (.08 + .3 * vK); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec2 vU; varying float vK; void main(){ float r = length(vU); gl_FragColor = vec4(.85, .9, 1., (1.0 - smoothstep(.0, .18, abs(r - .75))) * (1. - vK) * .4); }` }), k);
  const mm = new THREE.Matrix4(); for (let i = 0; i < k; i++) rg.setMatrixAt(i, mm.makeTranslation(0, i + 1, 0)); rg.frustumCulled = false; g.scene.add(rg);
}

/* Koʻcha chiroqlari: yerdagi nur dogʻi, chiroq atrofidagi shuʼla, yaqin 3 tasida haqiqiy yorugʻlik */
function lampLight(g, k) {
  const sc = g.scene, L = g.lamps, dg = new THREE.PlaneGeometry(27, 36).rotateX(-Math.PI / 2), Mx = new THREE.Matrix4();
  const M = new THREE.MeshBasicMaterial({ map: glow(), color: new THREE.Color(1, 0.74, 0.48).multiplyScalar((k === 1 ? 0.075 : k > 0.6 ? 0.09 : 0.03)), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const im = new THREE.InstancedMesh(dg, M, L.length); L.forEach((i, n) => im.setMatrixAt(n, Mx.makeTranslation(i.x - i.s * 3.4, 0.19, i.z))); im.frustumCulled = false; im.renderOrder = 2; sc.add(im);
  const p = new THREE.BufferGeometry(); p.setAttribute("position", new THREE.Float32BufferAttribute(L.flatMap(i => [i.x - i.s * 2.1, 8.45, i.z]), 3));
  const pt = new THREE.Points(p, new THREE.PointsMaterial({ map: glow(), color: new THREE.Color(1, 0.72, 0.42).multiplyScalar(1.3 * k), size: 3.2, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); pt.frustumCulled = false; sc.add(pt);
  if (k === 1) g.street = [0, 1, 2].map(() => { const l = new THREE.SpotLight(0xffc88a, 420, 34, 1.05, 0.9, 1.7), t = new THREE.Object3D(); l.target = t; sc.add(l, t); return l; });
}
let glow_ = null;
export function glow() {
  if (glow_) return glow_; const c = document.createElement("canvas"); c.width = c.height = 128; const q = c.getContext("2d"), r = q.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 10; i++) { const t = i / 10; r.addColorStop(t, `rgba(255,255,255,${(Math.pow(1 - t, 2.6)).toFixed(3)})`); } q.fillStyle = r; q.fillRect(0, 0, 128, 128); return glow_ = new THREE.CanvasTexture(c);
}
/* Fara nuri: havoda koʻrinadigan konus (volumetrik nur) */
let beamG = null;
const beamM = new Map();
function beam(k) {
  if (!beamG) { beamG = new THREE.ConeGeometry(1, 1, 28, 1, true); beamG.translate(0, -0.5, 0); beamG.rotateX(Math.PI / 2); } // uchi (0,0,0), -Z ga kengayadi
  const key = k.toFixed(2);
  if (!beamM.has(key)) beamM.set(key, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: k } },
    vertexShader: `varying float vL; varying vec3 vN, vV; void main(){ vL = -position.z; vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform float uK; varying float vL; varying vec3 vN, vV; void main(){ float f = pow(clamp(abs(dot(normalize(vN + 1e-5), normalize(vV + 1e-5))), 0., 1.), 2.2), a = pow(clamp(1. - vL, 0., 1.), 2.4) * smoothstep(0., .03, vL); gl_FragColor = vec4(vec3(1., .93, .78) * f * a * uK, 1.); }` }));
  return new THREE.Mesh(beamG, beamM.get(key));
}
export function headlights(o, { beam: real = false, high = false, haze = 0.32 } = {}) {
  const D = o.userData.dims;
  for (const s of [-1, 1]) {
    const add = (color, size, z, y = 0.44, x = 0.36) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); p.scale.setScalar(size); p.position.set(s * D.x * x, D.y * y, z); o.add(p); (o.userData.beams ??= []).push(p); };
    add(new THREE.Color(0xfff0d2).multiplyScalar(high ? 5 : 2.6), high ? 4.6 : 1.7, -D.z / 2 - 0.14); add(new THREE.Color(0xff2a18).multiplyScalar(0.8), 0.5, D.z / 2 + 0.02, 0.57, 0.335);
    if (haze) { const b = beam(haze), l = high ? 26 : 15; b.scale.set(2.3, 1.25, l); b.position.set(s * D.x * 0.36, D.y * 0.44, -D.z / 2 + 0.05); b.rotation.x = high ? 0.004 : -0.03; b.frustumCulled = false; b.renderOrder = 4; o.add(b); (o.userData.beams ??= []).push(b); }
    if (real) { const l = new THREE.SpotLight(0xffecca, 330, 80, 0.44, 0.8, 1.4); l.position.set(s * D.x * 0.36, D.y * 0.5, -D.z / 2); l.target.position.set(s * D.x * 0.5 + 0.5, -1.1, -D.z / 2 - 22); o.add(l, l.target); }
  }
}
export function moodTick(g, dt, x, z) {
  if (g.fall) { const u = g.fall.u; u.uT.value = g.t; u.uC.value.copy(g.camera.position); u.uC.value.z -= 9; u.uPx.value = g.canvas.height; }
  if (g.street) g.street.forEach((l, i) => { const k = Math.ceil((-z - 8) / 32) + i, r = g.roadHalf; l.position.set(r - 1.3, 8.2, -k * 32); l.target.position.set(r - 2.2, 0, -k * 32); });
}

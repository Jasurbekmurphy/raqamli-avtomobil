// Shahar muhiti: osmon, quyosh, yoʻl, trotuar, binolar, daraxtlar, chiroqlar.
import * as THREE from "three";
import { Batch, cityMat, load, loadTex, scatter, tex, MOBILE } from "./assets.js";

const DISTRICT = {
  sovet: ["panel9", "panel5", "brick4", "row1", "panel9b"],
  yangi: ["novo1", "office1", "novo2", "office2", "brick4"],
  mahalla: ["house1", "row2", "house2", "brick4", "house3", "row1"]
};
const LANDMARK = ["madrasa", "hotel", "chorsu"];
export function plan(L) {
  const s = L.seed || 7, d = L.open ? "mahalla" : ["sovet", "yangi", "mahalla"][s % 3];
  return { district: d, set: DISTRICT[d], back: d === "mahalla" ? ["panel5", "brick4"] : d === "yangi" ? ["novo1", "novo2"] : ["panel9", "panel9b"], landmark: LANDMARK[Math.floor(s / 3) % 3], school: !!L.parking };
}
export function cityFiles(L) {
  const p = plan(L);
  return [...new Set([...p.set, ...p.back, p.landmark, "tower", ...(p.school ? ["maktab"] : [])])].map(n => "b_" + n).concat("d_chinor", "d_terak", "d_tut", "d_archa", "d_buta");
}

/* Aks va yorugʻlik uchun panorama: pastki yarmi — toʻq yer (aks holda mashina tagi ham osmondek yarqiraydi) */
function envCanvas(img, w) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d"); g.drawImage(img, 0, 0, 1024, 512);
  const q = g.createLinearGradient(0, 250, 0, 300); q.addColorStop(0, w === "night" ? "rgba(20,21,27,0)" : "rgba(120,122,118,0)"); q.addColorStop(0.35, w === "rain" ? "#6d7175" : w === "night" ? "#15161c" : w === "dusk" ? "#6e5c50" : "#8a8a82"); q.addColorStop(1, w === "rain" ? "#3c3f42" : w === "night" ? "#0b0c10" : w === "dusk" ? "#3a322e" : "#4d4b46"); g.fillStyle = q; g.fillRect(0, 250, 1024, 262);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TURN = -0.62; // osmon burilishi: quyosh haydovchining chap orqasida, yoʻlga nur tushib turadi

/* Osmon panoramasi, uning yorugʻligi (IBL) va quyosh */
export async function setupSky(game) {
  const { scene: sc, renderer: r } = game, w = game.L.weather, rain = w === "rain", eve = w === "dusk", nig = w === "night";
  const t = await loadTex(rain ? "osmon2" : eve ? "osmon3" : nig ? "osmon4" : "osmon"); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(r); game.envRT = pm.fromEquirectangular(envCanvas(t.image, w)); pm.dispose();
  sc.background = t; sc.environment = game.envRT.texture; sc.environmentIntensity = rain ? 1.0 : 0.72; sc.backgroundIntensity = rain ? 0.85 : 1; game.skyTex = t; sc.backgroundRotation.y = sc.environmentRotation.y = -TURN;
  sc.fog = new THREE.Fog(new THREE.Color(rain ? "rgb(160,167,175)" : "rgb(214,227,239)"), rain ? 40 : 110, rain ? 260 : 520);
  const sun = game.sun = new THREE.DirectionalLight(0xfff0d8, rain ? 0.7 : 4.3); sun.castShadow = true;
  const S = MOBILE ? 1536 : 2048; sun.shadow.mapSize.set(S, S); const c = sun.shadow.camera, e = MOBILE ? 32 : 46; c.left = -e; c.right = e; c.top = e; c.bottom = -e; c.near = 1; c.far = 220;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = MOBILE ? 5 : 11;
  game.sunDir = new THREE.Vector3(-0.861 * 0.68, 0.73, 0.509 * 0.68).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), -TURN); // panoramadagi quyosh bilan bir joyda
  if (eve) game.sunDir.set(0.42, 0.24, -0.91).normalize(); // kechki quyosh yoʻl oxirida, soyalar uzun
  sc.add(sun, sun.target);
}
export function moveSun(game, x, z) {
  const cx = x, cz = z - 22; // soya xaritasi mashina oldidagi maydonni qamraydi; qadamlab suriladi (titramaydi)
  const q = 2, gx = Math.round(cx / q) * q, gz = Math.round(cz / q) * q;
  game.sun.target.position.set(gx, 0, gz); game.sun.position.set(gx, 0, gz).addScaledVector(game.sunDir, 110);
}

/* Yer va qoplamalar. inCross(d, pad) — chorraha oraligʻi */
export async function buildCity(game, R) {
  const { scene: sc, roadHalf: H, length: len, cross, crossHalf: CH, rails } = game, L = game.L, P = plan(L), rain = L.weather === "rain";
  const end = len + 150, A = -90, SW = 4, GR = 3.2, B = new Batch(), z = (d) => -d;
  // asfalt
  game.roadMat = cityMat("asphalt");
  for (let d = A; d < end + 7; d += 60) B.top("ground" + Math.floor(d / 120), "asphalt", -H, H, z(Math.min(d + 60, end + 7)), z(d), 0, 5);
  const allCross = [...cross, end + CH];
  for (const c of allCross) for (const s of [1, -1]) B.top("ground" + Math.floor(c / 120), "asphalt", s > 0 ? H : -260, s > 0 ? 260 : -H, z(c + CH), z(c - CH), 0, 5);
  // bitta ulkan uchburchakda chuqurlik aniqligi yetmay maysa asfalt ustiga chiqib qolardi — mayda boʻlaklarga boʻlingan
  for (let d = A - 200; d < end + 420; d += 60) for (let x = -400; x < 400; x += 80) B.top("groundg", "grass", x, x + 80, z(d + 60), z(d), -0.05, 6);
  // chorraha va temir yoʻl oraligʻida uzilgan boʻlaklar
  const seg = []; let s0 = A; const cuts = [...allCross.map(c => [c - CH, c + CH]), ...rails.map(c => [c - 2.2, c + 2.2])].sort((a, b) => a[0] - b[0]);
  for (const [a, b] of cuts) { if (a > s0) seg.push([s0, a]); s0 = b; }
  const lawns = [];
  for (const [a, b] of seg) for (const s of [1, -1]) {
    const k = "ground" + Math.floor((a + b) / 240), X = (u, v) => s > 0 ? [H + u, H + v] : [-H - v, -H - u];
    B.box(k, "curb", ...X(0, 0.18), 0, 0.17, z(b), z(a), 3); // bordyur
    B.box(k, "paver", ...X(0.18, SW), 0, 0.155, z(b), z(a), 2);
    B.box(k, "curb", ...X(SW, SW + 0.1), 0, 0.2, z(b - 0.4), z(a + 0.4), 3);
    B.top(k, "grass", ...X(SW + 0.1, SW + GR), z(b - 0.4), z(a + 0.4), 0.13, 3.2);
    B.box(k, "curb", ...X(SW + GR, SW + GR + 0.1), 0, 0.2, z(b - 0.4), z(a + 0.4), 3);
    B.top(k, "paver", ...X(SW + GR + 0.1, SW + GR + 26), z(b), z(a), 0.1, 2.6);
    if (a > A) B.quad(k, "curb", ...(s > 0 ? [[H, 0, z(a)], [H + 34, 0, z(a)], [H + 34, 0.16, z(a)], [H, 0.16, z(a)]] : [[-H - 34, 0, z(a)], [-H, 0, z(a)], [-H, 0.16, z(a)], [-H - 34, 0.16, z(a)]]), [0, 0, 1], 3);
    lawns.push([a, b, s]);
  }
  B.build(sc);
  // binolar
  const inC = (d, pad) => allCross.some(c => Math.abs(c - d) < CH + pad) || rails.some(c => Math.abs(c - d) < 5 + pad), X0 = H + SW + GR + 1.2;
  const size = {}; for (const n of new Set([...P.set, ...P.back, ...(P.school ? ["maktab"] : [])])) { const g = await load("b_" + n), b = new THREE.Box3().setFromObject(g.scene); size[n] = { w: b.max.x - b.min.x, f: b.max.z, d: b.max.z - b.min.z }; }
  const free = (d, w) => { for (let q = d; q <= d + w; q += 2) if (inC(q, 1)) return false; return !(L.open && d + w > L.open[0] && d < L.open[1]); };
  for (const s of [1, -1]) {
    let d = -46 + R() * 6, i = Math.floor(R() * 5), schoolAt = P.school && s > 0 ? 205 : null;
    while (d < end) {
      let n = P.set[i++ % P.set.length], S = size[n];
      if (schoolAt && d > schoolAt) { n = "maktab"; S = size[n]; schoolAt = null; }
      if (!free(d, S.w)) { d += 2; i--; if (n === "maktab") schoolAt = 205; continue; }
      const g = await load("b_" + n); B.model("c" + s + Math.floor(d / 70), g, s * (X0 + S.f + (n === "maktab" ? 7 : R() * 1.5)), 0.1, z(d + S.w / 2), s > 0 ? -Math.PI / 2 : Math.PI / 2, R); d += S.w + (P.district === "mahalla" ? 0.6 : 3 + R() * 6);
    }
    for (const c of [...allCross, ...rails]) for (const w of [1, -1]) { const n = P.back[w > 0 ? 0 : 1], S = size[n]; for (const x of MOBILE ? [62] : [62, 105]) B.model("x" + s + c, await load("b_" + n), s * x, 0, z(c + w * (CH + 9 + S.f)), w > 0 ? 0 : Math.PI, R); }
    if (!MOBILE) for (let q = 0; q < end; q += 62) { const n = P.back[Math.floor(q / 62) % 2], S = size[n]; if (!allCross.some(c => Math.abs(c - q) < 24) && !rails.some(c => Math.abs(c - q) < 24)) B.model("b" + s + Math.floor(q / 130), await load("b_" + n), s * (X0 + 48 + R() * 12), 0, z(q), s > 0 ? -Math.PI / 2 : Math.PI / 2, R); }
  }
  // yoʻl oxirida mashhur bino
  B.model("lm", await load("b_" + P.landmark), 0, 0.1, z(end + 2 * CH + 20), 0, R); B.top("lmg", "paver", -60, 60, z(end + 2 * CH + 60), z(end + 2 * CH), 0.08, 2.6);
  B.build(sc);
  // teleminora ufqda (tumansiz, havo rangi bilan)
  const tw = new Batch(), side = (L.seed || 7) % 2 ? 1 : -1, hz = new THREE.Color(rain ? "rgb(160,167,175)" : "rgb(196,214,232)");
  tw.model("t", await load("b_tower"), side * 150, -6, z(end + 330), 0.4, R, 0.9);
  tw.build(sc, { mat: (n) => { const m = cityMat(n).clone(); m.fog = false; m.emissive = hz; m.emissiveMap = null; m.emissiveIntensity = 0.55; m.color.multiplyScalar(0.45); return m; } });
  // daraxt, buta, chiroq ustunlari
  const T = { chinor: [], terak: [], tut: [], archa: [], buta: [] }, lamps = [], main = P.district === "mahalla" ? "tut" : P.district === "yangi" ? "chinor" : "terak";
  for (const [a, b, s] of lawns) {
    const x = (u) => s * (H + SW + u);
    for (let d = a + 5 + R() * 3; d < b - 5; d += 10 + R() * 4) { const n = R() < 0.68 ? main : R() < 0.5 ? "archa" : "tut"; T[n].push({ x: x(1.65), y: 0.1, z: z(d), r: R() * 6.28, k: 0.8 + R() * 0.35, t: R() }); }
    for (let d = a + 2; d < b - 2; d += 1.05) if (Math.floor((d + 900) / 14) % 2 === (s > 0 ? 0 : 1)) T.buta.push({ x: x(2.75), y: 0.08, z: z(d), r: R() * 6.28, k: 0.75 + R() * 0.25, t: R() });
    for (let d = Math.ceil((a + 3) / 32) * 32 + (s > 0 ? 0 : 16); d < b - 2; d += 32) if (d > a + 2) lamps.push({ x: s * (H + 0.75), y: 0.15, z: z(d), s });
  }
  // koʻndalang yoʻl va temir yoʻl boʻylab ihota daraxtlari (ufq boʻsh qolmasin)
  for (const c of [...allCross, ...rails]) for (const s of [1, -1]) for (const w of [1, -1]) for (let u = 44; u < 230; u += MOBILE ? 16 : 9) T[u % 4 < 1 ? "chinor" : "terak"].push({ x: s * (u + R() * 3), y: 0, z: z(c + w * (CH + 3.5)), r: R() * 6.28, k: 0.8 + R() * 0.4, t: R() });
  await Promise.all(Object.entries(T).map(([n, l]) => scatter(sc, "d_" + n, l, n !== "buta" || !MOBILE)));
  game.lamps = lamps; lampPosts(sc, lamps);
}

function lampPosts(sc, items) {
  if (!items.length) return;
  const B = new Batch(), m = new THREE.Matrix4(), up = (g, mt, x, y, z, rz = 0) => { m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(1, 1, 1)); return [g, mt, m.clone()]; };
  const parts = [up(new THREE.CylinderGeometry(0.06, 0.1, 8, 10), "metal", 0, 4, 0), up(new THREE.CylinderGeometry(0.15, 0.17, 0.7, 10), "metal", 0, 0.35, 0), up(new THREE.CylinderGeometry(0.04, 0.05, 2, 8), "metal", -0.95, 8.2, 0, Math.PI / 2 - 0.2), up(new THREE.BoxGeometry(0.75, 0.1, 0.26), "dark", -2.1, 8.42, 0), up(new THREE.BoxGeometry(0.6, 0.02, 0.2), "lamp", -2.1, 8.36, 0)];
  const r = new THREE.Matrix4();
  items.forEach(i => { r.makeRotationY(i.s > 0 ? 0 : Math.PI).setPosition(i.x, i.y, i.z); parts.forEach(([g, mt, mm]) => B.geo("l" + Math.floor(i.z / 130), mt, g, new THREE.Matrix4().multiplyMatrices(r, mm))); });
  B.build(sc);
}

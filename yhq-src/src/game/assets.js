// 3D modellar: avtomobil, bino va daraxtlar Blenderda shu loyiha uchun yasalgan;
// odamlar tanasi MakeHuman (CC0) asosida, kiyim va harakatlari shu yerda yaratilgan.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { clone as skClone } from "three/examples/jsm/utils/SkeletonUtils.js";

const BASE = import.meta.env.BASE_URL + "models/";
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
export const MOBILE = typeof matchMedia !== "undefined" && (matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600);

export function load(name) {
  if (!cache.has(name)) {
    const p = new Promise((res, rej) => loader.load(BASE + name + ".glb", res, undefined, rej));
    p.catch(() => cache.delete(name));
    cache.set(name, p);
  }
  return cache.get(name);
}
export async function preload(names, onProgress) {
  let done = 0;
  const tick = () => onProgress && onProgress(++done / names.length);
  await Promise.all(names.map(n => load(n).then(tick, tick)));
}

/* ---------- teksturalar va umumiy materiallar ---------- */
const texLoader = new THREE.TextureLoader();
const texs = new Map();
export function tex(name, srgb = false) {
  if (!texs.has(name)) {
    const t = texLoader.load(BASE + "tex/" + name + ".webp");
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MOBILE ? 4 : 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    texs.set(name, t);
  }
  return texs.get(name);
}
export const loadTex = (name) => new Promise((res, rej) => texLoader.load(BASE + "tex/" + name + ".webp", res, undefined, rej));

const lib = new Map();
const std = (o) => new THREE.MeshStandardMaterial(o);
const phy = (o) => new THREE.MeshPhysicalMaterial(o);
const surf = (n, o = {}, ns = 1) => std({ map: tex(n, true), normalMap: tex(n + "_n"), normalScale: new THREE.Vector2(ns, ns), roughness: 0.92, ...o });

/* Qoʻsh tomonlama barglar: normal kamera tomonga agʻdarilmasin (soya yumshoq chiqadi) */
function leafMat(name) {
  const m = std({ map: tex(name, true), alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide, vertexColors: true, roughness: 0.8, envMapIntensity: 0.7 });
  m.map.wrapS = m.map.wrapT = THREE.ClampToEdgeWrapping;
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0"));
  };
  return m;
}

/* Bino va koʻcha materiallari (nomlar Blenderdagi bilan bir xil) */
export function cityMat(name) {
  if (lib.has(name)) return lib.get(name);
  const [kind, hex] = name.split("#");
  const col = hex ? new THREE.Color("#" + hex) : undefined;
  const v = { vertexColors: true };
  const make = {
    plaster: () => surf("plaster", { ...v, color: col }, 0.6), plaster_a: () => surf("plaster", { ...v, color: col }, 0.6), plaster_t: () => surf("plaster", { ...v, color: col, roughness: 0.45 }, 0.3),
    brick: () => surf("brick", v), concrete: () => surf("concrete", v), roof: () => surf("roof", { ...v, roughness: 0.6, metalness: 0.25 }), girih: () => surf("girih", { ...v, roughness: 0.35 }),
    glass: () => phy({ ...v, roughness: 0.04, ior: 2.1, envMapIntensity: 1.25 }), frame: () => std({ ...v, color: 0xe6e6e2, roughness: 0.5 }), dark: () => std({ ...v, color: 0x23272b, roughness: 0.5 }),
    metal: () => std({ ...v, color: 0xb9bcbd, roughness: 0.45, metalness: 0.4 }), awn_r: () => std({ ...v, color: 0xa8322c, roughness: 0.9, side: THREE.DoubleSide }), awn_g: () => std({ ...v, color: 0x2f6b46, roughness: 0.9, side: THREE.DoubleSide }), awn_b: () => std({ ...v, color: 0x2a5688, roughness: 0.9, side: THREE.DoubleSide }),
    lamp: () => std({ ...v, color: 0xfff0d0, roughness: 0.4 }),
    bark: () => std({ ...v, color: 0x6b5a48, roughness: 1 }), leaf: () => leafMat("leaf"), needle: () => leafMat("needle"),
    asphalt: () => surf("asphalt", { roughnessMap: tex("asphalt_r"), roughness: 1 }), paver: () => surf("paver", { roughness: 0.9 }), curb: () => surf("concrete", { color: 0xd9d6cf }), grass: () => surf("grass", { roughness: 1 }),
    signm: () => std({ map: shopAtlas(), roughness: 0.4, emissive: 0xffffff, emissiveMap: shopAtlas(), emissiveIntensity: 0.12 })
  }[kind];
  const m = make ? make() : std({ ...v, color: col || 0xcccccc });
  m.name = name; lib.set(name, m);
  return m;
}

/* Doʻkon peshlavhalari: bitta atlasda 20 ta yozuv */
const SHOPS = [["DORIXONA", "#0f7a3d", "#fff", "✚"], ["NON · SOMSA", "#8a3b12", "#ffe9c4"], ["CHOYXONA", "#0b5e6b", "#fff"], ["SUPERMARKET", "#c4161c", "#fff"], ["GO‘ZALLIK SALONI", "#7b2358", "#ffe3f3"], ["KITOBLAR", "#1c3f7c", "#fff"], ["OSH MARKAZI", "#b3541e", "#fff"],
  ["TELEFON SERVIS", "#101820", "#4fd1ff"], ["GULLAR", "#e9f3e6", "#24702f"], ["KIYIMLAR", "#20242b", "#f3e6c8"], ["MEVA-SABZAVOT", "#2f7d32", "#fffbe0"], ["NOTARIUS", "#1f3b63", "#ffe08a"], ["STOMATOLOGIYA", "#f2f7fa", "#0d6fa8"], ["LAG‘MON", "#a11d21", "#ffd86b"], ["KOFE", "#3b2417", "#f1d9b8"],
  ["O‘QUV MARKAZI", "#15509e", "#fff"], ["BANK", "#0a7d5a", "#fff"], ["AVTO EHTIYOT QISMLAR", "#26292e", "#ffb300"], ["OPTIKA", "#ffffff", "#c4161c"], ["SARTAROSHXONA", "#0f2b46", "#fff"]];
let atlas = null;
function shopAtlas() {
  if (atlas) return atlas;
  const c = document.createElement("canvas"); c.width = 1024; c.height = 1024; const g = c.getContext("2d");
  SHOPS.forEach(([t, bg, fg, ic], i) => {
    const x = (i % 2) * 512, y = Math.floor(i / 2) * 102; g.fillStyle = bg; g.fillRect(x, y, 512, 102);
    g.fillStyle = "rgba(255,255,255,.10)"; g.fillRect(x, y, 512, 34); g.strokeStyle = fg; g.globalAlpha = 0.5; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, 500, 90); g.globalAlpha = 1;
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; const s = (ic ? ic + " " : "") + t; let fs = 62; do { g.font = `800 ${fs}px Arial, sans-serif`; fs -= 2; } while (g.measureText(s).width > 460); g.fillText(s, x + 256, y + 54);
  });
  atlas = new THREE.CanvasTexture(c); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4;
  return atlas;
}

/* ---------- koʻp mayda qismni bitta meshga yigʻuvchi ---------- */
export class Batch {
  constructor() { this.b = new Map(); this.v = new THREE.Vector3(); this.nm = new THREE.Matrix3(); }
  slot(key, mat) { const k = key + "|" + mat; if (!this.b.has(k)) this.b.set(k, { mat, P: [], N: [], U: [], C: [], I: [], n: 0 }); return this.b.get(k); }
  geo(key, mat, g, mx, uvf) {
    const s = this.slot(key, mat), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color, v = this.v;
    this.nm.getNormalMatrix(mx);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mx); s.P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(this.nm).normalize(); s.N.push(v.x, v.y, v.z);
      let a = u ? u.getX(i) : 0, b = u ? u.getY(i) : 0; if (uvf) [a, b] = uvf(a, b); s.U.push(a, b);
      if (c) s.C.push(c.getX(i), c.getY(i), c.getZ(i)); else s.C.push(1, 1, 1);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) s.I.push(g.index.getX(i) + s.n); else for (let i = 0; i < p.count; i++) s.I.push(i + s.n);
    s.n += p.count;
  }
  quad(key, mat, a, b, c, d, nrm, tile = 1) { // a-b-c-d soat miliga teskari; uv dunyo koordinatasidan
    const s = this.slot(key, mat);
    for (const p of [a, b, c, d]) { s.P.push(...p); s.N.push(...nrm); s.C.push(1, 1, 1); if (Math.abs(nrm[1]) > 0.5) s.U.push(p[0] / tile, -p[2] / tile); else if (Math.abs(nrm[0]) > 0.5) s.U.push(p[2] / tile, p[1] / tile); else s.U.push(p[0] / tile, p[1] / tile); }
    s.I.push(s.n, s.n + 1, s.n + 2, s.n, s.n + 2, s.n + 3); s.n += 4;
  }
  top(key, mat, x0, x1, z0, z1, y, tile = 1) { this.quad(key, mat, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], tile); }
  box(key, mat, x0, x1, y0, y1, z0, z1, tile = 1) {
    this.top(key, mat, x0, x1, z0, z1, y1, tile);
    this.quad(key, mat, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], tile); this.quad(key, mat, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], tile);
    this.quad(key, mat, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], tile); this.quad(key, mat, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], tile);
  }
  /* gltf modelini (r burilish, x,z joy) qoʻshish */
  model(key, g, x, y, z, ry, rnd = Math.random, k = 1) {
    const root = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(k, k, k)), m = new THREE.Matrix4();
    g.scene.updateMatrixWorld(true);
    g.scene.traverse(o => {
      if (!o.isMesh) return;
      m.multiplyMatrices(root, o.matrixWorld);
      if (o.material.name === "signm") { const i = Math.floor(rnd() * SHOPS.length), cx = (i % 2) * 0.5, cy = 1 - (Math.floor(i / 2) + 1) * 102 / 1024; this.geo(key, "signm", o.geometry, m, (a, b) => [cx + a * 0.5, cy + (1 - b) * 102 / 1024]); }
      else this.geo(key, o.material.name, o.geometry, m);
    });
  }
  build(scene, opt = {}) {
    for (const [k, s] of this.b) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(s.P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(s.N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(s.U, 2));
      const m = opt.mat ? opt.mat(s.mat) : cityMat(s.mat);
      if (m.vertexColors) g.setAttribute("color", new THREE.Float32BufferAttribute(s.C, 3));
      g.setIndex(s.I); g.computeBoundingSphere();
      const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = !/^ground/.test(k) && !/glass|signm|frame/.test(s.mat); o.matrixAutoUpdate = false; o.name = k; scene.add(o);
    }
    this.b.clear();
  }
}

/* Bir xil modelning koʻp nusxasi (daraxt, chiroq ustuni) */
export async function scatter(scene, name, items, shadow = true) {
  if (!items.length) return;
  const g = await load(name), m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  g.scene.updateMatrixWorld(true);
  // 90 m li boʻlaklar: koʻrinmaydiganlari chizilmaydi
  const parts = new Map(); items.forEach(i => { const k = Math.floor(i.z / 90); if (!parts.has(k)) parts.set(k, []); parts.get(k).push(i); });
  for (const list of parts.values()) g.scene.traverse(o => {
    if (!o.isMesh) return;
    const im = new THREE.InstancedMesh(o.geometry, cityMat(o.material.name), list.length); im.castShadow = shadow; im.receiveShadow = true;
    list.forEach((i, n) => {
      const k = i.k || 1; m.compose(new THREE.Vector3(i.x, i.y || 0, i.z), q.setFromAxisAngle(Y, i.r || 0), new THREE.Vector3(k, k, k)).multiply(o.matrixWorld); im.setMatrixAt(n, m);
      if (o.material.name !== "bark") { const t = i.t ?? 0.5; im.setColorAt(n, c.setRGB(0.86 + 0.26 * t, 0.94 + 0.1 * t, 0.85 + 0.12 * (1 - t))); }
    });
    im.computeBoundingSphere(); scene.add(im);
  });
}

/* ---------- avtomobillar ---------- */
const PAINTS = [0xf1f1ee, 0xf1f1ee, 0xf1f1ee, 0xe9e9e6, 0xb9bdc0, 0xa2a7ab, 0x15171a, 0x1b1d20, 0x5a5f64, 0x7d1016, 0x1b3a63, 0xb7a98a, 0x23422f];
const SPEC = {
  player: { m: "sedan", paint: 0xa10f18 }, sedan: { m: "sedan" }, sedan_sports: { m: "sedan" }, taxi: { m: "sedan", paint: 0xf2b705, taxi: true }, suv: { m: "suv" }, suv_luxury: { m: "suv", paint: 0x101215 },
  van: { m: "minivan" }, delivery_van: { m: "van", paint: 0xf1f1ee }, hatchback_sports: { m: "hatch" }, hatch: { m: "hatch" }, bus: { m: "bus", paint: 0x1f7a4a }, truck: { m: "truck", paint: 0x1f4f8a }, truck_flat: { m: "truck", paint: 0xb5b8ba },
  garbage_truck: { m: "truck", paint: 0xc4581a }, police_car: { m: "sedan", paint: 0xf3f4f4, stripe: [0.50, 0.70, 0x0c3f9e] }, ambulance: { m: "van", paint: 0xf5f5f3, stripe: [0.85, 1.12, 0xc4161c] }
};
export const CARS = ["sedan", "sedan", "hatch", "hatch", "suv", "van", "taxi", "delivery_van", "sedan_sports", "suv_luxury"];
export const BIG = ["truck", "bus", "truck_flat"];
export const VEHICLE_FILES = ["sedan", "hatch", "suv", "minivan", "van", "bus", "truck"].flatMap(n => ["r_" + n, "r_" + n + "_l"]);

function plate() {
  const L = "ABCDEFHKLMNOPRSTUXYZ", r = (n) => Math.floor(Math.random() * n), c = document.createElement("canvas"); c.width = 512; c.height = 112; const g = c.getContext("2d");
  g.fillStyle = "#f7f7f5"; g.fillRect(0, 0, 512, 112); g.strokeStyle = "#111"; g.lineWidth = 6; g.strokeRect(4, 4, 504, 104); g.fillStyle = "#111"; g.fillRect(104, 4, 5, 104);
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 78px Arial Narrow, Arial"; g.fillText(["01", "10", "20", "30", "40", "60", "70"][r(7)], 56, 60); g.fillText(`${L[r(20)]} ${100 + r(900)} ${L[r(20)]}${L[r(20)]}`, 274, 60, 310);
  g.fillStyle = "#0099b5"; g.fillRect(446, 26, 48, 10); g.fillStyle = "#fff"; g.fillRect(446, 36, 48, 9); g.fillStyle = "#1eb53a"; g.fillRect(446, 45, 48, 10); g.fillStyle = "#111"; g.font = "bold 30px Arial"; g.fillText("UZ", 470, 82);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return std({ map: t, roughness: 0.35 });
}
const plates = [];
const getPlate = () => { if (plates.length < 10) { plates.push(plate()); return plates[plates.length - 1]; } return plates[Math.floor(Math.random() * 10)]; };

const CM = {
  glass: () => phy({ color: 0x07090b, roughness: 0.03, ior: 2.0, envMapIntensity: 1.2 }), black: () => std({ color: 0x0d0e10, roughness: 0.55 }), gap: () => std({ color: 0x020202, roughness: 1 }), chrome: () => std({ color: 0xd8dadb, metalness: 1, roughness: 0.16 }),
  lamp: () => phy({ color: 0xdfe5ea, roughness: 0.05, metalness: 0.5, clearcoat: 1, emissive: 0xffffff, emissiveIntensity: 0.12 }), led: () => std({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.1 }), tailb: () => std({ color: 0xb0161a, roughness: 0.15, emissive: 0xff2018, emissiveIntensity: 0.25 }),
  amber: () => std({ color: 0xc96a06, roughness: 0.25 }), tyre: () => std({ color: 0x17181a, roughness: 0.95 }), rim: () => std({ color: 0xa9adb1, metalness: 0.9, roughness: 0.3 }), disc: () => std({ color: 0x3a3d40, metalness: 0.8, roughness: 0.4 }),
  under: () => std({ color: 0x0a0a0b, roughness: 1 }), white: () => std({ color: 0xe8e8e6, roughness: 0.4 }), steel: () => std({ color: 0x8d9196, metalness: 0.7, roughness: 0.4 })
};
const cmat = (n) => { const k = "car:" + n; if (!lib.has(k)) lib.set(k, (CM[n] || CM.black)()); return lib.get(k); };
function paintMat(spec) {
  const color = spec.paint ?? PAINTS[Math.floor(Math.random() * PAINTS.length)], k = "paint:" + color + (spec.stripe ? "s" : "");
  if (lib.has(k)) return lib.get(k);
  const m = phy({ color, roughness: 0.42, metalness: color === 0xf1f1ee || spec.stripe || spec.taxi ? 0 : 0.35, clearcoat: 1, clearcoatRoughness: 0.04 });
  if (spec.stripe) {
    const [a, b, c] = spec.stripe, q = new THREE.Color(c);
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vO;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvO = (modelMatrix * vec4(position, 1.0)).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vO;").replace("#include <color_fragment>", `#include <color_fragment>\nif (vO.y > ${a.toFixed(3)} && vO.y < ${b.toFixed(3)}) diffuseColor.rgb = vec3(${q.r.toFixed(4)}, ${q.g.toFixed(4)}, ${q.b.toFixed(4)});`);
    };
    m.customProgramCacheKey = () => k;
  }
  lib.set(k, m); return m;
}
let blob = null;
function blobMat() {
  if (blob) return blob;
  const c = document.createElement("canvas"); c.width = 64; c.height = 128; const g = c.getContext("2d"); g.filter = "blur(9px)"; g.fillStyle = "#000"; g.fillRect(12, 14, 40, 100);
  blob = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.62, depthWrite: false }); return blob;
}

/* Avtomobil: oldi -Z ga qaragan, haqiqiy oʻlchamda (metr) */
export async function makeVehicle(name) {
  const spec = SPEC[name] || SPEC.sedan;
  const [hi, lo] = await Promise.all([load("r_" + spec.m), load("r_" + spec.m + "_l")]);
  const paint = paintMat(spec), brakeMat = std({ color: 0x7a0a0c, roughness: 0.2, emissive: 0xff1a12, emissiveIntensity: 0.15 }), pl = getPlate();
  const wheels = [], lod = new THREE.LOD();
  [hi, lo].forEach((g, i) => {
    const o = g.scene.clone(true);
    o.traverse(q => {
      if (/^wheel/.test(q.name) && !/^wheel/.test(q.parent?.name || "")) wheels.push(q);
      if (!q.isMesh) return;
      const n = q.material.name; q.castShadow = !/lamp|led|tail|amber|gap/.test(n); q.receiveShadow = true;
      q.material = /^plate/.test(q.name) || /^plate/.test(q.parent?.name || "") ? pl : n === "paint" ? paint : n === "tail" ? brakeMat : cmat(n);
    });
    lod.addLevel(o, i ? (MOBILE ? 18 : 38) : 0);
  });
  const wrap = new THREE.Group(); wrap.add(lod);
  const dims = new THREE.Box3().setFromObject(lod.levels[1].object).getSize(new THREE.Vector3());
  const big = dims.z > 6.2; dims.x = Math.min(dims.x, big ? 2.45 : 1.84);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(dims.x * 1.45, dims.z * 1.2), blobMat()); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.024; sh.renderOrder = 1; wrap.add(sh);
  if (spec.taxi) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 64; const g = c.getContext("2d"); g.fillStyle = "#ffd21a"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#111"; g.font = "bold 50px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("TAXI", 128, 35);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = std({ color: 0xffd21a, roughness: 0.4 }), f = std({ map: t, roughness: 0.4 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.17, 0.2), [s, s, s, s, f, f]); b.position.set(0, dims.y + 0.07, 0.1); b.castShadow = true; wrap.add(b);
  }
  wrap.userData = { kind: "vehicle", name, dims, wheels, brakeMat, pivot: lod };
  return wrap;
}

/* ---------- odamlar ---------- */
export const PEOPLE = ["erkak1", "erkak2", "yigit", "chol", "ishchi", "ayol1", "ayol2", "ayol3", "kampir"];
export const KIDS = ["bola", "qiz"];
const HEIGHT = { erkak1: 1.77, erkak2: 1.8, yigit: 1.74, chol: 1.7, ishchi: 1.73, ayol1: 1.64, ayol2: 1.67, kampir: 1.58, ayol3: 1.62, bola: 1.28, qiz: 1.26, ypx: 1.8 };
let skin = null;
/* Odam: oldi -Z, animatsiyalar: idle, walk, sprint, die, pick-up, signal */
export async function makePerson(name, h) {
  const g = await load("h_" + name), inner = skClone(g.scene);
  skin = skin || std({ vertexColors: true, roughness: 0.78, envMapIntensity: 0.8 });
  const bones = {};
  inner.traverse(o => { if (o.name) bones[o.name] = o; if (o.isMesh) { o.material = skin; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  inner.updateMatrixWorld(true);
  const a = bones["arm-left"].getWorldPosition(new THREE.Vector3()), b = bones["bilak-left"].getWorldPosition(new THREE.Vector3()), c = bones["kaft-left"].getWorldPosition(new THREE.Vector3());
  const rest = Math.atan2(b.x - a.x, a.y - b.y), rest2 = Math.atan2(c.x - b.x, b.y - c.y);
  const k = h ? h / HEIGHT[name] : 1; inner.scale.multiplyScalar(k); inner.rotation.y = Math.PI;
  const wrap = new THREE.Group(); wrap.add(inner);
  const mixer = new THREE.AnimationMixer(inner), clips = {}, actions = {};
  g.animations.forEach(q => { clips[q.name] = q; });
  const play = (nm, fade = 0.2, once = false) => {
    const clip = clips[nm]; if (!clip) return;
    const q = actions[nm] || (actions[nm] = mixer.clipAction(clip));
    if (once) { q.setLoop(THREE.LoopOnce, 1); q.clampWhenFinished = true; }
    Object.values(actions).forEach(o => { if (o !== q) o.fadeOut(fade); });
    q.reset().fadeIn(fade).play();
    if (!once) q.time = Math.random() * clip.duration;
  };
  /* qoʻlni aniq holatga keltirish: yon (0 — pastga, π/2 — yonga, π — tepaga) va old burchak */
  const Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  const setArm = (side, out, fwd = 0, lerp = 1) => {
    const s = side === "left" ? 1 : -1;
    q1.setFromAxisAngle(X, -fwd).multiply(q2.setFromAxisAngle(Z, s * (out - rest))); bones["arm-" + side].quaternion.slerp(q1, lerp);
    bones["bilak-" + side].quaternion.setFromAxisAngle(Z, s * (rest - rest2));
  };
  wrap.userData = { kind: "person", mixer, play, bones, inner, setArm, h: h || HEIGHT[name] };
  return wrap;
}

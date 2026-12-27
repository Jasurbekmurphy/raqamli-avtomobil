// 3D modellar: Kenney (Car Kit, City Kit, Mini Characters, Nature Kit) va Quaternius — CC0 litsenziya.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { clone as skClone } from "three/examples/jsm/utils/SkeletonUtils.js";

const BASE = import.meta.env.BASE_URL + "models/";
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();

export const CARS = ["sedan", "sedan_sports", "taxi", "suv", "suv_luxury", "van", "hatchback_sports", "delivery_van"];
export const BIG = ["truck", "truck_flat", "garbage_truck"];
export const BUILDINGS = ["building_a", "building_b", "building_c", "building_d", "building_e", "building_f", "building_g", "building_h", "skyscraper_a", "skyscraper_b", "skyscraper_c"];
export const TREES = ["tree_oak", "tree_pine", "tree_fat"];
export const PEOPLE = ["mini_male_a", "mini_male_b", "mini_male_c", "mini_male_d", "mini_male_e", "mini_male_f", "mini_female_a", "mini_female_b", "mini_female_c", "mini_female_d", "mini_female_e", "mini_female_f"];
const ALL = [...CARS, ...BIG, "police_car", "ambulance", "firetruck", ...BUILDINGS, ...TREES, "bush", "bush_large", ...PEOPLE];

function load(name) {
  if (!cache.has(name)) {
    cache.set(name, new Promise((res, rej) => loader.load(BASE + name + ".glb", g => res(g), undefined, rej)));
  }
  return cache.get(name);
}

export async function preload(names = ALL, onProgress) {
  let done = 0;
  await Promise.all(names.map(n => load(n).then(() => onProgress && onProgress(++done / names.length)).catch(() => onProgress && onProgress(++done / names.length))));
}

function prepMaterials(root) {
  root.traverse(o => {
    if (o.isMesh) {
      o.castShadow = true; o.receiveShadow = true;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach(m => { if (!m) return; if (m.map) m.map.anisotropy = 4; if (m.metalness > 0.5 && !m.metalnessMap) { m.metalness = 0.05; m.roughness = Math.max(m.roughness, 0.7); } });
    }
  });
}

/* Avtomobil: oldi -Z tomonga qaragan, uzunligi `len` metrga keltirilgan konteyner */
export async function makeVehicle(name, len = 4.4) {
  const g = await load(name);
  const inner = skClone(g.scene);
  prepMaterials(inner);
  // oldingi gʻildiraklar qaysi tomonda?
  let fz = 0, n = 0;
  inner.traverse(o => { if (/wheel-front/.test(o.name)) { const p = new THREE.Vector3(); o.getWorldPosition(p); fz += p.z; n++; } });
  const box = new THREE.Box3().setFromObject(inner);
  const size = box.getSize(new THREE.Vector3());
  const longZ = size.z >= size.x;
  if (!longZ) inner.rotation.y = Math.PI / 2;
  if (n && longZ && fz / n > 0) inner.rotation.y = Math.PI; // oldi +Z boʻlsa, -Z ga buramiz
  const pivot = new THREE.Group();
  pivot.add(inner);
  pivot.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(pivot);
  const s2 = b2.getSize(new THREE.Vector3());
  const k = len / s2.z;
  inner.scale.multiplyScalar(k);
  pivot.updateMatrixWorld(true);
  const b3 = new THREE.Box3().setFromObject(pivot);
  const c = b3.getCenter(new THREE.Vector3());
  inner.position.x -= c.x; inner.position.z -= c.z; inner.position.y -= b3.min.y;
  const wrap = new THREE.Group();
  wrap.add(pivot);
  const dims = b3.getSize(new THREE.Vector3());
  const wheels = [];
  inner.traverse(o => { if (/^wheel/.test(o.name)) wheels.push(o); });
  // stop-chiroqlar
  const blMat = new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff1a1a, emissiveIntensity: 0.15 });
  for (const sx of [-1, 1]) {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(dims.x * 0.18, dims.y * 0.07, 0.06), blMat);
    bl.position.set(sx * dims.x * 0.34, dims.y * 0.45, dims.z / 2 + 0.02);
    wrap.add(bl);
  }
  wrap.userData = { kind: "vehicle", name, dims, wheels, brakeMat: blMat, pivot };
  return wrap;
}

/* Odam: balandligi `h` metr, oldi -Z, animatsiyalari bilan */
export async function makePerson(name, h = 1.75) {
  const g = await load(name);
  const inner = skClone(g.scene);
  prepMaterials(inner);
  inner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner);
  const size = box.getSize(new THREE.Vector3());
  inner.scale.multiplyScalar(h / size.y);
  inner.rotation.y = Math.PI; // Kenney qahramonlari +Z ga qaraydi
  const wrap = new THREE.Group();
  wrap.add(inner);
  const mixer = new THREE.AnimationMixer(inner);
  const clips = {};
  g.animations.forEach(a => { clips[a.name] = a; });
  const actions = {};
  const play = (nm, fade = 0.2, once = false) => {
    const clip = clips[nm]; if (!clip) return;
    const a = actions[nm] || (actions[nm] = mixer.clipAction(clip));
    if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
    Object.values(actions).forEach(o => { if (o !== a) o.fadeOut(fade); });
    a.reset().fadeIn(fade).play();
  };
  const bones = {};
  inner.traverse(o => { if (o.name) bones[o.name] = o; });
  wrap.userData = { kind: "person", mixer, play, bones, inner, h };
  return wrap;
}

export async function makeStatic(name, target, axis = "x") {
  const g = await load(name);
  const inner = g.scene.clone(true);
  prepMaterials(inner);
  inner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner);
  const size = box.getSize(new THREE.Vector3());
  const k = target / (axis === "y" ? size.y : Math.max(size.x, size.z));
  inner.scale.multiplyScalar(k);
  inner.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(inner);
  const c = b2.getCenter(new THREE.Vector3());
  inner.position.x -= c.x; inner.position.z -= c.z; inner.position.y -= b2.min.y;
  const wrap = new THREE.Group(); wrap.add(inner);
  wrap.userData.size = b2.getSize(new THREE.Vector3());
  return wrap;
}

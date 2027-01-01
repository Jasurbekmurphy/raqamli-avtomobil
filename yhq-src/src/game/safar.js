// Belgilar safari: belgini ovozda tushuntirib boruvchi haydash. Dvijok — Game (Engine.js), bu yerda safarga xos vaziyatlar.
import * as THREE from "three";
import { FEATURES, W, signPost, cone, box, white, poleM, mat } from "./Engine.js";
import { makeVehicle } from "./assets.js";
import { voice } from "./audio.js";
import { SIGNS } from "../avto/signs.js";
import { SAFAR } from "./safar-data.js";

const stripe = () => mat("redbar", () => new THREE.MeshStandardMaterial({ color: 0xd71920, roughness: 0.6 }));
/* yoʻl toʻsigʻi: oq-qizil taxtali toʻsqich */
const barrier = (x, z, w = 2.6) => { const g = new THREE.Group(); for (const y of [0.55, 0.95]) for (let i = 0; i < 6; i++) { const b = box(w / 6, 0.22, 0.05, i % 2 ? white() : stripe()); b.position.set((i - 2.5) * w / 6, y, 0); g.add(b); } for (const s of [-1, 1]) { const l = box(0.07, 1.1, 0.07, poleM()); l.position.set(s * w * 0.42, 0.55, -0.05); g.add(l); const f = box(0.08, 0.06, 0.7, poleM()); f.position.set(s * w * 0.42, 0.03, 0); g.add(f); } g.position.set(x, 0, z); return g; };
/* tuproq uyumi */
const soil = (x, z, r, h) => { const g = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), n = 1 + 0.13 * Math.sin(a * 9 + c * 5) * Math.cos(c * 8 - b * 4); p.setXYZ(i, a * r * n, b ** 1.25 * h * n, c * r * 1.25 * n); } g.computeVertexNormals(); const m = new THREE.Mesh(g, mat("tuproq", () => new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 1 }))); m.castShadow = m.receiveShadow = true; m.position.set(x, 0, z); return m; };
const at = (g, n, x, z) => { n.x = x; n.z = z; n.obj.position.set(x, 0, z); };
const NOMLAR = ["gentra", "sedan", "suv", "hatch", "malibu", "tracker", "traverse"]; let ni = 0; const nom = () => NOMLAR[ni++ % NOMLAR.length];

Object.assign(FEATURES, {
  /* Belgi va uning tushuntirishi */
  belgi: {
    async build() {
      const g = this.g; if (this.post !== false) { const s = signPost(this.c, { arg: this.arg }, 3.1, 1.5); s.position.set(g.roadHalf + 0.75, 0.16, -this.d); g.scene.add(s); }
      if (this.idx === 0) g.saf = { i: -1, res: Array(this.n).fill(0) };
      if (this.d < (g.L.from || 0)) { g.saf.res[this.idx] = g.L.natija?.[this.idx] || 1; this.state.on = this.state.end = true; }
    },
    update(dt) {
      const g = this.g, st = this.state, pd = -g.player.z, S = g.saf;
      if (this.idx === 0) { if (g._sig && g.t > g._sig) { g._sig = 0; g.signal = 0; } if (g.state === "drive" && g.player.v * 3.6 > g.limit + 7 && !voice.busy() && g.t > (g._tz || 0)) { g._tz = g.t + 25; voice.say("tezlik"); }
        const ov = g.player.v * 3.6 - g.limit; g._ov = g.state === "drive" && ov > 12 ? (g._ov || 0) + (dt || 0) : 0; // ogohlantirishdan keyin ham sekinlamasa — jarima, har belgida koʻpi bilan bir marta
        if (g._ov > 4 && g._ovi !== S.i) { g._ovi = S.i; g._ov = 0; g.fines.push({ key: "speed", fine: ov > 40 ? "speed40p" : ov > 20 ? "speed40" : "speed20", note: `${Math.round(g.player.v * 3.6)} km/soat (cheklov ${g.limit})` }); g.score -= 12; g.msg(`Tezlik oshirildi: ${Math.round(g.player.v * 3.6)} km/soat, bu yerda ${g.limit}`, "bad", 4); } }
      if (!st.on && pd > this.d - 85) { st.on = true; S.i = this.idx; st.f0 = g.fines.length; voice.say(this.sid + "_" + this.c); }
      if (st.on && !st.end && pd > this.end) { st.end = true; if (g.state !== "drive") return; const bad = g.fines.length > st.f0; S.res[this.idx] = bad ? -1 : 1; if (!bad && this.ok) voice.say(this.sid + "_" + this.c + "_ok", true); }
    }
  },

  /* Siz asosiy yoʻldasiz: yon koʻchadagilar kutadi, siz oʻtgach yoʻlga chiqadi */
  yon: {
    async build() {
      const g = this.g, H = g.roadHalf; this.cars = [];
      for (const s of [1, -1]) { const p = signPost("2.4", {}, 3, 1.1); p.position.set(s * (H + 1.6), 0.16, -this.d - s * (g.crossHalf + 0.7)); p.rotation.y = s * Math.PI / 2; g.scene.add(p); }
      for (const s of [1, -1]) { const n = await g.spawnCar(s > 0 ? "W" : "E", 0, 0, 0, { vt: 0, ignore: true, keep: true, name: nom() }); if (!n) return; at(g, n, s * (H + 0.9 + n.len / 2), -this.d - s * W / 2); this.cars.push(n); }
    },
    update() { const g = this.g; if (!this.state.go && -g.player.z > this.d + 11) { this.state.go = true; this.cars.forEach((n, i) => { n.vt = 8 - i; n.keep = false; }); } }
  },

  /* Teng chorraha: oʻngdan kelayotgan birinchi, chapdagi sizni kutadi */
  teng: {
    hint: "Teng chorraha",
    async build() {
      const g = this.g, H = g.roadHalf, r = await g.spawnCar("W", 0, 0, 0, { vt: 0, ignore: true, keep: true, name: nom() }), l = await g.spawnCar("E", 0, 0, 0, { vt: 0, ignore: true, keep: true, name: nom() }); if (!l) return;
      at(g, r, H + 26, -this.d - W / 2); at(g, l, -H - 1 - l.len / 2, -this.d + W / 2); this.r = r; this.l = l;
    },
    update() {
      const g = this.g, p = g.player, pd = -p.z, st = this.state, line = this.d - g.crossHalf - 0.6, r = this.r; if (!r || r.crashed) return;
      if (!st.go && pd > this.d - 62) { st.go = true; }
      // oʻngdagi mashina chorrahaga siz bilan bir vaqtda yetib keladi
      if (st.go && !st.past) { const left = line - pd - p.len / 2, tt = Math.max(0.6, left / Math.max(p.v, 4)), dx = r.x - g.roadHalf - 2; r.vt = dx > 0.5 && left > 6 ? Math.min(11, Math.max(3, dx / tt)) : 8; r.v = Math.max(r.v, Math.min(r.vt, r.v + 0.2)); if (r.x < -g.roadHalf) { st.past = true; r.keep = false; } }
      if (!st.passed && pd + p.len / 2 > line + 0.5) { st.passed = true; if (!st.past && r.x > p.x - 1) g.violation("teng", { onDoom: () => { const t = Math.max(0.5, (this.d + W / 2 - pd) / Math.max(p.v, 8)); r.v = r.vt = Math.max(5, (r.x - p.x) / t); } }); }
      if (!st.lgo && pd > this.d + 10 && this.l) { st.lgo = true; this.l.vt = 7; this.l.keep = false; }
    },
    stopLine(n) { if (n.dz !== -1 || this.state.past) return null; const line = this.d - this.g.crossHalf - 0.6; return -n.z + n.len / 2 > line + 0.5 ? null : line; }
  },

  /* Yoʻlning toraygan joyi. kim: "men" — men kutaman (2.6), "qarshi" — qarshidagi kutadi (2.7), "bosh" — qarshi tomon boʻsh */
  tor: {
    hint: "Yoʻl toraygan",
    async build() {
      const g = this.g, d = this.d, q = this.kim === "qarshi", x = (q ? -1 : 1) * W / 2, z = -d;
      g.scene.add(barrier(x, z + 7.5), barrier(x, z - 7.5), soil(x + (q ? -0.3 : 0.3), z - 2.4, 1.15, 0.95));
      for (let i = 0; i < 5; i++) g.scene.add(cone(x + (q ? 1 : -1) * 1.45, z + 6 - i * 3)); for (let i = 0; i < 3; i++) g.scene.add(cone(x + (q ? 1.1 : -1.1) * (1 - i * 0.7), z + (q ? -1 : 1) * (9 + i * 2.2)));
      const t = await makeVehicle("truck_flat").catch(() => null); if (t) { t.position.set((q ? -1 : 1) * (g.roadHalf + 7.2), 0.02, z - 3); t.rotation.y = 0.2; }
      // toʻsiq urilish uchun qattiq
      const n = { obj: new THREE.Group(), dir: "N", dx: 0, dz: -1, x, z, v: 0, vt: 0, len: 15.5, wid: 2.5, wheels: [], ignore: true, keep: true, still: true, parked: true }; n.obj.position.set(x, 0, z); g.scene.add(n.obj); g.npcs.push(n); this.blk = n;
      await g.spawnPerson((q ? -1 : 1) * (g.roadHalf + 1.2), z + 1, { name: "ishchi" });
      if (q) { const c = this.w = await g.spawnCar("S", 0, 0, 0, { vt: 0, ignore: true, keep: true, name: "tracker" }); if (c) at(g, c, -W / 2, z - 17); }
      else for (const s of [1, -1]) { const o = signPost("2.7", {}, 3, 1.1); if (s < 0 && this.kim === "men") { o.position.set(-g.roadHalf - 0.75, 0.16, z - 55); o.rotation.y = Math.PI; g.scene.add(o); } }
    },
    update(dt) {
      const g = this.g, p = g.player, pd = -p.z, st = this.state, d = this.d;
      if (this.w && !st.go && pd > d + 13 && !this.w.crashed) { st.go = true; this.w.vt = 7; }
      // kutgan mashina toʻsiqni aylanib oʻtib, oʻz tasmasiga qaytadi
      if (st.go && this.w && !this.w.crashed) { const c = this.w, s = -c.z - d, to = s < 15.5 && s > -11 ? W / 2 : -W / 2, dx = Math.max(-2.4 * dt, Math.min(2.4 * dt, to - c.x)); c.x += dx; c.obj.rotation.y = Math.PI + Math.atan2(dx / dt, 8) * 1; if (s < -30) c.keep = false; }
      if (this.kim === "men") {
        if (!st.on && pd > d - 88) { st.on = true; st.in = [0, 0]; [62, 84].forEach((k, i) => g.spawnCar("S", 0, 0, 10, { vt: 10, ignore: true, keep: true, name: nom() }).then(n => { if (n) { at(g, n, -W / 2, -d - k); st.in[i] = n; } })); }
        st.busy = st.on && st.in.some(n => n && -n.z > d - 13); if (!st.busy && st.in) st.in.forEach(n => { if (n) n.keep = false; });
        if (!st.bad && st.busy && p.x < 0.35 && pd > d - 24 && pd < d + 12 && st.in.some(n => n && -n.z > pd && -n.z - pd < 42)) { st.bad = true; g.violation("tor"); }
      }
    },
    lane(pd) { return this.kim !== "qarshi" && pd > this.d - 27 && pd < this.d + 9.5 && !this.state.busy; },
    stopLine(n, me) { if (!me || this.kim !== "men" || !(this.state.busy || !this.state.on)) return null; const line = this.d - 17; return -n.z + n.len / 2 > line + 0.5 ? null : line; }
  },

  /* Burilish taqiqlangan chorraha. yon — oʻngdagi koʻcha ogʻzidagi belgi */
  burilma: {
    async build() {
      const g = this.g; this.cars = [];
      if (this.yon) { for (const s of [1, -1]) { const o = signPost(this.yon, {}, 3, 1.5); o.position.set(g.roadHalf + 2.2, 0.16, -this.d + s * (g.crossHalf + 0.7)); o.rotation.y = s > 0 ? -0.25 : -Math.PI / 2; if (s > 0) g.scene.add(o); } }
      const n = await g.spawnCar("W", 0, 0, 0, { vt: 0, ignore: true, keep: true, name: nom() }); if (n) { at(g, n, g.roadHalf + 1 + n.len / 2, -this.d - W / 2); this.n = n; }
    },
    update() {
      const g = this.g, p = g.player, st = this.state; if (!st.bad && Math.abs(-p.z - this.d) < g.crossHalf + 1 && Math.abs(p.x) > g.roadHalf + 1.5) { st.bad = true; g.addFine("burilma"); }
      if (!st.go && this.n && -p.z > this.d + 11) { st.go = true; this.n.vt = 7; this.n.keep = false; }
    }
  },

  /* Sekinroq yuk mashinasi: taqiq tugaguncha oldinda ketadi */
  sekin: {
    async build() { const g = this.g, n = this.n = await g.spawnCar("N", 0, 0, 0, { vt: 0, ignore: true, keep: true, name: "truck", big: true }); if (n) at(g, n, W / 2, -this.d); },
    update() { const g = this.g, n = this.n, pd = -g.player.z; if (!n || n.crashed) return; if (!this.state.on && pd > this.d - 52) { this.state.on = true; n.vt = 11.7; n.v = 6; } if (this.state.on && -n.z > this.to) { n.vt = 24; n.keep = false; } }
  },

  /* Chetda toʻxtagan mashina: inspektor bayonnoma yozyapti yoki taksi yoʻlovchi tushiryapti */
  toxtash: {
    async build() {
      const g = this.g, n = await g.spawnCar("N", 0, 0, 0, { vt: 0, ignore: true, keep: true, parked: true, name: this.taksi ? "taxi" : "malibu_ls" }); if (!n) return; this.n = n; at(g, n, g.roadHalf + n.wid / 2 - 0.75, -this.d); n.obj.position.y = 0.06;
      if (this.cop) { const c = await g.spawnPerson(g.roadHalf + 2.5, -this.d + 1.2, { name: "ypx" }); if (c) c.obj.rotation.y = -1.7; await g.spawnPerson(g.roadHalf + 2.6, -this.d - 0.4, { name: "erkak2" }).then(q => { if (q) q.obj.rotation.y = -0.3; }); }
      if (this.taksi) await g.spawnPerson(g.roadHalf + 2, -this.d + 0.6, { name: "ayol2" });
    },
    update(dt) {
      const g = this.g, p = g.player, st = this.state, pd = -p.z; if (!this.a || g.auto) return;
      if (pd > this.a && pd < this.b && p.v < 0.3) { st.t = (st.t || 0) + dt; if (st.t > 2.5 && !st.bad) { st.bad = true; g.addFine("toxtash"); } } else st.t = 0;
    }
  },

  /* Bekatdan chiqayotgan avtobus */
  bekat: {
    hint: "Bekat",
    async build() {
      const g = this.g, H = g.roadHalf, n = this.n = await g.spawnCar("N", 0, 0, 0, { vt: 0, ignore: true, keep: true, name: "bus", big: true }); if (!n) return; at(g, n, W / 2 + 0.55, -this.d);
      const m = this.m = new THREE.MeshBasicMaterial({ color: 0x3a2200, toneMapped: false }), D = n.obj.userData.dims; for (const q of [-1, 1]) { const b = box(0.1, 0.16, 0.24, m); b.castShadow = false; b.position.set(-D.x * 0.5, D.y * 0.32, q * D.z * 0.46); n.obj.add(b); const e = box(0.3, 0.16, 0.06, m); e.castShadow = false; e.position.set(-D.x * 0.38, D.y * 0.32, q * D.z * 0.497); n.obj.add(e); }
      const s = new THREE.Group(), roof = box(1.7, 0.1, 5, mat("bekat", () => new THREE.MeshStandardMaterial({ color: 0x1558a8, roughness: 0.5 }))); roof.position.y = 2.5; s.add(roof); for (const z of [-2.2, 2.2]) { const l = box(0.1, 2.5, 0.1, poleM()); l.position.set(0.7, 1.25, z); s.add(l); } const bk = box(0.5, 0.08, 3, mat("skam", () => new THREE.MeshStandardMaterial({ color: 0x9a6b3c, roughness: 0.8 }))); bk.position.set(0.4, 0.5, 0); s.add(bk); s.position.set(H + 2.6, 0.16, -this.d); g.scene.add(s);
      await g.spawnPerson(H + 1.7, -this.d + 3, { name: "kampir" });
    },
    update(dt) {
      const g = this.g, n = this.n, p = g.player, st = this.state; if (!n || n.crashed) return;
      if (!st.on && -p.z > this.d - 50) { st.on = true; st.t = 0; } if (!st.on) return; st.t += dt; this.m.color.setHex(st.t < 6 && g.t % 0.8 < 0.4 ? 0xffa21a : 0x3a2200);
      if (st.t > 1.6) { n.vt = Math.min(15, 3 + st.t * 1.1); const dx = Math.max(-0.6 * dt, W / 2 - n.x); n.x += dx; }
      if (!st.bad && st.t < 6 && p.x < 0.4 && -p.z > -n.z - n.len / 2) { st.bad = true; g.addFine("avtobus"); }
    }
  }
});

/* GameView uchun topshiriq koʻrinishi */
export function safarLevel(i, from = 0) {
  const s = SAFAR[i];
  const features = [{ type: "oncoming", from: 0, to: s.length, every: 9 }]; features.length = 0;
  s.b.forEach((b, k) => { const last = Math.max(b.d, ...(b.f || []).map(f => (f.to ? b.d + 180 : f.d) + (f.type === "tor" ? 16 : f.type === "bekat" ? 60 : 9))); features.push({ type: "belgi", idx: k, n: s.b.length, sid: s.id, c: b.c, arg: b.arg, d: b.d, post: b.post, ok: b.ok, end: Math.min(last + 4, s.length - 2) }, ...(b.f || [])); });
  return { id: "safar-" + s.id, name: s.t, safar: s, world: { length: s.length, seed: s.seed, limit: 60, belt: false, features, from } };
}
export const safarOvoz = s => [s.id + "_0", ...s.b.flatMap(b => [s.id + "_" + b.c, ...(b.ok ? [s.id + "_" + b.c + "_ok"] : [])]), "xato", "tamom", "tezlik"];
export { SAFAR, SIGNS };

// Salon ichidan koʻrinish: panel, rul, asboblar, ustunlar, koʻzgu. Oʻyinchi mashinasiga biriktiriladi.
import * as THREE from "three";
const S = (color, roughness = 0.8, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
function sweep(P, xs, mat) { // P: [y, z] profil; xs: [x, siljish z] kesimlar
  const V = [], I = [], n = P.length; xs.forEach(([x, dz]) => P.forEach(([y, z]) => V.push(x, y, z + dz)));
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); mat.side = THREE.DoubleSide; m.receiveShadow = true; return m;
}
const bar = (a, b, r, m, sx = 1) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = new THREE.Mesh(new THREE.CapsuleGeometry(r, A.distanceTo(B), 6, 14), m); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); o.scale.x = sx; return o; };

export function makeSalon(paint) {
  const G = new THREE.Group(), dash = S(0x17181b, 0.88), soft = S(0x232529, 0.92), pil = S(0x4a4844, 0.95), blk = S(0x0b0c0e, 0.55), al = S(0xa9adb2, 0.35, 0.9), ex = -0.36, ey = 1.17;
  const xs = [-0.78, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.78].map(x => [x, 0.10 * (x / 0.78) ** 2]);
  G.add(sweep([[0.93, -1.42], [0.955, -1.2], [0.965, -0.98], [0.955, -0.86], [0.92, -0.80], [0.84, -0.775], [0.70, -0.76], [0.5, -0.80]], xs, dash));
  // asboblar ustidagi soyabon
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.2, 40, 1, true, -Math.PI / 2, Math.PI), S(0x101114, 0.9, 0, { side: THREE.DoubleSide })); hood.rotation.x = -Math.PI / 2 + 0.12; hood.rotation.z = 0; hood.position.set(ex, 0.985, -0.90); hood.scale.set(1, 1, 0.6); G.add(hood);
  const c = document.createElement("canvas"); c.width = 768; c.height = 288; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.135), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); face.position.set(ex, 1.022, -0.90); face.rotation.x = -0.22; G.add(face);
  // markaziy ekran va shamol teshiklari
  const scr = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.15, 0.015), blk); scr.position.set(0.05, 1.0, -0.84); scr.rotation.x = -0.18; G.add(scr);
  const c2 = document.createElement("canvas"); c2.width = 512; c2.height = 288; const q = c2.getContext("2d"), gr = q.createLinearGradient(0, 0, 0, 288); gr.addColorStop(0, "#10233a"); gr.addColorStop(1, "#070d16"); q.fillStyle = gr; q.fillRect(0, 0, 512, 288); q.strokeStyle = "#27415f"; q.lineWidth = 14; for (const p of [[40, 288, 190, 0], [0, 200, 512, 120], [330, 288, 300, 0], [0, 70, 512, 40]]) { q.beginPath(); q.moveTo(p[0], p[1]); q.lineTo(p[2], p[3]); q.stroke(); } q.strokeStyle = "#35a7ff"; q.lineWidth = 12; q.beginPath(); q.moveTo(320, 288); q.lineTo(309, 140); q.stroke(); q.fillStyle = "#fff"; q.beginPath(); q.moveTo(309, 118); q.lineTo(326, 156); q.lineTo(309, 146); q.lineTo(292, 156); q.fill(); q.font = "700 30px Arial"; q.fillText("Toshkent", 22, 42);
  const t2 = new THREE.CanvasTexture(c2); t2.colorSpace = THREE.SRGBColorSpace; const nav = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.135), new THREE.MeshBasicMaterial({ map: t2, color: 0xcccccc, toneMapped: false })); nav.position.set(0.05, 1.0015, -0.8315); nav.rotation.x = -0.18; G.add(nav);
  for (const x of [-0.66, -0.045, 0.145, 0.64]) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.055, 0.02), blk); v.position.set(x, 0.885, -0.775 + 0.1 * (x / 0.78) ** 2); v.rotation.x = -0.25; G.add(v); for (let i = -1; i < 2; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.004, 0.008), al); l.position.copy(v.position); l.position.y += i * 0.015; l.position.z += 0.012; G.add(l); } }
  const trim = sweep([[0.835, -0.768], [0.815, -0.762]], xs, al); G.add(trim);
  // rul
  const w = new THREE.Group(); w.position.set(ex, 0.80, -0.60); w.rotation.x = -0.42; const wi = new THREE.Group(); w.add(wi);
  wi.add(new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.0155, 16, 64), S(0x0f1012, 0.62)));
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.066, 28, 18), S(0x15171a, 0.7)); hub.scale.set(1.15, 0.95, 0.42); wi.add(hub);
  for (const a of [0, Math.PI, -Math.PI / 2]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.125, a < 0 ? 0.038 : 0.044, 0.014), a < 0 ? al : S(0x1a1c1f, 0.6)); s.position.set(Math.cos(a) * 0.115, Math.sin(a) * 0.115, -0.004); s.rotation.z = a; wi.add(s); }
  const lg = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0028, 8, 30), al); lg.position.z = 0.029; wi.add(lg); G.add(w);
  for (const s of [-1, 1]) G.add(bar([ex + s * 0.06, 0.83, -0.66], [ex + s * 0.2, 0.86, -0.665], 0.0075, blk));
  // ustunlar, tom, eshik usti, tozalagich
  for (const s of [-1, 1]) { G.add(bar([s * 0.80, 0.94, -1.10], [s * 0.60, 1.405, -0.36], 0.036, pil, 1.2)); G.add(bar([s * 0.60, 1.42, -0.36], [s * 0.60, 1.44, 0.9], 0.04, pil)); G.add(bar([s * 0.79, 0.93, -0.85], [s * 0.79, 0.95, 0.9], 0.045, soft)); }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.03, 1.4), pil); roof.position.set(0, 1.45, 0.34); G.add(roof);
  for (const x of [-0.36, 0.36]) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.012, 0.13), pil); v.position.set(x, 1.42, -0.33); v.rotation.x = 0.16; G.add(v); }
  for (const [x, x2] of [[-0.62, -0.02], [0.06, 0.62]]) G.add(bar([x, 0.985, -1.33], [x2, 0.975, -1.36], 0.006, blk));
  const hoodMat = paint || S(0xa10f18, 0.4), kap = sweep([[0.955, -1.45], [0.945, -1.65], [0.915, -1.95], [0.86, -2.2]], [-0.8, -0.72, -0.5, -0.46, 0, 0.46, 0.5, 0.72, 0.8].map(x => [x, 0.12 * (x / 0.8) ** 4]), hoodMat.clone()); kap.material.envMapIntensity = 0.7; kap.position.y = -0.045; G.add(kap);
  // koʻzgu: orqa oyna koʻrinishi (sodda aks)
  const kz = new THREE.Mesh(new THREE.BoxGeometry(0.235, 0.068, 0.018), blk); kz.position.set(0.0, 1.352, -0.45); kz.rotation.set(0.08, -0.28, 0); G.add(kz); G.add(bar([0, 1.36, -0.46], [0, 1.425, -0.42], 0.007, blk));
  const c3 = document.createElement("canvas"); c3.width = 256; c3.height = 72; const k = c3.getContext("2d"), g3 = k.createLinearGradient(0, 0, 0, 72); g3.addColorStop(0, "#9db7d0"); g3.addColorStop(0.5, "#c5d2dc"); g3.addColorStop(0.52, "#5d6166"); g3.addColorStop(1, "#33363a"); k.fillStyle = g3; k.fillRect(0, 0, 256, 72); k.fillStyle = "#4b5a45"; k.fillRect(0, 18, 80, 22); k.fillRect(180, 14, 76, 26); k.fillStyle = "#202225"; k.fillRect(0, 0, 256, 8); k.fillRect(0, 58, 256, 14); k.fillStyle = "#ddd"; k.fillRect(126, 42, 3, 6); k.fillRect(124, 51, 5, 7);
  const m3 = new THREE.CanvasTexture(c3); m3.colorSpace = THREE.SRGBColorSpace; const mr = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.056), new THREE.MeshStandardMaterial({ map: m3, roughness: 0.2, metalness: 0.2 })); mr.position.set(0, 0, 0.0096); kz.add(mr);
  G.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  let last = -1, ls = null;
  const draw = (v, lim, sig, night) => {
    const s = Math.round(v), key = s + "|" + sig; if (key === ls) return; ls = key; last = s; const g = c.getContext("2d"); g.fillStyle = "#07090c"; g.fillRect(0, 0, 768, 288);
    const dial = (x, max, val, step, lab, red) => {
      g.save(); g.translate(x, 158); g.strokeStyle = "#2b3440"; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 122, Math.PI * 0.8, Math.PI * 2.2); g.stroke(); g.font = "700 21px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
      for (let i = 0; i <= max; i += step / 2) { const a = Math.PI * (0.8 + 1.4 * i / max), b = Math.round(i / step) * step === i; g.strokeStyle = i >= red ? "#ff4a3a" : "#e8eef5"; g.lineWidth = b ? 5 : 2; g.beginPath(); g.moveTo(Math.cos(a) * 118, Math.sin(a) * 118); g.lineTo(Math.cos(a) * (b ? 101 : 108), Math.sin(a) * (b ? 101 : 108)); g.stroke(); if (b) { g.fillStyle = i >= red ? "#ff6a5a" : "#e8eef5"; g.fillText(i, Math.cos(a) * 80, Math.sin(a) * 80); } }
      const a = Math.PI * (0.8 + 1.4 * Math.min(1, val / max)); g.strokeStyle = "#ff3b2e"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(-Math.cos(a) * 14, -Math.sin(a) * 14); g.lineTo(Math.cos(a) * 98, Math.sin(a) * 98); g.stroke(); g.fillStyle = "#1a1f26"; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.fillStyle = "#9fb0c2"; g.font = "600 17px Arial"; g.fillText(lab, 0, 62); g.restore();
    };
    dial(176, 8, 0.8 + (s % 34) / 34 * 2.2 * (s > 0 ? 1 : 0), 1, "×1000", 6); dial(592, 180, s, 20, "km/soat", lim + 1);
    g.textAlign = "center"; g.fillStyle = "#fff"; g.font = "800 62px Arial"; g.fillText(s, 384, 160); g.font = "600 18px Arial"; g.fillStyle = "#8fa1b4"; g.fillText("km/soat", 384, 192);
    const ar = (x, d, on) => { g.fillStyle = on ? "#23e06a" : "#16241b"; g.beginPath(); g.moveTo(x + d * 26, 60); g.lineTo(x, 40); g.lineTo(x, 52); g.lineTo(x - d * 22, 52); g.lineTo(x - d * 22, 68); g.lineTo(x, 68); g.lineTo(x, 80); g.fill(); }; ar(344, -1, sig < 0); ar(424, 1, sig > 0);
    t.needsUpdate = true;
  };
  return { group: G, tick(v, lim, sig, steer) { wi.rotation.z += (steer - wi.rotation.z) * 0.18; draw(v, lim, sig); } };
}

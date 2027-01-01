// node simp.mjs nom... : o/<nom>.raw.glb -> models/a_<nom>.glb (oʻyinchi, salon bilan), a_<nom>_m.glb (yaqindagi), a_<nom>_l.glb (uzoqdagi)
import { NodeIO, Document } from "@gltf-transform/core"; import { ALL_EXTENSIONS } from "@gltf-transform/extensions"; import { meshopt, weld } from "@gltf-transform/functions"; import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier as MS } from "meshoptimizer"; import fs from "fs";
console.warn = console.info = console.debug = () => {}; await MeshoptEncoder.ready; await MS.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const VC = new Set(["matte", "gloss", "metal", "chrome"]), COL = { tyre: [4, 4, 5], amber: [190, 60, 4], lampg: [150, 155, 160], tail: [90, 2, 3] };
const LV = [
  { s: "", err: 0.0009, ich: 0.005, map: (m) => m, nw: 0.014 },
  { s: "_m", err: 0.005, ich: 0, map: (m, w) => w ? (m === "tyre" ? "matte" : m === "chrome" || m === "metal" || m === "gloss" ? "metal" : m) : m === "amber" ? "gloss" : m === "metal" ? "chrome" : m, nw: 0.03 },
  { s: "_l", err: 0.03, ich: 0, map: (m, w) => w ? "matte" : m === "paint" || m === "glass" || m === "tail" ? m : m === "chrome" || m === "metal" || m === "lampg" ? "chrome" : "matte", nw: 0.04 }
];
for (const nm of process.argv.slice(2)) {
  const Z = { traverse: 2.4 }[nm] || 1, src = await io.read(`/tmp/w/gm/o/${nm}.raw.glb`), log = [];
  for (const L of LV) {
    const d = new Document(), B = d.createBuffer(), sc = d.createScene(), MT = {}; let tri = 0, pr = 0;
    for (const n of src.getRoot().listNodes()) {
      const name = n.getName(), wh = /^wheel/.test(name), G = {};
      for (const p of n.getMesh().listPrimitives()) {
        let m = p.getMaterial().getName(); const ich = m.endsWith("_ich"); if (ich) { if (!L.ich) continue; m = m.slice(0, -4); }
        const P = p.getAttribute("POSITION").getArray(), N = p.getAttribute("NORMAL").getArray(), C = p.getAttribute("COLOR_0")?.getArray(), U = p.getAttribute("TEXCOORD_0"), t = m === "plate" ? "plate" : L.map(m, wh), nv = P.length / 3; let I = new Uint32Array(p.getIndices().getArray());
        if (m !== "plate") { // xato metrda; mayda boʻlaklar tushib qoladi
          const e = (ich ? L.ich : wh ? L.err * 0.8 : m === "paint" ? L.err * 0.7 : L.err) * (L.s || m === "paint" || m === "glass" ? 1 : Z); I = MS.simplifyWithAttributes(I, P, 3, N, 3, [L.nw, L.nw, L.nw], null, 0, e, L.s || (Z > 1 && m !== "paint" && m !== "glass") ? ["ErrorAbsolute", "Prune", "Permissive"] : ["ErrorAbsolute", "Prune"])[0]; }
        const g = G[t] ??= { P: [], N: [], C: [], U: [], I: [] }, mp = new Map(); for (const i of I) { let k = mp.get(i); if (k == null) { k = g.P.length / 3; mp.set(i, k); g.P.push(P[3 * i], P[3 * i + 1], P[3 * i + 2]); g.N.push(N[3 * i], N[3 * i + 1], N[3 * i + 2]); if (VC.has(t)) { if (C) g.C.push(...C.subarray(4 * i, 4 * i + 4)); else g.C.push(...(COL[m] || [40, 40, 40]), 255); } if (U) g.U.push(...U.getElement(i, [])); } g.I.push(k); }
      }
      const M = d.createMesh(name); for (const [t, g] of Object.entries(G)) { if (!g.I.length) continue; MT[t] ??= d.createMaterial(t); const A = (a, ty, nz) => d.createAccessor().setType(ty).setArray(a).setNormalized(!!nz).setBuffer(B), q = d.createPrimitive().setMaterial(MT[t]).setIndices(A(new Uint32Array(g.I), "SCALAR")).setAttribute("POSITION", A(new Float32Array(g.P), "VEC3")).setAttribute("NORMAL", A(new Float32Array(g.N), "VEC3")); if (VC.has(t)) q.setAttribute("COLOR_0", A(new Uint8Array(g.C), "VEC4", 1)); if (g.U.length) q.setAttribute("TEXCOORD_0", A(new Float32Array(g.U), "VEC2")); M.addPrimitive(q); tri += g.I.length / 3; pr++; }
      const w = d.createNode(name).setTranslation(n.getTranslation()); w.addChild(d.createNode(name + "_m").setMesh(M)); sc.addChild(w);
    }
    await d.transform(weld(), meshopt({ encoder: MeshoptEncoder, level: "medium", quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12, quantizeColor: 8 })); const f = `/tmp/w/app/public/models/a_${nm}${L.s}.glb`; await io.write(f, d); log.push(`${L.s || "hi"}: ${tri | 0} uchb, ${pr} chaq, ${(fs.statSync(f).size / 1024) | 0} KB`);
  }
  console.log(nm, log.join(" | "));
}

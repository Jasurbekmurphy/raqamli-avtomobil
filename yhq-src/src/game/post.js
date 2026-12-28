// Kadr ishlovi: tegish joyidagi soya (AO), hoʻl yoʻldagi aks (SSR), nur taralishi (bloom),
// tezlikda xiralashish (motion blur, shutter 0.5), AgX va rang uygʻunligi, vinyetka.
import * as THREE from "three";
import { tex } from "./assets.js";

const VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const COMMON = /* glsl */`
precision highp float; varying vec2 vUv;
uniform sampler2D tDepth; uniform mat4 uInvPV; uniform mat4 uPV; uniform vec3 uCam; uniform vec2 uNF; uniform vec2 uRes;
float lin(float d){ return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
vec3 wpos(vec2 uv, float d){ vec4 p = uInvPV * vec4(vec3(uv, d) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }`;

/* Tegish joyidagi soya: chuqurlikdan normal tiklanadi, yarim oʻlcham */
const AO = COMMON + /* glsl */`
void main(){
  float d = texture2D(tDepth, vUv).x; if (d >= 1.0) { gl_FragColor = vec4(1.0); return; }
  float L = lin(d); if (L > 90.0) { gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0); return; }
  vec3 P = wpos(vUv, d); vec2 e = 1.0 / uRes;
  vec3 r = wpos(vUv + vec2(e.x, 0.), texture2D(tDepth, vUv + vec2(e.x, 0.)).x) - P, l = P - wpos(vUv - vec2(e.x, 0.), texture2D(tDepth, vUv - vec2(e.x, 0.)).x);
  vec3 u = wpos(vUv + vec2(0., e.y), texture2D(tDepth, vUv + vec2(0., e.y)).x) - P, b = P - wpos(vUv - vec2(0., e.y), texture2D(tDepth, vUv - vec2(0., e.y)).x);
  vec3 dx = dot(r, r) < dot(l, l) ? r : l, dy = dot(u, u) < dot(b, b) ? u : b, N = normalize(cross(dx, dy));
  float R = 0.85, a = ign(gl_FragCoord.xy) * 6.2832, o = 0.0;
  vec3 T = normalize(abs(N.y) < 0.9 ? cross(N, vec3(0., 1., 0.)) : cross(N, vec3(1., 0., 0.))), B = cross(N, T);
  for (int i = 0; i < 12; i++) {
    float f = (float(i) + 0.5) / 12.0, t = a + float(i) * 2.39996, c = mix(0.15, 0.95, fract(f * 5.0 + 0.3)), q = sqrt(1.0 - c * c), rr = R * mix(0.08, 1.0, f * f);
    vec3 s = P + N * 0.02 + (T * cos(t) * q + B * sin(t) * q + N * c) * rr; vec4 v = uPV * vec4(s, 1.0); vec3 k = v.xyz / v.w * 0.5 + 0.5;
    if (k.x < 0. || k.x > 1. || k.y < 0. || k.y > 1.) continue;
    float g = lin(k.z) - lin(texture2D(tDepth, k.xy).x); if (g > 0.012 + L * 0.0012) o += c * (1.0 - smoothstep(0.25, 1.6, g));
  }
  gl_FragColor = vec4(mix(clamp(1.0 - o / 12.0 * 2.3, 0.0, 1.0), 1.0, smoothstep(45.0, 90.0, L)), min(L / 100.0, 1.0), 0.0, 1.0);
}`;
const AOBLUR = COMMON + /* glsl */`
uniform sampler2D tA; uniform vec2 uTx;
void main(){ vec2 c = texture2D(tA, vUv).xy; float s = 0., w = 0.;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 q = texture2D(tA, vUv + vec2(float(x), float(y)) * uTx).xy; float k = exp(-abs(q.y - c.y) * 260.0 / (0.25 + c.y * 12.0)); s += q.x * k; w += k; }
  gl_FragColor = vec4(s / w, c.y, 0., 1.); }`;

/* Hoʻl yoʻl oynasi: yoʻl tekisligidan (y = 0) aks nuri ekran chuqurligi boʻylab yuradi */
const SSR = COMMON + /* glsl */`
uniform sampler2D tC, tW; uniform vec3 uSky; uniform float uHalf, uWet, uT;
void main(){
  gl_FragColor = vec4(0.0); float d = texture2D(tDepth, vUv).x; if (d >= 1.0) return;
  vec3 P = wpos(vUv, d); if (P.y > 0.2 || P.y < -0.03) return; float wk = 1.0; if (P.y > 0.05) { if (abs(P.x) > uHalf + 4.0 || abs(P.x) < uHalf - 0.2) return; wk = 0.45; }
  float L = distance(P, uCam); if (L > 120.0) return;
  vec3 V = normalize(P - uCam); vec2 w = P.xz * vec2(1., -1.) / 48.0; float pud = smoothstep(0.50, 0.62, texture2D(tW, w).x + 0.35 * (texture2D(tW, w * 3.7).x - 0.5));
  float gl = mix(0.62, 1.0, pud) * uWet * wk; vec2 j = (vec2(ign(gl_FragCoord.xy), ign(gl_FragCoord.yx + 37.0)) - 0.5) * mix(0.085, 0.006, pud);
  vec3 N = normalize(vec3(j.x + 0.006 * sin(P.x * 21. + uT * 5.) * pud, 1.0, j.y + 0.006 * cos(P.z * 23. + uT * 6.) * pud)), R = reflect(V, N); R.y = abs(R.y);
  float F = 0.07 + 0.93 * pow(1.0 - max(dot(-V, N), 0.0), 3.0); float t = 0.25 + 0.25 * ign(gl_FragCoord.xy + 11.0), st = 0.35; vec3 c = uSky; float hit = 0.0; vec2 last = vUv;
  for (int i = 0; i < 26; i++) {
    vec3 Q = P + R * t; vec4 v = uPV * vec4(Q, 1.0); if (v.w <= 0.0) break; vec3 k = v.xyz / v.w * 0.5 + 0.5; if (k.x < 0. || k.x > 1. || k.y > 1. || k.y < 0.) break; last = k.xy;
    float sd = texture2D(tDepth, k.xy).x, g = lin(k.z) - lin(sd);
    if (g > 0.0 && g < st * 1.6 + 0.6 && sd < 1.0) { float a = t - st, b2 = t; for (int m = 0; m < 4; m++) { float h = (a + b2) * 0.5; vec4 q = uPV * vec4(P + R * h, 1.0); vec3 z = q.xyz / q.w * 0.5 + 0.5; if (lin(z.z) > lin(texture2D(tDepth, z.xy).x)) { b2 = h; k = z; } else a = h; } c = texture2D(tC, k.xy).rgb; hit = 1.0; break; }
    t += st; st *= 1.24;
  }
  if (hit < 0.5) { vec3 s = texture2D(tC, clamp(last, 0.01, 0.99)).rgb; c = mix(uSky, s, 0.55); }
  gl_FragColor = vec4(min(c, vec3(6.0)), F * gl * (1.0 - smoothstep(60.0, 120.0, L)));
}`;
const SSRBLUR = COMMON + /* glsl */`
uniform sampler2D tA; uniform vec2 uTx; void main(){ vec4 s = vec4(0.); float w = 0.; for (int y = -3; y <= 3; y++) for (int x = -1; x <= 1; x++) { vec4 q = texture2D(tA, vUv + vec2(float(x), float(y) * 1.3) * uTx); float k = (q.a > 0. ? 1. : 0.001) * exp(-float(x * x) * .5 - float(y * y) * .16); s += q * k; w += k; } gl_FragColor = s / w; }`;

const BRIGHT = /* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform vec2 uTx; uniform float uTh;
void main(){ vec3 s = vec3(0.); float w = 0.; for (int i = 0; i < 4; i++) { vec2 o = vec2(i == 0 || i == 3 ? -1. : 1., i < 2 ? -1. : 1.); vec3 c = min(texture2D(tC, vUv + o * uTx).rgb, vec3(14.)); float l = max(c.r, max(c.g, c.b)), k = 1. / (1. + l); s += c * smoothstep(uTh, uTh * 1.8, l) * k; w += k; } gl_FragColor = vec4(s / w, 1.); }`;
const DOWN = /* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform vec2 uTx;
void main(){ vec3 s = texture2D(tC, vUv).rgb * 4.; for (int i = 0; i < 4; i++) s += texture2D(tC, vUv + vec2(i == 0 || i == 3 ? -1. : 1., i < 2 ? -1. : 1.) * uTx).rgb; gl_FragColor = vec4(s / 8., 1.); }`;
const UP = /* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D tC, tB; uniform vec2 uTx;
void main(){ vec3 s = vec3(0.); for (int i = 0; i < 8; i++) { float a = float(i) * .7854; s += texture2D(tC, vUv + vec2(cos(a), sin(a)) * uTx * 1.5).rgb; } gl_FragColor = vec4(s / 8. * .85 + texture2D(tB, vUv).rgb, 1.); }`;

export const AGX = THREE.ShaderChunk.tonemapping_pars_fragment.match(/const mat3 LINEAR_REC2020_TO_LINEAR_SRGB[\s\S]*?vec3 AgXToneMapping[\s\S]*?\n\s*return color;\s*\}/)[0].replace("toneMappingExposure", "uExp");
/* Kadr ishlovi oʻchiq (past sifat) boʻlganda ham rang va kontrast bir xil koʻrinsin */
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace("vec3 CustomToneMapping( vec3 color ) { return color; }", `vec3 CustomToneMapping( vec3 color ) {
  vec3 c = pow(AgXToneMapping(color), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .52); float y = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(y), c, 1.26);
  c *= mix(vec3(.93, .985, 1.07), vec3(1.022, 1., .965), smoothstep(.08, .8, y)); return pow(clamp(c, 0., 1.), vec3(2.2)); }`);
const FINAL = COMMON + /* glsl */`
uniform sampler2D tC, tAO, tS, tBl; uniform mat4 uPrev; uniform float uExp, uAO, uSSR, uBloom, uMB, uVig, uFlash; uniform vec3 uCar, uCarS, uSh, uHi; uniform vec2 uCarR; uniform float uSat, uCon;
${AGX}
bool inCar(vec3 p){ vec3 q = p - uCar; q.xz = vec2(uCarR.x * q.x - uCarR.y * q.z, uCarR.y * q.x + uCarR.x * q.z); return all(lessThan(abs(q), uCarS)); }
vec3 shade(vec2 uv){ vec3 c = min(texture2D(tC, uv).rgb, vec3(40.)); if (uAO > 0.) { float a = texture2D(tAO, uv).x; c *= mix(vec3(1.), mix(vec3(a), vec3(1.), min(c * .10, .5)), uAO); } if (uSSR > 0.) { vec4 s = texture2D(tS, uv); c = mix(c, s.rgb, clamp(s.a, 0., .92)); } return c; }
void main(){
  vec3 c = shade(vUv);
  if (uMB > 0.) { float d = texture2D(tDepth, vUv).x; vec3 P = wpos(vUv, d); if (!inCar(P) && lin(d) > 1.6) { vec4 q = uPrev * vec4(P, 1.); vec2 v = (vUv - (q.xy / q.w * .5 + .5)) * uMB; float l = length(v); v *= min(1., .035 / max(l, 1e-5));
    if (l > .0008) { float w = 1., j = ign(gl_FragCoord.xy) - .5; for (int i = 1; i <= 7; i++) { vec2 u = vUv + v * ((float(i) + j) / 7. - .5); if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) continue; float e = texture2D(tDepth, u).x; if (inCar(wpos(u, e))) continue; c += shade(u); w += 1.; } c /= w; } } }
  { vec2 e = 1. / uRes; vec3 a = texture2D(tC, vUv + vec2(e.x, 0.)).rgb, b = texture2D(tC, vUv - vec2(e.x, 0.)).rgb, f = texture2D(tC, vUv + vec2(0., e.y)).rgb, h = texture2D(tC, vUv - vec2(0., e.y)).rgb; const vec3 L = vec3(.2126, .7152, .0722);
    float o = sqrt(dot(min(texture2D(tC, vUv).rgb, vec3(8.)), L)), m = .25 * (sqrt(dot(min(a, vec3(8.)), L)) + sqrt(dot(min(b, vec3(8.)), L)) + sqrt(dot(min(f, vec3(8.)), L)) + sqrt(dot(min(h, vec3(8.)), L))); c *= clamp(1. + 1.1 * (o - m) / (m + .08), .75, 1.3); } // tiniqlik
  if (uBloom > 0.) c += texture2D(tBl, vUv).rgb * uBloom;
  c = AgXToneMapping(c);
  // AgX "oʻrta-yuqori kontrast" koʻrinishi, soyalar sovuq, yorugʻ joylar iliq
  c = pow(c, vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), uCon); float y = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(y), c, uSat);
  c *= mix(uSh, uHi, smoothstep(.08, .8, y)); vec2 k = vUv - .5; c *= 1. - uVig * smoothstep(.18, .95, dot(k, k) * 2.2); c += (ign(gl_FragCoord.xy) - .5) / 255.;
  gl_FragColor = vec4(c, 1.);
}`;

const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
const V2 = (x = 0, y = 0) => new THREE.Vector2(x, y), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class Post {
  /* lv: 1 — nur va rang, 2 — toʻliq (AO, aks, xiralashish) */
  constructor(game, lv = 2) {
    this.g = game; this.lv = lv; this.u = {
      tDepth: { value: null }, uInvPV: { value: new THREE.Matrix4() }, uPV: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uCam: { value: V3() }, uNF: { value: V2(0.15, 1600) }, uRes: { value: V2() },
      tC: { value: null }, tA: { value: null }, tB: { value: null }, tW: { value: tex("yol_w") }, tAO: { value: null }, tS: { value: null }, tBl: { value: null }, uTx: { value: V2() }, uTh: { value: 1.1 }, uSky: { value: new THREE.Color(0.5, 0.55, 0.6) }, uHalf: { value: 7 }, uWet: { value: 0 }, uT: { value: 0 },
      uExp: { value: 1 }, uAO: { value: 0 }, uSSR: { value: 0 }, uBloom: { value: 0.05 }, uMB: { value: 0 }, uVig: { value: 0.32 }, uFlash: { value: 0 }, uCar: { value: V3() }, uCarS: { value: V3(1.3, 1.2, 3) }, uCarR: { value: V2(1, 0) }, uSh: { value: V3(0.93, 0.985, 1.07) }, uHi: { value: V3(1.022, 1.0, 0.965) }, uSat: { value: 1.26 }, uCon: { value: 0.52 }
    };
    const m = (fs) => new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false });
    this.m = { ao: m(AO), aob: m(AOBLUR), ssr: m(SSR), ssrb: m(SSRBLUR), br: m(BRIGHT), dn: m(DOWN), up: m(UP), fin: m(FINAL) };
    this.q = new THREE.Mesh(new THREE.BufferGeometry(), this.m.fin); this.q.geometry.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.q.geometry.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); this.q.frustumCulled = false;
    this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.Camera(); this.first = true; this.t = {};
  }
  setSize() {
    const s = this.g.renderer.getDrawingBufferSize(V2()), { x: w, y: h } = s; if (this.w === w && this.h === h && this.lvS === this.lv) return; this.free(); this.w = w; this.h = h; this.lvS = this.lv; const t = this.t = {};
    const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); t.main = rt(w, h, { depthBuffer: true, depthTexture: dt, samples: this.lv > 1 ? 4 : 2 });
    if (this.lv > 1) { t.ao = rt(w / 2, h / 2, { type: THREE.UnsignedByteType }); t.ao2 = rt(w / 2, h / 2, { type: THREE.UnsignedByteType }); if (this.wet) { t.s1 = rt(w / 2, h / 2); t.s2 = rt(w / 2, h / 2); } }
    for (let i = 0; i < 5; i++) t["b" + i] = rt(w >> (i + 1), h >> (i + 1)); for (let i = 0; i < 4; i++) t["c" + i] = rt(w >> (i + 1), h >> (i + 1));
    this.first = true;
  }
  free() { for (const k in this.t) { this.t[k].depthTexture?.dispose(); this.t[k].dispose(); } this.t = {}; }
  dispose() { this.free(); for (const k in this.m) this.m[k].dispose(); this.q.geometry.dispose(); }
  pass(mt, to, px) { const r = this.g.renderer; this.q.material = mt; if (px) this.u.uTx.value.set(1 / px.width, 1 / px.height); r.setRenderTarget(to); r.render(this.s, this.c); }
  render(dt = 1 / 60) {
    this.setSize(); const { g, u, t, m } = this, r = g.renderer, c = g.camera, hi = this.lv > 1, sh = r.shadowMap.autoUpdate;
    r.setRenderTarget(t.main); r.render(g.scene, c); r.shadowMap.autoUpdate = false;
    u.tDepth.value = t.main.depthTexture; u.uPV.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); u.uInvPV.value.copy(u.uPV.value).invert(); u.uCam.value.copy(c.position); u.uNF.value.set(c.near, c.far); u.uRes.value.set(this.w, this.h); u.uT.value = g.t || 0; { const f = g.L.weather === "fog", q = g.L.weather === "snow"; u.uSh.value.set(...(f || q ? [1.01, 1, 0.99] : [0.93, 0.985, 1.07])); u.uSat.value = f ? 0.8 : q ? 0.85 : 1.26; u.uVig.value = f ? 0.18 : 0.32; } u.uExp.value = g.exposure || 1; u.uWet.value = this.wet ? 1 : 0; u.uHalf.value = g.roadHalf;
    if (hi) { this.pass(m.ao, t.ao); u.tA.value = t.ao.texture; this.pass(m.aob, t.ao2, t.ao); u.tAO.value = t.ao2.texture; u.uAO.value = 0.95; } else u.uAO.value = 0;
    if (hi && t.s1) { u.tC.value = t.main.texture; this.pass(m.ssr, t.s1); u.tA.value = t.s1.texture; this.pass(m.ssrb, t.s2, t.s1); u.tS.value = t.s2.texture; u.uSSR.value = 1; } else u.uSSR.value = 0;
    u.tC.value = t.main.texture; this.pass(m.br, t.b0, t.main); for (let i = 1; i < 5; i++) { u.tC.value = t["b" + (i - 1)].texture; this.pass(m.dn, t["b" + i], t["b" + (i - 1)]); }
    let a = t.b4; for (let i = 3; i >= 0; i--) { u.tC.value = a.texture; u.tB.value = t["b" + i].texture; this.pass(m.up, t["c" + i], a); a = t["c" + i]; } u.tBl.value = a.texture;
    if (this.first) u.uPrev.value.copy(u.uPV.value);
    u.uMB.value = hi && !this.first && g.state !== "decision" ? 0.5 * THREE.MathUtils.clamp((1 / 45) / Math.max(dt, 1 / 144), 0.4, 2.2) * (g.timeScale ?? 1) : 0;
    const p = g.player; if (p) { u.uCar.value.set(p.x, 0.95, p.z); u.uCarS.value.set(p.wid / 2 + 0.35, 1.05, p.len / 2 + 0.3); u.uCarR.value.set(Math.cos(p.obj.rotation.y), Math.sin(p.obj.rotation.y)); }
    u.tC.value = t.main.texture; this.pass(m.fin, null); u.uPrev.value.copy(u.uPV.value); this.first = false; r.shadowMap.autoUpdate = sh;
  }
}

/* Yumshoq soya: soya tashlagan narsagacha masofaga qarab cheti kengayadi (quyosh burchagi ~4°) */
export function softShadows(n = 14) {
  const K = "shadowmap_pars_fragment", S = THREE.ShaderChunk[K]; if (S.includes("yhqSoft")) return;
  const a = S.indexOf("#if defined( SHADOWMAP_TYPE_PCF )"), b = S.indexOf("#elif defined( SHADOWMAP_TYPE_PCF_SOFT )");
  THREE.ShaderChunk[K] = S.slice(0, a) + /* glsl */`#if defined( SHADOWMAP_TYPE_PCF )
    // yhqSoft
    float yA = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832, yB = 0.0, yN = 0.0, yW = shadowRadius / shadowMapSize.x;
    for (int i = 0; i < 6; i++) { float r = sqrt((float(i) + 0.5) / 6.0), t = yA + float(i) * 2.39996; float z = unpackRGBAToDepth(texture2D(shadowMap, shadowCoord.xy + vec2(cos(t), sin(t)) * r * yW)); if (z < shadowCoord.z) { yB += z; yN += 1.0; } }
    if (yN < 0.5) shadow = 1.0; else {
      float yR = clamp((shadowCoord.z - yB / yN) * shadowRadius * 2.6, 0.10, 1.0) * yW; shadow = 0.0;
      for (int i = 0; i < ${n}; i++) { float r = sqrt((float(i) + 0.5) / ${n}.0), t = yA + float(i) * 2.39996; shadow += texture2DCompare(shadowMap, shadowCoord.xy + vec2(cos(t), sin(t)) * r * yR, shadowCoord.z); }
      shadow /= ${n}.0;
    }
  ` + S.slice(b);
}

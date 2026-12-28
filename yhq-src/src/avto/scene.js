// Avtotest savollari uchun rasmlar: chorraha, yo'l bo'lagi, svetofor, tartibga soluvchi, chiziqlar — hammasi SVG.
import { signSVG } from "./signs.js";

export const COL = { red: "#e23b3b", blue: "#2f7de1", green: "#2fa35a", yellow: "#f2b51d", white: "#e9edf2", black: "#30343b", orange: "#f07c1c" };
export const CNAME = { red: "Qizil", blue: "Ko'k", green: "Yashil", yellow: "Sariq", white: "Oq", black: "Qora", orange: "To'q sariq" };
const S = (inner, w = 400, h = 400) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${inner}</svg>`;
const g = (t, inner) => `<g transform="${t}">${inner}</g>`;
const R = (x, y, w, h, f, r = 0, e = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" rx="${r}" ${e}/>`;
const C = (x, y, r, f, e = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const P = (d, f = "none", s = "none", w = 0, e = "") => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" ${e}/>`;
export const Tx = (t, x, y, s, f = "#fff", a = "middle", w = 700) => `<text x="${x}" y="${y}" font-family="Barlow Condensed,Arial Narrow,Arial" font-weight="${w}" font-size="${s}" fill="${f}" text-anchor="${a}">${t}</text>`;
const ASPH = "#565c65", GRASS = "#8fbf6a", WALK = "#c9c6bd", LINE = "#f4f5f7";
export const sgn = (c, x, y, s = 40, arg) => g(`translate(${x - s / 2} ${y - s / 2})`, signSVG(c, arg).replace("<svg ", `<svg width="${s}" height="${s}" `));

/* ---- transport vositalari: tepadan ko'rinish, burni yuqoriga, markazi (0,0) ---- */
const lampsF = (w, h) => R(-w / 2 + 2, -h / 2 + 1, 5, 3, "#fff7cf", 1) + R(w / 2 - 7, -h / 2 + 1, 5, 3, "#fff7cf", 1);
const lampsB = (w, h, on) => R(-w / 2 + 2, h / 2 - 4, 5, 3, on ? "#ff2b2b" : "#8d1414", 1) + R(w / 2 - 7, h / 2 - 4, 5, 3, on ? "#ff2b2b" : "#8d1414", 1);
export function veh(type = "car", col = "red", o = {}) {
  const c = COL[col] || col; let b = "", w = 27, h = 54;
  const blink = (w, h) => o.sig ? [-1, 1].filter(s => o.sig === "both" || (s < 0 ? "l" : "r") === o.sig).map(s => [-1, 1].map(v => C(s * (w / 2 - 1), v * (h / 2 - 4), 5, "#ffb300", 'opacity=".45"') + C(s * (w / 2 - 1), v * (h / 2 - 4), 2.8, "#ffc400")).join("")).join("") : "";
  if (type === "car" || type === "amb" || type === "taxi" || type === "police") {
    const cc = type === "amb" || type === "police" ? "#f5f7fa" : type === "taxi" ? COL.yellow : c;
    b = R(-15, -17, 4, 9, "#1c1e22", 1) + R(11, -17, 4, 9, "#1c1e22", 1) + R(-15, 10, 4, 9, "#1c1e22", 1) + R(11, 10, 4, 9, "#1c1e22", 1)
      + P("M-13 -20 Q-12 -27 -5 -27 H5 Q12 -27 13 -20 V21 Q12 27 6 27 H-6 Q-12 27 -13 21Z", cc, "rgba(0,0,0,.35)", 1)
      + P("M-10 -10 Q0 -15 10 -10 L8.5 -2 H-8.5Z", "#26313f") + P("M-9 17 H9 L8 11 H-8Z", "#26313f") + R(-9.5, -1, 19, 11, "rgba(255,255,255,.16)", 2) + R(-11.5, -4, 2, 15, "#26313f", 1) + R(9.5, -4, 2, 15, "#26313f", 1)
      + lampsF(27, 54) + lampsB(27, 54, o.brake);
    if (type === "amb") b += P("M-2 2 h4 v3 h3 v4 h-3 v3 h-4 v-3 h-3 v-4 h3z", "#d5202a") + R(-13, 13, 26, 3, "#d5202a");
    if (type === "police") b += R(-13, 12, 26, 4, "#1558a8") + R(-13, -19, 26, 3, "#1558a8");
    if (type === "amb" || type === "police") b += R(-9, -4, 9, 4, "#1f6bff", 1.5) + R(0, -4, 9, 4, type === "amb" ? "#1f6bff" : "#ff2424", 1.5) + C(-5, -2, 10, "#4e8dff", 'opacity=".25"') + C(5, -2, 10, type === "amb" ? "#4e8dff" : "#ff5b5b", 'opacity=".25"');
    if (type === "taxi") b += R(-6, 1, 12, 5, "#111", 1) + Tx("TAXI", 0, 5.2, 4.6, "#ffd400");
  } else if (type === "truck") {
    w = 31; h = 84; b = R(-15.5, -42, 31, 20, c, 4, 'stroke="rgba(0,0,0,.35)"') + P("M-12 -36 H12 L11 -30 H-11Z", "#26313f") + R(-15.5, -20, 31, 62, "#e8e3d6", 2, 'stroke="rgba(0,0,0,.35)"') + [-8, 4, 16, 28].map(y => R(-15.5, y, 31, 1, "#bdb6a4")).join("") + lampsF(31, 84) + lampsB(31, 84, o.brake);
  } else if (type === "bus") {
    w = 31; h = 96; b = R(-15.5, -48, 31, 96, c, 5, 'stroke="rgba(0,0,0,.35)"') + P("M-13 -44 H13 L12 -38 H-12Z", "#26313f") + R(-9, -26, 18, 14, "rgba(255,255,255,.35)", 2) + R(-9, 10, 18, 14, "rgba(255,255,255,.35)", 2) + lampsF(31, 96) + lampsB(31, 96, o.brake);
  } else if (type === "tram") {
    w = 28; h = 110; b = P("M-14 -46 Q-12 -55 0 -55 Q12 -55 14 -46 V46 Q12 55 0 55 Q-12 55 -14 46Z", c, "rgba(0,0,0,.4)", 1) + P("M-10 -46 Q0 -52 10 -46 L9 -40 H-9Z", "#26313f") + R(-14, -1, 28, 2, "rgba(0,0,0,.35)") + R(-6, -30, 12, 18, "rgba(255,255,255,.4)", 2) + R(-6, 12, 12, 18, "rgba(255,255,255,.4)", 2);
  } else if (type === "moto") {
    w = 14; h = 34; b = R(-2, -17, 4, 11, "#1c1e22", 2) + R(-2, 7, 4, 11, "#1c1e22", 2) + R(-3.5, -9, 7, 19, c, 3) + P("M-10 -8 H10", "none", "#1c1e22", 2.4) + P("M-8 4 Q0 -5 8 4 L5 8 H-5Z", "#3c4250") + C(0, 0, 5, c, 'stroke="#111" stroke-width="1"');
  } else if (type === "bike") {
    w = 12; h = 32; b = R(-1.2, -16, 2.4, 12, "#1c1e22", 1) + R(-1.2, 5, 2.4, 12, "#1c1e22", 1) + P("M0 -8 V8", "none", c, 2.4) + P("M-8 -7 H8", "none", "#1c1e22", 2) + P("M-7 3 Q0 -6 7 3 L4 7 H-4Z", c) + C(0, -1, 4, "#f0c090");
  } else if (type === "ped") { w = 14; h = 14; b = P("M-8 0 Q0 -7 8 0 Q0 7 -8 0", c) + C(0, 0, 4, "#5a3a22"); }
  else if (type === "trac") { w = 26; h = 46; b = R(-15, 4, 7, 20, "#1c1e22", 2) + R(8, 4, 7, 20, "#1c1e22", 2) + R(-11, -20, 4, 10, "#1c1e22", 1) + R(7, -20, 4, 10, "#1c1e22", 1) + R(-6, -23, 12, 26, c, 2) + R(-9, 0, 18, 17, "#26313f", 3); }
  const shadow = `<rect x="${-w / 2 + 3}" y="${-h / 2 + 4}" width="${w}" height="${h}" rx="6" fill="rgba(0,0,0,.28)"/>`;
  return shadow + b + blink(w, h);
}

const tree = (x, y, r = 16) => C(x + 3, y + 4, r, "rgba(0,0,0,.18)") + C(x, y, r, "#4f8f3f") + C(x - r * .25, y - r * .25, r * .62, "#64a84f") + C(x + r * .3, y + r * .1, r * .35, "#76ba5e");
const house = (x, y, w, h, c = "#c98f6b") => R(x + 4, y + 5, w, h, "rgba(0,0,0,.2)", 3) + R(x, y, w, h, c, 3) + P(`M${x} ${y} L${x + w / 2} ${y + h / 2} L${x + w} ${y} M${x} ${y + h} L${x + w / 2} ${y + h / 2} L${x + w} ${y + h}`, "none", "rgba(0,0,0,.16)", 2);
const arrow = (d, end, ang, c) => P(d, "none", "rgba(0,0,0,.35)", 7, 'stroke-linecap="round"') + P(d, "none", c, 4, 'stroke-dasharray="11 6" stroke-linecap="round"') + g(`translate(${end[0]} ${end[1]}) rotate(${ang})`, P("M0 -13 L9 5 L-9 5Z", c, "rgba(0,0,0,.45)", 1));

/* ================= CHORRAHA =================
   sp: { arms:"nesw", gravel:"" , signs:{s:[..]}, cars:[{from,to:"s|r|l|u",type,col}], lt:{s:"g",e:"r"}, ctrl:{face:"s",pose}, zebra:"nesw", rail:"ns" } */
export const ANG = { s: 0, w: 90, n: 180, e: 270 };
export const TURN = { s: { d: "M25 62 V-104", end: [25, -110], a: 0 }, r: { d: "M25 62 V50 Q25 25 50 25 H98", end: [106, 25], a: 90 }, l: { d: "M25 62 V10 Q25 -25 -14 -25 H-98", end: [-106, -25], a: -90 }, u: { d: "M25 62 V26 Q25 0 0 0 Q-25 0 -25 26 V96", end: [-25, 104], a: 180 } };
export function crossing(sp) {
  const arms = sp.arms || "nesw"; let o = R(0, 0, 400, 400, sp.out ? "#a9c97f" : GRASS);
  const dec = sp.out ? tree(60, 70, 20) + tree(100, 330, 18) + tree(335, 85, 22) + tree(330, 330, 17) + tree(45, 120, 14) : house(25, 30, 78, 60) + tree(118, 112, 14) + house(300, 34, 70, 70, "#b5a27f") + tree(284, 116, 13) + house(30, 300, 74, 66, "#9fb0bf") + tree(112, 288, 13) + tree(292, 292, 15) + house(306, 306, 64, 58, "#c07f6d");
  o += dec;
  const has = a => arms.includes(a);
  // trotuar va asfalt
  if (!sp.out) for (const a of arms) o += g(`translate(200 200) rotate(${ANG[a]})`, R(-62, 0, 124, 200, WALK));
  if (!sp.out) o += R(138, 138, 124, 124, WALK);
  for (const a of arms) o += g(`translate(200 200) rotate(${ANG[a]})`, R(-50, 0, 100, 200, (sp.gravel || "").includes(a) ? "#b89a6c" : ASPH));
  o += R(150, 150, 100, 100, (sp.gravel && sp.gravel.length === arms.length) ? "#b89a6c" : ASPH);
  // burchaklarni yumshatish
  for (const [a, b, r] of [["s", "e", 0], ["w", "s", 90], ["n", "w", 180], ["e", "n", 270]]) if (has(a) && has(b)) o += g(`translate(200 200) rotate(${r})`, P("M50 50 H66 Q50 50 50 66Z", ASPH));
  for (const a of arms) {
    let l = "";
    if (!(sp.gravel || "").includes(a)) l += P("M0 72 V196", "none", LINE, 2.6, sp.solid ? "" : 'stroke-dasharray="16 11"');
    if ((sp.rail || "").includes(a)) l += [-12, 12].map(c => [-6, 6].map(x => P(`M${c + x} 0 V200`, "none", "#2c2f34", 2.4)).join("") + P(`M${c - 9} 4 h18 ${Array.from({ length: 19 }, (_, i) => `M${c - 9} ${14 + i * 10} h18`).join(" ")}`, "none", "rgba(40,30,20,.35)", 2)).join("");
    if (sp.lt || (sp.stop || "").includes(a)) l += R(2, 66, 46, 5, LINE);
    if ((sp.zebra || "").includes(a)) l += Array.from({ length: 8 }, (_, i) => R(-46 + i * 12, 74, 7, 20, LINE)).join("");
    o += g(`translate(200 200) rotate(${ANG[a]})`, l);
  }
  if (sp.rail) o += "";
  if (sp.round) { o += C(200, 200, 92, ASPH) + C(200, 200, 40, "#7fb35c", 'stroke="#e8e6dc" stroke-width="5"') + tree(200, 200, 18); }
  // yo'l ko'rsatuvchi strelkalar
  for (const c of sp.cars || []) if (c.to) { const t = TURN[c.to]; const dx = c.type === "tram" ? -13 : 0; o += g(`translate(200 200) rotate(${ANG[c.from]}) translate(${dx} 0)`, arrow(t.d, t.end, t.a, c.type === "amb" || c.type === "police" ? "#fff" : COL[c.col] || "#fff")); }
  for (const c of sp.cars || []) { const L = { truck: 118, bus: 124, tram: 131, moto: 92, bike: 90 }[c.type] || 103; const dx = c.type === "tram" ? 12 : c.type === "bike" ? 38 : 25; o += g(`translate(200 200) rotate(${ANG[c.from]}) translate(${dx} ${c.in ? 20 : L + ((sp.zebra || "").includes(c.from) ? 22 : 0)})`, veh(c.type, c.col, { sig: c.to === "l" || c.to === "u" ? "l" : c.to === "r" ? "r" : null })); }
  for (const p of sp.peds || []) o += g(`translate(200 200) rotate(${ANG[p.arm]}) translate(${p.x} 84) rotate(90)`, veh("ped", p.col || "orange"));
  // belgilar — har bir yo'lning o'ng chetida
  for (const [a, ls] of Object.entries(sp.signs || {})) [].concat(ls).forEach((c, i) => { const p = { s: [286, 268 + i * 44], n: [114, 132 - i * 44], e: [268 + i * 44, 114], w: [132 - i * 44, 286] }[a]; o += C(p[0], p[1], 24, "rgba(255,255,255,.55)") + (c.startsWith("7.13") ? g(`translate(${p[0]} ${p[1]})`, mainDir(c.split(":")[1], a)) : sgn(c, p[0], p[1], 40)); });
  // svetoforlar
  for (const [a, st] of Object.entries(sp.lt || {})) { const p = { s: [284, 262], n: [116, 138], e: [262, 116], w: [138, 284] }[a]; o += g(`translate(${p[0]} ${p[1]}) scale(.62)`, light(st)); }
  if (sp.ctrl) o += g("translate(200 200)", C(0, 0, 24, "#d9d2be", 'stroke="#a49a7c" stroke-width="3"') + g(`rotate(${ANG[sp.ctrl.face]})`, copTop(sp.ctrl.pose)));
  return S(o);
}
// 7.13 — asosiy yo'l yo'nalishi: arms "sw" kabi, qaralayotgan tomonga nisbatan
export function mainDir(main, from) {
  const rot = -ANG[from]; const seg = a => ({ s: "M0 0 V17", w: "M0 0 H-17", n: "M0 0 V-17", e: "M0 0 H17" })[a];
  return R(-20, -20, 40, 40, "#fff", 3, 'stroke="#111"') + g(`rotate(${rot})`, ["n", "e", "s", "w"].map(a => P(seg(a), "none", "#15171a", main.includes(a) ? 7 : 2.4)).join(""));
}
const copTop = pose => { // yuzi pastga (janubga) qaragan
  let arms = ""; const sl = 'stroke-linecap="round"';
  if (pose === "side") arms = P("M-9 0 H-30 M9 0 H30", "none", "#c9e21a", 7, sl);
  if (pose === "down") arms = "";
  if (pose === "front") arms = P("M-9 0 V30", "none", "#c9e21a", 7, sl) + P("M-9 26 V36", "none", "#e23b3b", 3);
  if (pose === "up") arms = P("M-9 0 L-12 -4", "none", "#c9e21a", 8, sl) + C(-12, -4, 5, "#f0c090");
  return P("M-14 0 Q0 -10 14 0 Q0 11 -14 0", "#c9e21a", "#5b6a00", 1) + arms + C(0, 0, 7, "#1d2b45") + P("M-6 4 Q0 11 6 4Z", "#0f1726");
};
/* ---- svetofor: st = "r","y","g","ry","gb"(miltillovchi yashil),"yb","off","g+l","r+r","r+l","g-l" (qo'shimcha tarmoq: + yoqiq, - o'chiq), "al:g" strelkali ---- */
export function light(st) {
  const m = st.match(/^(a[lrsu]+:)?([a-z]+)(?:([+-])([lr]))?(?:([+-])([lr]))?$/) || []; const main = m[2] || "off", ar = m[1] ? m[1].slice(1, -1) : "";
  const on = { r: main === "r" || main === "ry", y: main === "y" || main === "ry" || main === "yb", g: main === "g" || main === "gb" };
  const arr = (k, c, x, y) => { const r = { l: -90, r: 90, s: 0, u: 0 }[k]; return g(`translate(${x} ${y}) rotate(${r})`, P("M0 -8.5 L6.5 0 H2.5 V8 H-2.5 V0 H-6.500Z", c)); };
  const cell = (y, c, dark, lit, bl) => { const col = lit ? c : dark; const f = ar ? C(0, y, 11, "#191c20") + ar.split("").map((k, i) => arr(k, col, ar.length > 1 ? (i ? 5 : -5) : 0, y)).join("") : C(0, y, 11, col); return (lit ? C(0, y, 16, c, 'opacity=".3"') : "") + f + (bl ? P(`M-17 ${y - 8} l-6 -4 M-17 ${y} h-7 M-17 ${y + 8} l-6 4 M17 ${y - 8} l6 -4 M17 ${y} h7 M17 ${y + 8} l6 4`, "none", c, 2.5) : ""); };
  let o = R(-16, -42, 32, 84, "#23272d", 7, 'stroke="#0b0d10" stroke-width="2"') + cell(-26, "#ff3b30", "#4a1c1a", on.r) + cell(0, "#ffc400", "#4b3f14", on.y, main === "yb") + cell(26, "#22d05a", "#143d22", on.g, main === "gb");
  for (const [s, d] of [[m[3], m[4]], [m[5], m[6]]]) if (d) { const x = d === "l" ? -34 : 34; o += R(x - 15, 10, 30, 32, "#23272d", 6, 'stroke="#0b0d10" stroke-width="2"') + C(x, 26, 12, s === "+" ? "#0d5426" : "#191c20") + arr(d, s === "+" ? "#3dff83" : "#2e3338", x, 26); }
  return o;
}
const bg = (h = 260, w = 400) => `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd0f2"/><stop offset="1" stop-color="#e9f4fb"/></linearGradient></defs>` + R(0, 0, w, h, "url(#sky)");
export const lights = arr => S(bg(240) + P("M0 240 V205 Q200 185 400 205 V240Z", "#7fb35c") + arr.map((s, i) => { const x = 400 * (i + 1) / (arr.length + 1); return R(x - 4, 140, 8, 90, "#4a5058") + g(`translate(${x} 95) scale(1.9)`, light(s)); }).join(""), 400, 240);
/* maxsus svetoforlar */
export function special(k, v) {
  let o = bg(240) + P("M0 240 V205 Q200 185 400 205 V240Z", "#7fb35c") + R(196, 140, 8, 90, "#4a5058"), b = "";
  if (k === "ped") { b = R(-26, -52, 52, 104, "#23272d", 9) + C(0, -25, 21, "#141619") + C(0, 25, 21, "#141619"); const fig = (y, c, w) => g(`translate(0 ${y})`, C(0, -12, 3.8, c) + (w ? P("M0 -7 L-1 3 L-7 13 M-1 3 L6 13 M0 -5 L-7 1 M0 -5 L7 0", "none", c, 3.6) : P("M0 -7 V3 M-3 3 V14 M3 3 V14 M-6 -6 V4 M6 -6 V4", "none", c, 3.6))); b += fig(-25, v === "r" ? "#ff4438" : "#3a2020", false) + fig(25, v === "g" ? "#2ee06a" : "#1b3324", true); }
  if (k === "rev") b = R(-58, -28, 116, 56, "#23272d", 9) + P("M-44 -14 L-16 14 M-16 -14 L-44 14", "none", v === "r" ? "#ff4438" : "#3a2020", 7) + P("M30 -16 V8 M18 -2 L30 13 L42 -2", "none", v === "g" ? "#2ee06a" : "#1b3324", 7);
  if (k === "rail") b = R(-52, -34, 104, 68, "#23272d", 10) + C(-25, -6, 17, v === "r" ? "#ff3b30" : "#4a1c1a") + C(25, -6, 17, v === "r" ? "#7a231d" : "#4a1c1a") + C(0, 20, 9, v === "w" ? "#fff" : "#444a52");
  if (k === "tram") b = R(-38, -34, 76, 72, "#23272d", 10) + [[-22, -15, "l"], [0, -15, "s"], [22, -15, "r"], [0, 17, "d"]].map(([x, y, n]) => C(x, y, 9, v.includes(n) ? "#fff" : "#454b53")).join("");
  return S(o + g("translate(200 92) scale(1.35)", b), 400, 240);
}
/* ---- tartibga soluvchi: ko'rinish view: front/back/left/right (haydovchi uning qaysi tomonini ko'radi) ---- */
export function officer(view, pose) {
  const Y = "#d6ea22", N = "#1d2b45", SK = "#e6b48a"; const sl = 'stroke-linecap="round" stroke-linejoin="round"';
  const side = view === "left" || view === "right", dir = view === "left" ? 1 : -1; // chap yonini ko'rsak, yuzi bizga nisbatan o'ngga? (chap yelka bizda → yuzi chapga)
  const f = view === "left" ? -1 : 1; // yuz yo'nalishi: chap yoni ko'rinsa — rasmda chapga qaragan
  let o = bg(300) + P("M0 300 V232 H400 V300Z", ASPH) + P("M0 262 H400", "none", LINE, 3, 'stroke-dasharray="26 18"') + `<ellipse cx="200" cy="272" rx="46" ry="10" fill="#e9e2cc" stroke="#b0a789" stroke-width="2"/>`;
  const leg = side ? P("M196 178 V262 M204 178 V262", "none", N, 15, sl) : P("M190 178 V262 M210 178 V262", "none", N, 15, sl);
  const baton = (x, y, x2, y2) => P(`M${x} ${y} L${x2} ${y2}`, "none", "#111", 6, sl) + P(`M${x} ${y} L${x2} ${y2}`, "none", "#fff", 4, 'stroke-dasharray="7 6"');
  const torso = side ? R(184, 98, 32, 84, Y, 9, 'stroke="#7d8a10"') + R(184, 150, 32, 6, "#eef2f5") : R(174, 98, 52, 84, Y, 10, 'stroke="#7d8a10"') + R(174, 150, 52, 6, "#eef2f5") + P("M184 98 V182 M216 98 V182", "none", "#eef2f5", 5);
  const headF = C(200, 76, 17, SK) + P("M181 72 Q200 46 219 72Z", N) + R(180, 69, 40, 6, "#0f1726", 3);
  const face = view === "front" ? C(194, 80, 1.8, "#222") + C(206, 80, 1.8, "#222") + P("M195 87 Q200 90 205 87", "none", "#a0522d", 1.6) + C(200, 61, 3.5, "#f5c400") : view === "back" ? P("M184 78 Q200 98 216 78 L216 74 H184Z", "#4a3526") : C(200 + f * 9, 80, 1.8, "#222") + P(`M${200 + f * 16} 80 l${f * 5} 4 l${-f * 5} 2`, SK) + P(`M${200 + f * 10} 70 h${f * 16} v5 h${-f * 16}Z`, "#0f1726");
  let arms = "";
  const A = (d, w = 13) => P(d, "none", "#7d8a10", w + 2, sl) + P(d, "none", Y, w, sl);
  const hand = (x, y) => C(x, y, 6.5, SK);
  if (view === "front" || view === "back") {
    const rx = view === "front" ? -1 : 1; // o'ng qo'l: oldidan qarasak rasmning chap tomonida
    if (pose === "side") arms = A("M176 108 H122") + A("M224 108 H278") + hand(115, 108) + hand(285, 108) + (rx < 0 ? baton(112, 108, 82, 100) : baton(288, 108, 318, 100));
    if (pose === "down") arms = A("M178 108 L170 160") + A("M222 108 L230 160") + hand(169, 167) + hand(231, 167);
    if (pose === "up") arms = A(rx < 0 ? "M178 108 L168 48" : "M222 108 L232 48") + hand(rx < 0 ? 167 : 233, 40) + (rx < 0 ? baton(167, 38, 162, 8) : baton(233, 38, 238, 8)) + A(rx < 0 ? "M222 108 L230 160" : "M178 108 L170 160") + hand(rx < 0 ? 231 : 169, 167);
    if (pose === "front") arms = view === "front" ? A("M222 108 L230 160") + hand(231, 167) + C(178, 116, 11, "#7d8a10") + C(178, 116, 9.5, SK) + baton(178, 118, 172, 138) : A("M178 108 L170 160") + hand(169, 167) + A("M222 106 L226 122") ;
  } else {
    if (pose === "side") arms = C(200, 114, 11, "#7d8a10") + C(200, 114, 9, SK);
    if (pose === "down") arms = A("M200 110 L200 160") + hand(200, 168);
    if (pose === "up") arms = A("M200 108 L202 48") + hand(202, 40) + baton(202, 38, 204, 8);
    if (pose === "front") arms = A(`M200 110 H${200 + f * 56}`) + hand(200 + f * 63, 110) + baton(200 + f * 66, 110, 200 + f * 98, 102);
  }
  const under = side && pose === "front" && view === "left"; // o'ng qo'l tananing narigi tomonida
  return S(o + leg + (under ? arms : "") + torso + headF + face + (under ? A("M200 110 L200 160") + hand(200, 168) : arms), 400, 300);
}

/* ================= YO'L BO'LAGI (gorizontal, chapdan o'ngga harakat pastki yarimda) =================
   sp:{ n: har yo'nalishdagi tasmalar, one:true (bir tomonlama), mid:"dash|solid|dbl|sd|ds|long|none", ln:"dash|solid", out, objs:[...], cars:[{x,l,type,col,sig,rev,park}], dims:[[x1,x2,"15 m",y]], signs:[[code,x,up]] } */
export function road(sp) {
  const LH = 44, n = sp.n || 1, tot = (sp.one ? n : n * 2) * LH, y0 = 150 - tot / 2, W = 560, H = 300; let o = R(0, 0, W, H, sp.out ? "#a9c97f" : GRASS);
  o += sp.out ? tree(60, y0 - 40, 17) + tree(170, y0 - 50, 14) + tree(300, y0 - 38, 18) + tree(430, y0 - 48, 15) + tree(520, y0 - 36, 17) + tree(110, y0 + tot + 48, 16) + tree(250, y0 + tot + 40, 13) + tree(480, y0 + tot + 46, 18) : house(20, y0 - 84, 90, 52) + house(150, y0 - 84, 70, 52, "#9fb0bf") + house(330, y0 - 84, 96, 52, "#b5a27f") + tree(270, y0 - 50, 14) + tree(470, y0 - 52, 16) + house(500, y0 - 84, 50, 52, "#c07f6d") + house(40, y0 + tot + 34, 80, 50, "#b5a27f") + tree(170, y0 + tot + 52, 14) + house(220, y0 + tot + 34, 90, 50, "#c98f6b") + tree(350, y0 + tot + 52, 14) + house(410, y0 + tot + 34, 84, 50, "#9fb0bf");
  o += sp.out ? R(0, y0 - 16, W, tot + 32, "#b7a47c") : R(0, y0 - 18, W, tot + 36, WALK);
  o += R(0, y0, W, tot, ASPH);
  const dash = 'stroke-dasharray="26 18"', yl = k => y0 + k * LH, mid = yl(n);
  const h = (y, e = "", w = 3, c = LINE) => P(`M0 ${y} H${W}`, "none", c, w, e);
  if (!sp.one) { const m = sp.mid || "dash"; if (m === "dash") o += h(mid, dash); if (m === "long") o += h(mid, 'stroke-dasharray="54 18"'); if (m === "solid") o += h(mid); if (m === "dbl") o += h(mid - 3.5) + h(mid + 3.5); if (m === "sd") o += h(mid - 3.5) + h(mid + 3.5, dash); if (m === "ds") o += h(mid - 3.5, dash) + h(mid + 3.5); }
  for (let k = 1; k < (sp.one ? n : n * 2); k++) if (sp.one || k !== n) o += h(yl(k), sp.ln === "solid" ? "" : dash);
  if (sp.edge || sp.out) o += h(y0 + 4, "", 2.4) + h(y0 + tot - 4, "", 2.4);
  for (const b of sp.objs || []) {
    const [k, x, a] = b;
    if (k === "zebra") o += Array.from({ length: Math.floor(tot / 13) }, (_, i) => R(x - 15, y0 + 4 + i * 13, 30, 7, LINE)).join("");
    if (k === "stop") o += R(x, mid, 6, tot / 2, LINE);
    if (k === "side") { o += R(x - 27, y0 + tot, 54, 140, ASPH) + P(`M${x} ${y0 + tot + 10} V300`, "none", LINE, 2.6, 'stroke-dasharray="14 10"') + (a ? R(x - 27, 0, 54, y0, ASPH) + P(`M${x} 0 V${y0 - 8}`, "none", LINE, 2.6, 'stroke-dasharray="14 10"') : "") + R(x - 26, mid - 2, 52, 4, ASPH); }
    if (k === "busstop") { o += P(`M${x - 62} ${y0 + tot - 4} ${Array.from({ length: 6 }, (_, i) => `l10 -14 l10 14`).join(" ")}`, "none", "#ffd23c", 3) + R(x - 34, y0 + tot + 20, 68, 12, "#2f7de1", 2) + sgn("5.12", x + 62, y0 + tot + 24, 40); }
    if (k === "rail") o += [x - 14, x + 14].map(c => Array.from({ length: 22 }, (_, i) => R(c - 11, i * 14, 22, 5, "#6b4d33")).join("") + P(`M${c - 6} 0 V300 M${c + 6} 0 V300`, "none", "#2c2f34", 3)).join("");
    if (k === "bridge") o += R(x - 110, y0 - 60, 220, 60, "#6fb5e0") + R(x - 110, y0 + tot, 220, 70, "#6fb5e0") + P(`M${x - 110} ${y0 - 7} H${x + 110} M${x - 110} ${y0 + tot + 7} H${x + 110}`, "none", "#8a8f97", 9) + P(`M${x - 110} ${y0 - 7} H${x + 110} M${x - 110} ${y0 + tot + 7} H${x + 110}`, "none", "#dfe3e8", 4, 'stroke-dasharray="6 6"');
    if (k === "tunnel") o += R(x, y0 - 34, W - x, tot + 68, "#7d8590") + R(x, y0, W - x, tot, "#2a2e34") + P(`M${x} ${mid} H${W}`, "none", "#aab", 2.5, dash);
    if (k === "bike") o += R(0, y0 + tot - 18, W, 18, "#9b5f4a") + P(`M0 ${y0 + tot - 18} H${W}`, "none", LINE, 3);
    if (k === "bikex") o += R(x - 14, y0, 28, tot, "#9b5f4a") + P(`M${x - 14} ${y0} V${y0 + tot} M${x + 14} ${y0} V${y0 + tot}`, "none", LINE, 3, 'stroke-dasharray="8 6"');
    if (k === "y14") o += P(`M${x} ${y0 + tot - 3} H${a}`, "none", "#ffd23c", 5);
    if (k === "y110") o += P(`M${x} ${y0 + tot - 3} H${a}`, "none", "#ffd23c", 5, 'stroke-dasharray="20 14"');
    if (k === "bump") o += R(x - 9, y0, 18, tot, "#e8c22c") + Array.from({ length: Math.ceil(tot / 16) }, (_, i) => R(x - 9, y0 + i * 16, 18, 8, "#222")).join("");
    if (k === "hill") o += P(`M${x} ${y0} V${y0 + tot}`, "none", "rgba(0,0,0,.25)", 26) + Tx("⛰ tepalik", x, y0 - 24, 17, "#333");
    if (k === "fence") o += R(x, y0 + (a || 0) * LH + 6, 30, LH - 12, "#e23b3b", 3) + P(`M${x + 4} ${y0 + (a || 0) * LH + 10} l22 24 M${x + 26} ${y0 + (a || 0) * LH + 10} l-22 24`, "none", "#fff", 4);
  }
  const vy = l => sp.one ? yl(l) + LH / 2 : yl(l) + LH / 2;
  for (const c of sp.cars || []) { const left = c.rev ?? (!sp.one && c.l < n); const y = c.y != null ? y0 + tot - 4 + c.y : vy(c.l); o += g(`translate(${c.x} ${y}) rotate(${(left ? -90 : 90) + (c.rot || 0)})`, veh(c.type || "car", c.col, { sig: c.sig, brake: c.brake })); if (c.go) { const L = c.go.len || 120, dir = left ? -1 : 1, s = c.x + dir * 34, dy = c.go.dl * LH || 0; if (c.go.pass) { const yy = y - LH * c.go.pass; o += arrow(`M${s} ${y - 8} C${s + 26} ${y - 14} ${s + 14} ${yy} ${s + 44} ${yy} H${s + L}`, [s + L + 7, yy], 90, COL[c.col]); } else o += arrow(`M${s} ${y} C${s + dir * L * .45} ${y} ${s + dir * L * .4} ${y + dy} ${s + dir * L} ${y + dy}`, [s + dir * (L + 7), y + dy], left ? -90 : 90, COL[c.col] || "#fff"); } if (c.lab) o += C(c.x, y, 10, "#111", 'opacity=".78"') + Tx(c.lab, c.x, y + 5.5, 15); }
  for (const [x1, x2, t, y = y0 + tot + 14] of sp.dims || []) o += P(`M${x1} ${y - 9} V${y + 9} M${x2} ${y - 9} V${y + 9} M${x1} ${y} H${x2}`, "none", "#111", 2.4) + P(`M${x1 + 8} ${y - 4} L${x1} ${y} L${x1 + 8} ${y + 4} M${x2 - 8} ${y - 4} L${x2} ${y} L${x2 - 8} ${y + 4}`, "none", "#111", 2.2) + R((x1 + x2) / 2 - 27, y - 11, 54, 21, "#fff", 5, 'stroke="#111"') + Tx(t, (x1 + x2) / 2, y + 5.5, 16, "#111");
  for (const [c, x, top, arg, sub] of sp.signs || []) { const y = top ? y0 - 34 : y0 + tot + 36; o += P(`M${x} ${y + 18} v16`, "none", "#777", 4) + sgn(c, x, y, 48, arg) + (sub ? sgn(sub, x, y + 38, 36) : ""); }
  if (sp.note) o += R(8, 8, 9 + sp.note.length * 7.6, 24, "rgba(0,0,0,.7)", 6) + Tx(sp.note, 14, 25, 16, "#fff", "start");
  return S(o, W, H);
}
/* ---- tasmalar bo'yicha chorrahaga yaqinlashish: k tasma, strelkalar ---- */
export function lanes(sp) { // {n, cars:[{l,to,col,lab}], marks:["l","s","sr"], sign}
  const LW = 50, n = sp.n, W = 420, H = 400, x0 = 210 - (sp.one ? n * LW / 2 : 10), left = sp.one ? 0 : (sp.opp || n); let o = R(0, 0, W, H, GRASS) + house(14, 300, 70, 60) + tree(60, 262, 14) + tree(380, 330, 16) + house(330, 250, 70, 56, "#9fb0bf");
  const xl = x0 - left * LW, xr = x0 + n * LW;
  o += R(xl - 12, 0, xr - xl + 24, H, WALK) + R(0, 48, W, 124, WALK) + R(0, 60, W, 100, ASPH) + R(xl, 0, xr - xl, H, ASPH) + P(`M0 110 H${xl - 8} M${xr + 8} 110 H${W}`, "none", LINE, 3, 'stroke-dasharray="16 11"');
  if (left) o += P(`M${x0} 176 V${H} M${x0} 0 V44`, "none", LINE, 3.5) + (n > 1 ? P(`M${x0 + 6} 176 V${H} M${x0 + 6} 0 V44`, "none", LINE, 0) : "");
  for (let k = 1; k < n; k++) o += P(`M${x0 + k * LW} 176 V${H}`, "none", LINE, 3, sp.solid ? "" : 'stroke-dasharray="20 14"'); for (let k = 1; k < left; k++) o += P(`M${x0 - k * LW} 176 V${H}`, "none", LINE, 3, 'stroke-dasharray="20 14"');
  o += R(x0 + 2, 172, n * LW - 4, 6, LINE);
  if (sp.tram) o += [0, 1].map(i => { const c = x0 + (i ? 1 : -1) * 0 + (i ? 14 : -14); return [-6, 6].map(d => P(`M${c + d} 0 V${H}`, "none", "#2c2f34", 2.4)).join(""); }).join("");
  const M = { s: P("M0 26 V-14", "none", LINE, 5) + P("M0 -28 L8 -10 H-8Z", LINE), r: P("M-4 26 V2 H6", "none", LINE, 5) + P("M20 2 L4 -7 V11Z", LINE), l: P("M4 26 V2 H-6", "none", LINE, 5) + P("M-20 2 L-4 -7 V11Z", LINE) }; const mk = { ...M, sr: M.s + P("M0 10 H8", "none", LINE, 5) + P("M20 10 L6 2 V18Z", LINE), sl: M.s + P("M0 10 H-8", "none", LINE, 5) + P("M-20 10 L-6 2 V18Z", LINE), lr: M.l + M.r };
  (sp.marks || []).forEach((m, i) => { o += g(`translate(${x0 + (i + .5) * LW} 212)`, mk[m]); });
  for (const c of sp.cars) { const x = x0 + (c.l + .5) * LW, y = c.y || 300, col = COL[c.col]; const t = { s: [`M${x} ${y - 34} V22`, [x, 14], 0], r: [`M${x} ${y - 34} V${165} Q${x} 135 ${x + 34} 135 H${W - 30}`, [W - 22, 135], 90], l: [`M${x} ${y - 34} V120 Q${x} 85 ${x - 40} 85 H30`, [22, 85], -90], u: [`M${x} ${y - 34} V125 Q${x} 100 ${x - 25} 100 Q${x - (c.l + .5) * LW - LW / 2} 100 ${x0 - LW / 2} 128 V230`, [x0 - LW / 2, 240], 180] }[c.to]; if (t) o += arrow(t[0], t[1], t[2], col); o += g(`translate(${x} ${y})`, veh(c.type || "car", c.col, { sig: { l: "l", u: "l", r: "r" }[c.to] })); if (c.lab) o += C(x, y, 10, "#111", 'opacity=".78"') + Tx(c.lab, x, y + 5.5, 15); }
  if (sp.sign) o += sgn(sp.sign, Math.min(xr + 42, 388), 215, 56);
  if (sp.lt) o += g(`translate(${Math.min(xr + 34, 385)} 212) scale(.8)`, light(sp.lt));
  return S(o, W, H);
}
/* ---- qo'l bilan ishora: orqadan ko'rinish ---- */
export function hand(k) {
  const sl = 'stroke-linecap="round" stroke-linejoin="round"', J = "#2f7de1"; const A = d => P(d, "none", "#1b4f97", 17, sl) + P(d, "none", J, 14, sl);
  const a = { lo: "M176 118 H112", ro: "M224 118 H288", lu: "M176 118 H138 V66", ru: "M224 118 H262 V66", lv: "M178 116 L166 46", rv: "M222 116 L234 46" }[k]; const e = { lo: [103, 118], ro: [297, 118], lu: [138, 56], ru: [262, 56], lv: [164, 37], rv: [236, 37] }[k]; const L = k[0] === "l";
  return S(bg(300) + P("M0 300 V238 H400 V300Z", ASPH) + P("M200 300 V240", "none", LINE, 5) + R(195, 206, 10, 74, "#1c1e22", 5) + P("M150 176 H250", "none", "#333", 6, sl) + P("M188 190 L176 236 M212 190 L224 236", "none", "#1d2b45", 17, sl) + A(L ? "M222 118 L240 172" : "M178 118 L160 172") + A(a) + R(174, 100, 52, 92, J, 14, 'stroke="#1b4f97"') + P("M178 150 H222", "none", "#fff", 6) + C(e[0], e[1], 8.5, "#e6b48a") + C(200, 74, 21, "#e23b3b", 'stroke="#8d1414" stroke-width="2"') + P("M182 82 Q200 92 218 82", "none", "#fff", 3), 400, 300);
}
/* ---- yo'l chiziqlari yaqindan ---- */
export function marking(k) {
  let o = R(0, 0, 420, 250, "#8fbf6a") + R(0, 0, 420, 250, ASPH) + Array.from({ length: 60 }, (_, i) => C((i * 97) % 420, (i * 53) % 250, 1.3, "rgba(255,255,255,.12)")).join(""); const v = (x, e = "", w = 6, c = LINE) => P(`M${x} 0 V250`, "none", c, w, e); const D = 'stroke-dasharray="40 30"';
  const edge = f => R(330, 0, 90, 250, WALK) + f; const Y = "#ffd23c";
  const T = { "1.1": () => v(210), "1.2": () => v(300, "", 13) + R(308, 0, 112, 250, "#a9c97f"), "1.3": () => v(203) + v(217), "1.4": () => edge(P("M322 0 V250", "none", Y, 8)), "1.5": () => v(210, 'stroke-dasharray="28 50"'), "1.6": () => v(210, 'stroke-dasharray="75 25"'), "1.7": () => P("M80 250 V180 Q80 60 200 60 H420", "none", LINE, 5, 'stroke-dasharray="14 14"') + P("M180 250 V200 Q180 160 220 160 H420", "none", LINE, 5, 'stroke-dasharray="14 14"'), "1.8": () => v(210, 'stroke-dasharray="26 40"', 14), "1.9": () => v(202, D) + v(218, D), "1.10": () => edge(P("M322 0 V250", "none", Y, 8, 'stroke-dasharray="34 24"')), "1.11": () => v(202) + v(218, D), "1.12": () => v(90) + R(94, 70, 236, 16, LINE) + v(330), "1.13": () => v(90) + v(330) + [0, 1, 2, 3, 4, 5, 6].map(i => P(`M${100 + i * 33} 60 h26 l-13 30Z`, LINE)).join(""), "1.14.1": () => [0, 1, 2, 3, 4, 5, 6, 7].map(i => R(20 + i * 50, 70, 26, 110, LINE)).join(""), "1.14.2": () => R(0, 70, 420, 110, Y) + [0, 1, 2, 3, 4, 5, 6, 7].map(i => R(20 + i * 50, 70, 26, 110, LINE)).join(""), "1.14.4": () => R(0, 70, 420, 110, "#d5202a") + [0, 1, 2, 3, 4, 5, 6, 7].map(i => R(20 + i * 50, 70, 26, 110, LINE)).join(""), "1.15": () => P("M0 90 H420 M0 170 H420", "none", LINE, 12, 'stroke-dasharray="14 14"') , "1.16.1": () => P("M210 10 L290 240 H130Z", "none", LINE, 6) + [60, 100, 140, 180, 220].map(y => P(`M${210 - y * .32} ${y + 8} L210 ${y - 22} L${210 + y * .32} ${y + 8}`, "none", LINE, 8)).join(""), "1.17": () => edge(P("M322 10 l-26 28 l26 28 l-26 28 l26 28 l-26 28 l26 28 l-26 28 l26 28", "none", Y, 7)), "1.18": () => v(140) + v(280) + g("translate(70 125) scale(2)", P("M4 26 V2 H-6", "none", LINE, 5) + P("M-20 2 L-4 -7 V11Z", LINE)) + g("translate(210 125) scale(2)", P("M0 26 V-14", "none", LINE, 5) + P("M0 -28 L8 -10 H-8Z", LINE)) + g("translate(350 125) scale(2)", P("M0 26 V-14", "none", LINE, 5) + P("M0 -28 L8 -10 H-8Z", LINE) + P("M0 10 H8", "none", LINE, 5) + P("M20 10 L6 2 V18Z", LINE)), "1.19": () => v(140, 'stroke-dasharray="50 20"') + g("translate(240 125) scale(2.2) rotate(-35)", P("M0 26 V-14", "none", LINE, 6) + P("M0 -30 L10 -10 H-10Z", LINE)), "1.20": () => v(90) + v(330) + P("M150 60 H270 L210 210Z", "none", LINE, 12), "1.21": () => v(90) + v(330) + Tx("STOP", 210, 170, 110, LINE), "1.23": () => v(90, D) + v(330, D) + Tx("A", 210, 180, 150, LINE), "1.24": () => R(120, 40, 180, 170, "#1558a8") + g("translate(140 55)", sgn("7.17", 70, 70, 150)), "1.31": () => [40, 70, 100, 150, 180, 210].map(y => R(30, y, 360, 9, LINE)).join(""), "1.32": () => R(90, 25, 240, 200, "none", 0, `stroke="${Y}" stroke-width="7"`) + [0, 1, 2, 3, 4].map(i => P(`M${90 + i * 60} 25 L${330} ${225 - i * 50} M${90} ${25 + i * 50} L${330 - i * 60} 225 M${330 - i * 60} 25 L90 ${225 - i * 50} M330 ${25 + i * 50} L${90 + i * 60} 225`, "none", Y, 4)).join("") };
  return S(o + T[k](), 420, 250);
}
export const signCard = (c, arg) => S(bg(240) + P("M0 240 V205 Q200 180 400 205 V240Z", "#7fb35c") + R(196, 150, 8, 80, "#7d858f") + sgn(c, 200, 95, 160, arg), 400, 240);
export function draw(s) {
  if (!s) return ""; const [k, v] = [s.k, s.v];
  return k === "x" ? crossing(v) : k === "road" ? road(v) : k === "lanes" ? lanes(v) : k === "sign" ? signCard(v[0], v[1]) : k === "lights" ? lights(v) : k === "sp" ? special(v[0], v[1]) : k === "cop" ? officer(v[0], v[1]) : k === "hand" ? hand(v) : k === "mark" ? marking(v) : "";
}

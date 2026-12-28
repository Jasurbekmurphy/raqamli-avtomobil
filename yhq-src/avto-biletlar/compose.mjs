import { createRequire } from "module"; import fs from "fs"; import { pathToFileURL } from "url";
const pw = createRequire(import.meta.url)("playwright");
const { signSVG } = await import("/tmp/w/flow/signs.mjs"); const { BELGI } = await import("./belgi.mjs"); const { SPEC } = await import("./spec.mjs");
const only = process.argv.slice(2), W = 728, H = 409;
const plate = d => { const P = { n: "50 14", s: "50 86", e: "86 50", w: "14 50" }, all = ["n","s","e","w"]; return `<svg viewBox="0 0 100 100"><rect x="2" y="2" width="96" height="96" rx="6" fill="#fff" stroke="#111" stroke-width="4"/>${all.filter(k=>!d.includes(k)).map(k=>`<path d="M${P[k]} L50 50" stroke="#111" stroke-width="7"/>`).join("")}<path d="M${P[d[0]]} L50 50 L${P[d[1]]}" fill="none" stroke="#111" stroke-width="19" stroke-linejoin="round"/></svg>`; };
const box = (x, y, w, h, i) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px">${i}</div>`;
const over = a => a[0] === "t" ? `<b style="position:absolute;left:${a[2]}px;top:${a[3]}px;font:800 34px Arial;color:${a[4]||"#fff"};text-shadow:0 0 4px #000,0 0 4px #000,0 0 3px #000">${a[1]}</b>`
 : a[0] === "*" ? box(a[1]-17, a[2]-17, 34, 34, `<svg viewBox="-20 -20 40 40"><defs><radialGradient id="g"><stop offset="0" stop-color="#fffbe0"/><stop offset=".3" stop-color="#ffb300"/><stop offset="1" stop-color="#ff8a00" stop-opacity="0"/></radialGradient></defs><circle r="19" fill="url(#g)"/><path d="M0 -17 L4 -4 L17 0 L4 4 L0 17 L-4 4 L-17 0 L-4 -4Z" fill="#ffb71c" stroke="#fff3" /><circle r="4" fill="#fff"/></svg>`)
 : a[0] === "p" ? box(a[2], a[3], a[4], a[4], plate(a[1]))
 : a[0] === "city" ? `<div style="position:absolute;left:${a[2]}px;top:${a[3]}px;font:700 26px Arial;color:#111;background:#fff;border:3px solid #111;outline:3px solid #fff;border-radius:7px;padding:8px 14px">${a[1]}</div>`
 : a[0] === "l" ? box(a[2], a[3], 28, 66, `<svg viewBox="0 0 28 66"><rect width="28" height="66" rx="6" fill="#17191c" stroke="#fff"/>${[["r","#ff3b30"],["y","#ffc400"],["g","#1fe05a"]].map(([k,c],i)=>`<circle cx="14" cy="${13+i*20}" r="8" fill="${a[1].includes(k)?c:"#3b3f44"}"/>`).join("")}</svg>`)
 : box(a[2], a[3], a[4], a[4], signSVG(a[1], a[5]));
const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } });
for (const [k, [s, n, o]] of Object.entries(SPEC)) { if (only.length && !only.includes(k)) continue;
  fs.writeFileSync("t.html", `<style>body{margin:0;overflow:hidden}svg{display:block;width:100%;height:auto}</style><div style="position:relative;width:${W}px;height:${H}px;background:url(raw/${s}.png) -${n % 2 * 728}px -${n > 1 ? 410 : 0}px">${o.map(over).join("")}</div>`);
  await p.goto(pathToFileURL("t.html").href, { waitUntil: "load" }); await p.screenshot({ path: `out/${k}.png` }); }
const st = { // toʻliq chizma rasmlar
 "2.2": `<div style="width:330px">${signSVG("3.18.2")}</div>`, "10.2": `<div style="width:330px">${signSVG("5.38")}</div>`, "11.2": `<div style="width:330px">${signSVG("2.6")}</div>`,
 "10.3": row(["2.3.1","2.3.2","2.1","1.7","1.6"]), "13.3": row(["2.3.1","1.8","2.4","1.30","2.6"]),
 "11.4": `<svg viewBox="0 0 400 240" style="width:480px"><path d="M20 20H380V135H262V228H138V135H20Z" fill="#fff" stroke="#111" stroke-width="7" stroke-linejoin="round"/>${[[80,78,1],[200,78],[320,78],[200,178]].map(([x,y,f])=>`<circle cx="${x}" cy="${y}" r="41" fill="${f?"#111":"#fff"}" stroke="#111" stroke-width="5"/>`).join("")}</svg>`,
 "12.3": `<svg viewBox="0 0 400 220" style="width:560px"><rect width="400" height="220" rx="6" fill="#3a3d41"/>${[60,130,200,270,340].map(x=>`<path d="M${x-24} 60 H${x+24} M${x} 60 V200" stroke="#fff" stroke-width="7"/>`).join("")}</svg>` };
for (const [k, c] of Object.entries(BELGI)) { const g = signSVG(c), [w, h] = g.match(/viewBox="0 0 (\S+) (\S+)"/).slice(1).map(Number); st[k] = `<div style="position:relative;width:${Math.min(560, 320 * w / h)}px">${k === "76.4" ? g.replace("</svg>", `<rect x="54" y="38" width="17" height="14" fill="#15171a"/><text x="60" y="50" font-family="Arial" font-weight="700" font-size="14" fill="#fff" text-anchor="middle">8t</text></svg>`) : g}</div>`; }
function row(L) { return `<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px 40px;width:640px;font:700 24px Arial;text-align:center">${L.map((c, i) => `<div style="width:140px">${signSVG(c)}${i + 1}</div>`).join("")}</div>`; }
for (const [k, h] of Object.entries(st)) { if (only.length && !only.includes(k)) continue; fs.writeFileSync("t.html", `<style>body{margin:0;background:#fff;height:${H}px;display:flex;align-items:center;justify-content:center}svg{display:block;width:100%}</style>${h}`); await p.goto(pathToFileURL("t.html").href); await p.screenshot({ path: `out/${k}.png` }); }
await b.close();

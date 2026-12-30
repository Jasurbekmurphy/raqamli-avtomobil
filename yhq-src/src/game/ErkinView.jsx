import { useEffect, useRef, useState } from "react";
import { quality } from "./Engine.js";
import { Erkin, CARS, COLORS } from "./Erkin.js";
import { Ic, IC, Pedal, SteerPad, TOUCH } from "./GameView.jsx";
import { JOYLAR } from "./joylar.js";
import { sfx, setMuted, isMuted } from "./audio.js";
import { signDataURL } from "./textures.js";
import { som } from "../data/fines.js";

const RC = ["", "#8b95a1", "#c3cad2", "#d5dbe1", "#fff3c9", "#ffd98a", "#ffbf5e"], hex = c => "#" + c.toString(16).padStart(6, "0");
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* xotira yopiq */ } };

/* Xaritacha: mashina yoʻnalishi tepaga qaragan, yoʻnalish koʻk chiziq bilan */
function drawMini(g, cv) {
  const W = g.W, p = g.player, c = cv.getContext("2d"), S = cv.width, Hh = cv.height, z = S / (p.v > 14 ? 420 : 300), T = W.T, D = S / z * 0.75; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#26303a"; c.fillRect(0, 0, S, Hh); c.translate(S / 2, Hh * 0.62); c.rotate(g._cam ?? p.yaw); c.scale(z, z); c.translate(-p.x, -p.z); c.lineCap = "round"; c.lineJoin = "round";
  const L = [], ti = Math.floor(p.x / T), tj = Math.floor(p.z / T); for (let i = ti - 2; i <= ti + 2; i++) for (let j = tj - 2; j <= tj + 2; j++) for (const e of W.byTile.get(i + "_" + j) || []) { const a = e.P[0]; if (Math.hypot(a[0] - p.x, a[1] - p.z) < D + e.L) L.push(e); }
  for (let r = 1; r < 7; r++) { c.strokeStyle = RC[r]; c.lineWidth = [0, 2.6, 4.5, 5, 7, 9, 11][r]; c.beginPath(); for (const e of L) if (e.r === r) { c.moveTo(...e.P[0]); for (let i = 1; i < e.P.length; i++) c.lineTo(...e.P[i]); } c.stroke(); }
  if (g.path) { c.strokeStyle = "#2f8cff"; c.lineWidth = 7; c.beginPath(); g.path.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.stroke(); }
  c.fillStyle = "#f87171"; for (const n of g.npcs) { c.beginPath(); c.arc(n.x, n.z, 2.6, 0, 7); c.fill(); }
  if (p.foot && g.mine && g.npcs.includes(g.mine)) { c.fillStyle = "#38bdf8"; c.beginPath(); c.arc(g.mine.x, g.mine.z, 5, 0, 7); c.fill(); }
  if (g.goal) { c.fillStyle = "#22c55e"; c.beginPath(); c.arc(g.goal.x, g.goal.z, 7, 0, 7); c.fill(); }
  c.save(); c.translate(p.x, p.z); c.rotate(-p.yaw); c.fillStyle = "#1d6fe0"; c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -9); c.lineTo(6.5, 8); c.lineTo(0, 4.5); c.lineTo(-6.5, 8); c.closePath(); c.fill(); c.stroke(); c.restore();
}

const JOY = JOYLAR.filter(o => o.tag).map(o => [o.n, ...(o.go || [o.x, o.z]), o.x, o.z]);
/* atrofdagi shahar va shaharchalar: oʻrni ochiq xaritadan */
const TUMAN = [["Asaka", -6900, 14700], ["Shahrixon", -22400, 7800], ["Oltinkoʻl", -16600, -1900], ["Poytugʻ", -9000, -12600], ["Haqqulobod", -18900, -14700], ["Paxtaobod", 12800, -16500], ["Xoʻjaobod", 18300, 13500]];
export const BOSH = [["Shahar markazi", 330, 0], ...JOY.map(([t, x, z]) => [t, x, z]), ["Aeroport", -2600, 4880], ...TUMAN];
/* Katta xarita: bosilgan joyga yoʻl chiziladi */
function BigMap({ g, onClose }) {
  const cv = useRef(null), st = useRef({ x: g.player.x, z: g.player.z, k: 0.28, d: null }), [, tick] = useState(0);
  const draw = () => {
    const c = cv.current; if (!c) return; const w = c.clientWidth, h = c.clientHeight, D = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(w * D)) { c.width = Math.round(w * D); c.height = Math.round(h * D); } const q = c.getContext("2d"), s = st.current; q.setTransform(D, 0, 0, D, 0, 0); q.fillStyle = "#1e2730"; q.fillRect(0, 0, w, h); q.translate(w / 2, h / 2); q.scale(s.k, s.k); q.translate(-s.x, -s.z); q.lineCap = "round"; q.lineJoin = "round";
    for (let r = s.k < 0.03 ? 5 : s.k < 0.16 ? 3 : 1; r < 7; r++) { q.strokeStyle = r < 4 ? "#6d7883" : RC[r]; q.lineWidth = Math.max([0, 4, 6, 6, 9, 11, 14][r], [0, 0.5, 0.7, 0.8, 1.6, 2.2, 3][r] / s.k); q.beginPath(); for (const e of g.W.E.values()) if (e.r === r) { q.moveTo(...e.P[0]); for (let i = 1; i < e.P.length; i++) q.lineTo(...e.P[i]); } q.stroke(); }
    if (g.path) { q.strokeStyle = "#2f8cff"; q.lineWidth = Math.max(12, 5 / s.k); q.beginPath(); g.path.forEach((a, i) => i ? q.lineTo(...a) : q.moveTo(...a)); q.stroke(); }
    const dot = (x, z, col, r) => { q.fillStyle = col; q.strokeStyle = "#fff"; q.lineWidth = 2.5 / s.k; q.beginPath(); q.arc(x, z, r / s.k, 0, 7); q.fill(); q.stroke(); }; if (g.goal) dot(g.goal.x, g.goal.z, "#22c55e", 8); dot(g.player.x, g.player.z, "#1d6fe0", 8);
    q.setTransform(D, 0, 0, D, 0, 0); q.font = "600 12px Barlow, Arial"; q.textAlign = "center"; q.lineWidth = 3.5; q.strokeStyle = "rgba(20,26,32,.9)"; q.fillStyle = "#fff"; const used = [], seen = new Set(); const lab = (t, x, z, col, dy) => { const X = (x - s.x) * s.k + w / 2, Y = (z - s.z) * s.k + h / 2; if (X < 0 || X > w || Y < 0 || Y > h || used.some(u => Math.abs(u[0] - X) < 110 && Math.abs(u[1] - Y - dy) < 17)) return; q.fillStyle = col; if (dy) { q.beginPath(); q.arc(X, Y, 5, 0, 7); q.fill(); } q.strokeText(t, X, Y + dy); q.fillText(t, X, Y + dy); used.push([X, Y + dy]); };
    for (const [t, x, z] of JOY) lab(t, x, z, "#ffd24a", -11); for (const [t, x, z] of TUMAN) if (s.k < 0.12) lab(t, x, z, "#ffffff", 0); q.fillStyle = "#fff";
    for (const e of (st.current.nm ??= [...g.W.E.values()].filter(e => e.name).sort((a, b) => b.r - a.r || b.L - a.L))) { if (!e.name || e.r < (s.k > 0.5 ? 2 : 4) || seen.has(e.name)) continue; const m = g.W.at(e, e.L / 2), X = (m.x - s.x) * s.k + w / 2, Y = (m.z - s.z) * s.k + h / 2; if (X < 40 || X > w - 40 || Y < 20 || Y > h - 20 || used.some(u => Math.abs(u[0] - X) < 120 && Math.abs(u[1] - Y) < 18)) continue; seen.add(e.name); used.push([X, Y]); q.strokeText(e.name, X, Y); q.fillText(e.name, X, Y); }
  };
  useEffect(() => { draw(); const f = () => draw(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); });
  const P = useRef(new Map());
  const dn = e => { e.currentTarget.setPointerCapture?.(e.pointerId); P.current.set(e.pointerId, [e.clientX, e.clientY]); st.current.mv = 0; };
  const mv = e => { const o = P.current.get(e.pointerId); if (!o) return; const s = st.current, dx = e.clientX - o[0], dz = e.clientY - o[1]; if (P.current.size === 1) { s.x -= dx / s.k; s.z -= dz / s.k; s.mv += Math.abs(dx) + Math.abs(dz); } else { const [a, b] = [...P.current.values()], d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); P.current.set(e.pointerId, [e.clientX, e.clientY]); const [c, d] = [...P.current.values()]; s.k = Math.max(0.012, Math.min(1.5, s.k * Math.hypot(c[0] - d[0], c[1] - d[1]) / Math.max(20, d0))); s.mv = 99; } P.current.set(e.pointerId, [e.clientX, e.clientY]); draw(); };
  const up = e => { const had = P.current.delete(e.pointerId), s = st.current; if (!had || s.mv > 8 || e.type !== "pointerup") return; const b = cv.current.getBoundingClientRect(), x = (e.clientX - b.left - b.width / 2) / s.k + s.x, z = (e.clientY - b.top - b.height / 2) / s.k + s.z; g.setGoal(x, z).then(() => tick(n => n + 1)); sfx.ui(); };
  return (
    <div className="absolute inset-0 z-20 bg-[#1e2730]">
      <canvas ref={cv} className="h-full w-full cursor-crosshair" style={{ touchAction: "none" }} onPointerDown={dn} onPointerMove={mv} onPointerUp={up} onPointerCancel={up} onWheel={e => { const s = st.current; s.k = Math.max(0.012, Math.min(1.5, s.k * (e.deltaY < 0 ? 1.18 : 0.85))); draw(); }} />
      <div className="pointer-events-none absolute left-3 top-3 rounded-xl bg-black/60 px-3 py-2 text-sm text-white">{g.goal ? `Manzil belgilandi${g.pathL ? `: ${(g.pathL / 1000).toFixed(1).replace(".", ",")} km` : ""}` : "Bormoqchi boʻlgan joyni bosing"}</div>
      <div className="absolute right-3 top-3 flex gap-2">{g.goal && <button className="btn-ghost2" onClick={() => { g.setGoal(null); tick(n => n + 1); }}>Oʻchirish</button>}<button className="btn-go" onClick={onClose}>Davom etish ▶</button></div>
      <div className="no-sb absolute inset-x-2 bottom-6 flex gap-2 overflow-x-auto">{BOSH.slice(1).map(([t, x, z]) => <button key={t} className="pick-t shrink-0 border border-white/20" onClick={async () => { const s = st.current; await g.setGoal(x, z); s.x = (x + g.player.x) / 2; s.z = (z + g.player.z) / 2; const c = cv.current; if (c) s.k = Math.max(0.012, Math.min(0.5, c.clientWidth * 0.6 / (Math.abs(x - g.player.x) + 200), c.clientHeight * 0.5 / (Math.abs(z - g.player.z) + 200))); sfx.ui(); tick(n => n + 1); }}>{t}</button>)}</div>
      <div className="absolute bottom-1 right-2 text-[10px] text-white/60">© OpenStreetMap hissadorlari, Overture Maps</div>
    </div>
  );
}

export default function ErkinView({ onExit }) {
  const cv = useRef(null), game = useRef(null), wrap = useRef(null), mini = useRef(null), held = useRef(new Set());
  const [load, setLoad] = useState(0), [phase, setPhase] = useState("loading"), [hud, setHud] = useState(null), [car, setCar] = useState(() => get("yhq_mashina", { id: "sedan", c: 0xf1f1ee })), [sky, setSky] = useState(() => get("yhq_vaqt", "day")), [bosh, setBosh] = useState(() => Math.min(BOSH.length - 1, get("yhq_joy", 0))), [map, setMap] = useState(false), [list, setList] = useState(false), [muted, setMute] = useState(isMuted()), [full, setFull] = useState(false), [err, setErr] = useState(false);
  useEffect(() => {
    setPhase("loading"); setLoad(0); setErr(false); const g = new Erkin(cv.current, { car: car.id, paint: car.c, weather: sky, at: BOSH[bosh].slice(1) }, { onHud: setHud }); game.current = g; window.__yhq = g; g.navDraw = c => drawMini(g, c); g.map = () => { if (mini.current) drawMini(g, mini.current); };
    g.init(setLoad).then(() => { if (!g.disposed) setPhase("pick"); }).catch(e => { console.error(e); if (!g.disposed) setErr(true); }); return () => g.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sky, bosh]);
  useEffect(() => {
    const ped = { KeyW: "gas", KeyS: "brake", Space: "brake" }, rul = { KeyA: -1, KeyD: 1 }, sig = { ArrowLeft: -1, ArrowRight: 1, KeyQ: -1, KeyE: 1 }, H = held.current;
    const dn = e => { const g = game.current; if (!g || phase !== "play") return; if (ped[e.code]) { g.setKey(ped[e.code], 1); e.preventDefault(); } else if (rul[e.code]) { H.add(e.code); g.steer(rul[e.code]); } else if (sig[e.code]) { if (!e.repeat) g.toggleSignal(sig[e.code]); e.preventDefault(); } else if (/^Arrow/.test(e.code)) e.preventDefault(); else if (e.repeat) return; else if (e.code === "KeyF") { if (!e.repeat) g.player.foot ? g.enter() : g.exit(); } else if (e.code === "KeyC") g.view = ((g.view || 0) + 1) % 3; else if (e.code === "KeyM") toggleMap(); else if (e.code === "KeyR") g.rescue(); else if (e.code === "KeyH") sfx.horn(0.5); };
    const up = e => { const g = game.current; if (!g) return; if (ped[e.code]) g.setKey(ped[e.code], 0); else if (H.delete(e.code)) { const k = [...H].pop(); g.steer(k ? rul[k] : 0); } }, bl = () => { H.clear(); const g = game.current; if (g) { g.steer(0); g.setKey("gas", 0); g.setKey("brake", 0); } };
    window.addEventListener("keydown", dn); window.addEventListener("keyup", up); window.addEventListener("blur", bl); return () => { window.removeEventListener("keydown", dn); window.removeEventListener("keyup", up); window.removeEventListener("blur", bl); };
  });
  const toggleMap = () => { const g = game.current; setMap(m => { g.pause(!m); return !m; }); };
  const enterFull = async () => { const el = wrap.current; if (!el || document.fullscreenElement) return; if (!el.requestFullscreen && !el.webkitRequestFullscreen) { setFull(true); return; } try { await (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: "hide" }); if (TOUCH) await screen.orientation?.lock?.("landscape"); } catch { /* ruxsat berilmasa sahifa ichida davom etadi */ } };
  const goFull = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else if (full) setFull(false); else enterFull(); };
  const pick = (id, c) => { const n = { id, c }; setCar(n); put("yhq_mashina", n); game.current.setCar(id, c); sfx.ui(); };
  const go = () => { if (TOUCH) enterFull(); setPhase("play"); game.current.start(); setTimeout(() => wrap.current?.focus(), 50); };
  const g = game.current, C = CARS.find(c => c.id === car.id) || CARS[0], bar = (v) => <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-amber-400" style={{ width: `${v}%` }} /></div>;
  const LC = { g: ["#22c55e", "Yashil"], y: ["#f59e0b", "Sariq"], r: ["#ef4444", "Qizil"], ry: ["#ef4444", "Qizil"] };
  return (
    <div ref={wrap} tabIndex={-1} className={`erk game-wrap relative w-full overflow-hidden bg-black outline-none ${full ? "full" : "rounded-2xl"}`}>
      <canvas ref={cv} className="absolute inset-0 h-full w-full" />
      {hud?.flash > 0 && <div className="pointer-events-none absolute inset-0 bg-white" style={{ opacity: hud.flash * 0.6 }} />}
      {phase === "loading" && <div className="absolute inset-0 grid place-items-center bg-[#0b0e12]"><div className="w-64 text-center"><div className="mb-3 font-display text-xl uppercase tracking-wider text-white/80">{err ? "Shahar yuklanmadi" : "Andijon yuklanmoqda"}</div>{err ? <button className="btn-go" onClick={() => location.reload()}>Qayta urinish</button> : <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${Math.round(load * 100)}%` }} /></div>}</div></div>}

      {phase === "pick" && (
        <div className="pick">
          <div className="pick-in">
            <div className="flex items-center gap-3"><h2 className="font-display text-2xl font-extrabold uppercase leading-none text-white">Mashinani tanlang</h2><div className="ml-auto flex gap-1">{[["day", "Kunduz"], ["dusk", "Kechqurun"], ["night", "Tun"]].map(([k, t]) => <button key={k} className={`pick-t ${sky === k ? "on" : ""}`} onClick={() => { put("yhq_vaqt", k); setSky(k); }}>{t}</button>)}</div></div>
            <div className="no-sb flex items-center gap-1.5 overflow-x-auto"><span className="shrink-0 text-xs text-white/70">Boshlash joyi</span>{BOSH.map(([t], i) => <button key={t} className={`pick-t shrink-0 ${bosh === i ? "on" : ""}`} onClick={() => { put("yhq_joy", i); setBosh(i); }}>{t}</button>)}</div>
            <div className="pick-cars">{CARS.map(c => <button key={c.id} className={`pick-c ${c.id === car.id ? "on" : ""}`} onClick={() => pick(c.id, c.id === "taxi" ? c.paint : car.id === "taxi" ? c.paint : car.c)}>{c.t}</button>)}</div>
            <div className="pick-row">
              <div className="grid flex-1 gap-1 text-xs text-white/75"><div className="flex items-center gap-2"><span className="w-20">Tezlanish</span>{bar(C.a / 3.7 * 100)}</div><div className="flex items-center gap-2"><span className="w-20">Tezlik</span>{bar(C.max / 1.8)}</div><div className="flex items-center gap-2"><span className="w-20">Tormoz</span>{bar(C.b / 7.8 * 100)}</div></div>
              <div className="flex flex-wrap gap-1.5">{COLORS.map(c => <button key={c} aria-label="Rang" className={`h-8 w-8 rounded-full border-2 ${car.c === c ? "border-amber-400" : "border-white/30"}`} style={{ background: hex(c) }} onClick={() => pick(car.id, c)} />)}</div>
              <div className="flex gap-2">{onExit && <button className="btn-ghost2" onClick={onExit}>Orqaga</button>}<button className="btn-go" onClick={go}>▶ Haydash</button></div>
            </div>
            {!TOUCH && <div className="text-xs text-white/60"><b>W</b> gaz · <b>S</b> tormoz, orqaga · <b>A / D</b> rul · <b>← →</b> burilish chirogʻi · <b>C</b> kamera · <b>M</b> xarita · <b>H</b> signal · <b>F</b> tushish, oʻtirish · <b>R</b> yoʻlga qaytish</div>}
          </div>
        </div>
      )}

      {phase === "play" && hud && !map && (
        <>
          <div className="hud-top">
            <div className="hud-speed"><div className={`font-display text-4xl font-extrabold leading-none ${hud.speed > hud.limit + 3 ? "text-red-400" : "text-white"}`}>{hud.speed}</div><div className="text-[10px] uppercase tracking-widest text-white/70">km/soat</div></div>
            <img src={signDataURL("speed", { n: hud.limit })} className="hud-limit" alt={`Cheklov ${hud.limit}`} />
            {hud.light && <div className="hud-pill flex items-center gap-2 self-center"><i className="mr-1 block h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: LC[hud.light.c][0], boxShadow: `0 0 10px ${LC[hud.light.c][0]}` }} />{LC[hud.light.c][1]} · {hud.light.d} m</div>}
            <div className="hud-info">
              {hud.street && <div className="hud-pill max-w-[44vw] truncate">{hud.street}</div>}
              <button className="hud-pill pointer-events-auto" onClick={() => { setList(true); g.pause(true); }}>Jarima: <b className={hud.sum ? "text-red-300" : ""}>{som(hud.sum)}</b></button>
              {hud.goal != null && <div className="hud-pill">Manzil: <b>{hud.goal > 999 ? (hud.goal / 1000).toFixed(1).replace(".", ",") + " km" : hud.goal + " m"}</b></div>}
            </div>
          </div>
          <div className="hud-msgs">{hud.msgs.slice(-2).map((m, i) => <div key={i + m.t} className={`hud-msg ${m.kind}`}>{m.t}</div>)}</div>
          <div className="hud-tools">
            <button className="hud-btn" onClick={() => { const m = !muted; setMuted(m); setMute(m); }} title="Ovoz" aria-label="Ovoz"><Ic d={muted ? IC.off : IC.on} /></button>
            <button className="hud-btn" onClick={goFull} title="Toʻliq ekran" aria-label="Toʻliq ekran"><Ic d={IC.full} /></button>
            <button className="hud-btn" onClick={() => { g.view = ((g.view || 0) + 1) % 3; }} title="Kamera (C)" aria-label="Kamera"><Ic d={IC.cam} /></button>
            <button className="hud-btn text-xs font-extrabold" onClick={() => { const Q = ["auto", "2", "1", "0"], v = Q[(Q.indexOf(quality.get()) + 1) % 4]; quality.set(v); g.setQuality(v); g.resize(); g.msg("Grafika sifati: " + { auto: "avtomatik", 2: "yuqori", 1: "oʻrta", 0: "past (tez)" }[v], "info", 3); }} title="Grafika sifati">HD</button>
            <button className="hud-btn" onClick={() => g.rescue()} title="Yoʻlga qaytish (R)" aria-label="Yoʻlga qaytish"><Ic d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5" /></button>
          </div>
          <button className="mini" onClick={toggleMap} title="Xarita (M)" aria-label="Xaritani ochish"><canvas ref={mini} width={300} height={300} /></button>
          <SteerPad onSteer={x => g.steer(x)} />
          <div className="hud-right">
            {hud.can && <button className="hud-kir" onClick={() => g.player.foot ? g.enter() : g.exit()}>{hud.can === "kir" ? "Mashinaga oʻtirish" : "Mashinadan tushish"}{!TOUCH && <kbd>F</kbd>}</button>}
            {!hud.foot && <div className="hud-row"><button className={`hud-sig ${hud.signal === -1 ? "on" : ""}`} onClick={() => g.toggleSignal(-1)} aria-label="Chap burilish chirogʻi"><Ic fill d={IC.left} /></button><button className={`hud-sig ${hud.signal === 1 ? "on" : ""}`} onClick={() => g.toggleSignal(1)} aria-label="Oʻng burilish chirogʻi"><Ic fill d={IC.right} /></button></div>}
            <div className="flex items-end gap-2"><Pedal label={hud.foot ? "Orqaga" : "Tormoz"} cls="brake" onDown={() => g.setKey("brake", 1)} onUp={() => g.setKey("brake", 0)} /><Pedal label={hud.foot ? "Yurish" : "Gaz"} cls="gas" onDown={() => g.setKey("gas", 1)} onUp={() => g.setKey("gas", 0)} /></div>
          </div>
        </>
      )}
      {map && g && <BigMap g={g} onClose={toggleMap} />}
      {list && g && (
        <div className="absolute inset-0 z-20 grid place-items-center overflow-auto bg-black/60 p-3"><div className="game-card w-full max-w-lg">
          <h3 className="mb-2 text-xl font-bold text-white">Qoidabuzarliklar</h3><p className="mb-3 text-sm text-white/70">Yurilgan masofa {g.km.toFixed(1).replace(".", ",")} km, eng yuqori tezlik {Math.round(g.top)} km/soat, urilishlar {g.hits} ta</p>
          <div className="mb-3 grid max-h-[46vh] gap-1.5 overflow-auto">{g.log.length ? g.log.map((l, i) => <div key={i} className="rounded-lg bg-white/5 px-3 py-2 text-sm text-white/90"><div className="flex justify-between gap-3"><span>{l.t}</span><b className="whitespace-nowrap text-red-300">{l.s ? som(l.s) : "ogohlantirish"}</b></div>{l.w && <div className="text-xs text-white/55">{l.w}</div>}</div>) : <div className="text-white/70">Hozircha qoidabuzarlik yoʻq. Barakalla!</div>}</div>
          <div className="flex gap-2"><button className="btn-go" onClick={() => { setList(false); g.pause(false); }}>Davom etish ▶</button><button className="btn-ghost2" onClick={() => { g.log = []; g.sum = 0; g.hits = 0; setList(false); g.pause(false); }}>Tozalash</button>{onExit && <button className="btn-ghost2" onClick={onExit}>Chiqish</button>}</div>
        </div></div>
      )}
    </div>
  );
}

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { Game, quality } from "./Engine.js";
import { VIOL } from "./rules.js";
import { FINES, BHM, som } from "../data/fines.js";
import { sfx, setMuted, isMuted } from "./audio.js";
import { signDataURL } from "./textures.js";
import { voice } from "./audio.js";
import { SafarTop, SafarBrief, SafarEnd } from "./SafarUI.jsx";

export const progress = {
  get() { try { return JSON.parse(localStorage.getItem("yhq_progress") || "{}"); } catch { return {}; } },
  set(id, stars) { const p = progress.get(); if ((p[id] || 0) < stars) { p[id] = stars; localStorage.setItem("yhq_progress", JSON.stringify(p)); } }
};

const DOCS = [
  { id: "license", t: "Haydovchilik guvohnomasi", need: true },
  { id: "techpass", t: "Transport vositasini roʻyxatdan oʻtkazish guvohnomasi (texpasport)", need: true },
  { id: "osago", t: "Majburiy sugʻurta polisi (OSAGO)", need: true },
  { id: "aptechka", t: "Aptechka, oʻt oʻchirgich, avariya belgisi", need: true },
  { id: "passport", t: "Shaxsiy pasport", need: false },
  { id: "diploma", t: "Kollej diplomi", need: false },
  { id: "card", t: "Bank kartasi", need: false },
  { id: "warranty", t: "Avtomobil kafolat talonchasi", need: false }
];

function fineLine(key) {
  const f = FINES[key]; if (!f) return null;
  return `${f.upto ? "≤ " : ""}${f.bhm} BHM = ${som(f.bhm * BHM)}`;
}

function Stars({ n }) {
  return <div className="flex justify-center gap-1 text-4xl">{[1, 2, 3].map(i => <span key={i} className={i <= n ? "text-yellow-400 drop-shadow" : "text-white/20"}>★</span>)}</div>;
}

export const Ic = ({ d, fill }) => <svg viewBox="0 0 24 24" aria-hidden="true" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth={fill ? 0 : 2} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
export const IC = {
  left: "M13 4 4 12l9 8v-5h7V9h-7z", right: "m11 4 9 8-9 8v-5H4V9h7z", cam: "M3 7h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H3zM16 11l5-3v8l-5-3z",
  belt: "M12 3a2.6 2.6 0 1 1 0 5.2A2.6 2.6 0 0 1 12 3M6 21v-6a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v6M8 11l9 9", full: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  on: "M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12", off: "M4 9v6h4l5 4V5L8 9zM17 9.5l5 5M22 9.5l-5 5"
};

export function Pedal({ label, onDown, onUp, cls }) {
  return (
    <button className={`pedal ${cls}`} onPointerDown={e => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); onDown(); }} onPointerUp={onUp} onPointerCancel={onUp} onLostPointerCapture={onUp} onContextMenu={e => e.preventDefault()}>{label}</button>
  );
}

/* Rul: barmoq qayerga qoʻyilsa, oʻsha joy markaz boʻladi, chap-oʻngga surilsa mashina shuncha buriladi.
   Telefonda ekranning butun chap yarmi rul vazifasini bajaradi */
export function SteerPad({ onSteer }) {
  const [v, setV] = useState(0), [pt, setPt] = useState(null), id = useRef(null), x0 = useRef(0);
  const put = x => { setV(x); onSteer(x); };
  const move = e => {
    const R = 74; let k = (e.clientX - x0.current) / R; if (Math.abs(k) > 1) { x0.current = e.clientX - Math.sign(k) * R; k = Math.sign(k); }
    const m = Math.max(0, Math.abs(k) - 0.05) / 0.95; put(Math.sign(k) * m ** 1.35);
  };
  const end = e => { if (id.current === e.pointerId) { id.current = null; setPt(null); put(0); } };
  return (
    <div className="steer-zone" role="slider" aria-label="Rul" aria-valuemin={-1} aria-valuemax={1} aria-valuenow={+v.toFixed(2)}
      onPointerDown={e => { e.preventDefault(); if (id.current != null) return; id.current = e.pointerId; e.currentTarget.setPointerCapture?.(e.pointerId); const b = e.currentTarget.getBoundingClientRect(); x0.current = e.clientX; setPt([Math.max(100, e.clientX - b.left), Math.min(e.clientY - b.top, b.height - 60)]); }}
      onPointerMove={e => { if (id.current === e.pointerId) move(e); }} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onContextMenu={e => e.preventDefault()}>
      <div className={`steer-pad ${pt ? "on" : ""}`} style={pt ? { left: pt[0], top: pt[1], bottom: "auto" } : undefined}>
        <i className={v < -0.05 ? "on" : ""}><Ic d="m15 5-8 7 8 7" /></i><b style={{ transform: `rotate(${v * 110}deg)` }}><Ic d="M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18M12 14v7M10 12H3M14 12h7M12 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4" /></b><i className={v > 0.05 ? "on" : ""}><Ic d="m9 5 8 7-8 7" /></i>
      </div>
    </div>
  );
}

export const TOUCH = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;

const SignCard = ({ s }) => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const src = useMemo(() => signDataURL(s.type, s.o), [s.id]);
  return <div className="hud-sign"><img src={src} alt="Oldindagi yoʻl belgisi" /><b>{s.dist} m</b></div>;
};

export default function GameView({ level, onExit, onNext, lessonHref }) {
  const cv = useRef(null), game = useRef(null), wrap = useRef(null), rulKeys = useRef(new Set());
  const [load, setLoad] = useState(0);
  const [phase, setPhase] = useState("loading"); // loading | brief | play | end
  const [hud, setHud] = useState(null);
  const [decision, setDecision] = useState(null);
  const [phone, setPhone] = useState(null);
  const [phoneScreen, setPhoneScreen] = useState(false);
  const [check, setCheck] = useState(null);
  const [end, setEnd] = useState(null);
  const [docs, setDocs] = useState({});
  const [task, setTask] = useState(0); // 0 — hali, 1 — ochiq
  const [muted, setMute] = useState(isMuted());
  const [run, setRun] = useState(0);
  const [full, setFull] = useState(false);
  const S = level.safar, [avto, setAvto] = useState(false), from = useRef(0), natija = useRef(null);

  // past ekranli telefonda oʻyin oynasi toʻliq koʻrinib tursin
  useEffect(() => { if (S && innerHeight < 560) wrap.current?.scrollIntoView({ block: "end" }); }, [S]);
  useEffect(() => {
    let g;
    setPhase("loading"); setEnd(null); setHud(null); setDecision(null); setCheck(null); setPhone(null);
    const L = { ...level.world, opts: { docs: level.docs ? docs : null } };
    if (S) { let m = {}; try { m = JSON.parse(localStorage.getItem("yhq_mashina")) || {}; } catch { /* xotira yopiq */ } Object.assign(L, { from: from.current, natija: natija.current, playerCar: /^(malibu|malibu_ls|tracker|traverse)$/.test(m.id) ? m.id : "malibu", paint: m.id ? m.c : 0xd9dde0 }); }
    g = new Game(cv.current, L, {
      onHud: h => setHud(h),
      onDecision: d => { sfx.ui(); setDecision(d); },
      onPhone: cb => { setPhone({ cb }); },
      onCheck: (res, cb) => setCheck({ res, cb }),
      onEnd: r => { if (S) { if (r.ok) voice.now("tamom"); else voice.now("xato"); } setEnd(r); setPhase("end"); if (r.ok && !g._av) progress.set(level.id, r.score >= 90 ? 3 : r.score >= 70 ? 2 : 1); }
    });
    game.current = g; window.__yhq = g;
    g.init(p => setLoad(p)).then(() => { if (!g.disposed) setPhase("brief"); }).catch(e => { console.error(e); });
    return () => { voice.stop(); g.dispose(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level.id, run]);

  // klaviatura
  useEffect(() => {
    const map = { KeyW: "gas", KeyS: "brake", Space: "brake" };
    const rul = { KeyA: -1, KeyD: 1 }, sig = { ArrowLeft: -1, ArrowRight: 1, KeyQ: -1, KeyE: 1 }, held = rulKeys.current;
    const down = e => {
      const g = game.current; if (!g) return;
      if (map[e.code]) { g.setKey(map[e.code], 1); e.preventDefault(); }
      else if (rul[e.code]) { held.add(e.code); g.steer(rul[e.code]); e.preventDefault(); }
      else if (sig[e.code]) { if (!e.repeat) g.toggleSignal(sig[e.code]); e.preventDefault(); }
      else if (e.code === "ArrowUp" || e.code === "ArrowDown") e.preventDefault(); // sahifa surilib ketmasin
      else if (e.code === "KeyB") g.toggleBelt();
      else if (e.code === "KeyC") g.view = ((g.view || 0) + 1) % 3;
      else if (e.code === "Enter" && phase === "brief") S ? goSafar(false) : begin();
    };
    const up = e => {
      const g = game.current; if (!g) return;
      if (map[e.code]) g.setKey(map[e.code], 0);
      else if (held.delete(e.code)) { const k = [...held].pop(); g.steer(k ? rul[k] : 0); }
    };
    const blur = () => { held.clear(); const g = game.current; if (g) { g.steer(0); g.setKey("gas", 0); g.setKey("brake", 0); } };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", blur);
    return () => { window.removeEventListener("blur", blur); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  });

  const begin = useCallback((miss) => {
    const g = game.current; if (!g) return;
    if (level.task && typeof miss !== "number") { setPhase("task"); return; }
    if (miss > 0) g.score -= Math.min(30, miss * 5);
    if (level.docs) g.opts.docs = docs;
    if (TOUCH) enterFull();
    setPhase("play"); g.start();
    setTimeout(() => wrap.current && wrap.current.focus(), 50);
  }, [docs, level.docs, level.task]);

  const restart = () => { // safarda urilishdan keyin oxirgi belgidan davom etiladi
    from.current = 0; natija.current = null; if (S && end && !end.ok) { natija.current = game.current?.saf?.res; const b = S.b[game.current?.saf?.i ?? 0]; from.current = Math.max(0, b.d - 95); } setRun(r => r + 1);
  };
  const setAuto = v => { const g = game.current; g.auto = v ? { mode: "smart" } : null; g._av = g._av || v; if (!v) { g.signal = 0; } setAvto(v); };
  const goSafar = async v => { if (TOUCH) enterFull(); const g = game.current; setPhase("play"); g.start(); setAuto(v); const m = await import("./safar.js"); voice.preload(m.safarOvoz(S)); if (!from.current) voice.say(S.id + "_0"); setTimeout(() => wrap.current?.focus(), 50); };
  const enterFull = async () => {
    const el = wrap.current; if (!el || document.fullscreenElement) return;
    if (!el.requestFullscreen && !el.webkitRequestFullscreen) { setFull(true); return; } // iPhone: sahifa ustiga yoyiladi
    try { await (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: "hide" }); if (TOUCH) await screen.orientation?.lock?.("landscape"); } catch { /* brauzer ruxsat bermasa, sahifa ichida davom etadi */ }
  };
  const goFull = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else if (full) setFull(false); else enterFull(); };

  const g = game.current;
  const v = end && !end.ok ? VIOL[end.key] || VIOL.crash : null;
  const speedCol = hud && hud.speed > hud.limit ? "text-red-400" : "text-white";

  return (
    <div ref={wrap} tabIndex={-1} className={`game-wrap ${S ? "saf" : ""} relative w-full overflow-hidden bg-black outline-none ${full ? "full" : "rounded-2xl"}`}>
      <canvas ref={cv} className="absolute inset-0 h-full w-full" />

      {/* chaqnash (kamera / urilish) */}
      {hud && hud.flash > 0 && <div className="pointer-events-none absolute inset-0 bg-white" style={{ opacity: hud.flash * 0.7 }} />}
      {hud && hud.state === "crash" && <div className="pointer-events-none absolute inset-0 crash-vignette" />}

      {/* yuklanish */}
      {phase === "loading" && (
        <div className="absolute inset-0 grid place-items-center bg-[#0b0e12]">
          <div className="w-64 text-center">
            <div className="mb-3 font-display text-xl uppercase tracking-wider text-white/80">3D sahna yuklanmoqda</div>
            <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${Math.round(load * 100)}%` }} /></div>
          </div>
        </div>
      )}

      {/* topshiriq */}
      {phase === "brief" && S && <SafarBrief s={S} from={from.current} onGo={goSafar} onExit={onExit} />}
      {phase === "brief" && !S && (
        <div className="absolute inset-0 grid place-items-center overflow-auto bg-black/55 p-3 backdrop-blur-[2px]">
          <div className="game-card max-w-xl">
            <div className="mb-1 text-xs font-bold uppercase tracking-[.2em] text-amber-400">{level.tag || "Missiya"}</div>
            <h2 className="mb-2 font-display text-3xl font-extrabold uppercase leading-tight text-white">{level.name}</h2>
            <p className="mb-3 text-white/85">{level.brief}</p>
            {level.goals && <ul className="mb-3 space-y-1 text-sm text-white/80">{level.goals.map((x, i) => <li key={i} className="flex gap-2"><span className="text-green-400">✔</span>{x}</li>)}</ul>}
            {level.docs && (
              <div className="mb-3 rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="mb-2 text-sm font-bold text-amber-300">Yoʻlga chiqishdan oldin: oʻzingiz bilan nimalarni olasiz?</div>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {DOCS.map(d => (
                    <label key={d.id} className={`flex cursor-pointer items-start gap-2 rounded-lg border px-2 py-1.5 text-sm ${docs[d.id] ? "border-amber-400 bg-amber-400/10 text-white" : "border-white/10 text-white/75"}`}>
                      <input type="checkbox" className="mt-1 accent-amber-400" checked={!!docs[d.id]} onChange={e => setDocs(o => ({ ...o, [d.id]: e.target.checked }))} />{d.t}
                    </label>
                  ))}
                </div>
              </div>
            )}
            <div className="mb-4 grid grid-cols-2 gap-2 text-xs text-white/70 sm:grid-cols-4">
              <div className="kbd-box"><b>W</b>Gaz</div><div className="kbd-box"><b>S</b>Tormoz</div>
              <div className="kbd-box"><b>A / D</b>Rul (bosib turing)</div><div className="kbd-box"><b>← / →</b>Burilish chirogʻi</div>
              {level.world.belt && <div className="kbd-box"><b>B</b>Kamar</div>}<div className="kbd-box"><b>C</b>Kamera</div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => begin()} className="btn-go">▶ Boshlash</button>
              {onExit && <button onClick={onExit} className="btn-ghost2">Orqaga</button>}
            </div>
          </div>
        </div>
      )}

      {/* yoʻlga chiqishdan oldingi amaliy topshiriq */}
      {phase === "task" && (
        <div className="absolute inset-0 grid place-items-center overflow-auto bg-black/60 p-3">
          <div className="game-card w-full max-w-xl">
            <div className="mb-1 text-xs font-bold uppercase tracking-[.2em] text-amber-400">1-qism · yoʻlga chiqishdan oldin</div>
            <h3 className="mb-3 text-xl font-bold text-white">{level.task.q}</h3>
            {level.task.order ? <OrderTask steps={level.task.order} onDone={begin} /> : <PickTask items={level.task.items} onDone={begin} />}
          </div>
        </div>
      )}

      {/* HUD */}
      {phase === "play" && hud && (
        <>
          <div className="hud-top">
            <div className="hud-speed"><div className={`font-display text-4xl font-extrabold leading-none ${speedCol}`}>{hud.speed}</div><div className="text-[10px] uppercase tracking-widest text-white/70">km/soat</div></div>
            <img src={signDataURL("speed", { n: hud.limit })} className="hud-limit" alt={`Cheklov ${hud.limit}`} />
            <div className="hud-info">
              <div className="hud-pill">Ball: <b>{Math.max(0, hud.score)}</b>{hud.fines > 0 && <span className="ml-2 text-red-300">Jarima: {hud.fines}</span>}</div>
              {!S && hud.next && hud.next.dist < 220 && <div className="hud-pill">{hud.next.t}: <b>{Math.max(0, hud.next.dist)} m</b></div>}
              {hud.lead && <div className={`hud-pill ${hud.lead.sec < 1.2 ? "!bg-red-600/85" : hud.lead.sec < 2 ? "!bg-amber-600/85" : ""}`}>Masofa: <b>{Math.max(0, Math.round(hud.lead.gap))} m</b> · {hud.lead.sec > 8 ? "—" : hud.lead.sec.toFixed(1) + " s"}</div>}
            </div>
          </div>
          {/* oldindagi yoʻl belgisi yirik koʻrinishda */}
          {S && <SafarTop s={S} saf={game.current.saf} />}
          {!S && hud.sign && hud.state === "drive" && <SignCard s={hud.sign} />}
          <div className="hud-msgs">{hud.msgs.slice(-2).map((m, i) => <div key={i + m.t} className={`hud-msg ${m.kind}`}>{m.t}</div>)}</div>
          <div className="hud-tools">
            <button className="hud-btn" onClick={() => { const m = !muted; setMuted(m); setMute(m); }} title="Ovoz" aria-label="Ovoz"><Ic d={muted ? IC.off : IC.on} /></button>
            <button className="hud-btn" onClick={goFull} title="Toʻliq ekran" aria-label="Toʻliq ekran"><Ic d={IC.full} /></button>
            <button className="hud-btn" onClick={() => { game.current.view = ((game.current.view || 0) + 1) % 3; }} title="Kamera (C)" aria-label="Kamera"><Ic d={IC.cam} /></button>
            <button className="hud-btn text-xs font-extrabold" onClick={() => { const Q = ["auto", "2", "1", "0"], v = Q[(Q.indexOf(quality.get()) + 1) % 4], g = game.current; quality.set(v); g.setQuality(v); g.resize(); g.msg("Grafika sifati: " + { auto: "avtomatik", 2: "yuqori", 1: "oʻrta", 0: "past (tez)" }[v], "info", 3); }} title="Grafika sifati (avto, yuqori, oʻrta, past)">HD</button>
          </div>
          {S && <button className={`saf-avto ${avto ? "on" : ""}`} onClick={() => setAuto(!avto)}>{avto ? "Rulni olish" : "Avtopilot"}</button>}
          {/* boshqaruv */}
          <SteerPad onSteer={x => game.current.steer(x)} />
          <div className="hud-right">
            {hud.needBelt && <button className={`hud-belt ${hud.belt ? "on" : ""}`} onClick={() => game.current.toggleBelt()} title="Xavfsizlik kamari (B)"><Ic d={IC.belt} />{hud.belt ? "Kamar ✓" : "Kamar"}</button>}
            <div className="hud-row">
              <button className={`hud-sig ${hud.signal === -1 ? "on" : ""}`} onClick={() => game.current.toggleSignal(-1)} title="Chap burilish chirogʻi (←)" aria-label="Chap burilish chirogʻi"><Ic fill d={IC.left} /></button>
              <button className={`hud-sig ${hud.signal === 1 ? "on" : ""}`} onClick={() => game.current.toggleSignal(1)} title="Oʻng burilish chirogʻi (→)" aria-label="Oʻng burilish chirogʻi"><Ic fill d={IC.right} /></button>
            </div>
            <div className="flex items-end gap-2">
              <Pedal label="Tormoz" cls="brake" onDown={() => game.current.setKey("brake", 1)} onUp={() => game.current.setKey("brake", 0)} />
              <Pedal label="Gaz" cls="gas" onDown={() => game.current.setKey("gas", 1)} onUp={() => game.current.setKey("gas", 0)} />
            </div>
          </div>
          <div className="hud-bar"><div style={{ width: `${Math.min(100, hud.d / hud.len * 100)}%` }} /></div>
        </>
      )}

      {/* telefon */}
      {phone && (
        <div className="absolute bottom-28 left-1/2 w-72 -translate-x-1/2 animate-[ring_.4s_ease-in-out_infinite] rounded-3xl border border-white/20 bg-neutral-900/95 p-4 text-center text-white shadow-2xl">
          <div className="text-xs uppercase tracking-widest text-white/50">Kiruvchi qoʻngʻiroq</div>
          <div className="my-1 text-xl font-bold">📱 Doʻstim Sardor</div>
          <div className="mb-3 text-xs text-white/60">Rulda turib javob berasizmi?</div>
          <div className="flex justify-center gap-3">
            <button className="rounded-full bg-red-600 px-4 py-2 font-bold" onClick={() => { phone.cb(false); setPhone(null); }}>Rad etish</button>
            <button className="rounded-full bg-green-600 px-4 py-2 font-bold" onClick={() => { phone.cb(true); setPhone(null); setPhoneScreen(true); setTimeout(() => setPhoneScreen(false), 3500); }}>Javob berish</button>
          </div>
        </div>
      )}
      {phoneScreen && (
        <div className="pointer-events-none absolute bottom-0 left-1/2 h-[70%] w-[min(420px,80%)] -translate-x-1/2 rounded-t-[40px] border-[10px] border-neutral-800 bg-neutral-100 p-5 text-neutral-800 shadow-2xl">
          <div className="mb-3 text-center text-sm text-neutral-500">Sardor · 00:0{Math.min(3, 1)}</div>
          <div className="mb-2 w-4/5 rounded-2xl bg-white p-3 shadow">Ha, qayerdasan? Kechikyapsanmi?</div>
          <div className="mb-2 ml-auto w-4/5 rounded-2xl bg-green-200 p-3 shadow">Yoʻldaman, hozir...</div>
          <div className="w-3/5 rounded-2xl bg-white p-3 shadow">Tezroq kel!</div>
        </div>
      )}

      {/* vaziyatli savol */}
      {decision && (
        <div className="absolute inset-0 z-10 grid place-items-center overflow-auto bg-black/45 p-3">
          <div className="game-card max-w-lg">
            <div className="mb-1 text-xs font-bold uppercase tracking-[.2em] text-amber-400">Vaziyat · qaror qabul qiling</div>
            {decision.sign && <img src={signDataURL(decision.sign.type, decision.sign.o || {})} className="mx-auto my-2 h-24 w-24" alt="" />}
            <h3 className="mb-3 text-xl font-bold text-white">{decision.q}</h3>
            {decision.order ? <OrderTask steps={decision.order} onDone={(m) => { setDecision(null); game.current.answer(0, m); }} /> : <div className="grid gap-2">
              {decision.options.map((o, i) => (
                <button key={i} className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-left text-white transition hover:border-amber-400 hover:bg-amber-400/10"
                  onClick={() => { setDecision(null); game.current.answer(i); }}>
                  <b className="mr-2 text-amber-400">{"ABCD"[i]}</b>{o.t}
                </button>
              ))}
            </div>}
          </div>
        </div>
      )}

      {/* inspektor tekshiruvi */}
      {check && <CheckModal check={check} level={level} docs={docs} onDone={(f) => { check.cb(f); setCheck(null); }} />}

      {phase === "end" && end?.ok && S && <SafarEnd s={S} end={end} saf={game.current.saf} auto={game.current._av} onRestart={restart} onNext={onNext} onExit={onExit} />}
      {/* natija */}
      {phase === "end" && end && !(end.ok && S) && (
        <div className="absolute inset-0 grid place-items-center overflow-auto bg-black/60 p-3">
          {end.ok && S ? null : end.ok ? (
            <div className="game-card max-w-lg text-center">
              <div className="text-xs font-bold uppercase tracking-[.25em] text-green-400">Missiya bajarildi</div>
              <h2 className="my-2 font-display text-3xl font-extrabold uppercase text-white">Xavfsiz yetib keldingiz!</h2>
              <Stars n={end.score >= 90 ? 3 : end.score >= 70 ? 2 : 1} />
              <div className="mt-2 text-white/80">Ball: <b className="text-white">{end.score}</b> / 100</div>
              {(end.fines.length > 0 || end.warns.length > 0) && (
                <div className="mt-4 space-y-2 text-left">
                  {end.fines.map((f, i) => { const vv = VIOL[f.key]; const fk = f.fine; return (
                    <div key={i} className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-white/90">
                      <div className="font-bold text-red-300">🧾 {vv ? vv.title : f.key}{f.note && f.note !== "marking" ? ` — ${f.note}` : ""}</div>
                      {fk && FINES[fk] && <div className="mt-1">{FINES[fk].t}: <b>{fineLine(fk)}</b></div>}
                      {vv && <div className="mt-1 text-xs text-white/60">{vv.rule}</div>}
                    </div>); })}
                  {end.fines.length > 0 && <div className="rounded-xl bg-white/5 p-3 text-center text-white">Jami jarima: <b className="text-red-300">{som(end.fines.reduce((a, f) => a + (FINES[f.fine] ? FINES[f.fine].bhm * BHM : 0), 0))}</b><div className="text-xs text-white/60">Xavfsiz yetib keldingiz, lekin qoidabuzarliklar qayd etildi.</div></div>}
                  {end.warns.map((w, i) => <div key={i} className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-white/90"><b className="text-amber-300">⚠ {VIOL[w]?.title}</b><div className="text-xs text-white/60">{VIOL[w]?.rule}</div></div>)}
                </div>
              )}
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {onNext && <button onClick={onNext} className="btn-go">Keyingi missiya ▶</button>}
                <button onClick={restart} className="btn-ghost2">↻ Qayta</button>
                {lessonHref && <a href={lessonHref} className="btn-ghost2">Dars matni</a>}
              </div>
            </div>
          ) : (
            <div className="game-card max-w-xl border-red-500/50">
              <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-[.25em] text-red-400"><span className="inline-block h-2 w-2 animate-ping rounded-full bg-red-500" />Oqibat</div>
              <h2 className="mb-2 font-display text-3xl font-extrabold uppercase leading-tight text-white">{v.title}</h2>
              <p className="mb-3 text-white/85">{v.what}</p>
              {v.life && <p className="mb-3 rounded-xl bg-white/5 p-3 text-sm text-white/75">💡 {v.life}</p>}
              {end.unbelted && <p className="mb-3 rounded-xl bg-red-500/10 p-3 text-sm text-red-200">Siz xavfsizlik kamarini taqmagan edingiz. Toʻqnashuvda kamarsiz haydovchining oʻlim xavfi bir necha barobar ortadi (+ {fineLine("seatbelt")}).</p>}
              <div className="mb-3 rounded-xl border border-white/10 p-3 text-sm">
                <div className="text-white/60">Qoida:</div><div className="font-semibold text-white">{v.rule}</div>
                {v.fine && FINES[v.fine] && <div className="mt-2 text-white/90">Jazo: {FINES[v.fine].t} — <b className="text-red-300">{fineLine(v.fine)}</b>{FINES[v.fine].repeat && <div className="text-xs text-white/60">{FINES[v.fine].repeat}</div>}</div>}
                {v.extra && FINES[v.extra] && <div className="mt-1 text-white/90">+ {FINES[v.extra].t}: <b className="text-red-300">{fineLine(v.extra)}</b></div>}
                {v.extraText && <div className="mt-2 text-white/80">{v.extraText}</div>}
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={restart} className="btn-go">↻ {S ? "Shu belgidan davom etish" : "Qayta urinish"}</button>
                {lessonHref && <a href={lessonHref} className="btn-ghost2">Dars matnini oʻqish</a>}
                {onExit && <button onClick={onExit} className="btn-ghost2">{S ? "Safarlar" : "Missiyalar"}</button>}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const shuffle = (a) => { const r = a.map((x, i) => [x, Math.sin((i + 1) * 12.9 + x.length * 7.3) * 1e4 % 1, i]).sort((p, q) => p[1] - q[1]); return r.every((x, i) => x[2] === i) ? [...r.slice(1), r[0]] : r; };

/* Bosqichlarni toʻgʻri tartibda bosish */
function OrderTask({ steps, onDone }) {
  const mix = useMemo(() => shuffle(steps).map((x) => x[0]), [steps]);
  const [n, setN] = useState(0), [bad, setBad] = useState(null), [miss, setMiss] = useState(0);
  const press = (s) => {
    if (steps.indexOf(s) < n) return;
    if (steps[n] === s) { sfx.ui(); setBad(null); setN(n + 1); } else { setBad(s); setMiss(miss + 1); }
  };
  return (
    <div>
      <p className="mb-2 text-sm text-white/65">Bosqichlarni birinchisidan boshlab ketma-ket bosing.</p>
      <div className="grid gap-2">
        {mix.map((s) => { const i = steps.indexOf(s), done = i < n; return (
          <button key={s} disabled={done} onClick={() => press(s)} className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-white transition ${done ? "border-green-500/60 bg-green-500/15" : bad === s ? "border-red-500 bg-red-500/20" : "border-white/15 bg-white/5 hover:border-amber-400"}`}>
            <span className={`grid h-7 w-7 flex-none place-items-center rounded-full text-sm font-bold ${done ? "bg-green-500 text-black" : "bg-white/10 text-white/60"}`}>{done ? i + 1 : "?"}</span>{s}
          </button>); })}
      </div>
      <div className="mt-3 flex min-h-10 items-center justify-between gap-3 text-sm">
        <span className={bad ? "text-red-300" : "text-white/60"}>{n === steps.length ? "Tartib toʻgʻri ✓" : bad ? "Hali emas: undan oldin boshqa bosqich bor." : ""}{miss > 0 && ` Xato: ${miss}`}</span>
        {n === steps.length && <button className="btn-go" onClick={() => onDone(miss)}>Davom etish ▶</button>}
      </div>
    </div>
  );
}

/* Bir nechta toʻgʻri javobni belgilash */
function PickTask({ items, onDone }) {
  const list = useMemo(() => shuffle(items).map(([x]) => ({ ok: x[0] === "*", t: x.replace("*", "") })), [items]);
  const [on, setOn] = useState({}), [seen, setSeen] = useState(false);
  const miss = list.filter((x, i) => !!on[i] !== x.ok).length;
  return (
    <div>
      <p className="mb-2 text-sm text-white/65">Bir nechta javob toʻgʻri. Keraklilarini belgilang.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {list.map((x, i) => (
          <button key={x.t} disabled={seen} onClick={() => setOn({ ...on, [i]: !on[i] })} className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-left text-sm text-white transition ${seen ? (x.ok ? "border-green-500 bg-green-500/15" : on[i] ? "border-red-500 bg-red-500/20" : "border-white/10 bg-white/5") : on[i] ? "border-amber-400 bg-amber-400/15" : "border-white/15 bg-white/5 hover:border-white/40"}`}>
            <b className="w-4 flex-none">{seen ? (x.ok ? "✓" : on[i] ? "✗" : "") : on[i] ? "☑" : "☐"}</b>{x.t}
          </button>
        ))}
      </div>
      <div className="mt-3 flex min-h-10 items-center justify-between gap-3 text-sm text-white/70">
        <span>{seen && (miss ? `Xato: ${miss} ta. Yashil belgilar toʻgʻri javob.` : "Hammasi toʻgʻri ✓")}</span>
        {seen ? <button className="btn-go" onClick={() => onDone(miss)}>Yoʻlga chiqish ▶</button> : <button className="btn-go" disabled={!Object.values(on).some(Boolean)} onClick={() => { sfx.ui(); setSeen(true); }}>Tekshirish</button>}
      </div>
    </div>
  );
}

function CheckModal({ check, docs, onDone }) {
  const missing = [];
  const fines = [];
  const d = check.res.docs || { license: 1, techpass: 1, osago: 1, aptechka: 1 };
  if (!d.license || !d.techpass) { missing.push("Haydovchilik guvohnomasi yoki texpasport"); fines.push("docs"); }
  if (!d.osago) { missing.push("Sugʻurta polisi (OSAGO)"); }
  if (!check.res.belt) { missing.push("Xavfsizlik kamari taqilmagan"); fines.push("seatbelt"); }
  if (!d.aptechka) missing.push("Aptechka / oʻt oʻchirgich / avariya belgisi");
  const extra = Object.keys(d).filter(k => d[k] && ["passport", "diploma", "card", "warranty"].includes(k));
  return (
    <div className="absolute inset-0 grid place-items-center bg-black/55 p-3">
      <div className="game-card max-w-lg">
        <div className="mb-1 text-xs font-bold uppercase tracking-[.2em] text-sky-300">👮 YPX inspektori</div>
        <h3 className="mb-2 text-xl font-bold text-white">«Assalomu alaykum! Hujjatlaringizni koʻrsating.»</h3>
        {missing.length === 0 ? (
          <p className="mb-3 text-green-300">Barcha hujjatlar joyida, kamar taqilgan. Inspektor: «Rahmat, yoʻlingiz bexatar boʻlsin!»</p>
        ) : (
          <div className="mb-3 space-y-1">
            {missing.map((m, i) => <div key={i} className="rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-200">✖ {m}</div>)}
            <p className="pt-1 text-sm text-white/70">Har bir yetishmovchilik uchun bayonnoma rasmiylashtiriladi. Elektron hujjatlar (my.gov.uz, «YHXX» ilovasi) ham qabul qilinadi.</p>
          </div>
        )}
        {extra.length > 0 && <p className="mb-3 text-xs text-white/60">Pasport, diplom, bank kartasi kabi hujjatlar haydovchi uchun majburiy emas.</p>}
        <button className="btn-go" onClick={() => { const f = [...fines]; if (!d.osago) f.push("insurance"); if (!d.aptechka) f.push("kit"); onDone(f); }}>Davom etish</button>
      </div>
    </div>
  );
}

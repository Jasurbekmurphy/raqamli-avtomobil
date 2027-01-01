// Belgilar safari: haydash paytidagi tepa qator, kirish va yakun oynalari
import { useEffect, useState } from "react";
import { signURI, SIGNS } from "../avto/signs.js";
import { loadBank } from "../avto/store.js";
import { voice } from "./audio.js";

export const Belgi = ({ c, arg, className }) => <img src={signURI(c, arg)} alt="" className={className} draggable={false} />;
/* Safar paytida ekran tepasi: boʻlaklarga boʻlingan yoʻl, belgi, raqami va nomi */
export function SafarTop({ s, saf }) {
  const b = s.b[saf?.i ?? -1], [matn, setMatn] = useState(true);
  useEffect(() => { setMatn(true); const t = setTimeout(() => setMatn(false), 9500); return () => clearTimeout(t); }, [saf?.i]);
  return (
    <div className="saf-top">
      <div className="saf-bar">{s.b.map((x, i) => <i key={x.c} className={saf?.res[i] === 1 ? "ok" : saf?.res[i] === -1 ? "bad" : i === saf?.i ? "on" : ""} />)}</div>
      {b && <div className="saf-belgi" key={b.c}><Belgi c={b.c} arg={b.arg} /><div><b>{b.c}</b><h3>{nomi(b.c)}</h3></div></div>}
      {matn && <p className="saf-matn">{b ? b.v : s.kirish}</p>}
    </div>
  );
}
const nomi = c => SIGNS[c].n;

export function SafarBrief({ s, from, onGo, onExit }) {
  return (
    <div className="absolute inset-0 grid place-items-center overflow-auto bg-black/55 p-3"><div className="game-card max-w-xl">
      <h2 className="mb-2 font-display text-3xl font-extrabold uppercase leading-tight text-white">{s.t}</h2>
      <p className="mb-3 text-white/85">{from ? "Oxirgi belgidan davom etasiz." : "Har bir belgi yaqinlashganda qoidasi ovozda aytiladi. Telefon ovozini yoqib qoʻying."}</p>
      <div className="saf-row mb-4">{s.b.map(b => <Belgi key={b.c} c={b.c} arg={b.arg} />)}</div>
      <div className="flex flex-wrap gap-2"><button className="btn-go" onClick={() => onGo(false)}>▶ Oʻzim haydayman</button><button className="btn-ghost2" onClick={() => onGo(true)}>Avtopilotda tomosha</button>{onExit && <button className="btn-ghost2" onClick={onExit}>Orqaga</button>}</div>
    </div></div>
  );
}

/* Safar yakuni: belgilar natijasi va avtotest biletlaridan beshta savol */
export function SafarEnd({ s, end, saf, auto, onRestart, onNext, onExit }) {
  const [qs, setQs] = useState(null), [k, setK] = useState(-1), [ans, setAns] = useState([]);
  useEffect(() => { loadBank().then(b => setQs(s.quiz.map(id => b.q.find(q => q.id === id)).filter(Boolean))).catch(() => setQs([])); return () => voice.stop(); }, [s]);
  const q = qs?.[k], p = ans[k], ok = qs ? ans.filter((a, i) => a === qs[i]?.a).length : 0;
  return (
    <div className="absolute inset-0 grid place-items-center overflow-auto bg-black/60 p-3">
      {q ? (
        <div className="game-card max-w-2xl">
          <div className="saf-bar mb-3">{qs.map((x, i) => <i key={x.id} className={ans[i] == null ? (i === k ? "on" : "") : ans[i] === x.a ? "ok" : "bad"} />)}</div>
          {q.p && <img src={`${import.meta.env.BASE_URL}avto/img/${q.p}.webp`} alt="Savol rasmi" className="saf-rasm" />}
          <h3 className="mb-3 text-lg font-bold text-white">{q.q}</h3>
          <div className="grid gap-2">{q.o.map((o, i) => <button key={i} disabled={p != null} onClick={() => setAns(a => { const n = [...a]; n[k] = i; return n; })} className={`saf-opt ${p == null ? "" : i === q.a ? "ok" : i === p ? "bad" : "off"}`}>{o}</button>)}</div>
          {p != null && <><p className="mt-3 text-sm text-white/75">{q.e}</p><button className="btn-go mt-3" onClick={() => setK(k + 1)}>{k + 1 < qs.length ? "Keyingi savol ▶" : "Natija ▶"}</button></>}
        </div>
      ) : (
        <div className="game-card max-w-xl">
          <h2 className="mb-3 font-display text-3xl font-extrabold uppercase text-white">{k < 0 ? "Safar tugadi" : `Savollar: ${ok} / ${qs.length}`}</h2>
          <div className="mb-3 grid gap-1.5 sm:grid-cols-2">{s.b.map((b, i) => <div key={b.c} className={`saf-nat ${saf?.res[i] === -1 ? "bad" : ""}`}><Belgi c={b.c} arg={b.arg} /><span>{nomi(b.c)}</span></div>)}</div>
          <p className="mb-4 text-sm text-white/75">{auto ? "Siz avtopilotda tomosha qildingiz. Endi oʻzingiz haydab koʻring." : end.fines.length ? `Qoidabuzarliklar: ${end.fines.length} ta, ball ${end.score}.` : `Hech qanday qoida buzilmadi, ball ${end.score}.`}</p>
          <div className="flex flex-wrap gap-2">{k < 0 && qs?.length > 0 && <button className="btn-go" onClick={() => setK(0)}>Beshta savol ▶</button>}{onNext && <button className={k < 0 ? "btn-ghost2" : "btn-go"} onClick={onNext}>Keyingi safar</button>}<button className="btn-ghost2" onClick={onRestart}>Qayta haydash</button>{onExit && <button className="btn-ghost2" onClick={onExit}>Safarlar</button>}</div>
        </div>
      )}
    </div>
  );
}


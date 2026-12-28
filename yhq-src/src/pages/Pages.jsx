import { useEffect, useMemo, useState } from "react";
import { TOPICS, TAQVIM, READY, loadLesson, loadAllTests, YHQ_CHAPTERS, LEX_YHQ } from "../data/content.js";
import { LEVELS, levelById } from "../game/levels.js";
import GameView, { progress } from "../game/GameView.jsx";
import { FINES, BHM, BHM_DATE, som, DISCOUNT, POINTS } from "../data/fines.js";
import { signDataURL, SIGN_NAMES, SIGN_GROUP } from "../game/textures.js";

const BASE = import.meta.env.BASE_URL;

export function Page({ children, wide }) {
  return <main className={`mx-auto ${wide ? "max-w-7xl" : "max-w-5xl"} px-4 pb-20 pt-24`}>{children}</main>;
}
export function Title({ kicker, children, sub }) {
  return (
    <div className="mb-8">
      <span className="lane-stripe" />
      {kicker && <div className="mb-1 text-xs font-bold uppercase tracking-[.2em] text-acc">{kicker}</div>}
      <h1 className="text-4xl font-extrabold uppercase leading-tight sm:text-5xl">{children}</h1>
      {sub && <p className="mt-2 max-w-3xl text-fg2">{sub}</p>}
    </div>
  );
}
const Stars = ({ n = 0 }) => <span className="tracking-tight">{[1, 2, 3].map(i => <span key={i} className={i <= n ? "text-amber-400" : "text-fg3/30"}>★</span>)}</span>;
export const TurBadge = ({ tur }) => <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${tur === "Amaliy" ? "bg-green-500/15 text-green-500" : "bg-sky-500/15 text-sky-500"}`}>{tur}</span>;

/* ========== Mavzular ========== */
export function Lessons() {
  const pr = progress.get();
  return (
    <Page wide>
      <Title kicker="KM.17 · 24 mavzu" sub="Har bir mavzu: maʼruza matni, hayotiy vaziyatlar, nazorat testi va 3D missiya. Mavzular OʻMT (oʻqitish materiallari toʻplami) asosida.">Mavzular</Title>
      <div className="grid gap-3 md:grid-cols-2">
        {TOPICS.map(t => (
          <a key={t.n} href={`#/mavzu/${t.n}`} className="card group flex gap-4 p-4 transition hover:-translate-y-0.5">
            <div className="grid h-14 w-14 flex-none place-items-center rounded-2xl bg-soft2 font-display text-2xl font-extrabold text-acc">{t.n}</div>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-center gap-2"><TurBadge tur={t.tur} /><span className="text-xs text-fg3">2 soat</span><span className="ml-auto text-sm"><Stars n={pr[t.n]} /></span></div>
              <div className="font-bold leading-snug group-hover:text-acc">{t.t}</div>
              <div className="mt-1 text-xs text-fg3">🎮 {levelById(t.n)?.name}</div>
            </div>
          </a>
        ))}
      </div>
      <p className="mt-8 text-sm text-fg3">Taqvim-mavzu rejasida jami {TAQVIM.length} ta mavzu bor. Qolgan {TAQVIM.length - READY} tasi tayyorlanmoqda — <a className="text-acc underline" href="#/taqvim">taqvim rejani koʻring</a>.</p>
    </Page>
  );
}

export function md(s) {
  return s.split(/(\*\*[^*]+\*\*)/g).map((x, i) => x.startsWith("**") ? <strong key={i}>{x.slice(2, -2)}</strong> : x);
}

export function Block({ b }) {
  if (b.k === "p") return <p>{md(b.t)}</p>;
  if (b.k === "h3") return <h3>{b.t}</h3>;
  if (b.k === "ul") return <ul>{b.items.map((x, i) => <li key={i}>{md(x)}</li>)}</ul>;
  if (b.k === "ol") return <ol>{b.items.map((x, i) => <li key={i}>{md(x)}</li>)}</ol>;
  if (b.k === "img") return <img src={BASE + b.src} loading="lazy" alt="" />;
  if (b.k === "h4") return <h4 className="mt-5 font-bold text-acc">{b.t}</h4>;
  if (b.k === "note") return <div className="my-4 rounded-2xl border-l-4 border-amber-400 bg-amber-400/10 p-4">{md(b.t)}</div>;
  if (b.k === "fig") return b.src ? <figure className="my-6"><img src={BASE + (b.src.includes("/") ? b.src : "rtr/fig/" + b.src)} loading="lazy" alt={b.cap} className="mx-auto max-h-[460px] rounded-2xl bg-white/95 p-2" /><figcaption className="mt-2 text-center text-sm text-fg3">{b.cap}</figcaption></figure> : null;
  if (b.k === "table") return <div className="table-wrap"><table><tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{md(c)}</td>)}</tr>)}</tbody></table></div>;
  return null;
}

export function Lesson({ n, tab }) {
  const [L, setL] = useState(null);
  useEffect(() => { setL(null); loadLesson(n).then(setL); }, [n]);
  const t = TOPICS.find(x => x.n === n);
  const lv = levelById(n);
  if (!t) return <Page><Title>Mavzu topilmadi</Title></Page>;
  const tabs = [["maruza", "📖 Maʼruza"], ["missiya", "🎮 3D missiya"], ["test", "✅ Test"]];
  return (
    <Page wide={tab === "missiya"}>
      <div className="mb-3 flex items-center gap-2 text-sm text-fg3"><a href="#/mavzular" className="hover:text-acc">Mavzular</a> / {n}-mavzu</div>
      <div className="mb-2 flex items-center gap-2"><TurBadge tur={t.tur} /><span className="text-sm text-fg3">2 akademik soat · KM.17</span></div>
      <h1 className="mb-5 text-3xl font-extrabold uppercase leading-tight sm:text-4xl">{n}. {t.t}</h1>
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {tabs.map(([k, v]) => <a key={k} href={`#/mavzu/${n}/${k}`} className={`tab ${tab === k ? "on" : ""}`}>{v}</a>)}
        <div className="ml-auto flex gap-2">
          {n > 1 && <a className="tab" href={`#/mavzu/${n - 1}/${tab}`}>←</a>}
          {n < READY && <a className="tab" href={`#/mavzu/${n + 1}/${tab}`}>→</a>}
        </div>
      </div>
      {tab === "missiya" && lv && <GameView key={n} level={lv} lessonHref={`#/mavzu/${n}/maruza`} onNext={n < LEVELS.length ? () => { location.hash = `#/mavzu/${n + 1}/missiya`; } : null} />}
      {tab === "test" && (L ? <Quiz key={n} qs={L.tests} title={`${n}-mavzu nazorat testi`} /> : <Loading />)}
      {tab === "maruza" && (L ? (
        <div className="grid gap-8 lg:grid-cols-[1fr_260px]">
          <article className="prose-uz card p-5 sm:p-8">
            {L.sections.map((s, i) => <section key={i}><h2>{s.h}</h2>{s.blocks.map((b, j) => <Block key={j} b={b} />)}</section>)}
          </article>
          <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
            <a href={`#/mavzu/${n}/missiya`} className="card block p-4 transition hover:-translate-y-0.5">
              <div className="text-xs font-bold uppercase tracking-widest text-acc">3D missiya</div>
              <div className="font-bold">{lv?.name}</div>
              <p className="mt-1 text-sm text-fg3">{lv?.brief}</p>
              <span className="btn-main mt-3 !px-4 !py-2 text-sm">▶ Oʻynash</span>
            </a>
            {L.tests.length > 0 && <a href={`#/mavzu/${n}/test`} className="card block p-4"><div className="font-bold">✅ Nazorat testi</div><div className="text-sm text-fg3">{L.tests.length} savol</div></a>}
            <div className="card p-4 text-sm"><div className="mb-1 font-bold">Boʻlimlar</div>{L.sections.map((s, i) => <div key={i} className="truncate text-fg3">• {s.h}</div>)}</div>
          </aside>
        </div>
      ) : <Loading />)}
    </Page>
  );
}
export const Loading = () => <div className="card p-10 text-center text-fg3">Yuklanmoqda…</div>;

/* ========== Test ========== */
export function Quiz({ qs, title, exam }) {
  const [ans, setAns] = useState({});
  const [done, setDone] = useState(false);
  const valid = qs.filter(q => q.a != null);
  const right = valid.filter((q, i) => ans[i] === q.a).length;
  if (!valid.length) return <div className="card p-6 text-fg2">Bu amaliy mashgʻulotda test oʻrniga vaziyatli topshiriqlar berilgan. <b>3D missiya</b> boʻlimida ularni bajaring.</div>;
  return (
    <div className="space-y-3">
      {title && <h2 className="text-2xl font-extrabold uppercase">{title}</h2>}
      {valid.map((q, i) => (
        <div key={i} className="card p-4">
          <div className="mb-2 font-bold">{i + 1}. {q.q}</div>
          <div className="grid gap-1.5">
            {q.o.map((o, j) => {
              const picked = ans[i] === j;
              const show = done || (!exam && ans[i] != null);
              const cls = show ? (j === q.a ? "border-green-500 bg-green-500/10" : picked ? "border-red-500 bg-red-500/10" : "border-line") : picked ? "border-acc bg-soft2" : "border-line hover:border-acc";
              return <button key={j} disabled={show && !exam} onClick={() => !done && setAns(a => ({ ...a, [i]: j }))} className={`rounded-xl border px-3 py-2 text-left transition ${cls}`}><b className="mr-2 text-acc">{"ABCD"[j]})</b>{o}</button>;
            })}
          </div>
        </div>
      ))}
      <div className="card sticky bottom-3 flex flex-wrap items-center gap-3 p-4">
        <div className="font-bold">Javob berildi: {Object.keys(ans).length} / {valid.length}</div>
        {(done || !exam) && <div className="text-fg2">Toʻgʻri: <b className="text-green-500">{right}</b></div>}
        <div className="ml-auto flex gap-2">
          {exam && !done && <button className="btn-main" onClick={() => setDone(true)}>Yakunlash</button>}
          <button className="btn-ghost" onClick={() => { setAns({}); setDone(false); }}>↻ Qayta</button>
        </div>
      </div>
    </div>
  );
}

export function Avtotest() {
  const [bank, setBank] = useState(null);
  const [run, setRun] = useState(0);
  const [mode, setMode] = useState(null);
  const [t0, setT0] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [ans, setAns] = useState({});
  const [done, setDone] = useState(false);
  useEffect(() => { loadAllTests().then(setBank); }, []);
  const qs = useMemo(() => {
    if (!bank || !mode) return [];
    const a = [...bank].sort(() => Math.random() - 0.5);
    return mode === "exam" ? a.slice(0, 20) : a;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bank, run, mode]);
  useEffect(() => { if (mode !== "exam" || done) return; const i = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(i); }, [mode, done]);
  const left = Math.max(0, 25 * 60 - Math.floor((now - t0) / 1000));
  const wrong = qs.filter((q, i) => ans[i] != null && ans[i] !== q.a).length;
  useEffect(() => { if (mode === "exam" && !done && (left === 0 || wrong > 2 || (qs.length && Object.keys(ans).length === qs.length))) setDone(true); }, [left, wrong, ans, qs.length, mode, done]);
  const start = m => { setMode(m); setRun(r => r + 1); setAns({}); setDone(false); setT0(Date.now()); setNow(Date.now()); };

  if (!bank) return <Page><Title kicker="Avtotest">Avtotest</Title><Loading /></Page>;
  if (!mode) return (
    <Page>
      <Title kicker={`${bank.length} ta savol · 24 mavzu`} sub="Savollar 24 ta mavzuning nazorat testlaridan olingan. Imtihon rejimi: 20 ta tasodifiy savol, 25 daqiqa, 2 tadan ortiq xato — imtihondan oʻtmadingiz.">Avtotest</Title>
      <div className="grid gap-4 md:grid-cols-2">
        <button onClick={() => start("exam")} className="card p-6 text-left transition hover:-translate-y-0.5"><div className="text-3xl">⏱</div><div className="mt-2 text-xl font-bold">Imtihon rejimi</div><div className="text-sm text-fg3">20 savol · 25 daqiqa · 2 ta xatogacha</div></button>
        <button onClick={() => start("train")} className="card p-6 text-left transition hover:-translate-y-0.5"><div className="text-3xl">📚</div><div className="mt-2 text-xl font-bold">Mashq rejimi</div><div className="text-sm text-fg3">Barcha {bank.length} savol, javob darhol koʻrsatiladi</div></button>
      </div>
    </Page>
  );
  if (mode === "train") return <Page><Title kicker="Mashq rejimi">Avtotest</Title><button className="btn-ghost mb-4" onClick={() => setMode(null)}>← Rejim tanlash</button><Quiz key={run} qs={qs} /></Page>;
  const passed = done && wrong <= 2 && Object.keys(ans).length === qs.length;
  return (
    <Page>
      <div className="sticky top-16 z-20 mb-4 flex items-center gap-3 rounded-2xl border border-line bg-bg/90 p-3 backdrop-blur">
        <div className="font-display text-2xl font-extrabold">⏱ {String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}</div>
        <div className="text-sm">Javob: <b>{Object.keys(ans).length}/20</b></div>
        <div className="text-sm">Xato: <b className={wrong > 2 ? "text-red-500" : ""}>{wrong}</b> / 2</div>
        <button className="btn-ghost ml-auto !py-1.5" onClick={() => setMode(null)}>Chiqish</button>
      </div>
      {done && <div className={`card mb-4 p-5 ${passed ? "border-green-500" : "border-red-500"}`}><div className="text-2xl font-extrabold">{passed ? "✅ Imtihondan oʻtdingiz!" : "❌ Imtihondan oʻtmadingiz"}</div><div className="text-fg2">Toʻgʻri javoblar: {qs.filter((q, i) => ans[i] === q.a).length} / 20. Xatolar: {wrong}.</div><button className="btn-main mt-3" onClick={() => start("exam")}>Yangi bilet</button></div>}
      <div className="space-y-3">
        {qs.map((q, i) => (
          <div key={i} className="card p-4">
            <div className="mb-2 font-bold"><span className="mr-2 text-fg3">{i + 1}.</span>{q.q} <span className="text-xs font-normal text-fg3">({q.n}-mavzu)</span></div>
            <div className="grid gap-1.5">{q.o.map((o, j) => {
              const has = ans[i] != null; const cls = has ? (j === q.a ? "border-green-500 bg-green-500/10" : ans[i] === j ? "border-red-500 bg-red-500/10" : "border-line opacity-70") : "border-line hover:border-acc";
              return <button key={j} disabled={has || done} onClick={() => setAns(a => ({ ...a, [i]: j }))} className={`rounded-xl border px-3 py-2 text-left ${cls}`}><b className="mr-2 text-acc">{"ABCD"[j]})</b>{o}</button>;
            })}</div>
          </div>
        ))}
      </div>
    </Page>
  );
}

/* ========== Missiyalar ========== */
export function Missions() {
  const pr = progress.get();
  const total = Object.values(pr).reduce((a, b) => a + b, 0);
  return (
    <Page wide>
      <Title kicker={`Yulduzlar: ${total} / ${LEVELS.length * 3}`} sub="Har bir missiya bitta mavzuga mos. Xato qilsangiz — oqibatini 3D da koʻrasiz va qaysi qoida buzilganini, qancha jarima ekanini bilib olasiz. Kompyuterda klaviatura, telefonda ekran tugmalari bilan boshqariladi.">3D missiyalar</Title>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {LEVELS.map(l => (
          <a key={l.id} href={`#/missiya/${l.id}`} className="card group overflow-hidden transition hover:-translate-y-0.5">
            <div className="hazard h-1.5 opacity-80" />
            <div className="p-4">
              <div className="mb-1 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-acc"><span>{l.id}-missiya</span><Stars n={pr[l.id]} /></div>
              <div className="text-lg font-bold leading-tight group-hover:text-acc">{l.name}</div>
              <div className="mt-1 text-xs text-fg3">{l.tag}</div>
              <p className="mt-2 line-clamp-2 text-sm text-fg2">{l.brief}</p>
            </div>
          </a>
        ))}
      </div>
    </Page>
  );
}

export function MissionPage({ id }) {
  const lv = levelById(id);
  if (!lv) return <Page><Title>Missiya topilmadi</Title></Page>;
  return (
    <Page wide>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-fg3"><a href="#/missiyalar" className="hover:text-acc">Missiyalar</a> / {id}-missiya · <a href={`#/mavzu/${id}/maruza`} className="text-acc">{lv.tag}</a></div>
      <GameView key={id} level={lv} onExit={() => { location.hash = "#/missiyalar"; }} lessonHref={`#/mavzu/${id}/maruza`} onNext={id < LEVELS.length ? () => { location.hash = `#/missiya/${id + 1}`; } : null} />
      <div className="mt-4 grid gap-3 text-sm text-fg2 md:grid-cols-3">
        <div className="card p-4"><b>Klaviatura:</b> ↑/W — gaz, ↓/S/Probel — tormoz, ←/→ — qator oʻzgartirish, Q/E — burilish chirogʻi, B — kamar, C — kamera.</div>
        <div className="card p-4"><b>Telefon:</b> pastdagi «Gaz» va «Tormoz» pedallarini bosib turing, ◀ ▶ bilan qator oʻzgartiring.</div>
        <div className="card p-4"><b>Maslahat:</b> qator oʻzgartirishdan oldin burilish chirogʻini yoqing — aks holda ball kamayadi.</div>
      </div>
    </Page>
  );
}

/* ========== Qoidalar va belgilar ========== */
const SIGN_LIST = [["stop"], ["yield"], ["main"], ["children"], ["pedestrians"], ["slippery"], ["railBarrier"], ["railNoBarrier"], ["roadworks"], ["crossbuck"], ["noEntry"], ["noOvertake"], ["noOvertakeEnd"], ["speed", { n: 40 }], ["speedEnd", { n: 40 }], ["noStopping"], ["noParking"], ["straight"], ["crosswalk"], ["oneWay"], ["busLane"], ["residential"], ["camera"], ["fuel"], ["service"]];
const GROUPS = ["Ogohlantiruvchi", "Imtiyoz", "Taqiqlovchi", "Buyuruvchi", "Axborot-koʻrsatkich", "Servis"];

export function Rules() {
  const [g, setG] = useState("Barchasi");
  return (
    <Page wide>
      <Title kicker="VM 2022-yil 12-apreldagi 172-son qarori" sub="Yoʻl harakati qoidalari 29 bob va ilovalardan iborat: yoʻl belgilari, yoʻl chiziqlari, transportdan foydalanish taqiqlanadigan holatlar. Toʻliq rasmiy matn — lex.uz.">Yoʻl harakati qoidalari</Title>
      <h2 className="mb-3 text-2xl font-extrabold uppercase">Yoʻl belgilari</h2>
      <div className="mb-4 flex flex-wrap gap-2">{["Barchasi", ...GROUPS].map(x => <button key={x} onClick={() => setG(x)} className={`tab ${g === x ? "on" : ""}`}>{x}</button>)}</div>
      <div className="mb-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {SIGN_LIST.filter(([s]) => g === "Barchasi" || SIGN_GROUP[s] === g).map(([s, o]) => (
          <div key={s} className="card flex flex-col items-center p-4 text-center">
            <img src={signDataURL(s, o || {})} className="mb-2 h-20 w-20" alt={SIGN_NAMES[s]} />
            <div className="text-sm font-bold leading-tight">{SIGN_NAMES[s]}</div>
            <div className="mt-1 text-xs text-acc">{SIGN_GROUP[s]}</div>
          </div>
        ))}
      </div>
      <h2 className="mb-3 text-2xl font-extrabold uppercase">YHQ boblari</h2>
      <div className="grid gap-2 md:grid-cols-2">
        {YHQ_CHAPTERS.map(([t, d], i) => (
          <a key={i} href={LEX_YHQ} target="_blank" rel="noreferrer" className="card flex gap-3 p-4 transition hover:-translate-y-0.5">
            <div className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-soft2 font-display text-lg font-extrabold text-acc">{i + 1}</div>
            <div><div className="font-bold">{t}</div><div className="text-sm text-fg3">{d}</div></div>
          </a>
        ))}
      </div>
      <a href={LEX_YHQ} target="_blank" rel="noreferrer" className="btn-main mt-6">Rasmiy matnni lex.uz da ochish ↗</a>
    </Page>
  );
}

/* ========== Jarimalar ========== */
export function Fines() {
  const [sel, setSel] = useState({});
  const [days, setDays] = useState(10);
  const keys = Object.keys(FINES);
  const sum = keys.reduce((a, k) => a + (sel[k] ? FINES[k].bhm * BHM : 0), 0);
  const drunk = !!sel.drunk;
  const disc = days <= 15 ? 0.5 : days <= 30 ? 0.3 : 0;
  const pay = keys.reduce((a, k) => a + (sel[k] ? FINES[k].bhm * BHM * (k === "drunk" ? 1 : 1 - disc) : 0), 0);
  const cats = [...new Set(keys.map(k => FINES[k].cat))];
  return (
    <Page wide>
      <Title kicker={`${BHM_DATE} · 1 BHM = ${som(BHM)}`} sub="Maʼmuriy javobgarlik toʻgʻrisidagi kodeksning yoʻl harakati boʻlimi asosida. Miqdorlar bazaviy hisoblash miqdori (BHM) ga bogʻlangan.">Jarimalar 2026</Title>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {cats.map(c => (
            <div key={c}>
              <h2 className="mb-2 text-xl font-extrabold uppercase">{c}</h2>
              <div className="card divide-y divide-[var(--line)] overflow-hidden">
                {keys.filter(k => FINES[k].cat === c).map(k => { const f = FINES[k]; return (
                  <label key={k} className={`flex cursor-pointer items-start gap-3 p-3 transition ${sel[k] ? "bg-amber-400/10" : "hover:bg-soft"}`}>
                    <input type="checkbox" className="mt-1 h-4 w-4 accent-amber-500" checked={!!sel[k]} onChange={e => setSel(s => ({ ...s, [k]: e.target.checked }))} />
                    <div className="flex-1">
                      <div className="font-semibold">{f.t}</div>
                      {(f.repeat || f.note) && <div className="text-xs text-fg3">{f.repeat || f.note}</div>}
                    </div>
                    <div className="text-right"><div className="font-display text-lg font-extrabold text-acc">{f.upto ? "≤ " : ""}{f.bhm} BHM</div><div className="text-xs text-fg3">{som(f.bhm * BHM)}</div></div>
                  </label>); })}
              </div>
            </div>
          ))}
        </div>
        <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
          <div className="card p-5">
            <div className="text-xs font-bold uppercase tracking-widest text-acc">Kalkulyator</div>
            <div className="mt-1 font-display text-4xl font-extrabold">{som(sum)}</div>
            <div className="mt-3 text-sm">Necha kunda toʻlaysiz? <b>{days}</b> kun</div>
            <input type="range" min="1" max="60" value={days} onChange={e => setDays(+e.target.value)} className="w-full accent-amber-500" />
            <div className="mt-2 rounded-xl bg-soft2 p-3 text-sm">Toʻlanadigan summa: <b className="text-lg">{som(pay)}</b>{disc > 0 && <div className="text-xs text-green-500">{disc * 100}% chegirma{drunk ? " (mast holda boshqarishga chegirma yoʻq)" : ""}</div>}</div>
            <button className="btn-ghost mt-3 w-full justify-center" onClick={() => setSel({})}>Tozalash</button>
          </div>
          <div className="card p-4 text-sm text-fg2"><b className="text-fg">Chegirmalar.</b> {DISCOUNT}</div>
          <div className="card p-4 text-sm text-fg2"><b className="text-fg">Jarima ballari.</b> {POINTS}</div>
          <div className="card p-4 text-xs text-fg3">Manbalar: uz.kursiv.media (2026-06-25), osonprava.uz «Jarimalar jadvali 2026». Rasmiy matn va oʻzgarishlar: <a className="text-acc underline" href="https://lex.uz" target="_blank" rel="noreferrer">lex.uz</a>.</div>
        </aside>
      </div>
    </Page>
  );
}

/* ========== Taqvim ========== */
export function Taqvim() {
  const nz = TAQVIM.filter(t => t.tur === "Nazariy").length;
  return (
    <Page wide>
      <Title kicker="2026–2027 oʻquv yili · TD 30711605 Avtomobillar servisi" sub={`Jami 284 soat: auditoriyada 210 soat (nazariy 156, amaliy 54), mustaqil taʼlim 74 soat. ${TAQVIM.length} ta mavzu: ${nz} nazariy, ${TAQVIM.length - nz} amaliy.`}>Taqvim-mavzu reja</Title>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-line text-left text-fg3"><th className="p-3">№</th><th className="p-3">Mavzu</th><th className="p-3">Shakli</th><th className="p-3">Soat</th><th className="p-3">MT</th><th className="p-3">Resurs</th></tr></thead>
          <tbody>
            {TAQVIM.map(t => (
              <tr key={t.n} className="border-b border-line last:border-0 hover:bg-soft">
                <td className="p-3 font-bold text-fg3">{t.n}</td>
                <td className="p-3 font-semibold">{t.n <= READY ? <a className="hover:text-acc" href={`#/mavzu/${t.n}`}>{t.t}</a> : t.t}</td>
                <td className="p-3"><TurBadge tur={t.tur} /></td>
                <td className="p-3">2</td>
                <td className="p-3">{t.mt ? 2 : ""}</td>
                <td className="p-3">{t.n <= READY ? <a href={`#/mavzu/${t.n}`} className="font-bold text-green-500">Tayyor ✓</a> : <span className="text-fg3">Tayyorlanmoqda</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Page>
  );
}

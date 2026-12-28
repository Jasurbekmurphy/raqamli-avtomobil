import { useEffect, useMemo, useRef, useState } from "react";
import { Page, Title, TurBadge, Block, Quiz, Loading, md } from "./Pages.jsx";
import { levelById } from "../game/levels.js";
import GameView from "../game/GameView.jsx";

const BASE = import.meta.env.BASE_URL;
const pad = (n) => String(n).padStart(3, "0");

export const RESOURCE = {
  org: ["OʻZBEKISTON RESPUBLIKASI OLIY TAʼLIM, FAN VA INNOVATSIYALAR VAZIRLIGI HUZURIDAGI KASBIY TAʼLIM AGENTLIGI"],
  author: "Maxsus fan oʻqituvchisi Anvardinov Jasurbek",
  profession: "30711605 – Avtomobillar servisi",
  module: "KM.17 Yoʻl harakati qoidalari va harakat xavfsizligi",
  year: "2026"
};

export const SECTIONS = [
  { id: "maruza", k: 1, title: "Maʼruza", file: "maruza", icon: "📖", tone: "from-sky-500 to-blue-600", desc: "Toʻliq maʼruza matni, vaziyatlar va savollar" },
  { id: "texnologiya", k: 2, title: "Taʼlim texnologiyasi", file: "talim_texnologiyasi", icon: "🧭", tone: "from-violet-500 to-purple-600", desc: "Mashgʻulot pasporti, 80 daqiqalik reja, metodlar" },
  { id: "taqdimot", k: 3, title: "Taqdimot", file: "taqdimot", icon: "🖥️", tone: "from-amber-400 to-orange-500", desc: "Interaktiv slaydlar (PowerPoint ham bor)" },
  { id: "vizual", k: 4, title: "Vizual-didaktik", file: "vizual_didaktik", icon: "🖼️", tone: "from-pink-500 to-rose-600", desc: "Sxemalar, belgilar va 3D sahnalar" },
  { id: "video", k: 5, title: "Video materiallar", file: "video", icon: "🎬", tone: "from-red-500 to-red-700", desc: "Videodars va savollar" },
  { id: "xarita", k: 6, title: "Yoʻriqli texnologik xarita", file: "yoriqli_texnologik_xarita", icon: "🛠️", tone: "from-emerald-500 to-green-600", desc: "Bosqichma-bosqich amaliy ish va oʻz-oʻzini nazorat" },
  { id: "baholash", k: 7, title: "Baholash vositalari", file: "baholash_vositalari", icon: "✅", tone: "from-teal-400 to-cyan-600", desc: "Mezonlar va nazorat testi" },
  { id: "glossariy", k: 8, title: "Glossariy", file: "glossariy", icon: "🔤", tone: "from-slate-400 to-slate-600", desc: "Atamalar, inglizcha muqobili va izohi" }
];
export const docHref = (n, s) => `${BASE}rtr/docx/${pad(n)}/KM17_${pad(n)}_${s.k}_${s.file}.docx`;
export const pptHref = (n) => `${BASE}rtr/docx/${pad(n)}/KM17_${pad(n)}_3_taqdimot.pptx`;
const figSrc = (s) => BASE + (s.includes("/") ? s : "rtr/fig/" + s);

let IDX = null;
export function useIndex() {
  const [d, setD] = useState(IDX);
  useEffect(() => { if (!IDX) fetch(`${BASE}rtr/index.json`).then((r) => r.json()).then((x) => { IDX = x; setD(x); }); }, []);
  return d;
}
const cache = {};
export const loadTopic = (n) => (cache[n] ||= fetch(`${BASE}rtr/t${pad(n)}.json`).then((r) => r.json()));
function useTopic(n) {
  const [t, setT] = useState(null);
  useEffect(() => { setT(null); loadTopic(n).then(setT); }, [n]);
  return t;
}
const done = (n) => { try { return JSON.parse(localStorage.getItem("yhq_rtr") || "{}")[n] || {}; } catch { return {}; } };
const mark = (n, k, v = 1) => { const all = JSON.parse(localStorage.getItem("yhq_rtr") || "{}"); all[n] = { ...(all[n] || {}), [k]: v }; localStorage.setItem("yhq_rtr", JSON.stringify(all)); };

/* ========== Mundarija ========== */
export function Contents() {
  const idx = useIndex();
  const [q, setQ] = useState("");
  if (!idx) return <Page><Loading /></Page>;
  const f = q.trim().toLowerCase();
  return (
    <Page wide>
      <Title kicker={`KM.17 · ${idx.topics.length} mavzu · har birida 8 boʻlim`} sub="Har bir mavzu boʻyicha: maʼruza, taʼlim texnologiyasi, taqdimot, vizual-didaktik materiallar, video, yoʻriqli texnologik xarita, baholash vositalari va glossariy. Barcha hujjatlar Word va PowerPoint formatida yuklab olinadi.">Mundarija</Title>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mavzu qidirish…" className="mb-6 w-full rounded-2xl border border-line bg-soft px-4 py-3 outline-none focus:border-acc" />
      <div className="space-y-6">
        {idx.blocks.map((b, bi) => {
          const list = idx.topics.filter((t) => t.block === bi && (!f || t.t.toLowerCase().includes(f) || String(t.n) === f));
          if (!list.length) return null;
          return (
            <section key={bi} className="card overflow-hidden !p-0">
              <div className="border-b border-line bg-soft px-5 py-4 font-bold"><span className="mr-2 font-display text-acc">{bi + 1}-boʻlim.</span>{b}</div>
              {list.map((t) => {
                const d = done(t.n);
                return (
                  <a key={t.n} href={`#/mavzu/${t.n}`} className="flex items-center gap-4 border-t border-line px-5 py-3.5 first:border-t-0 hover:bg-soft">
                    <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-soft2 font-display text-lg font-extrabold text-acc">{t.n}</span>
                    <span className="min-w-0 flex-1"><span className="block leading-snug">{t.t}</span><span className="mt-0.5 flex items-center gap-2 text-xs text-fg3"><TurBadge tur={t.tur} />2 soat{levelById(t.n) && <span>· 🎮 3D missiya</span>}{!t.ready && <span>· tayyorlanmoqda</span>}</span></span>
                    {d.test != null ? <span className="flex-none rounded-full border border-green-500/50 px-2.5 py-0.5 text-xs font-semibold text-green-500">{d.test}%</span> : d.read ? <span className="flex-none rounded-full border border-line px-2.5 py-0.5 text-xs text-fg2">oʻqildi ✓</span> : null}
                  </a>
                );
              })}
            </section>
          );
        })}
      </div>
    </Page>
  );
}

/* ========== Mavzu menyusi ========== */
export function TopicMenu({ n }) {
  const idx = useIndex();
  const t = idx?.topics.find((x) => x.n === n);
  const lv = levelById(n);
  if (!idx) return <Page><Loading /></Page>;
  if (!t) return <Page><Title>Mavzu topilmadi</Title></Page>;
  return (
    <Page wide>
      <Crumbs n={n} />
      <div className="mb-2 flex items-center gap-2"><TurBadge tur={t.tur} /><span className="text-sm text-fg3">2 akademik soat · {idx.blocks[t.block]}</span></div>
      <h1 className="mb-8 text-3xl font-extrabold uppercase leading-tight sm:text-4xl">{n}-mavzu. {t.t}</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SECTIONS.map((s) => (
          <a key={s.id} href={`#/mavzu/${n}/${s.id}`} className="card group relative overflow-hidden p-5 transition hover:-translate-y-1">
            <div className={`mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br ${s.tone} text-2xl shadow-lg`}>{s.icon}</div>
            <div className="text-xs font-bold uppercase tracking-widest text-fg3">{s.k}-boʻlim</div>
            <div className="text-lg font-bold group-hover:text-acc">{s.title}</div>
            <p className="mt-1 text-sm text-fg3">{s.desc}</p>
          </a>
        ))}
      </div>
      {lv && (
        <a href={`#/mavzu/${n}/missiya`} className="card mt-6 flex flex-wrap items-center gap-4 p-5 transition hover:-translate-y-0.5">
          <span className="text-4xl">🎮</span>
          <span className="min-w-0 flex-1"><span className="block text-xs font-bold uppercase tracking-widest text-acc">Amaliy topshiriq · 3D missiya</span><span className="block font-bold">{lv.name}</span><span className="block text-sm text-fg3">{lv.brief}</span></span>
          <span className="btn-main">▶ Oʻynash</span>
        </a>
      )}
      <Pager n={n} total={idx.topics.length} sid="" />
    </Page>
  );
}

function Crumbs({ n, s }) {
  return <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-fg3"><a href="#/mavzular" className="hover:text-acc">Mundarija</a> / <a href={`#/mavzu/${n}`} className="hover:text-acc">{n}-mavzu</a>{s && <> / <span>{s.title}</span></>}</div>;
}
function Pager({ n, total, sid }) {
  return (
    <div className="mt-8 flex justify-between gap-3">
      {n > 1 ? <a className="btn-ghost" href={`#/mavzu/${n - 1}${sid ? "/" + sid : ""}`}>‹ {n - 1}-mavzu</a> : <span />}
      {n < total ? <a className="btn-ghost" href={`#/mavzu/${n + 1}${sid ? "/" + sid : ""}`}>{n + 1}-mavzu ›</a> : <span />}
    </div>
  );
}
function DocBtn({ n, s }) {
  return (
    <div className="mb-5 flex flex-wrap gap-2">
      <a href={docHref(n, s)} download className="btn-main !px-5 !py-2.5 text-sm">⬇ Word'da yuklab olish (.docx)</a>
      {s.id === "taqdimot" && <a href={pptHref(n)} download className="btn-ghost !py-2.5 text-sm">⬇ PowerPoint (.pptx)</a>}
    </div>
  );
}

/* ========== Boʻlim sahifasi ========== */
export function SectionPage({ n, sid }) {
  const T = useTopic(n);
  const idx = useIndex();
  const s = SECTIONS.find((x) => x.id === sid);
  const i = SECTIONS.indexOf(s);
  useEffect(() => { if (sid === "maruza") mark(n, "read"); }, [n, sid]);
  if (sid === "missiya") {
    const lv = levelById(n);
    return <Page wide><Crumbs n={n} /><h1 className="mb-5 text-3xl font-extrabold uppercase">{n}-mavzu · 3D missiya</h1>{lv ? <GameView key={n} level={lv} lessonHref={`#/mavzu/${n}/maruza`} onNext={levelById(n + 1) ? () => { location.hash = `#/mavzu/${n + 1}/missiya`; } : null} /> : <div className="card p-6">Bu mavzu uchun 3D missiya yoʻq.</div>}</Page>;
  }
  if (!s) return <TopicMenu n={n} />;
  if (idx && !idx.topics[n - 1]?.ready) return <Page><Crumbs n={n} s={s} /><Title sub="Bu mavzu materiallari tez orada qoʻshiladi.">{idx.topics[n - 1]?.t || "Mavzu topilmadi"}</Title><a className="btn-ghost" href="#/mavzular">‹ Mundarija</a></Page>;
  let body = <Loading />;
  if (T) {
    if (sid === "maruza") body = <Maruza T={T} />;
    else if (sid === "texnologiya") body = <Tex T={T} />;
    else if (sid === "taqdimot") body = <Deck T={T} />;
    else if (sid === "vizual") body = <Figures T={T} />;
    else if (sid === "video") body = <Video T={T} />;
    else if (sid === "xarita") body = <Xarita T={T} />;
    else if (sid === "baholash") body = <Baholash T={T} />;
    else body = <Gloss list={T.gloss} />;
  }
  const prev = SECTIONS[i - 1], next = SECTIONS[i + 1];
  return (
    <Page wide={sid === "taqdimot" || sid === "vizual"}>
      <Crumbs n={n} s={s} />
      <div className="mb-1 text-xs font-bold uppercase tracking-[.2em] text-acc">{s.k}-boʻlim · {s.title}</div>
      <h1 className="mb-5 text-2xl font-extrabold uppercase leading-tight sm:text-3xl">{n}-mavzu. {T?.title || idx?.topics[n - 1]?.t}</h1>
      <DocBtn n={n} s={s} />
      {body}
      <div className="mt-8 flex flex-wrap justify-between gap-3">
        {prev ? <a className="btn-ghost" href={`#/mavzu/${n}/${prev.id}`}>‹ {prev.title}</a> : <span />}
        <a className="btn-ghost" href={`#/mavzu/${n}`}>Mavzu menyusi</a>
        {next ? <a className="btn-ghost" href={`#/mavzu/${n}/${next.id}`}>{next.title} ›</a> : <span />}
      </div>
    </Page>
  );
}

function Maruza({ T }) {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_250px]">
      <article className="prose-uz card p-5 sm:p-8">
        {T.maruza.map((s, i) => <section key={i} id={`s${i}`}><h2>{s.h}</h2>{s.blocks.map((b, j) => <Block key={j} b={b} />)}</section>)}
      </article>
      <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
        <div className="card p-4 text-sm"><div className="mb-2 font-bold">Mundarija</div>{T.maruza.map((s, i) => <a key={i} href={`#/mavzu/${T.n}/maruza`} onClick={(e) => { e.preventDefault(); document.getElementById(`s${i}`)?.scrollIntoView({ behavior: "smooth" }); }} className="block truncate py-0.5 text-fg3 hover:text-acc">• {s.h}</a>)}</div>
        <a href={`#/mavzu/${T.n}/baholash`} className="card block p-4"><div className="font-bold">✅ Nazorat testi</div><div className="text-sm text-fg3">{T.quiz.length} savol</div></a>
      </aside>
    </div>
  );
}

const Box = ({ k, v }) => v ? <div className="rounded-2xl border border-line bg-soft p-4"><div className="text-xs font-bold uppercase tracking-wider text-fg3">{k}</div><div className="mt-1">{md(v)}</div></div> : null;

function Tex({ T }) {
  const x = T.tex;
  return (
    <div className="space-y-6">
      <div className="card p-5 sm:p-8">
        <h2 className="mb-4 text-xl font-extrabold uppercase">Mashgʻulot pasporti</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <Box k="Mashgʻulot turi" v={`${T.tur} mashgʻulot, 2 akademik soat (80 daqiqa)`} />
          <Box k="Mashgʻulot shakli" v={x.form} />
          <div className="md:col-span-2"><Box k="Maqsad" v={x.goal || T.goal} /></div>
          <Box k="Usullar" v={x.methods} />
          <Box k="Vositalar" v={x.tools} />
          <div className="md:col-span-2"><Box k="Kutilayotgan natija" v={x.result} /></div>
        </div>
        {T.natija?.length > 0 && <><h3 className="mb-2 mt-6 font-bold">Oʻquv natijalari</h3><ol className="list-decimal space-y-1 pl-6 text-fg2">{T.natija.map((a, i) => <li key={i}>{a}</li>)}</ol></>}
      </div>
      <div className="card p-5 sm:p-8">
        <h2 className="mb-4 text-xl font-extrabold uppercase">Mashgʻulotning texnologik xaritasi</h2>
        <div className="table-wrap"><table className="w-full text-sm"><thead><tr><th>Bosqich, vaqt</th><th>Oʻqituvchi faoliyati</th><th>Oʻquvchi faoliyati</th><th>Metod va vositalar</th></tr></thead>
          <tbody>{x.rows.map((r, i) => <tr key={i}><td><b>{r[0]}</b><div className="text-fg3">{r[1]}</div></td><td>{r[2]}</td><td>{r[3]}</td><td>{r[4]}</td></tr>)}</tbody></table></div>
      </div>
      {x.meth?.map((m, i) => (
        <div key={i} className="card p-5 sm:p-8">
          <div className="text-xs font-bold uppercase tracking-widest text-acc">Interfaol metod · {m.time}</div>
          <h3 className="text-xl font-bold">{m.name}</h3>
          <p className="mt-1 text-fg2"><b>Maqsad:</b> {m.goal}</p>
          <ol className="mt-3 space-y-2">{m.steps.map((st, j) => <li key={j} className="flex gap-3"><span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-soft2 text-sm font-bold text-acc">{j + 1}</span><span>{st}</span></li>)}</ol>
          {m.res && <p className="mt-3 text-green-600 dark:text-green-400"><b>Natija:</b> {m.res}</p>}
        </div>
      ))}
      {x.tasks?.length > 0 && <div className="card p-5 sm:p-8"><h3 className="mb-2 text-xl font-bold">Mustaqil ish topshiriqlari</h3><ol className="list-decimal space-y-1 pl-6">{x.tasks.map((t, i) => <li key={i}>{t}</li>)}</ol></div>}
    </div>
  );
}

function Deck({ T }) {
  const slides = T.slides.length ? T.slides : [{ t: T.title, b: [`${T.n}-mavzu`] }];
  const [i, setI] = useState(0);
  const box = useRef();
  const go = (d) => setI((v) => Math.max(0, Math.min(slides.length - 1, v + d)));
  useEffect(() => {
    const k = (e) => { if (e.key === "ArrowRight" || e.key === "PageDown") go(1); if (e.key === "ArrowLeft" || e.key === "PageUp") go(-1); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });
  const sx = useRef(null);
  const s = slides[i];
  const wide = /^s\d{3}_/.test(s.fig || ""); // 3D rasm butun slaydni egallaydi
  return (
    <div ref={box} className="card overflow-hidden !p-0 [&:fullscreen]:flex [&:fullscreen]:flex-col [&:fullscreen]:bg-bg"
      onTouchStart={(e) => (sx.current = e.touches[0].clientX)}
      onTouchEnd={(e) => { if (sx.current == null) return; const dx = e.changedTouches[0].clientX - sx.current; sx.current = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); }}>
      <div key={i} className={`slide relative flex flex-1 sm:aspect-video flex-col overflow-hidden ${wide ? (i === 0 ? "min-h-[64vw] justify-center p-6 text-white sm:min-h-0 sm:justify-end sm:p-12" : "text-white sm:justify-center sm:p-12") : "min-h-[56vw] justify-center p-6 pb-8 sm:min-h-0 sm:p-12"}`}>
        {wide && <img src={figSrc(s.fig)} alt="" className={i === 0 ? "absolute inset-0 h-full w-full object-cover" : "aspect-video w-full object-cover sm:absolute sm:inset-0 sm:h-full"} />}
        {wide && <div className={`absolute inset-0 ${i === 0 ? "bg-gradient-to-t from-[#10141b]/95 via-[#10141b]/55 to-[#10141b]/20" : "hidden bg-gradient-to-r from-[#10141b]/95 from-25% via-[#10141b]/70 via-45% to-transparent to-70% sm:block"}`} />}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2 bg-[repeating-linear-gradient(90deg,#f5b301_0_40px,transparent_40px_70px)] opacity-70" />
        {i === 0 ? (
          <div className="relative text-center">
            <div className="font-display text-lg font-bold uppercase tracking-[.25em] text-acc">KM.17 · {T.n}-mavzu · {T.tur}</div>
            <h2 className="mx-auto mt-4 max-w-4xl font-display text-3xl font-extrabold uppercase leading-tight sm:text-6xl">{s.t}</h2>
            <div className={`mt-6 ${wide ? "text-white/75" : "text-fg3"}`}>{RESOURCE.author}</div>
          </div>
        ) : (
          <div className={wide ? "relative bg-[#10141b] p-5 pb-8 sm:w-[46%] sm:bg-transparent sm:p-0" : s.fig ? "grid items-center gap-8 md:grid-cols-[1fr_1.1fr]" : ""}>
            <div>
              <h2 className="mb-5 font-display text-2xl font-extrabold uppercase text-acc sm:text-5xl">{s.t}</h2>
              <ul className="space-y-2.5 text-base sm:text-2xl">{s.b.map((b) => <li key={b} className="flex gap-3"><span className="text-acc">▸</span><span>{b}</span></li>)}</ul>
            </div>
            {s.fig && !wide && <img src={figSrc(s.fig)} alt="" className="max-h-[38vh] w-full rounded-2xl bg-white/95 object-contain p-2 md:max-h-[420px]" />}
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line bg-soft px-4 py-3">
        <button onClick={() => go(-1)} className="rounded-full px-3 py-1.5 hover:bg-soft2">‹ Oldingi</button>
        <div className="hidden items-center gap-1.5 sm:flex">{slides.map((_, k) => <button key={k} aria-label={`${k + 1}-slayd`} onClick={() => setI(k)} className={`h-1.5 rounded-full transition-all ${k === i ? "w-6 bg-acc" : "w-1.5 bg-fg3/40"}`} />)}</div>
        <span className="font-display text-sm text-fg3 sm:hidden">{i + 1} / {slides.length}</span>
        <div className="flex gap-1">
          <button onClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current.requestFullscreen?.())} className="hidden rounded-full px-3 py-1.5 hover:bg-soft2 sm:block" title="Toʻliq ekran">⛶</button>
          <button onClick={() => go(1)} className="rounded-full px-3 py-1.5 hover:bg-soft2">Keyingi ›</button>
        </div>
      </div>
    </div>
  );
}

function Figures({ T }) {
  const [open, setOpen] = useState(null);
  if (!T.figs.length) return <div className="card p-6 text-fg3">Vizual materiallar tayyorlanmoqda.</div>;
  return (
    <>
      <div className="grid gap-5 md:grid-cols-2">
        {T.figs.map((f, i) => (
          <button key={i} onClick={() => setOpen(f)} className="card cursor-zoom-in p-4 text-left transition hover:-translate-y-0.5">
            <div className="grid aspect-[4/3] place-items-center overflow-hidden rounded-2xl bg-white/95"><img src={figSrc(f.src)} alt={f.title} loading="lazy" className="max-h-full max-w-full object-contain" /></div>
            <div className="mt-3 text-center font-semibold">{i + 1}-rasm. {f.title}</div>
          </button>
        ))}
      </div>
      {open && <div onClick={() => setOpen(null)} className="fixed inset-0 z-[60] grid cursor-zoom-out place-items-center bg-black/85 p-4 backdrop-blur"><div className="w-full max-w-5xl"><img src={figSrc(open.src)} alt="" className="mx-auto max-h-[80vh] rounded-2xl bg-white object-contain p-2" /><div className="mt-3 text-center text-white">{open.title}</div></div></div>}
    </>
  );
}

function Video({ T }) {
  const v = T.video || {};
  const [miss, setMiss] = useState(false);
  const file = v.file || `rtr/video/KM17_${pad(T.n)}_video.mp4`;
  const yt = window.YTV?.[`KM17_${pad(T.n)}`];
  const lv = levelById(T.n);
  return (
    <div className="space-y-6">
      <div className="card p-5 sm:p-8">
        <h2 className="mb-4 text-xl font-bold">{T.n}-mavzu videodarsi</h2>
        {yt ? <iframe src={`https://www.youtube-nocookie.com/embed/${yt}?rel=0&hl=uz`} title={`${T.n}-mavzu videodarsi`} allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" className="aspect-video w-full rounded-2xl bg-black" />
          : miss ? <div className="rounded-2xl border-2 border-dashed border-line p-8 text-center text-fg3">Videodars tayyorlanmoqda. Hozircha <a className="text-acc underline" href={`#/mavzu/${T.n}/taqdimot`}>taqdimot</a>{lv && <> va <a className="text-acc underline" href={`#/mavzu/${T.n}/missiya`}>3D missiya</a></>}dan foydalaning.</div>
          : <video controls preload="metadata" src={BASE + file} onError={() => setMiss(true)} className="w-full rounded-2xl bg-black">
              <track kind="subtitles" srcLang="uz" label="Oʻzbekcha" src={(BASE + file).replace(/mp4$/, "vtt")} />
            </video>}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {v.pre?.length > 0 && <div className="card p-5"><h3 className="mb-2 font-bold">Videoni koʻrishdan oldin</h3><p className="mb-2 text-sm text-fg3">Mavzu rejasi bilan tanishing:</p><ol className="list-decimal space-y-1 pl-6">{v.pre.map((x, i) => <li key={i}>{x}</li>)}</ol></div>}
        {v.post?.length > 0 && <div className="card p-5"><h3 className="mb-2 font-bold">Videodan keyingi savollar</h3><ol className="list-decimal space-y-1 pl-6">{v.post.map((x, i) => <li key={i}>{x}</li>)}</ol></div>}
      </div>
      <div className="card p-5 text-sm text-fg2"><b>Darsda foydalanish boʻyicha tavsiya.</b> Videoni yangi mavzu bayoni bosqichida qismlarga boʻlib koʻrsating. Har bir qismdan keyin bitta savol berib, javoblarni muhokama qiling. Video oʻquvchilar uchun mustaqil takrorlash manbai sifatida ham tavsiya etiladi.</div>
    </div>
  );
}

function Xarita({ T }) {
  const x = T.xarita;
  const [ok, setOk] = useState({});
  const c = Object.values(ok).filter(Boolean).length;
  const lv = levelById(T.n);
  if (!x.steps.length) return <div className="card p-6 text-fg3">Yoʻriqli texnologik xarita tayyorlanmoqda.</div>;
  return (
    <div className="space-y-6">
      <div className="card p-5 sm:p-8">
        <h2 className="text-xl font-bold text-acc">{x.title}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3"><Box k="Vaqt" v={x.time} /><Box k="Maqsad" v={x.goal} /><Box k="Jihoz va vositalar" v={x.tools} /></div>
        {x.safety && <div className="mt-4 rounded-2xl border-l-4 border-amber-400 bg-amber-400/10 p-4 text-sm"><b className="text-amber-600 dark:text-amber-300">Xavfsizlik: </b>{x.safety}</div>}
        {lv && <a href={`#/mavzu/${T.n}/missiya`} className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-soft p-4 transition hover:border-acc">
          <span className="text-3xl">🎮</span>
          <span className="min-w-0 flex-1"><span className="block text-xs font-bold uppercase tracking-widest text-acc">Amaliy topshiriqni 3D da bajaring</span><span className="block font-bold">{lv.name}</span><span className="block text-sm text-fg3">{lv.goals.join(" · ")}</span></span>
          <span className="btn-main !py-2 text-sm">Boshlash ▶</span>
        </a>}
      </div>
      <div className="relative ml-5 space-y-4 border-l-2 border-dashed border-line pl-8">
        {x.steps.map((s, i) => (
          <div key={i} className="relative">
            <span className="absolute -left-[53px] top-4 grid h-10 w-10 place-items-center rounded-full bg-acc font-display text-lg font-extrabold text-black">{i + 1}</span>
            <div className="card p-5">
              <div className="font-bold">{s[0]}</div>
              {s[1] && <div className="mt-1 text-xs text-fg3">🧰 {s[1]}</div>}
              <div className="mt-2 text-fg2">{s[2]}</div>
              {s[3] && <div className="mt-2 text-sm text-green-600 dark:text-green-400">Natija: {s[3]}</div>}
            </div>
          </div>
        ))}
      </div>
      <div className="card p-5 sm:p-8">
        <div className="mb-3 flex items-center justify-between"><h3 className="text-lg font-bold">Oʻz-oʻzini nazorat</h3><span className="font-display text-acc">{c}/{x.check.length}</span></div>
        <div className="mb-4 h-2 overflow-hidden rounded-full bg-soft2"><div className="h-full bg-acc transition-all" style={{ width: `${(c / Math.max(1, x.check.length)) * 100}%` }} /></div>
        {x.check.map((t, i) => <label key={i} className="flex cursor-pointer gap-3 py-1.5"><input type="checkbox" checked={!!ok[i]} onChange={(e) => setOk({ ...ok, [i]: e.target.checked })} className="mt-1 h-5 w-5 accent-amber-400" /><span className={ok[i] ? "text-fg3 line-through" : ""}>{t}</span></label>)}
      </div>
    </div>
  );
}

function Baholash({ T }) {
  return (
    <div className="space-y-6">
      <div className="card p-5 sm:p-8">
        <h2 className="mb-1 text-xl font-extrabold uppercase">Baholash mezonlari</h2>
        <p className="mb-4 text-sm text-fg3">Taqvim reja boʻyicha: {T.baho}</p>
        <div className="table-wrap"><table className="w-full"><tbody>{T.criteria.map(([b, m]) => <tr key={b}><td className="whitespace-nowrap font-bold">{b}</td><td>{m}</td></tr>)}</tbody></table></div>
        <p className="mt-3 text-sm text-fg3">Test natijasi: 86% va yuqori — 5, 71–85% — 4, 56–70% — 3, 55% dan past — 2.</p>
      </div>
      {T.quiz.length ? <QuizGraded T={T} /> : <div className="card p-6">Bu mashgʻulot vaziyatli topshiriqlar orqali baholanadi: <a className="text-acc underline" href={`#/mavzu/${T.n}/xarita`}>yoʻriqli texnologik xarita</a>.</div>}
    </div>
  );
}
function QuizGraded({ T }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ob = new MutationObserver(() => {
      const m = el.textContent.match(/Toʻgʻri:\s*(\d+)/);
      if (m) mark(T.n, "test", Math.round((+m[1] * 100) / T.quiz.length));
    });
    ob.observe(el, { subtree: true, childList: true, characterData: true });
    return () => ob.disconnect();
  }, [T]);
  return <div ref={ref}><Quiz key={T.n} qs={T.quiz} title={`${T.n}-mavzu nazorat testi`} exam /></div>;
}

const UZ_ORDER = "abdefghijklmnopqrstuvxyzoʻgʻshchng";
export function Gloss({ list }) {
  const [q, setQ] = useState("");
  const f = q.trim().toLowerCase();
  const l = useMemo(() => [...list].sort((a, b) => a.t.localeCompare(b.t, "uz")).filter((g) => !f || g.t.toLowerCase().includes(f) || g.en.toLowerCase().includes(f)), [list, f]);
  return (
    <div className="card p-5 sm:p-8">
      {list.length > 12 && <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Atama qidirish (oʻzbekcha yoki inglizcha)…" className="mb-4 w-full rounded-2xl border border-line bg-soft px-4 py-3 outline-none focus:border-acc" />}
      <div className="table-wrap"><table className="w-full"><thead><tr><th>Atama</th><th>Inglizcha</th><th>Izohi</th></tr></thead>
        <tbody>{l.map((g, i) => <tr key={i}><td className="font-bold">{g.t}{g.n && <a href={`#/mavzu/${g.n}/glossariy`} className="ml-1 text-xs font-normal text-fg3 hover:text-acc">({g.n})</a>}</td><td className="italic text-fg2">{g.en}</td><td>{g.d}</td></tr>)}</tbody></table></div>
    </div>
  );
}

export function GlossaryAll() {
  const [all, setAll] = useState(null);
  useEffect(() => { fetch(`${BASE}rtr/glossary.json`).then((r) => r.json()).then(setAll); }, []);
  return <Page><Title kicker="KM.17 · umumiy lugʻat" sub="Barcha mavzular boʻyicha atamalar: oʻzbekcha, inglizcha va izohi. Qavsdagi raqam — mavzu.">Glossariy</Title>{all ? <Gloss list={all} /> : <Loading />}</Page>;
}

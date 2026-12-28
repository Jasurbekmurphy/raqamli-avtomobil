import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Page, Title, Loading } from "../pages/Pages.jsx";
import { draw } from "./scene.js";
import { SIGNS, SIGN_LIST, GROUPS, signSVG } from "./signs.js";
import * as S from "./store.js";

const EXAM = { n: 20, min: 25, max: 2 };
const passed = (right, n) => n - right <= (n > 10 ? EXAM.max : 1);
const byName = Object.fromEntries(SIGN_LIST.map(c => [SIGNS[c].n, c]));
const byDesc = Object.fromEntries(SIGN_LIST.map(c => [SIGNS[c].d, c]));
const Svg = ({ html, className = "" }) => <div className={`avto-svg ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
const Sign = ({ c, className }) => <Svg html={signSVG(c)} className={className} />;
const optText = (q, i) => q.so ? `${q.so[i]} “${SIGNS[q.so[i]].n}”` : q.o[i];
const nOpt = q => (q.so || q.o).length;
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

/* Ikki boʻlim bir xil sahifalardan foydalanadi: "avtotest" (imtihon biletlari) va "testlar" (fan testlari) */
const Bolim = createContext("avtotest");
const useBase = () => "#/" + useContext(Bolim);

function useBank(load) {
  const [st, setSt] = useState({});
  const run = useCallback(() => { setSt({}); load().then(bank => setSt({ bank })).catch(() => setSt({ err: true })); }, [load]);
  useEffect(run, [run]);
  return { ...st, retry: run };
}
const Wait = ({ err, retry }) => <Page>{err ? <div className="card p-10 text-center"><p className="mb-4">Savollar yuklanmadi. Internetni tekshirib, qayta urinib koʻring.</p><button className="btn-main" onClick={retry}>Qayta yuklash</button></div> : <Loading />}</Page>;

/* ---------- Nima uchun xato? ---------- */
function Why({ q, picked }) {
  const ok = picked === q.a, sel = picked != null && !ok;
  const other = sel ? (q.so ? q.so[picked] : q.t === "belgi" ? byName[q.o[picked]] || byDesc[q.o[picked]] : null) : null;
  return (
    <div className={`avto-why ${ok ? "ok" : "bad"}`} role="status">
      <div className="text-lg font-bold">{ok ? "Toʻgʻri!" : picked == null ? "Javob berilmadi" : "Notoʻgʻri"}</div>
      {sel && <p>Siz tanladingiz: <s className="opacity-80">{optText(q, picked)}</s></p>}
      {!ok && <p>Toʻgʻri javob: <b>{optText(q, q.a)}</b></p>}
      {q.w && <p className="mt-2 font-bold">Diqqat: bu savolning javobi eskirgan yoki bahsli boʻlishi mumkin.</p>}
      <p className="mt-2"><b>Nima uchun: </b>{q.e || "bu savolning izohi mavzu maʼruzasida berilgan."}</p>
      {other && <div className="mt-3 flex items-center gap-3 rounded-xl bg-soft p-2 text-[.95rem]"><Sign c={other} className="w-14 flex-none" /><span>Siz tanlagan javob mana bu belgiga tegishli: <b>{other} “{SIGNS[other].n}”</b>. {SIGNS[other].d}</span></div>}
      <p className="mt-2 text-sm">{q.b ? <a className="underline hover:text-acc" href="https://lex.uz/docs/-5953883" target="_blank" rel="noreferrer">YHQ, {q.b}</a> : q.n ? <a className="underline hover:text-acc" href={`#/mavzu/${q.n}/maruza`}>{q.n}-mavzu maʼruzasini ochish</a> : null}</p>
    </div>
  );
}

function Picture({ q }) {
  const html = useMemo(() => q.s ? draw(q.s) : "", [q]);
  if (q.p) return <button type="button" className="avto-pic avto-zoom" data-zoom aria-label="Rasmni kattalashtirish"><img className="avto-photo" src={`${import.meta.env.BASE_URL}avto/img/${q.p}.webp`} width={q.r[0]} height={q.r[1]} alt="Savolga oid yoʻl vaziyati rasmi" /></button>;
  return html ? <button type="button" data-zoom aria-label="Rasmni kattalashtirish" className={`avto-pic avto-zoom avto-svg ${q.s.k === "sign" || q.s.k === "x" || q.s.k === "lanes" ? "sq" : ""}`} dangerouslySetInnerHTML={{ __html: html }} /> : null;
}

function Options({ q, picked, show, onPick }) {
  const cls = i => show ? (i === q.a ? "right" : i === picked ? "wrong" : "off") : i === picked ? "sel" : "";
  return (
    <div className={q.so ? "grid grid-cols-2 gap-2 sm:grid-cols-4" : "grid gap-2"}>
      {(q.so || q.o).map((o, i) => (
        <button key={i} type="button" disabled={show} onClick={() => onPick(i)} className={`avto-opt ${cls(i)} ${q.so ? "flex-col !items-center" : ""}`}>
          <b>{i + 1}</b>{q.so ? <Sign c={o} className="w-24" /> : <span>{o}</span>}
        </button>
      ))}
    </div>
  );
}

/* ---------- Savollarni ketma-ket yechish: mashq, bilet, imtihon ---------- */
function Run({ qs, title, back, exam, onDone, again }) {
  const base = useBase();
  const [ans, setAns] = useState({});
  const [cur, setCur] = useState(0);
  const [end, setEnd] = useState(false);
  const [t0] = useState(Date.now);
  const [now, setNow] = useState(Date.now);
  const strip = useRef(null), top = useRef(null), done = useRef(false);
  const q = qs[cur], picked = ans[cur], show = end || (!exam && picked != null);
  const wrong = qs.filter((x, i) => ans[i] != null && ans[i] !== x.a).length, right = qs.filter((x, i) => ans[i] === x.a).length;
  const left = Math.max(0, EXAM.min * 60 - Math.floor((now - t0) / 1000));
  const finish = useCallback(a => {
    if (done.current) return; done.current = true;
    if (exam) qs.forEach((x, i) => { if (a[i] != null) S.answer(x, a[i]); });
    const r = qs.filter((x, i) => a[i] === x.a).length;
    setEnd(true); onDone?.(r, qs.length, Math.floor((Date.now() - t0) / 1000)); window.scrollTo({ top: 0 });
  }, [exam, qs, onDone, t0]);
  useEffect(() => { if (!exam || end) return; const i = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(i); }, [exam, end]);
  useEffect(() => { if (exam && !end && left === 0) finish(ans); }, [left, exam, end, ans, finish]);
  const next = useCallback(() => setCur(c => { for (let k = 1; k <= qs.length; k++) { const j = (c + k) % qs.length; if (ans[j] == null) return j; } return Math.min(c + 1, qs.length - 1); }), [ans, qs.length]);
  const pick = useCallback(i => {
    if (end || (!exam && ans[cur] != null)) return;
    const a = { ...ans, [cur]: i }; setAns(a);
    if (!exam) S.answer(qs[cur], i);
    else if (ans[cur] == null) setTimeout(() => setCur(c => { for (let k = 1; k < qs.length; k++) { const j = (c + k) % qs.length; if (a[j] == null) return j; } return c; }), 220);
  }, [ans, cur, end, exam, qs]);
  const all = Object.keys(ans).length === qs.length;
  useEffect(() => {
    const on = e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = +e.key; if (k >= 1 && k <= nOpt(q)) { e.preventDefault(); pick(k - 1); }
      else if (e.key === "ArrowRight") setCur(c => Math.min(c + 1, qs.length - 1)); else if (e.key === "ArrowLeft") setCur(c => Math.max(c - 1, 0));
      else if (e.key === "Enter" && !exam && picked != null && !end) { e.preventDefault(); all ? finish(ans) : next(); }
    };
    window.addEventListener("keydown", on); return () => window.removeEventListener("keydown", on);
  }, [q, pick, qs.length, exam, picked, end, all, next, finish, ans]);
  useEffect(() => { const el = strip.current?.children[cur]; if (el) strip.current.scrollTo({ left: el.offsetLeft - strip.current.clientWidth / 2 + 20, behavior: "smooth" }); if (top.current && top.current.getBoundingClientRect().top < 60) top.current.scrollIntoView(); }, [cur]);

  const pass = passed(right, qs.length), bad = qs.map((x, i) => i).filter(i => ans[i] !== qs[i].a);
  return (
    <Page>
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <a href={base + (back ? "/" + back : "")} className="btn-ghost !px-4 !py-1.5">← Chiqish</a>
        <h1 className="text-2xl font-extrabold">{title}</h1>
        <div className="ml-auto flex items-center gap-4 font-bold tabular-nums">
          {exam && !end && <span className={`font-display text-3xl font-extrabold ${left < 120 ? "text-red-500" : ""}`}>{String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}</span>}
          {(!exam || end) && <><span className="text-green-600 dark:text-green-400">{right} toʻgʻri</span><span className="text-red-600 dark:text-red-400">{wrong} xato</span></>}
        </div>
      </div>
      {end && (
        <div className="card mb-5 p-6">
          <h2 className="text-3xl font-extrabold">{exam ? (pass ? "Imtihondan oʻtdingiz" : "Imtihondan oʻtmadingiz") : pass ? "Yaxshi natija" : "Yana mashq qilish kerak"}</h2>
          <p className="mt-1 text-lg">{qs.length} savoldan {right} tasi toʻgʻri ({pct(right, qs.length)}%).{exam && ` Oʻtish uchun ${EXAM.max} tagacha xato mumkin, sizda ${qs.length - right} ta.`}</p>
          {bad.length > 0 && <p className="mt-1 text-fg2">Xatolaringiz saqlandi. Quyida har birining toʻgʻri javobi va sababi bor.</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {bad.length > 0 && <a href={base + "/xato"} className="btn-main">Xatolar ustida ishlash</a>}
            <button className="btn-ghost" onClick={again}>Yana boshlash</button>
          </div>
        </div>
      )}
      <div ref={strip} className="avto-strip">
        {qs.map((x, i) => <button key={i} onClick={() => setCur(i)} aria-label={`${i + 1}-savol`} className={`${i === cur ? "cur" : ""} ${ans[i] == null ? "" : exam && !end ? "sel" : ans[i] === x.a ? "right" : "wrong"}`}>{i + 1}</button>)}
      </div>
      <div ref={top} className="scroll-mt-20" />
      {!end && <div className={`card overflow-hidden p-4 sm:p-6 ${q.s || q.p ? "avto-two" : ""}`}>
        <Picture q={q} />
        <div>
          <h2 className="!font-sans mb-4 text-xl font-bold leading-snug">{cur + 1}. {q.q}</h2>
          <Options q={q} picked={picked} show={show} onPick={pick} />
          {show && <Why q={q} picked={picked} />}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {!exam && picked != null && (all ? <button className="btn-main" onClick={() => finish(ans)}>Natijani koʻrish</button> : <button className="btn-main" onClick={next}>Keyingi savol</button>)}
            {!exam && picked == null && qs.length > 1 && <button className="btn-ghost" onClick={next}>Keyinroq yechaman</button>}
            {!exam && !all && Object.keys(ans).length > 0 && <button className="btn-ghost" onClick={() => finish(ans)}>Yakunlash</button>}
            {exam && <button className={all ? "btn-main" : "btn-ghost"} onClick={() => finish(ans)}>{all ? "Imtihonni topshirish" : `Hozir topshirish (${Object.keys(ans).length}/${qs.length})`}</button>}
          </div>
        </div>
      </div>}
      {end && <div className="space-y-4">{(bad.length ? bad.filter(i => exam || ans[i] != null) : qs.map((_, i) => i)).map(i => (
        <div key={i} className={`card overflow-hidden p-4 sm:p-6 ${qs[i].s || qs[i].p ? "avto-two" : ""}`}><Picture q={qs[i]} /><div><h3 className="mb-3 text-lg font-bold">{i + 1}. {qs[i].q}</h3><Options q={qs[i]} picked={ans[i]} show onPick={() => { }} /><Why q={qs[i]} picked={ans[i]} /></div></div>
      ))}</div>}
    </Page>
  );
}

/* Savollar toʻplamini bir marta tanlab, "Yana" bosilganda yangilaydi */
function Session({ make, ...p }) {
  const base = useBase();
  const [n, setN] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const qs = useMemo(() => make(), [n]);
  if (!qs.length) return <Page><Title>Savol qolmadi</Title><p className="mb-4">Bu boʻlimda yechiladigan savol yoʻq.</p><a href={base} className="btn-main">Orqaga qaytish</a></Page>;
  return <Run key={n} qs={qs} again={() => { setN(n + 1); window.scrollTo({ top: 0 }); }} {...p} />;
}

/* ---------- Bosh sahifa ---------- */
function Hub({ bank }) {
  const m = S.get(), ids = bank.q.map(q => q.id), seen = ids.filter(i => m.stat[i]).length, x = Object.keys(m.xato).filter(i => bank.by[i]).length;
  const ex = m.imt.length, okEx = m.imt.filter(r => r.n - r.r <= EXAM.max).length, tk = bank.tickets.filter((_, i) => { const b = m.bilet["r" + (i + 1)]; return b && passed(b.best, b.total); }).length;
  const weak = bank.themes.map(t => { let a = 0, b = 0; for (const q of bank.q) if (q.t === t.k && m.stat[q.id]) { a += m.stat[q.id][0]; b += m.stat[q.id][1]; } return { ...t, a, b, p: pct(a, a + b) }; }).filter(t => t.a + t.b >= 5 && t.p < 80).sort((a, b) => a.p - b.p).slice(0, 3);
  const demo = bank.by["r12.5"];
  return (
    <Page wide>
      <section className="avto-hero card">
        <div className="p-6 sm:p-10">
          <h1 className="text-5xl font-extrabold leading-none sm:text-6xl">Avtotest</h1>
          <p className="mt-4 max-w-xl text-lg text-fg2">Haydovchilik guvohnomasi imtihoniga tayyorlaning: {bank.tickets.length} ta biletda rasmli {bank.q.length} ta savol bor. Xato qilsangiz, toʻgʻri javob va uning sababi darhol chiqadi.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#/avtotest/imtihon" className="btn-main !text-lg">Imtihonni boshlash</a>
            <a href="#/avtotest/biletlar" className="btn-ghost">Biletlar</a>
          </div>
          <p className="mt-3 text-fg3">Imtihon: {EXAM.n} savol, {EXAM.min} daqiqa, {EXAM.max} tagacha xato.</p>
        </div>
        <img src={`${import.meta.env.BASE_URL}avto/img/${demo.p}.webp`} width={demo.r[0]} height={demo.r[1]} alt="Toʻrtta avtomobil turgan chorraha" className="avto-hero-pic" />
      </section>

      <a href="#/avtotest/xatolar" className={`card mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 p-5 sm:px-8 ${x ? "!border-red-500/60" : ""}`}>
        <span className="font-display text-5xl font-extrabold tabular-nums text-red-600 dark:text-red-400">{x}</span>
        <span className="min-w-0 flex-1 basis-60"><b className="block text-xl">Xatolar ustida ishlash</b><span className="text-fg2">{x ? `Xato javoblaringiz shu yerda turadi. Savolga ${S.NEED} marta ketma-ket toʻgʻri javob bersangiz, roʻyxatdan chiqadi.` : "Hozircha xato yoʻq. Notoʻgʻri yechgan savollaringiz shu yerga yigʻiladi."}</span></span>
        {x > 0 && <span className="btn-main">Koʻrish</span>}
      </a>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {[["#/avtotest/bolimlar", "Mavzular boʻyicha mashq", `Belgilar, chorraha, svetofor, tezlik va boshqalar: ${bank.themes.length} ta mavzu.`], ["#/avtotest/belgilar", "Yoʻl belgilari katalogi", `${SIGN_LIST.length} ta belgi, har birining maʼnosi bilan.`]].map(([h, t, d]) => <a key={h} href={h} className="card p-6 transition hover:!border-[var(--acc)]"><b className="text-xl">{t}</b><p className="mt-1 text-fg2">{d}</p></a>)}
      </div>

      <h2 className="mb-3 mt-12 text-3xl font-extrabold">Natijalaringiz</h2>
      <div className="card p-6">
        <div className="mb-2 flex justify-between gap-4"><span>Koʻrilgan savollar</span><b className="tabular-nums">{seen} / {ids.length}</b></div>
        <div className="avto-bar"><i style={{ width: `${pct(seen, ids.length)}%` }} /></div>
        <p className="mt-4 text-fg2">{ex ? `Imtihon: ${ex} marta topshirdingiz, ${okEx} tasidan oʻtdingiz. ` : "Hali imtihon topshirmadingiz. "}{`Oʻtilgan biletlar: ${tk} / ${bank.tickets.length}.`}</p>
        {weak.length > 0 && <p className="mt-2 text-fg2">Koʻproq mashq kerak: {weak.map((t, i) => <span key={t.k}>{i ? ", " : ""}<a className="font-bold underline hover:text-acc" href={`#/avtotest/bolim/${t.k}`}>{t.n}</a> ({t.p}%)</span>)}.</p>}
        <div className="mt-4 flex flex-wrap gap-2"><a className="btn-ghost" href="#/avtotest/yangi">Yangi savollarni yechish</a>{seen > 0 && <button className="btn-ghost" onClick={() => { if (confirm("Avtotestdagi barcha natija va saqlangan xatolar oʻchirilsinmi?")) { S.reset(true); location.reload(); } }}>Natijalarni tozalash</button>}</div>
        <p className="mt-3 text-sm text-fg3">Natijalar shu qurilmaning brauzerida saqlanadi.</p>
      </div>
      <p className="mt-8 max-w-3xl text-sm text-fg3">Biletlardagi savol va javoblar complexprogrammer.uz saytidagi ochiq “Avtotest savol-javoblar” toʻplamidan matni oʻzgartirilmay olingan, izohlar shu sayt uchun yozilgan. Ayrim rasmlar sunʼiy intellekt (Google Flow) yordamida yaratilgan. Ayrim belgilardagi piktogrammalar: Material Design Icons (Pictogrammers, Apache 2.0).</p>
    </Page>
  );
}

function Tickets({ bank }) {
  const base = useBase(), pre = base === "#/avtotest" ? "r" : "", m = S.get(), L = bank.tickets, n = L[0].length;
  return (
    <Page wide><Title sub={`${L.length} ta bilet, har birida ${n} ta savol. Rang natijani koʻrsatadi: yashil — ${n > 10 ? EXAM.max : 1} tagacha xato, qizil — koʻproq.`}>{pre ? "Biletlar" : "Umumiy biletlar"}</Title>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">{L.map((_, i) => { const b = m.bilet[pre + (i + 1)], ok = b && passed(b.best, b.total); return <a key={i} href={`${base}/bilet/${i + 1}`} className={`avto-ticket ${b ? (ok ? "right" : "wrong") : ""}`}><b>{i + 1}</b><span>{b ? `${b.best}/${b.total}` : "yechilmagan"}</span></a>; })}</div>
    </Page>
  );
}

function Themes({ bank }) {
  const base = useBase(), m = S.get();
  return (
    <Page wide><Title sub="Mavzuni tanlang. Har javobdan keyin izoh chiqadi, avval siz yechmagan savollar beriladi.">Mavzular boʻyicha mashq</Title>
      <div className="grid gap-3 md:grid-cols-2">{bank.themes.map(t => { const L = bank.q.filter(q => q.t === t.k), s = L.filter(q => m.stat[q.id]).length, x = L.filter(q => m.xato[q.id]).length; return (
        <a key={t.k} href={`${base}/bolim/${t.k}`} className="card p-5 transition hover:!border-[var(--acc)]"><div className="flex items-baseline justify-between gap-3"><b className="text-lg leading-snug">{t.n}</b><span className="flex-none tabular-nums text-fg3">{s} / {t.c}</span></div><div className="avto-bar mt-3"><i style={{ width: `${pct(s, t.c)}%` }} /></div>{x > 0 && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{x} ta xato qayta ishlashni kutmoqda</p>}</a>); })}</div>
    </Page>
  );
}

function Mistakes({ bank }) {
  const base = useBase();
  const [, upd] = useState(0), [lim, setLim] = useState(20);
  const m = S.get(), L = Object.entries(m.xato).filter(([id]) => bank.by[id]).sort((a, b) => b[1].t - a[1].t);
  if (!L.length) return <Page><Title>Xatolar ustida ishlash</Title><div className="card p-8"><p className="text-lg">Saqlangan xato yoʻq.</p><p className="mb-5 mt-1 text-fg2">Bilet yoki imtihonda notoʻgʻri yechgan savollaringiz shu yerga avtomatik tushadi.</p><a className="btn-main" href={base + "/biletlar"}>Biletlarni ochish</a></div></Page>;
  const g = {}; for (const [id] of L) { const q = bank.by[id], k = q.t === "m" ? "Mavzu testlari" : bank.themes.find(t => t.k === q.t)?.n; g[k] = (g[k] || 0) + 1; }
  return (
    <Page><Title sub={`${L.length} ta savol. Ketma-ket ${S.NEED} marta toʻgʻri yechilgan savol roʻyxatdan chiqadi.`}>Xatolar ustida ishlash</Title>
      <div className="mb-6 flex flex-wrap items-center gap-3"><a href={base + "/xato"} className="btn-main !text-lg">Xatolarni qayta yechish</a></div>
      <p className="mb-6 text-fg2">{Object.entries(g).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}: ${n}`).join(" · ")}</p>
      <div className="space-y-4">{L.slice(0, lim).map(([id, x]) => { const q = bank.by[id]; return (
        <div key={id} className={`card overflow-hidden p-4 sm:p-6 ${q.s || q.p ? "avto-two" : ""}`}><Picture q={q} /><div>
          <h3 className="text-lg font-bold">{q.q}</h3><p className="mb-1 text-sm text-fg3">{x.n} marta xato qilingan{x.k ? `, keyin ${x.k} marta toʻgʻri` : ""}</p>
          <Why q={q} picked={x.j} />
          <button className="mt-3 text-sm underline hover:text-acc" onClick={() => { S.dropMistake(id); upd(n => n + 1); }}>Tushundim, roʻyxatdan olish</button>
        </div></div>); })}</div>
      {L.length > lim && <button className="btn-ghost mt-5" onClick={() => setLim(lim + 30)}>Yana koʻrsatish</button>}
    </Page>
  );
}

export function SignCatalog({ bare }) {
  const [g, setG] = useState(0), [f, setF] = useState(""), [open, setOpen] = useState(null);
  const norm = s => s.toLowerCase().replace(/[ʻʼ‘’'`]/g, ""); const L = SIGN_LIST.filter(c => (!g || +c[0] === g) && (!f || norm(c + " " + SIGNS[c].n + " " + SIGNS[c].d).includes(norm(f))));
  const body = <>
    <div className="mb-4 flex flex-wrap items-center gap-2"><input value={f} onChange={e => setF(e.target.value)} placeholder="Nomi yoki raqami, masalan 3.27" aria-label="Belgi qidirish" className="w-full rounded-full border border-line bg-[var(--card)] px-5 py-2.5 sm:w-80" />{["Barchasi", ...[1, 2, 3, 4, 5, 6, 7].map(i => GROUPS[i])].map((x, i) => <button key={x} onClick={() => setG(i)} className={`tab ${g === i ? "on" : ""}`}>{x}</button>)}</div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{L.map(c => <button key={c} onClick={() => setOpen(open === c ? null : c)} aria-expanded={open === c} className={`card flex flex-col items-center p-4 text-center ${open === c ? "!border-[var(--acc)]" : ""}`}><Sign c={c} className="mb-3 h-24 w-24" /><span className="text-sm text-fg3">{c}</span><b className="leading-tight">{SIGNS[c].n}</b><span className={`mt-2 text-[.9rem] text-fg2 ${open === c ? "" : "line-clamp-3"}`}>{SIGNS[c].d}</span></button>)}</div>
    {!L.length && <p className="card p-6">“{f}” boʻyicha belgi topilmadi.</p>}
  </>;
  return bare ? body : <Page wide><Title sub="Oʻzbekiston Yoʻl harakati qoidalarining 1-ilovasi boʻyicha.">Yoʻl belgilari</Title>{body}</Page>;
}

/* ---------- Fan testlari (KM.17) ---------- */
function FanHub({ bank }) {
  const m = S.get(), x = Object.keys(m.xato).filter(i => bank.by[i]).length;
  return (
    <Page wide><Title sub="KM.17 fani uchun tuzilgan savollar. Har javobdan keyin toʻgʻri javob va izoh chiqadi, xatolar saqlanadi.">Testlar</Title>
      <div className="mb-10 grid gap-4 md:grid-cols-3">
        {[["biletlar", "Umumiy biletlar", `${bank.tickets.length} ta bilet, har birida ${bank.tickets[0].length} ta savol.`], ["bolimlar", "Boʻlimlar boʻyicha mashq", `Belgilar, chorraha, tezlik va boshqalar: ${bank.themes.length} ta boʻlim.`], ["xatolar", "Xatolar ustida ishlash", x ? `${x} ta savol qayta yechishni kutmoqda.` : "Hozircha xato yoʻq."]].map(([h, t, d]) => <a key={h} href={"#/testlar/" + h} className="card p-6 transition hover:!border-[var(--acc)]"><b className="text-xl">{t}</b><p className="mt-1 text-fg2">{d}</p></a>)}
      </div>
      <h2 className="mb-3 text-3xl font-extrabold">Mavzu testlari</h2>
      <div className="grid gap-2 md:grid-cols-2">{bank.topics.map(t => { const r = t.q.filter(q => m.stat[q.id]?.[0]).length; return <a key={t.n} href={`#/testlar/mavzu/${t.n}`} className="card flex items-center gap-4 p-4 hover:!border-[var(--acc)]"><b className="w-10 flex-none font-display text-2xl text-acc">{t.n}</b><span className="flex-1 leading-snug">{t.t}</span><span className="tabular-nums text-fg3">{r}/{t.q.length}</span></a>; })}</div>
    </Page>
  );
}

/* Ikkala boʻlimga umumiy sahifalar */
function common({ bank, route, a, b, pre }) {
  const m = S.get(), fresh = L => { const n = S.shuffle(L.filter(q => !m.stat[q.id])); return [...n, ...S.shuffle(L.filter(q => m.stat[q.id]))]; };
  if (a === "biletlar") return <Tickets bank={bank} />;
  if (a === "bolimlar") return <Themes bank={bank} />;
  if (a === "xatolar") return <Mistakes bank={bank} />;
  if (a === "bilet" && bank.tickets[b - 1]) return <Session key={route} title={`${b}-bilet`} back="biletlar" make={() => bank.tickets[b - 1].map(i => bank.by[i])} onDone={(r, n) => S.saveTicket(pre + b, r, n)} />;
  if (a === "bolim") { const t = bank.themes.find(x => x.k === b); if (t) return <Session key={route} title={t.n} back="bolimlar" make={() => fresh(bank.q.filter(q => q.t === b)).slice(0, 30)} />; }
  if (a === "yangi") return <Session key={route} title="Yangi savollar" make={() => fresh(bank.q).slice(0, 30)} />;
  if (a === "xato") return <Session key={route} title="Xatolar ustida ishlash" back="xatolar" make={() => S.shuffle(Object.keys(m.xato).filter(i => bank.by[i])).slice(0, 30).map(i => bank.by[i])} />;
  return null;
}

export default function Avto({ route }) {
  const [, a, b] = route.split("/");
  const { bank, err, retry } = useBank(S.loadBank);
  if (a === "belgilar") return <SignCatalog />;
  if (!bank) return <Wait err={err} retry={retry} />;
  if (a === "imtihon") return <Session key={route} exam title="Imtihon" make={() => S.shuffle(bank.q).slice(0, EXAM.n)} onDone={(r, n, s) => S.saveExam({ r, n, s, t: Date.now() })} />;
  return common({ bank, route, a, b, pre: "r" }) || <Hub bank={bank} />;
}

export function FanTest({ route }) {
  const [, a, b] = route.split("/");
  const { bank, err, retry } = useBank(S.loadFan);
  if (!bank) return <Wait err={err} retry={retry} />;
  const t = a === "mavzu" && bank.topics[b - 1];
  return <Bolim.Provider value="testlar">{t ? <Session key={route} title={`${b}-mavzu testi`} make={() => t.q} /> : common({ bank, route, a, b, pre: "" }) || <FanHub bank={bank} />}</Bolim.Provider>;
}

// Erkin haydash boʻlimining ikki rejimi va belgilar safari oynalari
import { lazy, Suspense, useMemo } from "react";
import GameView, { progress } from "./GameView.jsx";
import { safarLevel, SAFAR } from "./safar.js";
import { Belgi } from "./SafarUI.jsx";

const Shahar = lazy(() => import("./ErkinView.jsx"));
const Kutish = () => <div className="game-wrap grid place-items-center rounded-2xl bg-[#0b0e12] font-display uppercase tracking-wider text-white/70">Yuklanmoqda</div>;

function Tanlov() {
  const done = progress.get(), n = SAFAR.filter(s => done["safar-" + s.id]).length;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <a href="#/erkin/shahar" className="card saf-card"><b>1-rejim</b><h2>Andijonda erkin haydash</h2><p>Haqiqiy Andijon koʻchalari. Xohlagan tomonga yurasiz, mashinadan tushib piyoda yurasiz, boshqa mashinaga oʻtirasiz.</p><div className="saf-row">{["Malibu", "Tracker", "Traverse", "Damas"].map(x => <i key={x}>{x}</i>)}</div><span className="btn-main mt-auto">Shaharga chiqish</span></a>
      <a href="#/erkin/safar" className="card saf-card"><b>2-rejim</b><h2>Belgilar safari</h2><p>Yoʻlda belgilar birin-ketin uchraydi, suxandon qoidasini ovozda aytib boradi, vaziyat esa shu yerning oʻzida sodir boʻladi.</p><div className="saf-row">{["2.6", "3.20", "1.21", "4.2.1", "5.38"].map(c => <Belgi key={c} c={c} />)}</div><span className="btn-main mt-auto">{n ? `Davom etish: ${n} / ${SAFAR.length} safar` : "Safarni boshlash"}</span></a>
    </div>
  );
}

function Safarlar() {
  const done = progress.get();
  return (
    <>
      <h1 className="mb-1 font-display text-3xl font-extrabold uppercase sm:text-4xl">Belgilar safari</h1>
      <p className="mb-5 max-w-2xl text-fg2">Toʻrtta safar, {SAFAR.reduce((a, s) => a + s.b.length, 0)} ta belgi. Oʻzingiz haydaysiz yoki avtopilotni yoqib tomosha qilasiz. Har safar oxirida avtotest biletlaridan beshta savol.</p>
      <div className="grid gap-4 md:grid-cols-2">{SAFAR.map((s, i) => (
        <a key={s.id} href={"#/erkin/safar/" + (i + 1)} className="card saf-card"><b>{i + 1}-safar{done["safar-" + s.id] ? " · " + "★".repeat(done["safar-" + s.id]) : ""}</b><h2>{s.t}</h2><p>{s.s}. {(s.length / 1000).toFixed(1).replace(".", ",")} km.</p><div className="saf-row">{s.b.map(b => <Belgi key={b.c} c={b.c} arg={b.arg} />)}</div></a>))}
      </div>
    </>
  );
}

function Safar({ i }) {
  const level = useMemo(() => safarLevel(i), [i]);
  return <GameView key={i} level={level} onExit={() => { location.hash = "#/erkin/safar"; }} onNext={SAFAR[i + 1] ? () => { location.hash = "#/erkin/safar/" + (i + 2); } : null} />;
}

export default function Erkin({ route }) {
  const [, m, n] = route.split("/"), i = Math.min(SAFAR.length, +n || 0) - 1, yol = [["3D missiyalar", "#/missiyalar"], ["Erkin haydash", "#/erkin"], ...(m === "safar" && n ? [["Belgilar safari", "#/erkin/safar"]] : [])];
  return (
    <>
      {(m === "shahar" || m === "safar") && <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-fg3">{yol.map(([t, h]) => <span key={h} className="contents"><a href={h} className="hover:text-acc">{t}</a>/</span>)}<span>{m === "shahar" ? "Andijon" : i >= 0 ? SAFAR[i].t : "Belgilar safari"}</span></div>}
      {m === "shahar" ? <Suspense fallback={<Kutish />}><Shahar onExit={() => { location.hash = "#/erkin"; }} /></Suspense> : m === "safar" ? (i >= 0 ? <Safar i={i} /> : <Safarlar />) : <><h1 className="mb-5 font-display text-3xl font-extrabold uppercase sm:text-4xl">Erkin haydash</h1><Tanlov /></>}
    </>
  );
}

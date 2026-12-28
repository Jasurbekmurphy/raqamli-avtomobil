import { useEffect, useRef, useState } from "react";
import { Game } from "../game/Engine.js";
import { LEVELS } from "../game/levels.js";
import { signDataURL } from "../game/textures.js";
import { BHM, som } from "../data/fines.js";

const DEMO = {
  demo: true, length: 520, seed: 4, limit: 50,
  features: [
    { type: "oncoming", from: 0, to: 9999, every: 4 },
    { type: "crosswalk", d: 140, trigger: 70 },
    { type: "light", d: 300, phases: { g: 6, y: 3, r: 7 } },
    { type: "crosswalk", d: 430, trigger: 70, from: "left" }
  ]
};

function HeroScene() {
  const cv = useRef(null);
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const g = new Game(cv.current, DEMO, {});
    g.init().then(() => setOk(true)).catch(() => { });
    const io = new IntersectionObserver(([e]) => { if (!g.disposed && g.renderer) g.state = e.isIntersecting ? "drive" : "paused"; });
    io.observe(cv.current);
    return () => { io.disconnect(); g.dispose(); };
  }, []);
  return (
    <div className="absolute inset-0">
      <canvas ref={cv} className={`h-full w-full transition-opacity duration-1000 ${ok ? "opacity-100" : "opacity-0"}`} />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-bg to-transparent" />
    </div>
  );
}

const SIGNS = [["stop"], ["yield"], ["crosswalk"], ["speed", { n: 40 }], ["noOvertake"], ["railBarrier"], ["children"], ["main"]];

export default function Home() {
  return (
    <main>
      <section className="relative flex min-h-[92vh] items-center overflow-hidden bg-black">
        <HeroScene />
        <div className="relative mx-auto w-full max-w-7xl px-4 pb-20 pt-28">
          <div className="max-w-2xl reveal">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/40 px-3 py-1 text-xs font-bold uppercase tracking-[.2em] text-amber-300 backdrop-blur">
              <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" /> KM.17 · Avtomobillar servisi
            </div>
            <h1 className="font-display text-5xl font-extrabold uppercase leading-[.95] text-white sm:text-7xl">
              Yoʻl harakati qoidalari <span className="text-amber-400">va harakat xavfsizligi</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-white/80">
              Qoidani oʻqish yetmaydi — uni his qilish kerak. Har bir darsda 3D missiya: qizil chiroqqa oʻtsangiz, koʻndalang yoʻldan mashina keladi; piyodaga yoʻl bermasangiz — oqibatini koʻrasiz.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#/missiya/1" className="btn-main">▶ Birinchi missiya</a>
              <a href="#/mavzular" className="btn-ghost !border-white/25 !bg-white/10 !text-white">Mavzular</a>
              <a href="#/avtotest" className="btn-ghost !border-white/25 !bg-white/10 !text-white">Avtotest</a>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto -mt-12 max-w-7xl px-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[["105", "Mavzu", "#/mavzular"], ["105", "3D amaliy topshiriq", "#/missiyalar"], ["1550", "Avtotest savoli", "#/avtotest"], ["1 BHM", som(BHM), "#/jarimalar"]].map(([a, b, h]) => (
            <a key={b} href={h} className="card relative p-5 transition hover:-translate-y-0.5">
              <div className="font-display text-4xl font-extrabold text-acc">{a}</div>
              <div className="text-sm font-semibold text-fg2">{b}</div>
            </a>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20">
        <span className="lane-stripe" />
        <h2 className="mb-2 text-4xl font-extrabold uppercase">Xato — oqibat — tushuncha</h2>
        <p className="mb-8 max-w-2xl text-fg2">Avtotestdagi kabi: notoʻgʻri harakat qilsangiz, sahna toʻxtaydi va nima boʻlganini, qaysi qoida buzilganini va 2026-yilgi jarima miqdorini koʻrsatadi.</p>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ["🚦", "Qizil chiroqqa oʻtdingiz", "Koʻndalang yoʻldan kelgan avtomobil yon tomondan uradi. Jarima: 2 BHM."],
            ["🚸", "Piyodaga yoʻl bermadingiz", "Piyoda urilib ketadi. Jarima va jinoiy javobgarlik xavfi."],
            ["🚆", "Kesishmaga miltillovchi qizilda kirdingiz", "Poyezd 800 m da ham toʻxtay olmaydi."],
            ["⛔", "Uzluksiz chiziqni kesdingiz", "Qarshi tomondan yuk mashinasi — peshonama-peshona. 10 BHM."],
            ["📱", "Telefonga javob berdingiz", "Oldingi mashina tormozladi — siz koʻrmadingiz. 3 BHM."],
            ["👮", "Inspektorda toʻxtamadingiz", "Patrul avtomobili sirena bilan quvib yetadi."]
          ].map(([i, t, d]) => (
            <div key={t} className="card p-5">
              <div className="mb-2 text-3xl">{i}</div>
              <div className="mb-1 text-lg font-bold">{t}</div>
              <div className="text-sm text-fg3">{d}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-bg2/60">
        <div className="mx-auto max-w-7xl px-4 py-16">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div><span className="lane-stripe" /><h2 className="text-4xl font-extrabold uppercase">Missiyalar</h2></div>
            <a href="#/missiyalar" className="btn-ghost">Hammasi (105) →</a>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {LEVELS.slice(0, 8).map((l, i) => (
              <a key={l.id} href={`#/missiya/${l.id}`} className="card group flex items-center gap-3 p-4 transition hover:-translate-y-0.5">
                <img src={signDataURL(...SIGNS[i % SIGNS.length])} className="h-14 w-14 flex-none transition group-hover:scale-110" alt="" />
                <div><div className="text-xs font-bold uppercase tracking-wider text-acc">{l.id}-missiya</div><div className="font-bold leading-tight">{l.name}</div></div>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="card grid items-center gap-6 overflow-hidden p-6 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="mb-2 text-3xl font-extrabold uppercase">Yoʻl belgilari, YHQ boblari va jarimalar</h2>
            <p className="text-fg2">Vazirlar Mahkamasining 172-son qarori bilan tasdiqlangan YHQning 29 bobi, belgilar guruhlari va 2026-yil 1-sentabrdan amaldagi jarimalar kalkulyatori.</p>
            <div className="mt-4 flex flex-wrap gap-2"><a href="#/qoidalar" className="btn-main">Qoidalar</a><a href="#/jarimalar" className="btn-ghost">Jarimalar kalkulyatori</a></div>
          </div>
          <div className="grid grid-cols-4 gap-2">{SIGNS.map((s, i) => <img key={i} src={signDataURL(...s)} className="h-16 w-16" alt="" />)}</div>
        </div>
      </section>
    </main>
  );
}

import { lazy, Suspense, useEffect, useState } from "react";
import Home from "./pages/Home.jsx";
import { Missions, MissionPage, Rules, Page, Loading, Fines, Taqvim } from "./pages/Pages.jsx";
import { Contents, TopicMenu, SectionPage, GlossaryAll } from "./pages/Resource.jsx";

const Avto = lazy(() => import("./avto/Avto.jsx"));

export function useHash() {
  const [h, setH] = useState(() => location.hash.replace(/^#\/?/, ""));
  useEffect(() => {
    const on = () => { setH(location.hash.replace(/^#\/?/, "")); window.scrollTo({ top: 0 }); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return h;
}

const MENU = [
  ["Avtotest", "#/avtotest", /^avtotest$/],
  ["Fanlar", "../", /^fanlar$/],
  ["Mundarija", "#/mavzular", /^(mavzular|mavzu)$/],
  ["3D missiyalar", "#/missiyalar", /^(missiyalar|missiya)$/],
  ["Glossariy", "#/glossariy", /^glossariy$/],
  ["Yoʻl belgilari va YHQ", "#/qoidalar", /^qoidalar$/],
  ["Jarimalar", "#/jarimalar", /^jarimalar$/],
  ["Taqvim reja", "#/taqvim", /^taqvim$/]
];

function Logo() {
  return (
    <a href="#/" className="flex items-center gap-2.5">
      <span className="grid h-10 w-6 grid-rows-3 place-items-center rounded-md bg-neutral-900 py-1 shadow ring-1 ring-white/10">
        <i className="h-2.5 w-2.5 rounded-full bg-red-500" /><i className="h-2.5 w-2.5 rounded-full bg-amber-400" /><i className="h-2.5 w-2.5 rounded-full bg-green-500" />
      </span>
      <span className="leading-none">
        <span className="block font-display text-xl font-extrabold uppercase tracking-wide">YHQ · KM.17</span>
        <span className="block text-[11px] font-semibold uppercase tracking-[.18em] text-fg3">Yoʻl harakati xavfsizligi</span>
      </span>
    </a>
  );
}

function Nav({ route, dark, setDark }) {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  useEffect(() => { const on = () => setSolid(window.scrollY > 30); on(); window.addEventListener("scroll", on, { passive: true }); return () => window.removeEventListener("scroll", on); }, []);
  useEffect(() => setOpen(false), [route]);
  const head = route.split("/")[0];
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition ${solid || open ? "border-b border-line bg-bg/90 backdrop-blur-xl" : ""}`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
        <Logo />
        <nav className="ml-auto hidden items-center gap-1 lg:flex">
          {MENU.map(([t, h, re]) => <a key={h} href={h} className={`rounded-full px-3 py-2 text-[15px] font-semibold transition ${re.test(head) ? "bg-soft2 text-fg" : "text-fg2 hover:text-fg"}`}>{t}</a>)}
        </nav>
        <button onClick={() => setDark(!dark)} className="ml-auto grid h-10 w-10 place-items-center rounded-full border border-line bg-soft text-fg2 hover:text-acc lg:ml-2" title="Mavzu rangini almashtirish">{dark ? "☾" : "☀"}</button>
        <button onClick={() => setOpen(!open)} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-soft lg:hidden" aria-label="Menyu">☰</button>
      </div>
      {open && <nav className="grid gap-1 px-4 pb-4 lg:hidden">{MENU.map(([t, h]) => <a key={h} href={h} className="rounded-xl px-3 py-3 font-semibold hover:bg-soft2">{t}</a>)}</nav>}
    </header>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 text-sm text-fg3 md:grid-cols-3">
        <div><Logo /><p className="mt-3">TD 30711605 — Avtomobillar servisi. KM.17 «Yoʻl harakati qoidalari va harakat xavfsizligi» moduli boʻyicha raqamli taʼlim resursi.</p></div>
        <div>
          <div className="mb-2 font-bold text-fg">Rasmiy manbalar</div>
          <a className="block hover:text-acc" href="https://lex.uz/docs/-5953883" target="_blank" rel="noreferrer">Yoʻl harakati qoidalari (VMQ-172, 2022) — lex.uz</a>
          <a className="block hover:text-acc" href="https://lex.uz" target="_blank" rel="noreferrer">«Yoʻl harakati toʻgʻrisida»gi Qonun, MJtK — lex.uz</a>
          <p className="mt-2 text-xs">Qonunchilik oʻzgarib turadi: jarimalarni toʻlashdan oldin amaldagi tahririni tekshiring.</p>
        </div>
        <div>
          <div className="mb-2 font-bold text-fg">3D modellar</div>
          <p>Avtomobillar, binolar, odamlar: Kenney (Car Kit, City Kit, Mini Characters, Nature Kit) va Quaternius — CC0 litsenziya.</p>
          <a href="../" className="mt-2 inline-block hover:text-acc">← Barcha fanlar</a>
        </div>
      </div>
    </footer>
  );
}

export default function App() {
  const route = useHash();
  const [dark, setDark] = useState(() => localStorage.getItem("yhq_theme") !== "light");
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); localStorage.setItem("yhq_theme", dark ? "dark" : "light"); }, [dark]);
  const [head, a] = route.split("/");
  let page;
  if (!head) page = <Home />;
  else if (head === "mavzular") page = <Contents />;
  else if (head === "mavzu") page = route.split("/")[2] ? <SectionPage key={route} n={+a || 1} sid={route.split("/")[2]} /> : <TopicMenu n={+a || 1} />;
  else if (head === "glossariy") page = <GlossaryAll />;
  else if (head === "missiyalar") page = <Missions />;
  else if (head === "missiya") page = <MissionPage id={+a || 1} />;
  else if (head === "avtotest") page = <Avto route={route} />;
  else if (head === "qoidalar") page = <Rules />;
  else if (head === "jarimalar") page = <Fines />;
  else if (head === "taqvim") page = <Taqvim />;
  else page = <Home />;
  return (
    <>
      <div className="asphalt-bg" />
      <Nav route={route} dark={dark} setDark={setDark} />
      <div className="min-h-screen"><Suspense fallback={<Page><Loading /></Page>}>{page}</Suspense></div>
      <Footer />
    </>
  );
}

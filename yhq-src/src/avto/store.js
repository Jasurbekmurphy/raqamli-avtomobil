// Avtotest: savollar bazasi va natijalarni saqlash (localStorage, serversiz)
let bankP = null;
const json = f => fetch(`${import.meta.env.BASE_URL}avto/${f}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
const THEMES = [
  { k: "belgi", n: "Yoʻl belgilari" },
  { k: "navbat", n: "Chorrahada oʻtish navbati" },
  { k: "chorraha", n: "Chorraha qoidalari" },
  { k: "svetofor", n: "Svetofor ishoralari" },
  { k: "cop", n: "Tartibga soluvchi" },
  { k: "chiziq", n: "Yoʻl chiziqlari" },
  { k: "manyovr", n: "Manyovr va tasmalar" },
  { k: "tezlik", n: "Tezlik va toʻxtash masofasi" },
  { k: "quvib", n: "Quvib oʻtish" },
  { k: "toxtash", n: "Toʻxtash va toʻxtab turish" },
  { k: "piyoda", n: "Piyodalar, yoʻlovchilar, bekatlar" },
  { k: "temiryol", n: "Temir yoʻl kesishmasi" },
  { k: "magistral", n: "Avtomagistral, turar joy, qiyalik" },
  { k: "yoritish", n: "Yoritish asboblari" },
  { k: "ishora", n: "Ogohlantiruvchi ishoralar" },
  { k: "shatak", n: "Shatak, yuk va odam tashish, oʻrgatish" },
  { k: "nosozlik", n: "Nosozliklar va jihozlar" },
  { k: "velosiped", n: "Velosiped, moped, elektrosamokat" },
  { k: "haydovchi", n: "Haydovchi vazifalari va hujjatlar" },
  { k: "yth", n: "YTH va birinchi yordam" },
  { k: "umumiy", n: "Umumiy qoidalar va atamalar" },
  { k: "texnika", n: "Xavfsiz boshqarish texnikasi" }
];
const withCounts = q => { const c = {}; for (const x of q) c[x.t] = (c[x.t] || 0) + 1; return THEMES.map(t => ({ ...t, c: c[t.k] || 0 })).filter(t => t.c); };
const index = q => Object.fromEntries(q.map(x => [x.id, x]));
/* Avtotest: faqat imtihon biletlari (rasmiy.json, id "r…") */
export const loadBank = () => bankP ||= json("rasmiy").then(r => ({ q: r.q, themes: withCounts(r.q), tickets: r.tickets, by: index(r.q) })).catch(e => { bankP = null; throw e; });
/* Fan testlari: 105 mavzu testi (mavzu.json) va shu fan uchun tuzilgan umumiy biletlar (bank.json) */
let fanP = null;
export const loadFan = () => fanP ||= Promise.all([json("bank"), json("mavzu")]).then(([b, topics]) => {
  for (const t of topics) for (const q of t.q) { q.t = "m"; q.n = t.n; }
  return { q: b.q, themes: withCounts(b.q), tickets: b.tickets, topics, by: { ...index(b.q), ...index(topics.flatMap(t => t.q)) } };
}).catch(e => { fanP = null; throw e; });

const KEY = "yhq_avto1";
const empty = () => ({ xato: {}, stat: {}, bilet: {}, imt: [], belgi: {} });
let mem = null;
export function get() { if (mem) return mem; try { mem = { ...empty(), ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { mem = empty(); } return mem; }
function put() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* xotira yopiq: natija faqat shu seansda qoladi */ } }
if (typeof window !== "undefined") window.addEventListener("storage", e => { if (e.key === KEY) mem = null; });

export const NEED = 2; // xato roʻyxatidan chiqish uchun ketma-ket toʻgʻri javoblar soni
/* xato[id] = { n: necha marta xato, k: ketma-ket toʻgʻri, j: oxirgi xato javob matni, t: vaqt } ; stat[id] = [toʻgʻri, xato] */
export function answer(q, picked) {
  const m = get(), ok = picked === q.a, s = m.stat[q.id] || [0, 0];
  s[ok ? 0 : 1]++; m.stat[q.id] = s;
  const x = m.xato[q.id];
  if (!ok) m.xato[q.id] = { n: (x?.n || 0) + 1, k: 0, j: picked, t: Date.now() };
  else if (x) { x.k++; if (x.k >= NEED) delete m.xato[q.id]; }
  put(); return ok;
}
export const dropMistake = id => { delete get().xato[id]; put(); };
export function saveTicket(i, right, total) { const m = get(), b = m.bilet[i]; m.bilet[i] = { best: Math.max(b?.best || 0, right), last: right, total, t: Date.now() }; put(); }
export function saveExam(r) { const m = get(); m.imt = [r, ...m.imt].slice(0, 30); put(); }
/* Faqat bitta boʻlim natijalarini tozalaydi: avtotest (id "r…") yoki fan testlari */
export function reset(avto) {
  const m = get(), keep = o => Object.fromEntries(Object.entries(o).filter(([k]) => (k[0] === "r") !== avto));
  mem = { ...m, xato: keep(m.xato), stat: keep(m.stat), bilet: keep(m.bilet), imt: avto ? [] : m.imt }; put();
}
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

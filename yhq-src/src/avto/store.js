// Avtotest: savollar bazasi va natijalarni saqlash (localStorage, serversiz)
let bankP = null;
const json = f => fetch(`${import.meta.env.BASE_URL}avto/${f}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
/* rasmiy.json — imtihon biletlari (id "r…"), bank.json — qoʻshimcha savollar. main/tickets — rasmiy, more — qoʻshimcha biletlar */
export const loadBank = () => bankP ||= Promise.all([json("rasmiy"), json("bank")]).then(([r, b]) => {
  const q = [...r.q, ...b.q], c = {}; for (const x of q) c[x.t] = (c[x.t] || 0) + 1;
  const themes = [...b.themes, { k: "texnika", n: "Xavfsiz boshqarish texnikasi" }].map(t => ({ ...t, c: c[t.k] || 0 })).filter(t => t.c);
  return { q, main: r.q, themes, tickets: r.tickets, more: b.tickets, by: Object.fromEntries(q.map(x => [x.id, x])) };
}).catch(e => { bankP = null; throw e; });
let topicP = null;
export const loadTopics = () => topicP ||= fetch(`${import.meta.env.BASE_URL}avto/mavzu.json`).then(r => r.json()).catch(e => { topicP = null; throw e; });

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
export function reset() { mem = empty(); put(); }
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// O'zbekiston YHQ 1-ilovasidagi yo'l belgilari: har biri kod bilan SVG qilib chiziladi.
import { IC } from "./icons.js";

export const uz = s => String(s).replace(/([oOgG])['`‘’]/g, "$1ʻ").replace(/['`’]/g, "ʼ");
const RED = "#d5202a", BLU = "#1558a8", GRN = "#0b7a3b", YEL = "#ffcc00", BLK = "#15171a", W = "#fff";

const ic = (n, x, y, s, f = BLK, flip) => `<path d="${IC[n]}" fill="${f}" transform="translate(${flip ? x + s / 2 : x - s / 2} ${y - s / 2}) scale(${flip ? -s / 24 : s / 24} ${s / 24})"/>`;
const svg = (inner, w = 100, h = 100) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${inner}</svg>`;
const tri = inner => svg(`<path d="M50 6 L97 88 Q98 92 94 92 L6 92 Q2 92 3 88Z" fill="${RED}" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/><path d="M50 23 L83 81 L17 81Z" fill="#fff"/>${inner}`);
const ban = (inner, slash) => svg(`<circle cx="50" cy="50" r="48" fill="${RED}" stroke="#fff" stroke-width="1.5"/><circle cx="50" cy="50" r="37" fill="#fff"/>${inner}${slash ? `<path d="M24 24 L76 76" stroke="${RED}" stroke-width="7"/>` : ""}`);
const endc = inner => svg(`<circle cx="50" cy="50" r="48" fill="#fff"/><circle cx="50" cy="50" r="46" fill="none" stroke="#222" stroke-width="3"/><g opacity=".5">${inner}</g>${[-10, -5, 0, 5, 10].map(d => `<path d="M${18.5 + d + Math.abs(d) * .2} ${81.5 + d - Math.abs(d) * .2} L${81.5 + d - Math.abs(d) * .2} ${18.5 + d + Math.abs(d) * .2}" stroke="#222" stroke-width="2.4"/>`).join("")}`);
// yuk avtomobili tirkama bilan (yon koʻrinish)
const TRAIN = `<path d="M20 38 H42 V58 H20Z M16 58 H46 V62 H16Z M50 48 H82 V60 H50Z M44 58 H52 V61 H44Z" fill="${BLK}"/><path d="M22.5 41 H30 V48 H22.5Z" fill="#fff"/>${[23, 40, 57, 76].map(x => `<circle cx="${x}" cy="63" r="4.6" fill="${BLK}" stroke="#fff" stroke-width="1.5"/>`).join("")}`;
const blu = inner => svg(`<circle cx="50" cy="50" r="48" fill="${BLU}" stroke="#fff" stroke-width="2"/>${inner}`);
const inf = (inner, bg = BLU, w = 100, h = 100) => svg(`<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="7" fill="${bg}" stroke="#fff" stroke-width="2.5"/>${inner}`, w, h);
const srv = (n, k) => svg(`<rect x="8" y="2" width="84" height="106" rx="7" fill="${BLU}" stroke="#fff" stroke-width="2.5"/><rect x="18" y="14" width="64" height="64" fill="#fff"/>${typeof n === "string" && IC[n] ? ic(n, 50, 46, 52, k || BLK) : n}`, 100, 110);
const pl = (inner, w = 100, h = 50) => svg(`<rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" rx="4" fill="#fff" stroke="#111" stroke-width="2"/>${inner}`, w, h);
const T = (t, x, y, s, f = BLK, w = 800, a = "middle") => `<text x="${x}" y="${y}" font-family="Barlow Condensed,Arial Narrow,Arial" font-weight="${w}" font-size="${s}" fill="${f}" text-anchor="${a}">${t}</text>`;
const ln = (d, w = 7, c = BLK, x = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${x}/>`;
// yon koʻrinishdagi yuk mashinasi (3.15), ikki mashina oraligʻi (3.16) va avtobus old tomoni (5.9)
const yukYon = `<path d="M43 27 H73 V50 H43Z M25 50 V39 L30 30 H41 V50Z" fill="${BLK}"/><path d="M28.5 39 L32 33 H36 V39Z" fill="#fff"/><path d="M25 48 H73 V52 H25Z" fill="${BLK}"/>${[33, 67].map(x => `<circle cx="${x}" cy="53" r="4" fill="${BLK}" stroke="#fff" stroke-width="1.6"/>`).join("")}`;
const oraliq = `<path d="M15.5 42 H26 L37 54 V64 H16 Q12.6 54 15.5 42Z M84.5 43 L79 43 L72 53 H54 V64 H84 Q87.4 54 84.5 43Z" fill="${BLK}"/><path d="M75.5 53 L80 46 H84.5 V53Z" fill="#fff"/>${[28, 66].map(x => `<circle cx="${x}" cy="65" r="6" fill="${BLK}" stroke="#fff" stroke-width="2"/><circle cx="${x}" cy="65" r="2" fill="#fff"/>`).join("")}`;
const avtobusOld = (x, y, k, f = W, g = BLU) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-15 -19 Q-15 -22 -12 -22 H12 Q15 -22 15 -19 V15 H-15Z M-12 14 H-6 V21 H-12Z M6 14 H12 V21 H6Z M-19 -12 H-16.5 V-3 H-19Z M16.5 -12 H19 V-3 H16.5Z" fill="${f}"/><path d="M-11.5 -14 H11.5 V2 H-11.5Z M-8 -19.5 H8 V-16.5 H-8Z" fill="${g}"/><circle cx="-9.5" cy="8.5" r="2.6" fill="${g}"/><circle cx="9.5" cy="8.5" r="2.6" fill="${g}"/></g>`;
const cross = `<path d="M24 24 L76 76" stroke="${RED}" stroke-width="7"/>`;
// uchli yo'naltirgich: d — chiziq, (x,y,ang) — uch
const head = (x, y, a, s = 12, c = W) => `<path d="M0 ${-s} L${s * .95} ${s * .5} L${-s * .95} ${s * .5}Z" fill="${c}" transform="translate(${x} ${y}) rotate(${a})"/>`;
const up = (x, y1, y2, c = W, w = 9, s = 12) => ln(`M${x} ${y1} V${y2 + s * .4}`, w, c) + head(x, y2, 0, s, c);
const AR = {
  s: () => up(50, 82, 26), r: () => ln("M30 60 H66", 10, W) + head(70, 60, 90, 14) , l: () => ln("M70 60 H34", 10, W) + head(30, 60, -90, 14),
  r2: () => ln("M34 80 V52 H62", 10, W) + head(68, 52, 90, 14), l2: () => ln("M66 80 V52 H38", 10, W) + head(32, 52, -90, 14),
  sr: () => up(40, 82, 24, W, 8) + ln("M40 62 H64", 8, W) + head(68, 62, 90, 12), sl: () => up(60, 82, 24, W, 8) + ln("M60 62 H36", 8, W) + head(32, 62, -90, 12),
  lr: () => ln("M50 82 V52", 8, W) + ln("M30 52 H70", 8, W) + head(74, 52, 90, 12) + head(26, 52, -90, 12)
};
const uturn = (c, w = 8) => ln("M62 78 V42 A13 13 0 0 0 36 42 V60", w, c) + head(36, 66, 180, 12, c);
const carFront = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><path d="M-13 -2 L-9 -13 Q-8 -15 -6 -15 H6 Q8 -15 9 -13 L13 -2 Q15 0 15 3 V12 H10 V15 H6 V12 H-6 V15 H-10 V12 H-15 V3 Q-15 0 -13 -2Z"/><path d="M-9 -3 L-6.5 -11 H6.5 L9 -3Z" fill="#fff"/></g>`;
const truckFront = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><path d="M-14 -20 H14 V12 H11 V16 H6 V12 H-6 V16 H-11 V12 H-14Z"/><rect x="-10" y="-9" width="20" height="9" fill="#fff"/></g>`;
const ped = (x, y, s, c = BLK) => ic("walk", x, y, s, c);
const zebraW = (y = 74, c = BLK, x0 = 30, n = 5) => Array.from({ length: n }, (_, i) => `<rect x="${x0 + i * 9}" y="${y}" width="5" height="5" fill="${c}"/>`).join("");
const railX = "M20 20 L80 80 M80 20 L20 80";
// 1.3.1, 1.3.2: oq X, qizil hoshiya; koʻp izlisida pastda yana bitta "uy" chizigʻi
const crossb = double => { const y = double ? 0 : 10, P = `M50 ${36 + y} L88 ${15 + y} L95 ${27 + y} L62 ${45 + y} L95 ${63 + y} L88 ${75 + y} L50 ${54 + y} L12 ${75 + y} L5 ${63 + y} L38 ${45 + y} L5 ${27 + y} L12 ${15 + y}Z`, K = "M50 64 L95 89 L88 101 L50 80 L12 101 L5 89Z"; return svg([P, double ? K : ""].map(d => d && `<path d="${d}" fill="#fff" stroke="#fff" stroke-width="8" stroke-linejoin="round"/><path d="${d}" fill="#fff" stroke="${RED}" stroke-width="5" stroke-linejoin="round"/>`).join(""), 100, double ? 106 : 100); };
const near = (n, r) => svg(`<rect x="22" y="2" width="56" height="106" fill="#fff" stroke="#999"/>${Array.from({ length: n }, (_, i) => `<path d="M${r ? 22 : 78} ${100 - i * 32} L${r ? 78 : 22} ${72 - i * 32} v14 L${r ? 22 : 78} ${114 - i * 32}Z" fill="${RED}"/>`).join("")}`, 100, 110);
const city = (c, end) => `<path d="M10 40 V30 H16 V22 H24 V32 H30 V16 L35 10 L40 16 V28 H48 V20 H56 V40Z" fill="${c}"/>`;
const lanes = (arr, w) => inf(arr.map((f, i) => `<g transform="translate(${i * 50 - 25 + (w - arr.length * 50) / 2} 0)">${f}</g>`).join("") + arr.slice(1).map((_, i) => `<path d="M${(i + 1) * 50 + (w - arr.length * 50) / 2} 12 V88" stroke="#fff" stroke-width="2.5" stroke-dasharray="9 6"/>`).join(""), BLU, w, 100);
const A = {
  s: up(50, 86, 22, W, 6, 10), l: ln("M56 86 V48 H42", 6, W) + head(38, 48, -90, 10), r: ln("M44 86 V48 H58", 6, W) + head(62, 48, 90, 10),
  sl: up(56, 86, 22, W, 6, 9) + ln("M56 60 H42", 6, W) + head(38, 60, -90, 9), sr: up(44, 86, 22, W, 6, 9) + ln("M44 60 H58", 6, W) + head(62, 60, 90, 9),
  d: ln("M50 14 V72", 6, W) + head(50, 78, 180, 10), u: ln("M58 84 V40 A8 8 0 0 0 42 40 V56", 5, W) + head(42, 62, 180, 9)
};
const minor = (l, r) => `<path d="M50 32 L56 42 V78 H44 V42Z" fill="${BLK}"/>${l ? ln("M50 60 H27", 5) : ""}${r ? ln("M50 60 H73", 5) : ""}`;

export const GROUPS = { 1: "Ogohlantiruvchi", 2: "Imtiyoz", 3: "Taqiqlovchi", 4: "Buyuruvchi", 5: "Axborot-koʻrsatkich", 6: "Servis", 7: "Qoʻshimcha axborot" };
// [raqam, nomi, haydovchi uchun ma'nosi, chizma]
const D = [
  ["1.1", "Shlagbaumli temir yo'l kesishmasi", "Oldinda shlagbaum bilan jihozlangan temir yo'l kesishmasi bor.", () => tri(ln("M33 50 V78 M45 50 V78 M57 50 V78 M69 50 V78", 5) + ln("M28 57 H74 M28 70 H74", 5))],
  ["1.2", "Shlagbaumsiz temir yo'l kesishmasi", "Oldinda shlagbaumsiz temir yo'l kesishmasi bor: poyezd yo'qligiga o'zingiz ishonch hosil qiling.", () => tri(`<path d="M30 60 h12 v-9 h15 v9 h6 v-12 h6 v12 h3 v12 H30Z" fill="${BLK}"/><circle cx="38" cy="74" r="4.5"/><circle cx="50" cy="74" r="4.5"/><circle cx="63" cy="74" r="4.5"/><path d="M62 46 q-6 -8 -14 -6" stroke="#15171a" stroke-width="3" fill="none"/>`)],
  ["1.3.1", "Bir izli temir yo'l", "Shlagbaum bilan jihozlanmagan, bir izli temir yo'l kesishmasi oldiga qo'yiladi.", () => crossb(false)],
  ["1.3.2", "Ko'p izli temir yo'l", "Shlagbaumsiz, ikki va undan ortiq izli temir yo'l kesishmasi oldiga qo'yiladi.", () => crossb(true)],
  ["1.4.1", "Temir yo'l kesishmasiga yaqinlashuv", "Aholi punktidan tashqarida temir yo'l kesishmasiga yaqinlashayotganlik haqida qo'shimcha ogohlantiradi.", () => near(3, true)],
  ["1.5", "Tramvay yo'li bilan kesishuv", "Oldinda tramvay izlari bilan kesishuv bor.", () => tri(ic("tram", 50, 60, 36))],
  ["1.6", "Teng ahamiyatli yo'llar kesishuvi", "Oldinda teng ahamiyatli chorraha: o'ngdan kelayotganga yo'l beriladi.", () => tri(ln("M35 46 L65 76 M65 46 L35 76", 8))],
  ["1.7", "Aylanma harakatlanish bilan kesishuv", "Oldinda aylanma harakatli chorraha bor.", () => tri([0, 120, 240].map(a => `<g transform="rotate(${a} 50 62)">${ln("M50 49 A13 13 0 0 1 60.5 70", 4.5)}<path d="M0 -6 L6 4 L-6 4Z" fill="${BLK}" transform="translate(59 72) rotate(205)"/></g>`).join(""))],
  ["1.8", "Svetofor bilan tartibga solish", "Oldinda harakat svetofor bilan tartibga solinadigan joy bor.", () => tri(`<rect x="41" y="38" width="18" height="40" rx="3" fill="${BLK}"/><circle cx="50" cy="45" r="5" fill="#e01b24"/><circle cx="50" cy="58" r="5" fill="#f6c400"/><circle cx="50" cy="71" r="5" fill="#26a641"/>`)],
  ["1.9", "Ko'tarma ko'prik", "Oldinda ko'tarma ko'prik yoki sol bilan kesib o'tish joyi bor.", () => tri(`<path d="M24 78 V64 H40 L60 48 L63 52 L46 68 V78Z" fill="${BLK}"/><path d="M66 78 V64 H78 V78Z" fill="${BLK}"/>` + ln("M46 78 q3 -4 6 0 t6 0 t6 0", 2.5))],
  ["1.10", "Sohilga chiqish", "Yo'l daryo yoki suv havzasi qirg'og'iga chiqadi.", () => tri(`<g transform="rotate(22 48 56)">${ic("carside", 46, 54, 26)}</g><path d="M24 78 V66 H48 V78Z" fill="${BLK}"/>` + ln("M50 72 q4 -5 8 0 t8 0 t8 0 M50 78 q4 -5 8 0 t8 0 t8 0", 2.5))],
  ["1.11.1", "Xavfli burilish (o'ngga)", "Kichik radiusli yoki ko'rinishi cheklangan o'ngga burilish.", () => tri(ln("M42 78 V62 Q42 55 47 50 L58 39", 9))],
  ["1.11.2", "Xavfli burilish (chapga)", "Kichik radiusli yoki ko'rinishi cheklangan chapga burilish.", () => tri(ln("M58 78 V62 Q58 55 53 50 L42 39", 9))],
  ["1.12.1", "Xavfli burilishlar (birinchisi o'ngga)", "Ketma-ket xavfli burilishlar, birinchisi o'ngga.", () => tri(ln("M41 79 V65 L59 58 V40", 8, BLK, `stroke-linejoin="round"`))],
  ["1.12.2", "Xavfli burilishlar (birinchisi chapga)", "Ketma-ket xavfli burilishlar, birinchisi chapga.", () => tri(ln("M59 79 V65 L41 58 V40", 8, BLK, `stroke-linejoin="round"`))],
  ["1.13", "Tik nishablik", "Oldinda tik nishablik (pastga tushish). Neytral uzatmada harakatlanish taqiqlanadi.", (n = 12) => tri(`<path d="M31 61 L73 79 H31Z" fill="${BLK}"/>` + T(n + "%", 52, 58, 12.5))],
  ["1.14", "Tik balandlik", "Oldinda tik balandlik (yuqoriga ko'tarilish) bor.", (n = 12) => tri(`<path d="M69 61 L27 79 H69Z" fill="${BLK}"/>` + T(n + "%", 48, 58, 12.5))],
  ["1.15", "Sirpanchiq yo'l", "Qatnov qismi o'ta sirpanchiq: tezlikni kamaytiring, keskin manyovr qilmang.", () => tri(carFront(50, 53, .85, BLK) + ln("M43 66 q-8 6 0 12 M57 66 q-8 6 0 12", 3))],
  ["1.16", "Notekis yo'l", "Qatnov qismida o'nqir-cho'nqir joylar bor.", () => tri(`<path d="M24 78 V70 H30 Q38 54 46 70 H54 Q62 54 70 70 H76 V78Z" fill="${BLK}"/>`)],
  ["1.17", "Tosh otilishi xavfi", "G'ildirak ostidan shag'al, tosh otilib chiqishi mumkin.", () => tri(`<g>${ic("carside", 40, 66, 28)}</g><circle cx="60" cy="72" r="2.6"/><circle cx="66" cy="66" r="2.6"/><circle cx="60" cy="62" r="2.2"/><circle cx="68" cy="75" r="2.6"/><circle cx="72" cy="70" r="2"/>`)],
  ["1.18.1", "Yo'lning torayishi (ikki tomondan)", "Yo'l ikki tomondan torayadi.", () => tri(ln("M38 79 V67 L44 58 V44 M62 79 V67 L56 58 V44", 5.5))],
  ["1.18.2", "Yo'lning torayishi (o'ngdan)", "Yo'l o'ng tomondan torayadi.", () => tri(ln("M40 79 V44 M62 79 V67 L55 58 V44", 5.5))],
  ["1.18.3", "Yo'lning torayishi (chapdan)", "Yo'l chap tomondan torayadi.", () => tri(ln("M60 79 V44 M38 79 V67 L45 58 V44", 5.5))],
  ["1.19", "Ikki tomonlama harakatlanish", "Qarama-qarshi harakat boshlanadigan yo'l qismi.", () => tri(up(42, 78, 50, BLK, 5.5, 9) + ln("M58 44 V70", 5.5) + head(58, 73, 180, 9, BLK))],
  ["1.20", "Piyodalar o'tish joyi", "Oldinda piyodalar o'tish joyi bor.", () => tri(ped(50, 57, 32) + zebraW(74))],
  ["1.21", "Bolalar", "Maktab, bog'cha yaqini: yo'lga bolalar chiqib qolishi mumkin.", () => tri(ic("walk", 42, 60, 32) + ic("walk", 60, 64, 25))],
  ["1.22", "Velosiped yo'lkasi bilan kesishuv", "Oldinda velosiped yo'lkasi kesib o'tadi.", () => tri(ic("bike", 50, 62, 38))],
  ["1.23", "Ta'mirlash ishlari", "Yo'lda ta'mirlash ishlari olib borilmoqda.", () => tri(`<circle cx="45" cy="44" r="4.5"/>` + ln("M44 50 L41 63 L46 70 V79 M41 63 L33 78", 5.5) + ln("M44 53 L56 63 M42 58 L62 74", 3.5) + `<path d="M58 79 Q66 64 76 79Z" fill="${BLK}"/>`)],
  ["1.24", "Mol haydab o'tish", "Yo'lda chorva mollari chiqib qolishi mumkin.", () => tri(ic("cow", 50, 60, 36))],
  ["1.25.1", "Yovvoyi hayvonlar", "Yo'lga yovvoyi hayvonlar chiqib qolishi mumkin.", () => tri(`<path d="M30 58 Q42 52 54 55 L60 46 L58 40 L62 43 L64 37 L65 43 L70 45 L66 50 Q63 58 60 62 L64 72 L60 73 L55 64 L44 64 L38 76 L34 75 L37 64 Q32 62 30 58Z" fill="${BLK}"/>` + ln("M60 42 L55 34 M58 38 L52 38 M64 42 L68 34 M66 38 L72 37", 2))],
  ["1.26", "Toshlar tushishi", "Tosh ko'chishi, surilishi mumkin bo'lgan yo'l qismi.", () => tri(`<path d="M28 80 L34 44 L41 52 L43 62 L50 70 L52 80Z" fill="${BLK}"/><rect x="50" y="52" width="6" height="6" transform="rotate(20 53 55)"/><rect x="57" y="63" width="6" height="6" transform="rotate(40 60 66)"/><rect x="62" y="73" width="7" height="6" transform="rotate(10 65 76)"/>`)],
  ["1.27", "Yonlama shamol", "Kuchli yonlama shamol bo'lishi mumkin: rulni mahkam ushlang, tezlikni kamaytiring.", () => tri(ln("M38 80 V46", 4) + `<path d="M39 46 L68 52 V60 L39 64Z" fill="#fff" stroke="#15171a" stroke-width="2"/><path d="M39 46 l9 2 v14 l-9 2z M56 50 l7 1 v10 l-7 1z" fill="${BLK}"/>`)],
  ["1.28", "Pastlab uchuvchi samolyotlar", "Yaqinda aeroport: samolyotlar pastlab uchadi, kutilmagan kuchli shovqin bo'lishi mumkin.", () => tri(`<g transform="rotate(60 50 61)">${ic("plane", 50, 61, 34)}</g>`)],
  ["1.29", "Tunnel", "Sun'iy yoritilmagan yoki kirish qismi yomon ko'rinadigan tunnel: chiroqlarni yoqing.", () => tri(`<path d="M30 79 V62 A20 20 0 0 1 70 62 V79Z" fill="${BLK}"/><path d="M41 79 L48 60 H52 L59 79Z" fill="#fff"/>`)],
  ["1.30", "Boshqa xavf-xatarlar", "Boshqa belgilarda ko'zda tutilmagan xavf bor.", () => tri(`<path d="M44.5 38 H55.5 L53 66 H47Z" fill="${BLK}"/><circle cx="50" cy="73.5" r="5"/>`)],
  ["1.31", "Sun'iy yo'l notekisligi", "Oldinda tezlikni majburan kamaytirish uchun sun'iy notekislik (“yotgan politsiyachi”) bor.", () => tri(`<path d="M26 76 H34 Q50 54 66 76 H74 V79 H26Z" fill="${BLK}"/>`)],
  ["1.31.1", "Burilishning yo'nalishi (o'ngga)", "Ko'rinishi cheklangan burilishda harakat yo'nalishini ko'rsatadi.", () => svg(`<rect x="1" y="1" width="148" height="48" fill="${RED}" stroke="#fff"/>${[10, 45, 80, 115].map(x => `<path d="M${x} 5 L${x + 14} 25 L${x} 45 h11 L${x + 25} 25 L${x + 11} 5Z" fill="#fff"/>`).join("")}`, 150, 50)],
  ["1.31.3", "Burilishning yo'nalishi (T-simon chorraha)", "T-simon chorraha yoki yo'l ayrilishida harakat yo'nalishlarini ko'rsatadi.", () => svg(`<rect x="1" y="1" width="148" height="48" fill="${RED}" stroke="#fff"/>${[82, 114].map(x => `<path d="M${x} 5 L${x + 14} 25 L${x} 45 h11 L${x + 25} 25 L${x + 11} 5Z" fill="#fff"/><path d="M${150 - x} 5 L${136 - x} 25 L${150 - x} 45 h-11 L${125 - x} 25 L${139 - x} 5Z" fill="#fff"/>`).join("")}`, 150, 50)],
  ["1.32", "Tirbandlik", "Oldinda tirbandlik: aylanib o'tish yo'lini tanlash imkoniyati bor joyga qo'yiladi.", () => tri(carFront(50, 48, .55, BLK) + carFront(50, 60, .65, BLK) + carFront(50, 73, .75, BLK))],

  ["2.1", "Asosiy yo'l", "Tartibga solinmagan chorrahalarda oldin o'tish huquqini beradi.", () => svg(`<rect x="17" y="17" width="66" height="66" rx="5" transform="rotate(45 50 50)" fill="#fff" stroke="#333" stroke-width="1.5"/><rect x="27" y="27" width="46" height="46" transform="rotate(45 50 50)" fill="${YEL}"/>`)],
  ["2.2", "Asosiy yo'lning oxiri", "Asosiy yo'l tugadi, keyingi chorrahada ustunlik yo'q.", () => svg(`<rect x="17" y="17" width="66" height="66" rx="5" transform="rotate(45 50 50)" fill="#fff" stroke="#333" stroke-width="1.5"/><rect x="27" y="27" width="46" height="46" transform="rotate(45 50 50)" fill="${YEL}"/>${[-8, -3, 2, 7].map(d => `<path d="M${26 + d} ${70 + d} L${70 + d} ${26 + d}" stroke="#222" stroke-width="2.4"/>`).join("")}`)],
  ["2.3.1", "Ikkinchi darajali yo'l bilan kesishuv", "Siz asosiy yo'ldasiz, oldinda ikkinchi darajali yo'l kesib o'tadi.", () => tri(minor(1, 1))],
  ["2.3.2", "Ikkinchi darajali yo'l bilan tutashuv (o'ngdan)", "Siz asosiy yo'ldasiz, o'ngdan ikkinchi darajali yo'l tutashadi.", () => tri(minor(0, 1))],
  ["2.3.3", "Ikkinchi darajali yo'l bilan tutashuv (chapdan)", "Siz asosiy yo'ldasiz, chapdan ikkinchi darajali yo'l tutashadi.", () => tri(minor(1, 0))],
  ["2.4", "Yo'l bering!", "Kesib o'tilayotgan (asosiy) yo'ldagi transportga yo'l bering. Ular bo'lmasa, to'xtash shart emas.", () => svg(`<path d="M6 10 L94 10 Q98 10 97 14 L51 93 Q50 95 49 93 L3 14 Q2 10 6 10Z" fill="${RED}" stroke="#fff" stroke-width="1.5"/><path d="M20 21 H80 L50 73Z" fill="#fff"/>`)],
  ["2.5", "To'xtamasdan harakatlanish taqiqlangan", "To'xtash chizig'i oldida albatta to'xtang, keyin yo'l bering.", () => svg(`<path d="M30 2 H70 L98 30 V70 L70 98 H30 L2 70 V30Z" fill="#fff"/><path d="M31.5 5.5 H68.5 L94.5 31.5 V68.5 L68.5 94.5 H31.5 L5.5 68.5 V31.5Z" fill="${RED}"/>` + T("STOP", 50, 62, 33, W))],
  ["2.6", "Ro'para harakatlanishning ustunligi", "Tor joyda ro'paradan kelayotgan transportga yo'l bering.", () => ban(up(62, 74, 30, RED, 8, 12) + ln("M38 26 V62", 8) + head(38, 68, 180, 12, BLK))],
  ["2.7", "Ro'paradagi harakatlanishga nisbatan imtiyoz", "Tor joydan birinchi bo'lib siz o'tasiz.", () => inf(up(65, 82, 26, W, 9, 14) + ln("M35 20 V64", 9, RED) + head(35, 72, 180, 14, RED))],

  ["3.1", "Kirish taqiqlangan", "Barcha transport vositalarining shu tomondan kirishi taqiqlanadi.", () => svg(`<circle cx="50" cy="50" r="48" fill="${RED}" stroke="#fff" stroke-width="1.5"/><rect x="16" y="41" width="68" height="18" fill="#fff"/>`)],
  ["3.2", "Harakatlanish taqiqlangan", "Barcha transport vositalarining harakatlanishi taqiqlanadi.", () => ban("")],
  ["3.3", "Mexanik transport vositalarining harakatlanishi taqiqlangan", "Dvigatelli transport kirishi mumkin emas, velosiped mumkin.", () => ban(carFront(50, 51, 1.5, BLK))],
  ["3.4", "Yuk avtomobillarining harakatlanishi taqiqlangan", "To'liq vazni 3,5 t dan (yoki belgidagi vazndan) ortiq yuk avtomobillariga taqiq.", () => ban(ic("truck", 50, 50, 52, BLK, true))],
  ["3.5", "Mototsikl va elektromototsikllar harakatlanishi taqiqlangan", "Mototsikl va elektromototsikllar kirishi mumkin emas.", () => ban(ic("moto", 50, 50, 48))],
  ["3.6", "Traktorlar harakatlanishi taqiqlangan", "Traktor va o'ziyurar uskunalarga taqiq.", () => ban(ic("tractor", 50, 49, 48))],
  ["3.7", "Tirkama bilan harakatlanish taqiqlangan", "Yuk avtomobili va traktorlarning tirkama bilan harakati hamda shatakka olish taqiqlanadi.", () => ban(TRAIN)],
  ["3.8", "Ot-arava harakatlanishi taqiqlangan", "Ot-arava, otliqlar va poda haydash taqiqlanadi.", () => ban(ic("horse", 41, 49, 32, BLK, true) + `<circle cx="68" cy="59" r="8" fill="none" stroke="#15171a" stroke-width="3"/><path d="M52 50 H78 V44 H60Z" fill="${BLK}"/>`)],
  ["3.9", "Velosipedda harakatlanish taqiqlangan", "Velosiped va mopedda harakatlanish taqiqlanadi.", () => ban(ic("bike", 50, 50, 52))],
  ["3.10", "Piyodaning harakatlanishi taqiqlangan", "Belgi qaysi tomonga o'rnatilgan bo'lsa, o'sha tomonda piyodalar yurishi taqiqlanadi.", () => ban(ped(50, 50, 50), true)],
  ["3.11", "Vazn cheklangan", "Haqiqiy umumiy vazni belgidagidan ortiq transportga taqiq.", (a) => ban(T((a || 7) + "t", 50, 64, 40))],
  ["3.12", "O'qqa tushadigan og'irlik cheklangan", "Biror o'qiga tushadigan haqiqiy og'irlik belgidagidan ortiq bo'lsa, taqiq.", () => ban(T("6t", 50, 52, 32) + ln("M34 66 H66", 4) + `<rect x="28" y="57" width="7" height="18" rx="2"/><rect x="65" y="57" width="7" height="18" rx="2"/>`)],
  ["3.13", "Cheklangan balandlik", "Gabarit balandligi (yuk bilan yoki yuksiz) belgidagidan ortiq transportga taqiq.", () => ban(T("3,5m", 50, 60, 27) + `<path d="M50 32 L42 20 H58Z M50 68 L42 80 H58Z" fill="${BLK}"/>`)],
  ["3.14", "Cheklangan kenglik", "Gabarit kengligi belgidagidan ortiq transportga taqiq.", (t = "2,2") => ban(T(t, 50, 55, 26) + T("m", 50, 71, 17) + `<path d="M29 50 L18 42 V58Z M71 50 L82 42 V58Z" fill="${BLK}"/>`)],
  ["3.15", "Cheklangan uzunlik", "Uzunligi (tarkib bilan) belgidagidan ortiq transportga taqiq.", () => ban(yukYon + T("10", 50, 72, 19) + T("m", 50, 81, 10) + `<path d="M26 66 L37 59 V73Z M74 66 L63 59 V73Z" fill="${BLK}"/>`)],
  ["3.16", "Eng kam oraliq", "Oldingi transportgacha belgidagidan kam masofada yurish taqiqlanadi.", () => ban(oraliq + T("70", 46, 36, 18) + T("m", 62, 36, 13))],
  ["3.17.1", "Bojxona", "Bojxona (nazorat punkti) oldida to'xtamasdan o'tish taqiqlanadi.", () => ban(T("BOJXONA", 50, 44, 12.5) + ln("M16 51 H84", 4) + T("CUSTOMS", 50, 66, 12.5))],
  ["3.17.2", "Xavf-xatar", "Avariya, yong'in va shu kabilar tufayli istisnosiz hamma transportning harakati taqiqlanadi.", () => ban(T("XAVF", 50, 44, 18) + ln("M16 51 H84", 4) + T("DANGER", 50, 67, 14.5))],
  ["3.18.1", "O'ngga burilish taqiqlangan", "Shu chorrahada o'ngga burilish mumkin emas.", () => ban(ln("M36 74 V48 H58", 8) + head(64, 48, 90, 12, BLK), true)],
  ["3.18.2", "Chapga burilish taqiqlanadi", "Shu chorrahada chapga burilish mumkin emas (qayrilib olish taqiqlanmaydi).", () => ban(ln("M64 74 V48 H42", 8) + head(36, 48, -90, 12, BLK), true)],
  ["3.19", "Qayrilish taqiqlangan", "Qayrilib olish mumkin emas (chapga burilish taqiqlanmaydi).", () => ban(uturn(BLK), true)],
  ["3.20", "Quvib o'tish taqiqlangan", "Soatiga 40 km dan sekin yurayotgan yakka transportdan boshqasini quvib o'tish taqiqlanadi.", () => ban(carFront(34, 51, 1.05, RED) + carFront(66, 51, 1.05, BLK))],
  ["3.21", "Quvib o'tish taqiqlangan hududning oxiri", "3.20 belgisining ta'siri tugadi.", () => endc(carFront(34, 51, 1.05, BLK) + carFront(66, 51, 1.05, BLK))],
  ["3.22", "Yuk avtomobillarida quvib o'tish taqiqlangan", "To'liq vazni 3,5 t dan ortiq yuk avtomobillariga quvib o'tish taqiqlanadi.", () => ban(truckFront(34, 53, 1, RED) + carFront(66, 53, 1, BLK))],
  ["3.23", "Yuk avtomobillarida quvib o'tish taqiqlangan hududning oxiri", "3.22 belgisining ta'siri tugadi.", () => endc(truckFront(34, 53, 1, BLK) + carFront(66, 53, 1, BLK))],
  ["3.24", "Yuqori tezlik cheklangan", "Belgidagidan yuqori tezlikda harakatlanish taqiqlanadi.", (n = 40) => ban(T(n, 50, n > 99 ? 64 : 66, n > 99 ? 38 : 46))],
  ["3.25", "Yuqori tezlik cheklangan hududning oxiri", "3.24 belgisidagi tezlik cheklovi tugadi.", (n = 40) => endc(T(n, 50, 66, 46))],
  ["3.26", "Tovush moslamalaridan foydalanish taqiqlangan", "YTH ning oldini olish hollaridan tashqari signal chalish taqiqlanadi.", () => ban(`<path d="M22 46 H48 L66 34 Q74 50 66 66 L48 54 H40 V62 H32 V54 H22Z" fill="${BLK}"/>`, true)],
  ["3.27", "To'xtash taqiqlangan", "To'xtash ham, to'xtab turish ham taqiqlanadi.", () => svg(`<circle cx="50" cy="50" r="48" fill="${RED}" stroke="#fff" stroke-width="1.5"/><circle cx="50" cy="50" r="39" fill="${BLU}"/><path d="M22 22 L78 78 M78 22 L22 78" stroke="${RED}" stroke-width="9"/>`)],
  ["3.28", "To'xtab turish taqiqlangan", "To'xtab turish taqiqlanadi, qisqa to'xtash (yo'lovchi olish-tushirish) mumkin.", () => svg(`<circle cx="50" cy="50" r="48" fill="${RED}" stroke="#fff" stroke-width="1.5"/><circle cx="50" cy="50" r="39" fill="${BLU}"/><path d="M22 22 L78 78" stroke="${RED}" stroke-width="9"/>`)],
  ["3.29", "Oyning toq kunlarida to'xtab turish taqiqlangan", "Toq sanalarda (1, 3, 5…) belgi tomonida to'xtab turish taqiqlanadi.", () => svg(`<circle cx="50" cy="50" r="48" fill="${RED}" stroke="#fff" stroke-width="1.5"/><circle cx="50" cy="50" r="39" fill="${BLU}"/><path d="M22 22 L78 78" stroke="${RED}" stroke-width="9"/><path d="M47 30 h7 v40 h-7z" fill="#fff"/>`)],
  ["3.30", "Oyning juft kunlarida to'xtab turish taqiqlangan", "Juft sanalarda (2, 4, 6…) belgi tomonida to'xtab turish taqiqlanadi.", () => svg(`<circle cx="50" cy="50" r="48" fill="${RED}" stroke="#fff" stroke-width="1.5"/><circle cx="50" cy="50" r="39" fill="${BLU}"/><path d="M22 22 L78 78" stroke="${RED}" stroke-width="9"/><path d="M40 30 h7 v40 h-7z M54 30 h7 v40 h-7z" fill="#fff"/>`)],
  ["3.31", "Barcha cheklovlarning oxiri", "Bir vaqtda amal qilayotgan bir nechta cheklov tugaydi.", () => endc("")],
  ["3.32", "Xavfli yuk tashiyotgan transport vositasining harakati taqiqlangan", "“Xavfli yuk” belgisi bor transportga taqiq.", () => ban(`<rect x="22" y="36" width="38" height="24" fill="#f58220"/><path d="M62 42 h10 l6 8 v10 H62Z" fill="${BLK}"/><circle cx="34" cy="64" r="5"/><circle cx="68" cy="64" r="5"/>`)],
  ["3.33", "Portlovchi va tez alangalanuvchi yuk tashiyotgan transport harakati taqiqlangan", "Portlovchi va tez alangalanuvchi yuk bilan kirish mumkin emas.", () => ban(`<rect x="22" y="44" width="38" height="16" fill="${RED}"/><path d="M62 44 h10 l6 7 v9 H62Z" fill="${BLK}"/><circle cx="34" cy="64" r="5"/><circle cx="68" cy="64" r="5"/>` + ic("fire", 41, 34, 20, RED))],
  ["3.34", "Individual harakatlanish vositalarini boshqarish taqiqlangan", "Elektrosamokat va shu kabilarda yurish mumkin emas.", () => ban(ic("scooter", 50, 50, 50))],

  ["4.1.1", "Harakatlanish to'g'riga", "Faqat to'g'riga harakatlanishga ruxsat.", () => blu(AR.s())],
  ["4.1.2", "Harakatlanish o'ngga", "Faqat o'ngga harakatlanishga ruxsat.", () => blu(AR.r2())],
  ["4.1.3", "Harakatlanish chapga", "Faqat chapga burilish va qayrilib olishga ruxsat.", () => blu(AR.l2())],
  ["4.1.4", "Harakatlanish to'g'riga yoki o'ngga", "To'g'riga yoki o'ngga; chapga va orqaga mumkin emas.", () => blu(AR.sr())],
  ["4.1.5", "Harakatlanish to'g'riga yoki chapga", "To'g'riga, chapga va qayrilib olishga ruxsat.", () => blu(AR.sl())],
  ["4.1.6", "Harakatlanish o'ngga yoki chapga", "To'g'riga yurish mumkin emas; chapga ruxsat qayrilib olishga ham ruxsat beradi.", () => blu(AR.lr())],
  ["4.2.1", "To'siqni chapdan aylanib o'tish", "To'siqni faqat chap tomondan aylanib o'ting.", () => blu(`<g transform="rotate(-135 50 50)">${up(50, 82, 20)}</g>`)],
  ["4.2.2", "To'siqni o'ngdan aylanib o'tish", "To'siqni faqat o'ng tomondan aylanib o'ting.", () => blu(`<g transform="rotate(135 50 50)">${up(50, 82, 20)}</g>`)],
  ["4.2.3", "To'siqni o'ngdan yoki chapdan aylanib o'tish", "Har ikki tomondan aylanib o'tish mumkin.", () => blu(ln("M50 20 V40 M50 38 L30 64 M50 38 L70 64", 8, W) + head(28, 68, -143, 12) + head(72, 68, 143, 12))],
  ["4.3", "Aylanma harakatlanish", "Ko'rsatkich yo'nalishida (soat miliga teskari) aylana bo'ylab harakatlaning.", () => blu([0, 120, 240].map(a => `<g transform="rotate(${a} 50 50)">${ln("M69 36 A24 24 0 0 0 36 30", 8, W)}${head(33, 33, -128, 11)}</g>`).join(""))],
  ["4.4", "Yengil avtomobillar harakati", "Yengil avtomobil, avtobus, mototsikl va 3,5 t gacha yuk avtomobillariga ruxsat.", () => blu(carFront(50, 51, 1.7, W).replace(/#fff"\/><\/g>/, `${BLU}"/></g>`))],
  ["4.5", "Velosiped yo'lkasi", "Faqat velosiped va individual harakatlanish vositalari uchun (trotuar bo'lmasa piyodalar ham).", () => blu(ic("bike", 50, 50, 62, W))],
  ["4.6", "Piyodalar yo'lkasi", "Faqat piyodalar yurishiga ruxsat.", () => blu(ped(50, 50, 64, W))],
  ["4.6.1", "Piyodalar, velosipedchilar va individual harakatlanish vositalarining birgalikdagi yo'lagi", "Piyoda va velosipedchilar bitta yo'lakda birga harakatlanadi.", () => blu(ped(50, 30, 38, W) + ln("M8 50 H92", 3, W) + ic("bike", 50, 70, 38, W))],
  ["4.7", "Eng kam tezlik", "Faqat belgidagi yoki undan yuqori tezlikda harakatlaning.", (a) => blu(T(a || "50", 50, 67, 50, W))],
  ["4.8", "Eng kam tezlik belgilangan yo'lning oxiri", "Eng kam tezlik talabi tugadi.", () => blu(T("50", 50, 67, 50, W) + `<path d="M20 80 L80 20" stroke="${RED}" stroke-width="8"/>`)],
  ["4.9.1", "Xavfli yuk tashiyotgan transport harakat yo'nalishi (to'g'riga)", "“Xavfli yuk” transportiga faqat ko'rsatilgan yo'nalishda ruxsat.", () => blu(`<rect x="20" y="56" width="40" height="18" fill="#f58220"/><path d="M62 60 h9 l7 7 v9 H62Z" fill="#fff"/><circle cx="32" cy="77" r="5" fill="#fff"/><circle cx="68" cy="77" r="5" fill="#fff"/>` + up(50, 50, 16, W, 7, 10))],

  ["5.1", "Avtomagistral", "Avtomagistralda harakatlanish tartibi amal qiladi: orqaga yurish, qayrilib olish, to'xtash taqiqlanadi.", () => inf(`<path d="M36 90 L45 14 H48 L46 90Z M64 90 L55 14 H52 L54 90Z" fill="#fff"/><path d="M20 38 H80 V46 H20Z" fill="#fff"/>`, GRN)],
  ["5.2", "Avtomagistralning oxiri", "Avtomagistral tartibi tugadi.", () => inf(`<path d="M36 90 L45 14 H48 L46 90Z M64 90 L55 14 H52 L54 90Z" fill="#fff"/><path d="M20 38 H80 V46 H20Z" fill="#fff"/><path d="M8 92 L92 8" stroke="${RED}" stroke-width="7"/>`, GRN)],
  ["5.3", "Avtomobillar uchun mo'ljallangan yo'l", "Faqat avtomobil, avtobus, mototsikl va mopedlar harakatlanadigan yo'l.", () => inf(carFront(50, 50, 2, W).replace(/#fff"\/><\/g>/, `${BLU}"/></g>`))],
  ["5.5", "Bir tomonlama harakatli yo'l", "Butun kenglik bo'yicha hamma bir yo'nalishda harakatlanadi.", () => inf(up(50, 88, 18, W, 15, 21))],
  ["5.6", "Bir tomonlama harakatli yo'lning oxiri", "Bir tomonlama harakat tugadi, ro'paradan transport chiqishi mumkin.", () => inf(up(50, 88, 18, W, 15, 21) + `<path d="M8 92 L92 8" stroke="${RED}" stroke-width="7"/>`)],
  ["5.7.1", "Bir tomonlama harakatli yo'lga chiqish", "Kesishayotgan yo'lda harakat faqat ko'rsatkich tomonga.", () => inf(ln("M14 25 H112", 13, W) + head(122, 25, 90, 17), BLU, 150, 50)],
  ["5.8.1", "Tasmalar bo'yicha harakat yo'nalishi", "Har bir tasmadan faqat ko'rsatilgan yo'nalishda harakatlanish mumkin.", () => lanes([A.l, A.s, A.sr], 160)],
  ["5.8.3", "Tasmaning boshlanishi", "Sekinlashish yoki balandlikdagi qo'shimcha tasma boshlanadi.", () => inf(up(36, 86, 18, W, 6, 10) + ln("M36 66 Q64 58 64 44 V28", 6, W) + head(64, 20, 0, 10))],
  ["5.8.5", "Tasma oxiri", "Qo'shimcha yoki tezlanish tasmasi tugaydi.", () => inf(up(36, 86, 18, W, 6, 10) + ln("M66 86 V62 Q66 50 40 46", 6, W))],
  ["5.9", "Yo'nalishli transport vositalari uchun mo'ljallangan tasma", "Bu tasmada boshqa transport harakatlanishi va to'xtashi mumkin emas.", () => inf(up(50, 47, 19, W, 9, 14) + avtobusOld(50, 72, .92))],
  ["5.10.1", "Yo'nalishli transport uchun alohida tasmasi bor yo'l", "Yo'nalishli transport umumiy oqimga qarshi, ajratilgan tasmada yuradi.", () => inf(avtobusOld(27, 31, .8) + ln("M27 53 V74", 8, W) + head(27, 79, 180, 13) + ln("M50 6 V94", 3, W) + up(74, 90, 22, W, 9, 14))],
  ["5.11.1", "Qayrilib olish joyi", "Shu joyda qayrilib olish mumkin, chapga burilish taqiqlanadi.", () => inf(uturn(W, 9))],
  ["5.12", "Avtobus va (yoki) trolleybus to'xtash joyi", "Avtobus bekati: 15 metrdan yaqinda to'xtash taqiqlanadi (yo'lovchi olish-tushirish mustasno).", () => srv("busside")],
  ["5.13", "Tramvay to'xtash joyi", "Tramvay bekati: yo'lovchilarga yo'l bering.", () => srv("tram")],
  ["5.14", "Yo'nalishsiz taksilar to'xtab turish joyi", "Taksilar to'xtab turadigan joy.", () => srv(`<rect x="18" y="14" width="64" height="64" fill="${BLU}"/>` + T("T", 50, 72, 70, W))],
  ["5.15", "To'xtab turish joyi", "Avtomobillar to'xtab turishi uchun ajratilgan joy.", () => inf(T("P", 50, 78, 82, W))],
  ["5.15.1", "Pullik to'xtab turish joyi", "Pullik avtoturargoh.", () => inf(T("P", 38, 74, 72, W) + `<circle cx="72" cy="66" r="15" fill="#fff"/>` + T("so'm", 72, 70, 12, BLU))],
  ["5.15.4", "Elektr quvvatlashli avtomobil qo'yish joyi", "Elektromobil quvvatlanadigan to'xtab turish joyi.", () => inf(T("P", 34, 74, 70, W) + ic("ev", 70, 60, 38, W))],
  ["5.16.1", "Piyodalar o'tish joyi", "Piyodalar o'tish joyi: qatnov qismidagi piyodani o'tkazib yuboring.", () => inf(`<path d="M50 12 L92 88 H8Z" fill="#fff"/>` + ped(50, 58, 38) + zebraW(78, BLK, 28))],
  ["5.17.1", "Piyodalarning yer ostidan o'tish joyi", "Yer osti o'tish joyi.", () => inf(ln("M14 30 H28 V42 H40 V54 H52 V66 H88", 6, W) + ped(66, 34, 40, W))],
  ["5.17.3", "Piyodalarning yer ustidan o'tish joyi", "Yer usti (ko'prik) o'tish joyi.", () => inf(ln("M14 84 H28 V72 H40 V60 H52 V48 H88", 6, W) + ped(32, 36, 40, W))],
  ["5.18", "Tavsiya etilgan tezlik", "Yo'lning shu qismida tavsiya etilgan tezlik.", () => inf(T("50", 50, 70, 58, W))],
  ["5.19.1", "Oxiri berk yo'l", "Yo'lning oxiri berk.", () => inf(ln("M50 88 V34", 13, W) + `<rect x="24" y="18" width="52" height="15" fill="${RED}" stroke="#fff" stroke-width="2"/>`)],
  ["5.22", "Aholi punktining boshlanishi", "Aholi punktidagi tartib boshlanadi: tezlik cheklovi va boshqa talablar amal qiladi.", () => svg(`<rect x="1.5" y="1.5" width="157" height="47" rx="4" fill="#fff" stroke="#222" stroke-width="2.5"/>` + T("QO'QON".replace("'", "ʻ"), 80, 36, 32), 160, 50)],
  ["5.23", "Aholi punktining oxiri", "Aholi punktidagi harakat tartibi bekor bo'ladi.", () => svg(`<rect x="1.5" y="1.5" width="157" height="47" rx="4" fill="#fff" stroke="#222" stroke-width="2.5"/>` + T("QOʻQON", 80, 36, 32) + `<path d="M6 45 L154 5" stroke="${RED}" stroke-width="6"/>`, 160, 50)],
  ["5.24", "Aholi punktining boshlanishi (ko'k)", "Aholi punktidagi harakat tartibi bu yo'lda amal qilmaydi.", () => inf(T("RISHTON", 80, 36, 30, W), BLU, 160, 50)],
  ["5.27", "Masofalar ko'rsatkichi", "Yo'nalishdagi aholi punktlarigacha masofa (km).", () => inf(T("Qoʻqon", 12, 32, 22, W, 700, "start") + T("12", 148, 32, 22, W, 700, "end") + T("Toshkent", 12, 62, 22, W, 700, "start") + T("228", 148, 62, 22, W, 700, "end"), BLU, 160, 76)],
  ["5.29.1", "Yo'l raqami", "Yo'lga berilgan raqam.", () => inf(T("A373", 60, 36, 32, W), GRN, 120, 50)],
  ["5.33", "To'xtash chizig'i", "Taqiqlovchi ishorada transport to'xtaydigan joy.", () => svg(`<rect x="1.5" y="1.5" width="117" height="47" rx="4" fill="#fff" stroke="#222" stroke-width="2"/>` + T("STOP", 60, 37, 34), 120, 50)],
  ["5.35", "Reversiv harakatlanish", "Tasmalarda harakat yo'nalishi qarama-qarshi tomonga o'zgarishi mumkin bo'lgan yo'l boshlanadi.", () => inf(up(28, 86, 18, W, 7, 11) + ln("M52 28 V72", 7, W) + head(52, 20, 0, 11) + head(52, 80, 180, 11) + ln("M76 14 V74", 7, W) + head(76, 82, 180, 11))],
  ["5.38", "Turar joy dahasi", "Piyodalar qatnov qismida ham yurishi mumkin va imtiyozga ega; tezlik 20 km/soat dan oshmasin.", () => inf(`<path d="M14 84 V44 L30 30 L46 44 V84Z" fill="#fff"/><rect x="25" y="52" width="10" height="12" fill="${BLU}"/>` + ic("walk", 64, 40, 32, W) + ic("walk", 84, 48, 22, W) + ic("carside", 76, 76, 32, W), BLU, 110, 100)],
  ["5.39", "Turar joy dahasining oxiri", "Turar joy dahasidagi tartib tugadi: chiqishda hammaga yo'l bering.", () => inf(`<path d="M14 84 V44 L30 30 L46 44 V84Z" fill="#fff"/><rect x="25" y="52" width="10" height="12" fill="${BLU}"/>` + ic("walk", 64, 40, 32, W) + ic("walk", 84, 48, 22, W) + ic("carside", 76, 76, 32, W) + `<path d="M8 92 L102 8" stroke="${RED}" stroke-width="7"/>`, BLU, 110, 100)],
  ["5.41", "Foto va video qayd etish", "Qoidalarga rioya etilishi statsionar elektron qurilmalar bilan nazorat qilinadi.", () => inf(ic("cctv", 50, 50, 66, W))],
  ["5.42", "Qizil chiroqda o'ngga harakatlanish", "Qizil ishorada, hammaga yo'l bergan holda, o'ngga burilish mumkin.", () => svg(`<rect x="2" y="2" width="96" height="96" rx="7" fill="#fff" stroke="#222" stroke-width="2"/>` + ln("M36 80 V50 H58", 12, GRN) + head(66, 50, 90, 17, GRN))],
  ["5.43", "Radar", "Tezlik radar bilan nazorat qilinayotgan joygacha 250-500 metr qolganini bildiradi.", () => inf(`<path d="M22 58 h36 v-16 l22 -14 v44 l-22 -14" fill="#fff"/><rect x="18" y="38" width="42" height="24" rx="3" fill="#fff"/>` + T("RADAR", 50, 88, 18, W))],
  ["5.44", "Velosipedchilar va individual harakatlanish vositalari uchun tasma", "Faqat velosiped va individual harakatlanish vositalari uchun tasma.", () => inf(ic("bike", 50, 34, 46, W) + up(50, 92, 58, W, 7, 11))],
  ["5.46", "Maktab", "Maktab yoki maktabgacha ta'lim tashkiloti oldi: 300 m doirasida tezlik 30 km/soat dan oshmasin.", () => svg(`<rect x="2" y="2" width="96" height="96" rx="7" fill="#d7f205" stroke="#222" stroke-width="2"/>` + ic("walk", 38, 44, 42) + ic("walk", 65, 50, 32) + T("MAKTAB", 50, 90, 20))],

  ["6.1", "Tibbiy yordam ko'rsatish joyi", "Yaqinda birinchi tibbiy yordam ko'rsatiladi.", () => srv(`<path d="M44 24 h12 v16 h16 v12 H56 v16 H44 V52 H28 V40 h16z" fill="${RED}"/>`)],
  ["6.2", "Shifoxona", "Yaqinda shifoxona bor.", () => srv(ic("bed", 50, 54, 50) + `<path d="M46 18 h8 v6 h6 v8 h-6 v6 h-8 v-6 h-6 v-8 h6z" fill="${RED}"/>`)],
  ["6.3.1", "Avtomobillarga yonilg'i quyish shoxobchasi", "Yonilg'i quyish shoxobchasi.", () => srv("fuel")],
  ["6.3.3", "Elektromobillarni quvvatlash shoxobchasi", "Elektromobil quvvatlash joyi.", () => srv("ev")],
  ["6.4", "Avtomobillarga texnik xizmat ko'rsatish joyi", "Texnik xizmat ko'rsatish ustaxonasi.", () => srv("wrench")],
  ["6.5", "Avtomobillarni yuvish joyi", "Avtomobil yuvish joyi.", () => srv("carwash")],
  ["6.6", "Telefon", "Telefon bor joy.", () => srv("phone")],
  ["6.7", "Oshxona", "Ovqatlanish joyi.", () => srv("food")],
  ["6.8", "Ichimlik suvi", "Ichimlik suvi bor joy.", () => srv("water")],
  ["6.9", "Mehmonxona yoki motel", "Tunash joyi: mehmonxona yoki motel.", () => srv("bed")],
  ["6.10", "Kemping", "Chodir tikib dam olish joyi.", () => srv("tent")],
  ["6.11", "Dam olish joyi", "Dam olish maydonchasi; avtomagistralda ham to'xtash mumkin bo'lgan joy.", () => srv("tree")],
  ["6.12", "YPX maskani", "Yo'l-patrul xizmati maskani.", () => srv(T("YPX", 50, 56, 32))],
  ["6.14", "Hojatxona", "Hojatxona bor joy.", () => srv(ic("male", 38, 46, 44) + ic("female", 62, 46, 44))],
  ["6.15", "Chiqindi yig'ish joyi", "Chiqindi tashlash joyi.", () => srv("trash")],
  ["6.16", "Cho'milish havzasi", "Cho'milish mumkin bo'lgan joy.", () => srv("swim")],
  ["6.19", "Jome' masjidi", "Yaqinda jome' masjidi bor.", () => srv("mosque")],
  ["6.22", "Temir yo'l vokzali", "Temir yo'l vokzali.", () => srv("train")],
  ["6.23", "Aeroport", "Aeroport.", () => srv("plane")],

  ["7.1.1", "Obyektgacha bo'lgan masofa", "Xavfli joy yoki cheklov boshlanadigan joygacha masofa.", () => pl(T("300 m", 50, 35, 27))],
  ["7.2.1", "Ta'sir oralig'i", "Xavfli joyning yoki cheklovning uzunligi.", (a) => pl(up(14, 42, 14, BLK, 3.5, 6) + T(a || "200 m", 50, 34, 21) + up(86, 42, 14, BLK, 3.5, 6))],
  ["7.2.2", "To'xtash taqig'ining ta'sir oralig'i", "3.27–3.30 belgilari ta'sir qiladigan uzunlik (belgidan boshlab).", (t = "30 m") => { const [n, b = ""] = t.split(/\s*(?=m|km)/); return pl(up(30, 44, 18, BLK, 7, 9) + T(n, 30, 72, n.length > 2 ? 25 : 29) + T(b, 30, 88, 17), 60, 100); }],
  ["7.2.3", "To'xtash taqig'i oralig'ining oxiri", "3.27–3.30 belgilari ta'siri shu joyda tugaydi.", () => pl(ln("M50 6 V36", 4) + head(50, 40, 180, 8, BLK))],
  ["7.3.1", "Ta'sir yo'nalishi", "Belgining ta'siri ko'rsatkich tomondagi yo'lga tegishli.", () => pl(ln("M18 25 H72", 6) + head(80, 25, 90, 11, BLK))],
  ["7.4.1", "Transport vositasining turi: yuk avtomobili", "Belgi to'liq vazni 3,5 t dan ortiq yuk transportiga tegishli.", () => pl(ic("truck", 50, 25, 42, BLK, true))],
  ["7.4.3", "Transport vositasining turi: yengil avtomobil", "Belgi yengil avtomobillarga va 3,5 t gacha yuk transportiga tegishli.", () => pl(ic("carside", 50, 25, 42))],
  ["7.5.1", "Shanba, yakshanba va bayram kunlari", "Belgi dam olish va bayram kunlari amal qiladi.", () => pl([0, 60, 120].map(a => `<path d="M50 9 V41" stroke="${RED}" stroke-width="5" transform="rotate(${a} 50 25)"/>`).join(""))],
  ["7.5.2", "Ish kunlari", "Belgi ish kunlari amal qiladi.", () => pl([-1, 1].map(k => `<g transform="translate(50 26) scale(${k} 1) rotate(45)" fill="${BLK}"><rect x="-2.2" y="-13" width="4.4" height="32" rx="1"/><path d="M-10 -19 H6 L10 -14 V-11 H-10Z"/></g>`).join(""))],
  ["7.5.4", "Amal qilish vaqti", "Belgi kunning ko'rsatilgan soatlarida amal qiladi.", () => pl(T("8:00–17:30", 50, 32, 17))],
  ["7.7", "Dvigatelni ishlatmasdan to'xtab turish joyi", "5.15 belgisi ostida: faqat dvigatel o'chirilgan holda turish mumkin.", () => pl(ic("carside", 40, 25, 36) + ln("M62 18 q8 2 4 8 q-2 6 8 6", 2.5) + ln("M22 42 L80 8", 4, RED))],
  ["7.13", "Asosiy yo'lning yo'nalishi", "Chorrahada asosiy yo'l qaysi tomonga burilishini ko'rsatadi.", () => svg(`<rect x="1.5" y="1.5" width="97" height="97" rx="4" fill="#fff" stroke="#111" stroke-width="2"/>` + ln("M50 14 V50 H86", 4) + ln("M50 88 V50 H14", 13), 100, 100)],
  ["7.14", "Harakatlanish tasmasi", "Belgi yoki svetofor ta'sir qiladigan tasmani ko'rsatadi.", () => pl(ln("M50 6 V34", 5) + head(50, 39, 180, 9, BLK))],
  ["7.15", "Ko'zi ojiz piyodalar", "O'tish joyidan ko'zi ojiz piyodalar foydalanadi.", () => svg(`<rect x="1.5" y="1.5" width="97" height="47" rx="4" fill="#fff" stroke="#111" stroke-width="2"/>` + ln("M22 24 q5 -7 10 0 h4 q5 -7 10 0", 0) + `<circle cx="38" cy="25" r="10"/><circle cx="62" cy="25" r="10"/>` + ln("M46 23 h8 M28 22 L16 16 M72 22 L84 16", 3), 100, 50)],
  ["7.16", "Nam qoplama", "Belgi yo'l qoplamasi nam bo'lganda amal qiladi.", () => pl(ic("carside", 50, 20, 28) + [30, 42, 54, 66].map(x => ln(`M${x} 32 l-4 11`, 2.5)).join(""))],
  ["7.17", "Nogironlar", "To'xtab turish joyi nogironligi bor haydovchilar uchun ajratilgan.", () => pl(ic("wheelchair", 50, 25, 38))],
  ["7.18", "Nogironlar mustasno", "Belgining ta'siri “Nogiron” belgisi bor transportga tegishli emas.", () => pl(ic("wheelchair", 50, 25, 38) + `<path d="M22 44 L78 6" stroke="${RED}" stroke-width="5"/>`)],
  ["7.21", "Evakuator ishlamoqda", "3.27–3.30 belgilari hududida to'xtagan transport evakuatsiya qilinadi.", () => pl(ic("tow", 50, 25, 42))]
];
export const SIGNS = Object.fromEntries(D.map(([c, n, d, f]) => [c, { c, n: uz(n), d: uz(d), g: +c[0], f }]));
export const SIGN_LIST = D.map(x => x[0]);
export const signSVG = (c, arg) => SIGNS[c].f(arg);
export const signURI = (c, arg) => "data:image/svg+xml;utf8," + encodeURIComponent(signSVG(c, arg));

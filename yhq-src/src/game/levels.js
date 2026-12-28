import { LEVELS2 } from "./levels2.js";
// 24 ta missiya — har biri OʻMT dagi mavzuga mos. Har bir xato oʻz oqibatiga ega.
const ON = (from = 0, to = 2000, every) => ({ type: "oncoming", from, to, every });
const LIGHT = (d, o = {}) => ({ type: "light", d, phases: { g: 7, y: 3, r: 8 }, ...o });
const G = 7, Y = 3;

const LEVELS1 = [
  {
    id: 1, name: "Shahar boʻylab birinchi safar", tag: "1-mavzu · YHQ mazmuni va maqsadi",
    brief: "Yoʻl harakati qoidalarining asosiy maqsadi — inson hayotini himoya qilish. Kamarni taqing, piyodaga yoʻl bering va svetofor ishorasiga amal qiling.",
    goals: ["Xavfsizlik kamarini taqish (B)", "Piyodalar oʻtish joyida piyodani oʻtkazib yuborish", "Svetoforda qizil/sariqda toʻxtash"],
    world: { length: 460, belt: true, seed: 3, features: [ON(0, 460, 5), { type: "crosswalk", d: 150, trigger: 60 }, LIGHT(330, { trigger: 95, startAt: "g", startOffset: G - 1.5 })] }
  },
  {
    id: 2, name: "Diqqat — faqat yoʻlda", tag: "2-mavzu · Haydovchi faoliyati",
    brief: "Oldingi taksi bilan xavfsiz masofani saqlang (kamida 2 soniya). Yoʻlda telefon jiringlaydi — qaror sizniki.",
    goals: ["Masofa indikatori yashil boʻlsin", "Telefonga javob bermaslik", "Oldingi avtomobil keskin tormozlaganda toʻqnashmaslik"],
    world: { length: 560, belt: true, seed: 5, features: [ON(0, 560, 6), { type: "lead", start: 28, v: 13, brakes: [{ at: 260, to: 0, resume: 3 }, { at: 450, to: 0, resume: 3 }] }, { type: "phone", d: 170 }] }
  },
  {
    id: 3, name: "Maktab yonida", tag: "3-mavzu · Kundalik vaziyatlar",
    brief: "Maktab hududida tezlik 40 km/soat bilan cheklangan. Yoʻl chetida avtomobillar turibdi — ular ortidan bola chiqib qolishi mumkin.",
    goals: ["40 km/soatdan oshmaslik", "Toʻp yoki bola koʻrinsa — darhol tormoz", "Piyodalar oʻtish joyida yoʻl berish"],
    world: { length: 500, belt: true, parking: true, seed: 8, features: [ON(0, 500, 7), { type: "sign", d: 95, sign: "school", say: "Ogohlantiruvchi belgi: «Bolalar». Ehtiyot boʻling!" }, { type: "limit", d: 110, n: 40 }, { type: "child", d: 240, trigger: 30, limit: 40 }, { type: "crosswalk", d: 350, trigger: 50, who: "qiz", child: true }, { type: "limit", d: 420, n: 0, prev: 40 }] }
  },
  {
    id: 4, name: "Vaziyatli savollar", tag: "4-mavzu · Amaliy",
    brief: "Har bir xavfli nuqtada sahna toʻxtaydi va siz qaror qabul qilasiz. Notoʻgʻri qarorning oqibatini oʻz koʻzingiz bilan koʻrasiz.",
    goals: ["3 ta vaziyatda toʻgʻri qaror", "Missiyani YTHsiz yakunlash"],
    world: { length: 640, belt: false, seed: 11, features: [ON(0, 640, 7),
      LIGHT(200, { trigger: 62, startAt: "g", startOffset: G + 0.01 }),
      { type: "decision", d: 200, ahead: 55, until: 245, q: "Svetoforda sariq chiroq yondi. Siz chorrahadan 55 m uzoqdasiz. Nima qilasiz?", options: [
        { t: "Tezlikni oshirib, qizil yonguncha oʻtib olaman", auto: "go", why: "Sariq ishora harakatni taqiqlaydi; 55 m masofada bemalol toʻxtash mumkin." },
        { t: "Silliq tormozlab, toʻxtash chizigʻi oldida toʻxtayman", ok: true, auto: "stop", why: "Sariq — toʻxtash ishorasi." },
        { t: "Ovozli signal berib, chorrahadan oʻtaman", auto: "go", why: "Ovozli signal ustunlik bermaydi." }] },
      { type: "crosswalk", d: 390, trigger: 48, from: "left" },
      { type: "decision", d: 390, ahead: 42, until: 420, q: "Piyoda yoʻlni kesib oʻta boshladi. Siz 42 m uzoqdasiz. Toʻgʻri harakat?", options: [
        { t: "Piyoda meni koʻrib toʻxtaydi — tezlikni saqlayman", auto: "go", why: "Piyodalar oʻtish joyida ustunlik piyodada." },
        { t: "Tezlikni kamaytirib, piyodani oʻtkazib yuboraman", ok: true, auto: "stop", why: "Haydovchi piyodaga yoʻl berishi shart." },
        { t: "Chiroq bilan ogohlantirib oʻtib ketaman", auto: "go", why: "Ogohlantirish yoʻl berish majburiyatini bekor qilmaydi." }] },
      { type: "stop", d: 560 },
      { type: "decision", d: 560, ahead: 40, until: 600, q: "«STOP» belgisi. Koʻndalang yoʻl boʻsh koʻrinmoqda. Nima qilasiz?", options: [
        { t: "Sekinlashib, toʻxtamasdan oʻtaman", auto: "go", why: "«STOP» belgisida yoʻl boʻsh boʻlsa ham toʻliq toʻxtash shart." },
        { t: "Toʻxtash chizigʻida toʻliq toʻxtab, keyin yoʻl beraman", ok: true, auto: "stop", why: "Toʻgʻri!" }] }
    ] }
  },
  {
    id: 5, name: "Qonun hammaga barobar", tag: "5-mavzu · Qonunchilik asoslari",
    brief: "«Yoʻl harakati toʻgʻrisida»gi Qonun haydovchiga inspektor talabini bajarishni majbur qiladi. Oldinda YPX posti bor.",
    goals: ["Tezlik cheklovlariga amal qilish", "Inspektor ishorasida oʻng chetga toʻxtash", "Kamar taqilgan boʻlsin"],
    world: { length: 470, belt: true, seed: 13, features: [ON(0, 470, 6), { type: "limit", d: 40, n: 60 }, { type: "camera", d: 170 }, { type: "post", d: 330, trigger: 95 }] }
  },
  {
    id: 6, name: "Tezlik rejimi", tag: "6-mavzu · Normativ hujjatlar",
    brief: "Normativ hujjatlar (YHQ 11-bob) tezlikni belgilaydi. Kameralar har bir oshirishni qayd etadi: 20 km/soatgacha — 1 BHM, 20–40 — 5 BHM, 40 dan ortiq — 9 BHM.",
    goals: ["Har bir kamera oldida cheklovdan oshmaslik", "Yoʻl ishlari hududida 40 km/soat"],
    world: { length: 600, belt: true, seed: 17, features: [ON(0, 600, 6), { type: "limit", d: 40, n: 60 }, { type: "camera", d: 160 }, { type: "sign", d: 235, sign: "roadworks", say: "Yoʻl ishlari: ehtiyot boʻling" }, { type: "limit", d: 250, n: 40 }, { type: "camera", d: 340 }, { type: "limit", d: 420, n: 0, prev: 40 }, { type: "camera", d: 540 }] }
  },
  {
    id: 7, name: "Hujjatlarsiz yoʻlga chiqmang", tag: "7-mavzu · Haydovchi hujjatlari",
    brief: "Safarga chiqishdan oldin kerakli hujjatlarni tanlang. Yoʻlda YPX inspektori hujjatlarni tekshiradi.",
    goals: ["Majburiy hujjatlarni tanlash", "Inspektor ishorasida toʻxtash"],
    docs: true,
    world: { length: 420, belt: true, seed: 19, features: [ON(0, 420, 6), { type: "post", d: 280, trigger: 95 }] }
  },
  {
    id: 8, name: "Hujjatlarni farqlash", tag: "8-mavzu · Amaliy",
    brief: "Qaysi hujjat haydovchiga, qaysi biri transport vositasiga tegishli? Vaziyatlarni yeching va postdan oʻting.",
    goals: ["2 ta vaziyatda toʻgʻri javob", "Hujjatlar toʻliq boʻlsin"],
    docs: true,
    world: { length: 470, belt: true, seed: 23, features: [ON(0, 470, 7),
      { type: "decision", d: 90, ahead: 10, q: "Avtomobil akangizniki. U yoʻq paytda siz boshqaryapsiz. Qoʻshimcha nima boʻlishi kerak?", options: [
        { t: "Hech narsa — guvohnomam bor", why: "Egasining ruxsati (ishonchnoma yoki sugʻurtada koʻrsatilgan boʻlish) kerak." },
        { t: "Ishonchnoma yoki sugʻurta polisida haydovchi sifatida koʻrsatilganim", ok: true, why: "Toʻgʻri." },
        { t: "Faqat pasport", why: "Pasport haydovchi hujjati emas." }] },
      { type: "decision", d: 200, ahead: 10, q: "«Texpasport» qaysi hujjatning xalq orasidagi nomi?", options: [
        { t: "Haydovchilik guvohnomasi", why: "U haydovchiga tegishli." },
        { t: "Transport vositasini roʻyxatdan oʻtkazish guvohnomasi", ok: true, why: "Toʻgʻri — u transport vositasiga tegishli." },
        { t: "Texnik koʻrik talonchasi", why: "Bu boshqa hujjat." }] },
      { type: "post", d: 330, trigger: 95 }] }
  },
  {
    id: 9, name: "Qoidalar amalda", tag: "9-mavzu · Amaliy vaziyatlar",
    brief: "Uchta turli chorraha: «Yoʻl bering» belgisi, piyodalar oʻtish joyi va svetofor. Har birida qoidani toʻgʻri qoʻllang.",
    goals: ["Asosiy yoʻldagi transportga yoʻl berish", "Piyodaga yoʻl berish", "Svetofor ishorasiga amal qilish"],
    world: { length: 600, belt: true, seed: 29, features: [ON(0, 600, 7), { type: "yield", d: 180 }, { type: "crosswalk", d: 330, trigger: 55 }, LIGHT(490, { trigger: 80, startAt: "g", startOffset: G - 0.5 })] }
  },
  {
    id: 10, name: "YPX postida", tag: "10-mavzu · Hujjatlarni tekshirish",
    brief: "Inspektor tayoqcha bilan toʻxtashga ishora qiladi. Qanday harakat qilish kerak?",
    goals: ["Inspektor talabini bajarish", "Hujjatlarni toʻliq olib yurish"],
    docs: true,
    world: { length: 420, belt: true, seed: 31, features: [ON(0, 420, 7),
      { type: "post", d: 250, trigger: 100 },
      { type: "decision", d: 250, ahead: 92, until: 262, q: "Inspektor tayoqcha bilan sizga ishora qilmoqda. Nima qilasiz?", options: [
        { t: "Burilish chirogʻini yoqib, oʻng chetga toʻxtayman", ok: true, why: "Toʻgʻri: inspektor talabi majburiy." },
        { t: "Shoshilyapman — tezlikni oshirib oʻtib ketaman", auto: "go", why: "Inspektor talabini bajarmaslik — huquqbuzarlik." },
        { t: "Toʻxtamasdan, sekin oʻtib qoʻl siltayman", auto: "go", why: "Toʻxtash talab qilingan edi." }] }] }
  },
  {
    id: 11, name: "Qoidabuzarlik narxi", tag: "11-mavzu · Huquqiy oqibatlar",
    brief: "Har bir qoidabuzarlik pul, ball va hatto haydovchilik huquqi bilan toʻlanadi. Bu yoʻlda kameralar, «quvib oʻtish taqiqlangan» belgisi va svetofor bor.",
    goals: ["Bitta ham jarimasiz yetib kelish", "Sekin yuk mashinasini taqiqlangan joyda quvib oʻtmaslik"],
    world: { length: 620, belt: true, seed: 37, features: [ON(0, 620, 9), { type: "limit", d: 30, n: 50 }, { type: "camera", d: 130 }, { type: "truck", start: 200, v: 8, stopAt: 9999 }, { type: "noOvertake", d: 180, len: 220 }, { type: "camera", d: 420 }, LIGHT(570, { trigger: 90, startAt: "g", startOffset: G - 1 })] }
  },
  {
    id: 12, name: "Vaziyatli topshiriq: temir yoʻl", tag: "12-mavzu · Amaliy",
    brief: "Oldinda shlagbaumli temir yoʻl kesishmasi. Qizil chiroqlar miltillay boshlasa — nima qilasiz?",
    goals: ["Kesishmada taqiqlovchi ishorada toʻxtash", "Piyodaga yoʻl berish"],
    world: { length: 520, belt: true, seed: 41, features: [ON(0, 520, 8),
      { type: "rail", d: 250, trigger: 110, trainDelay: 9 },
      { type: "decision", d: 250, ahead: 100, until: 262, q: "Kesishmada qizil chiroqlar miltillay boshladi, shlagbaum hali koʻtarilgan. Siz 100 m uzoqdasiz.", options: [
        { t: "Shlagbaum tushmasidan tezda oʻtib olaman", auto: "go", why: "Miltillovchi qizil chiroq — harakat taqiqlangan." },
        { t: "Toʻxtash chizigʻi oldida toʻxtab, poyezdni kutaman", ok: true, auto: "stop", why: "Toʻgʻri." },
        { t: "Poyezd koʻrinmayapti — ehtiyotkorlik bilan oʻtaman", auto: "go", why: "Poyezd 100 km/soat tezlikda 10 soniyada 280 m bosib oʻtadi." }] },
      { type: "crosswalk", d: 420, trigger: 55, from: "left" }] }
  },
  {
    id: 13, name: "Belgilar guruhlari", tag: "13-mavzu · Yoʻl belgilari",
    brief: "Yoʻl belgilari 8 guruhga boʻlinadi. Belgilarni tanib, guruhini aniqlang. Oxirida «STOP» belgisi sizni kutmoqda.",
    goals: ["3 ta belgining guruhini aniqlash", "«STOP» belgisida toʻliq toʻxtash"],
    world: { length: 520, belt: true, seed: 43, features: [ON(0, 520, 8),
      { type: "sign", d: 110, sign: "children" },
      { type: "decision", d: 110, ahead: 25, q: "Bu belgi qaysi guruhga kiradi?", signImg: { type: "children" }, options: [{ t: "Taqiqlovchi" }, { t: "Ogohlantiruvchi", ok: true, why: "Uchburchak, qizil hoshiya — ogohlantiruvchi." }, { t: "Servis" }] },
      { type: "sign", d: 220, sign: "noEntry" },
      { type: "decision", d: 220, ahead: 25, q: "Bu belgi qaysi guruhga kiradi?", signImg: { type: "noEntry" }, options: [{ t: "Taqiqlovchi", ok: true, why: "«Kirish taqiqlangan» — taqiqlovchi belgi." }, { t: "Buyuruvchi" }, { t: "Imtiyoz" }] },
      { type: "sign", d: 320, sign: "main" },
      { type: "decision", d: 320, ahead: 25, q: "Bu belgi qaysi guruhga kiradi?", signImg: { type: "main" }, options: [{ t: "Axborot-koʻrsatkich" }, { t: "Ogohlantiruvchi" }, { t: "Imtiyoz", ok: true, why: "«Asosiy yoʻl» — imtiyoz belgisi." }] },
      { type: "stop", d: 450 }] }
  },
  {
    id: 14, name: "Sirpanchiq yoʻl va «Yoʻl bering»", tag: "14-mavzu · Ogohlantiruvchi, imtiyoz va taqiqlovchi belgilar",
    brief: "«Sirpanchiq yoʻl» belgisidan keyin tormoz yoʻli ikki barobar uzayadi. Keyin «Yoʻl bering» belgisi va «Quvib oʻtish taqiqlangan» zonasi.",
    goals: ["Hoʻl yoʻlda masofani 4 soniyagacha oshirish", "Asosiy yoʻldagilarga yoʻl berish", "Taqiqlangan zonada quvib oʻtmaslik"],
    world: { length: 640, belt: true, seed: 47, features: [ON(0, 640, 8), { type: "lead", start: 30, v: 12, brakes: [{ at: 240, to: 0, resume: 3 }] }, { type: "wet", d: 160, len: 140 }, { type: "yield", d: 420 }, { type: "noOvertake", d: 470, len: 150 }] }
  },
  {
    id: 15, name: "Buyuruvchi va servis belgilari", tag: "15-mavzu · Buyuruvchi, axborot va servis belgilari",
    brief: "Koʻk doira — buyuruvchi, koʻk toʻrtburchak — axborot yoki servis. Belgilarni talqin qiling.",
    goals: ["3 ta belgini toʻgʻri talqin qilish", "Piyodalar oʻtish joyida yoʻl berish"],
    world: { length: 480, belt: true, seed: 53, features: [ON(0, 480, 8),
      { type: "sign", d: 100, sign: "straight" },
      { type: "decision", d: 100, ahead: 25, q: "Bu belgi haydovchidan nimani talab qiladi?", signImg: { type: "straight" }, options: [{ t: "Faqat toʻgʻriga harakatlanish", ok: true, why: "Koʻk doira — buyuruvchi belgi." }, { t: "Toʻgʻriga harakatlanish taqiqlangan" }, { t: "Oldinda bir tomonlama yoʻl tugaydi" }] },
      { type: "sign", d: 200, sign: "fuel" },
      { type: "decision", d: 200, ahead: 25, q: "Bu belgi nimani bildiradi?", signImg: { type: "fuel" }, options: [{ t: "Yoqilgʻi tashuvchi transportga yoʻl bering" }, { t: "Yaqin atrofda yonilgʻi quyish shoxobchasi bor", ok: true, why: "Bu servis belgisi." }, { t: "Yoqilgʻi quyish taqiqlangan" }] },
      { type: "sign", d: 300, sign: "crosswalk" },
      { type: "decision", d: 300, ahead: 25, q: "Bu belgi qaysi guruhga kiradi va nimani bildiradi?", signImg: { type: "crosswalk" }, options: [{ t: "Ogohlantiruvchi — piyodalar koʻp" }, { t: "Axborot-koʻrsatkich — piyodalar oʻtish joyi", ok: true, why: "Toʻgʻri: koʻk kvadrat — axborot-koʻrsatkich belgisi." }, { t: "Taqiqlovchi — piyodalar harakati taqiqlangan" }] },
      { type: "crosswalk", d: 300, trigger: 40, signs: false }] }
  },
  {
    id: 16, name: "Belgini tanib ol", tag: "16-mavzu · Amaliy",
    brief: "Tez fikrlash sinovi: har bir belgini koʻrganda uning talabini tanlang. Oxirida kamera tezlikni tekshiradi.",
    goals: ["4 ta belgini toʻgʻri aniqlash", "40 km/soat cheklovida kameradan oʻtish"],
    world: { length: 560, belt: true, seed: 59, features: [ON(0, 560, 8),
      { type: "sign", d: 90, sign: "noStopping" },
      { type: "decision", d: 90, ahead: 22, q: "Bu belgi nimani taqiqlaydi?", signImg: { type: "noStopping" }, options: [{ t: "Faqat toʻxtab turishni" }, { t: "Toʻxtash va toʻxtab turishni", ok: true, why: "Qizil «X» — toʻxtash taqiqlangan." }, { t: "Quvib oʻtishni" }] },
      { type: "sign", d: 180, sign: "railNoBarrier" },
      { type: "decision", d: 180, ahead: 22, q: "Bu belgi nimadan ogohlantiradi?", signImg: { type: "railNoBarrier" }, options: [{ t: "Shlagbaumli temir yoʻl kesishmasi" }, { t: "Shlagbaumsiz temir yoʻl kesishmasi", ok: true, why: "Parovoz tasviri — shlagbaumsiz kesishma." }, { t: "Tramvay yoʻli" }] },
      { type: "sign", d: 270, sign: "yield" },
      { type: "decision", d: 270, ahead: 22, q: "Bu belgi talabi qaysi?", signImg: { type: "yield" }, options: [{ t: "Kesib oʻtilayotgan yoʻldagi transportga yoʻl berish", ok: true, why: "Toʻgʻri — 2.4 «Yoʻl bering»." }, { t: "Toʻxtash albatta shart" }, { t: "Siz asosiy yoʻldasiz" }] },
      { type: "limit", d: 330, n: 40 },
      { type: "decision", d: 340, ahead: 5, q: "Siz hozir oʻtgan belgi nimani bildiradi?", signImg: { type: "speed", o: { n: 40 } }, options: [{ t: "Tavsiya etilgan tezlik 40 km/soat" }, { t: "Minimal tezlik 40 km/soat" }, { t: "Maksimal tezlik 40 km/soat", ok: true, why: "Qizil hoshiyali doira — taqiqlovchi belgi." }] },
      { type: "camera", d: 470 }] }
  },
  {
    id: 17, name: "Chiziqlarni oʻqing", tag: "17-mavzu · Yoʻl chiziqlari",
    brief: "Oldinda sekin yuk mashinasi. Uzlukli chiziqda va qarshi tomon boʻsh boʻlganda quvib oʻtish mumkin. Uzluksiz chiziqni kesib oʻtish — qarshi oqimga chiqish!",
    goals: ["Yuk mashinasini faqat uzlukli chiziqda quvib oʻtish", "Burilish chirogʻini yoqish (Q/E)"],
    world: { length: 620, belt: true, seed: 61, center: [{ from: 120, to: 330, type: "solid" }], features: [ON(0, 620, 5), { type: "truck", start: 45, v: 8 }] }
  },
  {
    id: 18, name: "Qoʻsh chiziq", tag: "18-mavzu · Uzluksiz, uzlukli va qoʻsh chiziqlar",
    brief: "Qoʻsh uzluksiz chiziq (1.3) hech qachon kesib oʻtilmaydi. Aralash chiziqda (1.11) faqat uzlukli tomondan oʻtish mumkin.",
    goals: ["Qoʻsh chiziqni kesmaslik", "Aralash chiziqda uzlukli tomondan quvib oʻtish"],
    world: { length: 620, belt: true, seed: 67, center: [{ from: 0, to: 230, type: "double" }, { from: 230, to: 420, type: "mixed" }], features: [ON(0, 620, 5), { type: "truck", start: 45, v: 8 }] }
  },
  {
    id: 19, name: "Belgi va chiziq birga", tag: "19-mavzu · Chiziqlar va belgilar",
    brief: "Chiziq uzlukli, lekin «Quvib oʻtish taqiqlangan» belgisi turibdi. Belgi va chiziq zid boʻlsa — belgi ustun!",
    goals: ["Belgi zonasida quvib oʻtmaslik", "Zona tugagach xavfsiz quvib oʻtish"],
    world: { length: 600, belt: true, seed: 71, features: [ON(0, 600, 7), { type: "truck", start: 45, v: 8 }, { type: "noOvertake", d: 60, len: 230 }, { type: "sign", d: 290, sign: "noOvertakeEnd", say: "«Quvib oʻtish taqiqlangan» zonasi tugadi" }] }
  },
  {
    id: 20, name: "Chiziqlar boʻyicha harakat", tag: "20-mavzu · Amaliy",
    brief: "Rasmdagi chiziqlar boʻyicha qaror qabul qiling, keyin amalda bajaring.",
    goals: ["2 ta vaziyatda toʻgʻri qaror", "Uzluksiz chiziqni kesib oʻtmaslik"],
    world: { length: 560, belt: true, seed: 73, center: [{ from: 0, to: 260, type: "solid" }], features: [ON(0, 560, 5), { type: "truck", start: 50, v: 8 },
      { type: "decision", d: 80, ahead: 10, q: "Oldingizda sekin yuk mashinasi, markazda uzluksiz chiziq. Nima qilasiz?", options: [
        { t: "Qarshi tomon boʻsh — tezda quvib oʻtaman", why: "Uzluksiz chiziqni kesib oʻtish — 10 BHM va peshonama-peshona toʻqnashuv xavfi." },
        { t: "Uzlukli chiziq boshlanguncha masofani saqlab ortidan boraman", ok: true, why: "Toʻgʻri." },
        { t: "Yoʻl chetidan (oʻng tomondan) quvib oʻtaman", why: "Yoʻl chetidan quvib oʻtish taqiqlanadi." }] },
      { type: "decision", d: 300, ahead: 10, q: "Endi chiziq uzlukli. Quvib oʻtishdan oldin nima qilish kerak?", options: [
        { t: "Qarshi tomonni tekshirish, chap chiroqni yoqish, keyin manyovr", ok: true, why: "Toʻgʻri — avval ishora, keyin manyovr." },
        { t: "Signal chalib, darhol chap boʻlakka chiqish" },
        { t: "Faro bilan miltillatib, yuk mashinasini chetga chiqarish" }] }] }
  },
  {
    id: 21, name: "Svetofor turlari", tag: "21-mavzu · Svetofor turlari",
    brief: "Transport svetofori va temir yoʻl kesishmasidagi ikki qizil chiroqli maxsus svetofor. Har birining tilini tushuning.",
    goals: ["Qizilda toʻxtash", "Miltillovchi qizilda (temir yoʻl) toʻxtash"],
    world: { length: 520, belt: true, seed: 79, features: [ON(0, 520, 8), LIGHT(180, { trigger: 90, startAt: "r", startOffset: G + Y + 1 }), { type: "rail", d: 380, trigger: 100, trainDelay: 7 }] }
  },
  {
    id: 22, name: "Ishoralar zanjiri", tag: "22-mavzu · Svetofor ishoralari",
    brief: "Uchta svetofor ketma-ket. Miltillovchi yashil — tez orada sariq yonadi. Sariq — toʻxtash ishorasi.",
    goals: ["Qizilda chorrahaga kirmaslik", "Sariqda imkon boʻlsa toʻxtash"],
    world: { length: 600, belt: true, seed: 83, features: [ON(0, 600, 8), LIGHT(150, { trigger: 70, startAt: "g", startOffset: G - 3 }), LIGHT(310, { trigger: 80, startAt: "r", startOffset: G + Y + 4 }), LIGHT(480, { trigger: 75, startAt: "g", startOffset: G - 2.5, phases: { g: 7, y: 3, r: 6 } })] }
  },
  {
    id: 23, name: "Tartibga soluvchi", tag: "23-mavzu · Tartibga soluvchi ishoralari",
    brief: "Tartibga soluvchi koʻkragi yoki orqasi bilan sizga qarab tursa — toʻxtang. Yon tomoni bilan tursa — harakatlanishingiz mumkin. Qoʻl yuqoriga — hammaga toʻxtash!",
    goals: ["Tartibga soluvchi ishorasini toʻgʻri oʻqish", "Svetofordan ustun ekanini bilish"],
    world: { length: 560, belt: true, seed: 89, features: [ON(0, 560, 9), { type: "regulator", d: 220, trigger: 100, seq: [{ pose: "side", face: "player", t: 7 }, { pose: "up", t: 2.5 }, { pose: "side", face: "side", t: 9 }, { pose: "up", t: 2.5 }] }, { type: "regulator", d: 440, trigger: 70, seq: [{ pose: "up", t: 3.5 }, { pose: "side", face: "side", t: 9 }, { pose: "up", t: 2.5 }, { pose: "side", face: "player", t: 6 }] }] }
  },
  {
    id: 24, name: "Chorrahalar imtihoni", tag: "24-mavzu · Amaliy",
    brief: "Svetofor va tartibga soluvchi bir chorrahada boʻlsa — tartibga soluvchiga boʻysunasiz. Yakuniy imtihon!",
    goals: ["Barcha chorrahalardan qoidabuzarliksiz oʻtish", "Vaziyatli savolga toʻgʻri javob"],
    world: { length: 640, belt: true, seed: 97, features: [ON(0, 640, 8), LIGHT(170, { trigger: 80, startAt: "g", startOffset: G - 1 }),
      { type: "decision", d: 380, ahead: 70, q: "Svetoforda yashil yonmoqda, lekin tartibga soluvchi koʻkragi bilan sizga qarab, qoʻllarini yonga uzatgan. Nima qilasiz?", options: [
        { t: "Yashil yonib turibdi — oʻtaman", auto: "go", why: "Tartibga soluvchi ishorasi svetofordan ustun." },
        { t: "Toʻxtayman — tartibga soluvchining ishorasi ustun", ok: true, auto: "stop", why: "Toʻgʻri!" }], until: 392 },
      LIGHT(380, { phases: { g: 9999, y: 3, r: 8 }, cross: false }),
      { type: "regulator", d: 380, trigger: 120, seq: [{ pose: "side", face: "player", t: 9 }, { pose: "up", t: 2 }, { pose: "side", face: "side", t: 10 }] },
      { type: "crosswalk", d: 560, trigger: 55 }] }
  }
];

export const LEVELS = [...LEVELS1, ...LEVELS2];
export const levelById = id => LEVELS.find(l => l.id === +id);

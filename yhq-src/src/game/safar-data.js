// Belgilar safari: 4 ta yoʻnalish. Har bir belgi yoʻlda turadi, qoidasi ovozda aytiladi va vaziyat shu yerda sodir boʻladi.
// c — belgi raqami (YHQ 1-ilova), d — belgi turgan joy (m), v — ovozda aytiladigan matn, ok — vaziyatdan keyingi xulosa, f — vaziyat.
export const SAFAR = [
  {
    id: "imtiyoz", t: "Imtiyoz belgilari", s: "Kim birinchi oʻtadi", car: "day", quiz: ["r15.1", "r11.2", "r3.3", "r5.2", "r40.2"],
    length: 1300, seed: 21, kirish: "Birinchi safar: imtiyoz belgilari. Ular chorrahada va tor joyda kim birinchi oʻtishini belgilaydi.",
    b: [
      { c: "2.1", d: 130, v: "Asosiy yoʻl. Bu belgidan keyin tartibga solinmagan chorrahalarda siz birinchi oʻtasiz." },
      { c: "2.3.1", d: 255, v: "Ikkinchi darajali yoʻl bilan kesishuv. Yon koʻchadan chiqayotganlar sizga yoʻl beradi. Baribir ularga koʻz tashlab oʻting.", ok: "Koʻrdingizmi, yon koʻchadagi mashinalar sizni kutib turdi.", f: [{ type: "yon", d: 325 }] },
      { c: "2.7", d: 440, v: "Roʻparadagi harakatlanishga nisbatan imtiyoz. Oldinda yoʻl toraygan, bu yerdan birinchi boʻlib siz oʻtasiz.", ok: "Qarshidagi mashina kutdi, chunki imtiyoz sizda edi.", f: [{ type: "tor", d: 520, kim: "qarshi" }] },
      { c: "2.2", d: 650, v: "Asosiy yoʻlning oxiri. Endi sizda ustunlik yoʻq, keyingi chorrahada belgiga qarang." },
      { c: "2.4", d: 790, post: false, v: "Yoʻl bering! Kesib oʻtilayotgan yoʻldagi mashinalar birinchi oʻtadi. Yoʻl boʻsh boʻlsa, toʻxtash shart emas.", ok: "Toʻgʻri, asosiy yoʻldagilarga yoʻl berdingiz.", f: [{ type: "yield", d: 797 }] },
      { c: "2.6", d: 925, v: "Roʻpara harakatlanishning ustunligi. Tor joyda qarshidan kelayotgan mashinani oʻtkazib yuboring, keyin chap chiroqni yoqib toʻsiqni aylanib oʻting.", ok: "Barakalla, qarshidagilar oʻtdi, keyin siz oʻtdingiz.", f: [{ type: "tor", d: 1010, kim: "men" }] },
      { c: "2.5", d: 1170, post: false, v: "Stop belgisi. Yoʻl boʻm-boʻsh boʻlsa ham, chiziq oldida toʻliq toʻxtang. Gʻildirak aylanib turgan boʻlsa, bu toʻxtash emas.", ok: "Toʻxtadingiz, qaradingiz va yurdingiz. Stop belgisi aynan shuni talab qiladi.", f: [{ type: "stop", d: 1177 }] }
    ]
  },
  {
    id: "ogohlantirish", t: "Ogohlantiruvchi belgilar", s: "Xavf oldida nima qilinadi", quiz: ["r10.3", "r4.3", "r133.2", "r73.3", "r1.4"],
    length: 1440, seed: 33, kirish: "Ikkinchi safar: ogohlantiruvchi belgilar. Ular hech narsani taqiqlamaydi, lekin oldindagi xavfni aytadi.",
    b: [
      { c: "1.20", d: 120, v: "Piyodalar oʻtish joyi yaqin. Oyoqni gazdan oling va chetlarga qarang. Yoʻlga chiqqan piyodani oʻtkazib yuborish shart.", ok: "Piyoda xavfsiz oʻtdi. Rahmat.", f: [{ type: "crosswalk", d: 190, trigger: 58 }] },
      { c: "1.31", d: 310, v: "Sunʼiy notekislik. Yigirma besh kilometrdan oshirmay oʻting, aks holda osma zarar koʻradi.", f: [{ type: "hump", d: 372 }] },
      { c: "1.6", d: 480, v: "Teng ahamiyatli yoʻllar kesishuvi. Bu yerda asosiy yoʻl yoʻq, oʻng qoʻl qoidasi ishlaydi: oʻngdan kelayotganga yoʻl bering.", ok: "Toʻgʻri. Oʻngdagi oʻtdi, chapdagi esa sizni kutdi.", f: [{ type: "teng", d: 560 }] },
      { c: "1.21", d: 690, v: "Bolalar. Maktab yoki bogʻcha yaqin. Mashina ortidan bola yugurib chiqishi mumkin, tezlikni oldindan tushiring.", ok: "Sekin yurganingiz uchun ulgurib toʻxtadingiz.", f: [{ type: "child", d: 775, trigger: 32, slow: 28 }] },
      { c: "1.23", d: 890, v: "Taʼmirlash ishlari. Yoʻlda ishchilar va texnika bor. Sekinlang, ularni ehtiyot boʻlib aylanib oʻting.", ok: "Ishchilar yonidan toʻgʻri oʻtdingiz.", f: [{ type: "tor", d: 975, kim: "bosh" }] },
      { c: "1.8", d: 1080, v: "Oldinda svetofor. Sariq chiroq ham toʻxtatadi, yashilga ulgurish uchun tezlashmang.", ok: "Chorrahadan toʻgʻri oʻtdingiz.", f: [{ type: "light", d: 1160, trigger: 75, startAt: "g", startOffset: 5.5, phases: { g: 7, y: 3, r: 7 } }] },
      { c: "1.1", d: 1265, post: false, v: "Shlagbaumli temir yoʻl kesishmasi. Qizil chiroq miltillasa, shlagbaum ochiq boʻlsa ham toʻxtang. Poyezd tez toʻxtay olmaydi.", ok: "Poyezd oʻtdi, chiroq oʻchdi, endi yoʻl xavfsiz.", f: [{ type: "rail", d: 1385, trigger: 115, trainDelay: 5 }] }
    ]
  },
  {
    id: "taqiq", t: "Taqiqlovchi belgilar", s: "Nima mumkin emas va nega", quiz: ["r78.4", "r30.2", "r85.8", "r4.2", "r1.7"],
    length: 1350, seed: 45, kirish: "Uchinchi safar: taqiqlovchi belgilar. Talabi buzilsa, jarima ham, xavf ham bor.",
    b: [
      { c: "3.24", arg: 50, d: 120, v: "Yuqori tezlik cheklangan. Ellikdan oshirmang. Cheklov keyingi chorrahagacha yoki bekor qiluvchi belgigacha amal qiladi.", ok: "Kamera oldidan toʻgʻri tezlikda oʻtdingiz.", f: [{ type: "limit", d: 120, n: 50, post: false }, { type: "camera", d: 220 }] },
      { c: "3.25", arg: 50, d: 300, v: "Yuqori tezlik cheklangan hududning oxiri. Endi bu yoʻlning odatdagi tezligi amal qiladi.", f: [{ type: "limit", d: 300, n: 0, post: false }] },
      { c: "3.18.1", d: 405, v: "Oʻngga burilish taqiqlangan. Shu chorrahada toʻgʻriga yurishingiz mumkin, lekin oʻngga burila olmaysiz.", ok: "Toʻgʻriga oʻtdingiz, qoida saqlandi.", f: [{ type: "burilma", d: 415, k: "1" }] },
      { c: "3.1", d: 545, post: false, v: "Oʻngdagi koʻchaga qarang: kirish taqiqlangan. U koʻchaga bu tomondan hech kim kira olmaydi, ichkaridan esa mashina chiqishi mumkin.", f: [{ type: "burilma", d: 555, k: "1", yon: "3.1" }] },
      { c: "3.20", d: 685, v: "Quvib oʻtish taqiqlangan. Oldingi yuk mashinasi sekinroq ketyapti, ammo uni quvib oʻtib boʻlmaydi. Masofani saqlab, ortidan boring.", ok: "Sabr qildingiz. Yoʻlning eng ogʻir hodisalari aynan notoʻgʻri quvib oʻtishdan boʻladi.", f: [{ type: "noOvertake", d: 685, len: 245, post: false }, { type: "sekin", d: 735, to: 930 }] },
      { c: "3.21", d: 930, v: "Quvib oʻtish taqiqlangan hududning oxiri. Endi quvib oʻtish mumkin, faqat qarshi tasma boʻsh ekaniga ishonch hosil qiling." },
      { c: "3.27", d: 1065, v: "Toʻxtash taqiqlangan. Bu yerda bir daqiqaga ham, yoʻlovchi tushirish uchun ham toʻxtab boʻlmaydi. Chetdagi haydovchi shu xatoni qildi.", f: [{ type: "toxtash", d: 1115, a: 1065, b: 1200, cop: true }] },
      { c: "3.28", d: 1205, v: "Toʻxtab turish taqiqlangan. Oldingisidan farqi bor: bu yerda yoʻlovchini tushirib, darrov ketish mumkin, mashinani qoldirish mumkin emas.", f: [{ type: "toxtash", d: 1262, taksi: true }] }
    ]
  },
  {
    id: "axborot", t: "Buyuruvchi va axborot belgilari", s: "Qayerga va qanday yuriladi", quiz: ["r92.10", "r19.3", "r6.5", "r118.1", "r17.1"],
    length: 1420, seed: 57, kirish: "Toʻrtinchi safar: buyuruvchi va axborot-koʻrsatkich belgilar.",
    b: [
      { c: "5.22", d: 120, v: "Aholi punktining boshlanishi. Shu joydan shahar tartibi amal qiladi: tezlik kamroq, piyodalar koʻproq." },
      { c: "4.1.1", d: 255, v: "Harakatlanish toʻgʻriga. Koʻk doira buyuradi: bu chorrahada faqat toʻgʻriga yurasiz, burilish yoʻq.", ok: "Toʻgʻriga oʻtdingiz, buyruq bajarildi.", f: [{ type: "burilma", d: 265, k: "2" }] },
      { c: "5.16.1", d: 405, post: false, v: "Piyodalar oʻtish joyi. Belgi aynan shu yerda ekanini koʻrsatadi. Piyoda yoʻlga qadam qoʻydimi, siz toʻxtaysiz.", ok: "Piyodani oʻtkazdingiz, juda toʻgʻri.", f: [{ type: "crosswalk", d: 408, trigger: 55, from: "left" }] },
      { c: "4.2.1", d: 520, v: "Toʻsiqni chapdan aylanib oʻtish. Strelka tomonni koʻrsatadi. Chap chiroqni yoqing, qarshi tomonni tekshiring va aylanib oʻting.", ok: "Toʻsiqni koʻrsatilgan tomondan aylanib oʻtdingiz.", f: [{ type: "tor", d: 590, kim: "bosh" }] },
      { c: "5.46", d: 700, v: "Maktab. Shu belgidan keyin uch yuz metrgacha tezlik oʻttizdan oshmaydi.", ok: "Maktab oldidan oʻttiz bilan oʻtdingiz.", f: [{ type: "limit", d: 700, n: 30, post: false }, { type: "crosswalk", d: 790, trigger: 40, who: "qiz", child: true }] },
      { c: "5.41", d: 865, post: false, v: "Foto va video qayd etish. Yoʻlni kamera kuzatadi: tezlik, chiziq va kamar tekshiriladi.", f: [{ type: "camera", d: 925 }] },
      { c: "5.38", d: 1000, v: "Turar joy dahasi. Tezlik yigirmadan oshmaydi, piyoda yoʻlning oʻzida ham yurishi mumkin va u sizdan ustun.", f: [{ type: "limit", d: 1000, n: 20, post: false }, { type: "child", d: 1060, trigger: 24, slow: 18 }] },
      { c: "5.39", d: 1130, v: "Turar joy dahasining oxiri. Dahadan chiqishda yoʻldagi hammaga yoʻl berasiz.", f: [{ type: "limit", d: 1130, n: 0, post: false }] },
      { c: "5.12", d: 1265, v: "Avtobus toʻxtash joyi. Avtobus bekatdan qoʻzgʻalib, chap chirogʻini yoqsa, unga yoʻl bering.", ok: "Avtobusga yoʻl berdingiz.", f: [{ type: "bekat", d: 1285 }] }
    ]
  }
];
export const UMUMIY = { xato: "Qoida buzildi. Nima boʻlganini ekranda koʻring.", tamom: "Safar tugadi. Endi bilimingizni beshta savolda tekshiring.", tezlik: "Tezlik oshib ketdi, sekinlang." };
/* ovoz fayllari roʻyxati: [nom, matn] */
export const OVOZLAR = [...SAFAR.flatMap(s => [[s.id + "_0", s.kirish], ...s.b.flatMap(b => [[s.id + "_" + b.c, b.v], ...(b.ok ? [[s.id + "_" + b.c + "_ok", b.ok]] : [])])]), ...Object.entries(UMUMIY)];

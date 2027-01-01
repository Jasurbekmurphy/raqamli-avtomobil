// Qoidabuzarliklar: sarlavha, YHQ bobi (VM 2022-yil 12-apreldagi 172-son qarori), izoh va jarima kaliti.
export const VIOL = {
  redLight: {
    title: "Qizil chiroqqa oʻtib ketdingiz",
    rule: "YHQ 7-bob. Svetofor va tartibga soluvchining ishoralari",
    what: "Qizil ishora harakatni taqiqlaydi. Siz chorrahaga kirgan paytda koʻndalang yoʻnalishga yashil yongan edi — u yerdan kelayotgan avtomobil sizni yon tomondan urdi.",
    life: "Yon tomondan urilish eng xavfli YTH turlaridan biri: eshik va yon oyna haydovchini deyarli himoya qilmaydi.",
    fine: "redLight", fatal: true
  },
  yellowLight: {
    title: "Sariq chiroqda chorrahaga kirdingiz",
    rule: "YHQ 7-bob. Svetofor ishoralari",
    what: "Sariq ishora harakatni taqiqlaydi va ishoralar almashinishidan ogohlantiradi. Faqat keskin tormozlamasdan toʻxtash imkoni boʻlmagandagina harakatni davom ettirish mumkin.",
    fine: null, fatal: false, warn: true
  },
  pedestrian: {
    title: "Piyodaga yoʻl bermadingiz",
    rule: "YHQ 17-bob. Piyodalar oʻtish joylari",
    what: "Tartibga solinmagan piyodalar oʻtish joyida haydovchi yoʻlni kesib oʻtayotgan piyodaga yoʻl berishi shart. Siz tezlikni kamaytirmadingiz va piyodani urib yubordingiz.",
    life: "50 km/soat tezlikda urilgan piyodaning omon qolish ehtimoli 30 km/soatdagiga qaraganda bir necha barobar past.",
    fine: "pedestrian", fatal: true, extra: "injury"
  },
  child: {
    title: "Bola yoʻlga yugurib chiqdi — toʻxtay olmadingiz",
    rule: "YHQ 11-bob. Harakatlanish tezligi",
    what: "Bolalar hududida tezlik belgilangan chegaradan oshmasligi kerak. Yuqori tezlikda toʻxtash yoʻli uzayadi: 40 km/soatda ~17 m, 60 km/soatda ~32 m.",
    life: "Toʻxtab turgan avtomobil ortidan chiqqan bolani haydovchi oxirgi soniyada koʻradi. Tezlikni oldindan kamaytirish yagona himoya.",
    fine: "speed20", fatal: true, extra: "injury"
  },
  stopSign: {
    title: "«STOP» belgisida toʻxtamadingiz",
    rule: "YHQ 1-ilova, 2.5-belgi «Toʻxtamasdan harakatlanish taqiqlangan»; 16-bob",
    what: "Bu belgi oldida toʻxtash chizigʻi oldida albatta toʻxtash va asosiy yoʻldagi transportga yoʻl berish kerak. Siz toʻxtamadingiz — asosiy yoʻldagi avtomobil sizga urildi.",
    fine: "damage", fatal: true
  },
  yield: {
    title: "Asosiy yoʻldagi transportga yoʻl bermadingiz",
    rule: "YHQ 16-bob. Tartibga solinmagan chorrahalar; 2.4-belgi «Yoʻl bering»",
    what: "Ikkinchi darajali yoʻldan chiqayotgan haydovchi asosiy yoʻl boʻylab harakatlanayotgan transport vositalariga yoʻl berishi shart.",
    fine: "damage", fatal: true
  },
  oncoming: {
    title: "Uzluksiz chiziqni kesib, qarama-qarshi boʻlakka chiqdingiz",
    rule: "YHQ 2-ilova. Yoʻl chiziqlari (1.1, 1.3); 12-bob. Quvib oʻtish",
    what: "Uzluksiz chiziqni kesib oʻtish taqiqlanadi. Qarshi tomondan kelayotgan transport bilan peshonama-peshona toʻqnashuv yuz berdi.",
    life: "Peshonama-peshona toʻqnashuvda tezliklar qoʻshiladi: 60 + 60 km/soat — bu 120 km/soat tezlikda devorga urilish bilan barobar.",
    fine: "oncoming", fatal: true
  },
  oncomingFine: {
    title: "Uzluksiz chiziqni kesib oʻtdingiz",
    rule: "YHQ 2-ilova. Yoʻl chiziqlari; 12-bob. Quvib oʻtish",
    what: "Bu safar toʻqnashuvdan qochib qoldingiz, lekin harakat foto-video qayd etildi.",
    fine: "oncoming", fatal: false
  },
  noOvertake: {
    title: "«Quvib oʻtish taqiqlangan» belgisi talabini buzdingiz",
    rule: "YHQ 1-ilova, 3.20-belgi; 12-bob. Quvib oʻtish",
    what: "Belgi va chiziq talablari bir-biriga zid boʻlsa, belgi talabi ustun turadi. Uzlukli chiziq boʻlsa ham, bu belgi amal qiladigan hududda quvib oʻtish mumkin emas.",
    fine: "oncoming", fatal: false
  },
  distance: {
    title: "Xavfsiz masofani saqlamadingiz",
    rule: "YHQ 10-bob. Transport vositalarining joylashuvi (oraliq masofa)",
    what: "Oldingi avtomobil keskin tormozladi. Siz juda yaqin yurgansiz va toʻxtashga ulgurmadingiz — orqadan urilish sodir boʻldi.",
    life: "«2 soniya qoidasi»: oldingi avtomobil biror belgidan oʻtgach, siz shu belgigacha kamida 2 soniyada yetib borishingiz kerak. Hoʻl yoʻlda — 4 soniya.",
    fine: "damage", fatal: true
  },
  rail: {
    title: "Temir yoʻl kesishmasiga taqiqlovchi ishorada kirdingiz",
    rule: "YHQ 18-bob. Temir yoʻl kesishmalari orqali harakatlanish",
    what: "Qizil chiroqlar miltillaganda yoki shlagbaum tushayotganda kesishmaga kirish taqiqlanadi. Poyezd bir zumda toʻxtay olmaydi: uning tormoz yoʻli 800–1000 metrgacha boradi.",
    life: "Poyezd avtomobildan 1000 barobar ogʻir. Kesishmadagi toʻqnashuvlar deyarli har doim halokat bilan tugaydi.",
    fine: null, fatal: true, extraText: "Jarima va 1 yilgacha haydovchilik huquqidan mahrum qilish kabi jazolar nazarda tutilgan (MJtK)."
  },
  police: {
    title: "Inspektorning toʻxtash talabini bajarmadingiz",
    rule: "YHQ 2-bob. Haydovchilarning umumiy majburiyatlari",
    what: "Haydovchi ichki ishlar organlari xodimining talabi bilan toʻxtashi shart. Siz toʻxtamadingiz — patrul avtomobili sizni quvib yetdi va toʻxtatdi.",
    fine: null, fatal: true, extraText: "Bunday holat uchun MJtKda jarima yoki maʼmuriy qamoq koʻzda tutilgan; aniq miqdorini lex.uz dan tekshiring."
  },
  regulator: {
    title: "Tartibga soluvchining ishorasiga amal qilmadingiz",
    rule: "YHQ 7-bob. Tartibga soluvchining ishoralari",
    what: "Tartibga soluvchi koʻkragi yoki orqasi bilan sizga qarab turgan boʻlsa, harakatlanish taqiqlanadi. Uning ishoralari svetofor va belgilardan ustun turadi.",
    fine: "redLight", fatal: true
  },
  speed: {
    title: "Tezlik oshirildi — kamera qayd etdi",
    rule: "YHQ 11-bob. Harakatlanish tezligi",
    what: "Foto-video qayd etish kamerasi sizning tezligingizni oʻlchadi.",
    fine: "speed20", fatal: false
  },
  phone: {
    title: "Haydash vaqtida telefonga javob berdingiz",
    rule: "YHQ 2-bob. Haydovchilarning majburiyatlari",
    what: "Telefonga qaragan 2 soniyada 60 km/soat tezlikdagi avtomobil 33 metrni «koʻr» holda bosib oʻtadi.",
    fine: "phone", fatal: false
  },
  seatbelt: {
    title: "Xavfsizlik kamarini taqmadingiz",
    rule: "YHQ 2-bob. Haydovchilarning umumiy majburiyatlari",
    what: "Haydovchi va yoʻlovchilar xavfsizlik kamarini taqib olishi shart.",
    fine: "seatbelt", fatal: false
  },
  noSignal: {
    title: "Burilish koʻrsatkichini yoqmasdan qator oʻzgartirdingiz",
    rule: "YHQ 8-bob. Ogohlantiruvchi ishoralar",
    what: "Harakatlanishni boshlash, qator oʻzgartirish, burilish va toʻxtashdan oldin burilish koʻrsatkichi bilan ishora berish shart.",
    fine: null, fatal: false, warn: true
  },
  docs: {
    title: "Hujjatlar toʻliq emas",
    rule: "YHQ 2-bob; «Yoʻl harakati toʻgʻrisida»gi Qonun",
    what: "Haydovchi oʻzida haydovchilik guvohnomasi, transport vositasini roʻyxatdan oʻtkazish guvohnomasi va sugʻurta polisi boʻlishi kerak (elektron shakli ham qabul qilinadi).",
    fine: "noDocs", fatal: false
  },
  insurance: {
    title: "Sugʻurta polisi yoʻq",
    rule: "«Transport vositalari egalarining fuqarolik javobgarligini majburiy sugʻurta qilish toʻgʻrisida»gi Qonun",
    what: "Majburiy sugʻurta polisisiz transport vositasini boshqarish taqiqlanadi.",
    fine: "noInsurance", fatal: false
  },
  kit: {
    title: "Aptechka, oʻt oʻchirgich yoki avariya belgisi yoʻq",
    rule: "YHQ 3-ilova. Transport vositasidan foydalanish taqiqlanadigan holatlar",
    what: "Har bir avtomobilda dori qutisi, oʻt oʻchirgich va avariya toʻxtash belgisi boʻlishi shart.",
    fine: "kit", fatal: false
  },
  crash: {
    title: "Yoʻl-transport hodisasi",
    rule: "YHQ 3-bob. YTH sodir boʻlganda haydovchining majburiyatlari",
    what: "Toʻqnashuv yuz berdi. Har bir YTH ortida aniq qoidabuzarlik turadi.",
    fine: "damage", fatal: true
  },
  wrongChoice: {
    title: "Notoʻgʻri qaror",
    rule: "Yoʻl harakati qoidalari",
    what: "",
    fine: null, fatal: true
  },
  teng: {
    title: "Oʻngdan kelayotganga yoʻl bermadingiz",
    rule: "YHQ 16-bob. Teng ahamiyatli yoʻllar chorrahasi; 1.6-belgi",
    what: "Teng ahamiyatli chorrahada asosiy yoʻl yoʻq. Oʻng tomondan kelayotgan mashina birinchi oʻtadi, siz esa uning yoʻliga chiqdingiz.",
    fine: "damage", fatal: true
  },
  tor: {
    title: "Tor joyda qarshidagiga yoʻl bermadingiz",
    rule: "YHQ 1-ilova, 2.6-belgi «Roʻpara harakatlanishning ustunligi»",
    what: "2.6-belgi tor joyda qarshidan kelayotganni oʻtkazib yuborishni buyuradi. Siz qarshi tasmaga mashina yaqinlashganda chiqdingiz.",
    fine: "damage", fatal: true
  },
  burilma: {
    title: "Belgi taqiqlagan tomonga burildingiz",
    rule: "YHQ 1-ilova. 3.1, 3.18.1 va 4.1.1-belgilar",
    what: "Belgi bu chorrahada faqat toʻgʻriga yurishni buyuradi.",
    fine: null, fatal: false
  },
  toxtash: {
    title: "Toʻxtash taqiqlangan joyda toʻxtadingiz",
    rule: "YHQ 1-ilova, 3.27-belgi «Toʻxtash taqiqlangan»",
    what: "Bu belgi hududida yoʻlovchi tushirish uchun ham toʻxtab boʻlmaydi.",
    fine: "stopWrong", fatal: false
  },
  avtobus: {
    title: "Bekatdan chiqayotgan avtobusga yoʻl bermadingiz",
    rule: "YHQ. Yoʻnalishli transport vositalarining ustunligi; 5.12-belgi",
    what: "Aholi punktida bekatdan qoʻzgʻalayotgan avtobusga yoʻl beriladi.",
    fine: null, fatal: false
  }
};

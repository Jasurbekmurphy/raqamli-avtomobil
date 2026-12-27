// Jarimalar: Maʼmuriy javobgarlik toʻgʻrisidagi kodeks (MJtK), 10-bob. 2026-yil 1-sentabrdan 1 BHM = 440 000 soʻm.
// Manbalar: uz.kursiv.media (2026-06-25), osonprava.uz «Jarimalar jadvali 2026». Rasmiy matn: lex.uz.
export const BHM = 440000;
export const BHM_DATE = "2026-yil 1-sentabrdan";

export const FINES = {
  redLight: { t: "Svetoforning taqiqlovchi (qizil) ishorasida oʻtish", bhm: 2, cat: "Svetofor" },
  pedestrian: { t: "Piyodalar oʻtish joyida piyodaga yoʻl bermaslik", bhm: 0.5, cat: "Piyodalar", note: "Piyoda jarohatlansa — jinoiy javobgarlikkacha" },
  speed20: { t: "Tezlikni 20 km/soatgacha oshirish", bhm: 1, cat: "Tezlik" },
  speed40: { t: "Tezlikni 20–40 km/soat oshirish", bhm: 5, cat: "Tezlik", repeat: "Takroran: 15 BHM yoki haydovchilik huquqidan mahrum qilish" },
  speed40p: { t: "Tezlikni 40 km/soatdan ortiq oshirish", bhm: 9, cat: "Tezlik", repeat: "Takroran: 25 BHM va 2 yilgacha huquqdan mahrum qilish" },
  oncoming: { t: "Qarama-qarshi harakat boʻlagiga chiqish / avariya holatini yuzaga keltirish", bhm: 10, cat: "Manyovr" },
  marking: { t: "Yoʻl chiziqlarini kesib oʻtish talabini buzish", bhm: 0.5, cat: "Yoʻl chiziqlari" },
  phone: { t: "Haydash vaqtida telefondan qoʻlda foydalanish", bhm: 3, cat: "Diqqat" },
  seatbelt: { t: "Xavfsizlik kamarini taqmaslik", bhm: 0.5, cat: "Xavfsizlik" },
  noDocs: { t: "Haydovchilik guvohnomasi yoki texpasportsiz boshqarish", bhm: 1, cat: "Hujjatlar" },
  noInsurance: { t: "Sugʻurta polisi (OSAGO), ishonchnoma yoki yoʻl varaqasi yoʻq", bhm: 1, cat: "Hujjatlar" },
  noLicense: { t: "Boshqarish huquqi boʻlmagan holda boshqarish", bhm: 5, cat: "Hujjatlar", note: "Transport vositasi jarima maydonchasiga olib qoʻyiladi" },
  revoked: { t: "Huquqdan mahrum qilingan holda boshqarish", bhm: 10, cat: "Hujjatlar" },
  drunk: { t: "Mast holda transport vositasini boshqarish", bhm: 25, cat: "Xavfsizlik", repeat: "1,5–3 yilga haydovchilik huquqidan mahrum qilish; chegirma qoʻllanilmaydi" },
  refuseMed: { t: "Tibbiy koʻrikdan oʻtishdan bosh tortish", bhm: 15, cat: "Xavfsizlik" },
  stopWrong: { t: "Belgilanmagan joyda toʻxtash / toʻxtab turish", bhm: 2, cat: "Toʻxtash" },
  tint: { t: "Old oynalarni ruxsatsiz qoraytirish", bhm: 25, cat: "Texnik holat" },
  leaveScene: { t: "YTH joyini tark etish", bhm: 15, cat: "YTH" },
  injury: { t: "Qoidabuzarlik natijasida yengil tan jarohati", bhm: 7, cat: "YTH", upto: true },
  damage: { t: "Qoidabuzarlik natijasida mulkka zarar", bhm: 4, cat: "YTH", upto: true },
  noPlate: { t: "Davlat raqam belgisisiz boshqarish", bhm: 5, cat: "Texnik holat" },
  fakePlate: { t: "Soxta yoki boshqa transportning raqamidan foydalanish", bhm: 10, cat: "Texnik holat" },
  kit: { t: "Aptechka, nimcha, oʻt oʻchirgich yoki avariya belgisi yoʻq", bhm: 0.5, cat: "Texnik holat" }
};

export const som = n => Math.round(n).toLocaleString("ru-RU").replace(/,/g, " ") + " soʻm";
export const fineSom = k => som(FINES[k].bhm * BHM);

export const DISCOUNT = "15 kun ichida toʻlansa 50%, 16–30 kunda 30% chegirma (mast holda boshqarishga chegirma yoʻq).";
export const POINTS = "12 oy ichida jarima ballari 12 dan oshsa, haydovchi kamida 6 oyga haydovchilik huquqidan mahrum qilinadi. Har bir ball 1 yildan keyin oʻchadi.";

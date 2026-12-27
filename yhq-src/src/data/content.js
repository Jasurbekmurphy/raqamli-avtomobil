import TAQVIM from "./taqvim.json";
export { TAQVIM };

// OʻMT asosida tayyorlangan mavzular (1–24)
export const READY = 24;
export const TOPICS = TAQVIM.slice(0, READY).map(t => ({ ...t }));

const cache = {};
export async function loadLesson(n) {
  if (!cache[n]) cache[n] = fetch(`${import.meta.env.BASE_URL}data/m${String(n).padStart(2, "0")}.json`).then(r => r.json());
  return cache[n];
}
export async function loadAllTests() {
  const all = await Promise.all(TOPICS.map(t => loadLesson(t.n)));
  return all.flatMap(l => l.tests.filter(q => q.a != null).map(q => ({ ...q, n: l.n })));
}

export const LEX_YHQ = "https://lex.uz/docs/-5953883";

// YHQ (VM 2022-yil 12-apreldagi 172-son qarori, 1-ilova) boblari
export const YHQ_CHAPTERS = [
  ["Umumiy qoidalar", "Qoidalarning amal qilish doirasi va asosiy tushunchalar: yoʻl, qatnov qismi, chorraha, piyodalar oʻtish joyi, quvib oʻtish, toʻxtash va boshqalar."],
  ["Haydovchilarning umumiy majburiyatlari", "Hujjatlarni olib yurish, kamar taqish, inspektor talabini bajarish, mast holda boshqarmaslik, telefondan qoʻlda foydalanmaslik."],
  ["YTH sodir boʻlganda haydovchining majburiyatlari", "Darhol toʻxtash, avariya ishorasini yoqish, belgini qoʻyish, jabrlanganga yordam berish va xabar qilish."],
  ["Piyodalarning majburiyatlari", "Trotuar va piyodalar oʻtish joylaridan foydalanish, svetofor ishorasiga amal qilish."],
  ["Yoʻlovchilarning majburiyatlari", "Kamar taqish, toʻxtagan transportga faqat trotuar tomondan chiqish-tushish."],
  ["Maxsus transport vositalarining imtiyozlari", "Koʻk (koʻk-qizil) yaltiroq chiroq va maxsus tovush ishorasi yoqilgan transportga yoʻl berish."],
  ["Svetofor va tartibga soluvchining ishoralari", "Yashil, sariq, qizil, miltillovchi ishoralar; tartibga soluvchi ishoralari svetofor va belgilardan ustun."],
  ["Ogohlantiruvchi va avariya ishoralari", "Burilish koʻrsatkichlari, tovush va yorugʻlik ishoralari, avariya toʻxtash belgisi."],
  ["Harakatlanishni boshlash va manyovr qilish", "Manyovrdan oldin ishora berish va boshqa qatnashchilarga xavf tugʻdirmaslik."],
  ["Transport vositalarining qatnov qismida joylashuvi", "Oʻng tomonlama harakat, boʻlaklar, oraliq masofa va yon interval."],
  ["Harakatlanish tezligi", "Tezlikni yoʻl, ob-havo va koʻrinishga moslash; aholi punktlarida va undan tashqarida ruxsat etilgan tezliklar."],
  ["Quvib oʻtish", "Quvib oʻtish shartlari va taqiqlangan joylar: chorraha, piyodalar oʻtish joyi, temir yoʻl kesishmasi, koʻrinish cheklangan joylar."],
  ["Toʻxtash va toʻxtab turish", "Ruxsat etilgan va taqiqlangan joylar, piyodalar oʻtish joyi va chorrahadan masofa."],
  ["Chorrahalardan oʻtish", "Burilishda piyodalar va velosipedchilarga yoʻl berish, chorrahada tirbandlik yaratmaslik."],
  ["Tartibga solinadigan chorrahalar", "Svetofor yoki tartibga soluvchi bilan boshqariladigan chorrahalarda harakatlanish tartibi."],
  ["Tartibga solinmaydigan chorrahalar", "Asosiy va ikkinchi darajali yoʻl, teng ahamiyatli yoʻllarda «oʻng tomondagi xalaqit» qoidasi."],
  ["Piyodalar oʻtish joylari va jamoat transporti bekatlari", "Piyodaga yoʻl berish, oʻtish joyida va undan oldin quvib oʻtmaslik."],
  ["Temir yoʻl kesishmalari orqali harakatlanish", "Faqat belgilangan kesishmalardan oʻtish; qizil chiroq va shlagbaumda toʻxtash."],
  ["Avtomagistrallarda harakatlanish", "Magistralda taqiqlangan harakatlar: orqaga yurish, burilish, piyoda va sekin transport."],
  ["Turar-joy dahalarida harakatlanish", "Piyodalar ustunligi, tezlik cheklovi va toʻxtab turish talablari."],
  ["Tik qiyalik va nishabliklarda harakatlanish", "Torayishda va qiyalikda yoʻl berish tartibi."],
  ["Jamoat transporti imtiyozlari", "Bekatdan chiqayotgan avtobusga yoʻl berish."],
  ["Tashqi yoritish asboblaridan foydalanish", "Yaqin va uzoq chiroqlar, qorongʻida va yomon koʻrinishda yoritish talablari."],
  ["Mexanik transport vositalarini shatakka olish", "Egiluvchan va qattiq shatak, shatakka olish taqiqlangan holatlar."],
  ["Haydashga oʻrgatish", "Oʻqituvchi ishtirokida oʻrgatish talablari."],
  ["Yoʻlovchilarni tashish", "Bolalarni tashish, ruxsat etilgan yoʻlovchilar soni."],
  ["Yuk tashish", "Yukni joylash, mahkamlash va oʻlchamlar."],
  ["Velosiped, moped, ot-arava va hayvon haydashga qoʻshimcha talablar", "Velosipedchilar uchun talablar va taqiqlar."],
  ["Mansabdor shaxslar va fuqarolarning majburiyatlari", "Yoʻl harakati xavfsizligini taʼminlash, transportni roʻyxatdan oʻtkazish va raqam belgilari."]
];

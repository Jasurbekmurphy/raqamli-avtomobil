import fs from "fs"; import { SIGNS } from "/tmp/w/flow/signs.mjs"; import { BELGI } from "/tmp/w/flow/belgi.mjs";
const X = {
"71.7":"belgi|!|Biletda 150-300 m belgilangan. Amaldagi 1-ilovada bu masofalar aholi punktidan tashqari uchun ko'rsatilgan, aholi punktida ogohlantiruvchi belgilar 50-100 m oldin o'rnatiladi.",
"73.1":"belgi||1.15 “Sirpanchiq yo'l” belgisi. Keskin tormoz yoki burilish sirpanishga olib keladi, shuning uchun tezlik oldindan ravon kamaytiriladi.",
"73.3":"belgi||1.16 “Notekis yo'l” belgisi. Notekislikda g'ildirak yo'ldan uziladi, keskin harakat avtomobil turg'unligini buzadi.",
"74.2":"belgi||1.22 belgisi velosiped yo'lkasi bilan kesishuv haqida ogohlantiradi. Chorrahadan tashqarida, tartibga solinmagan kesishuvda velosipedchi yo'l beradi.",
"75.8":"belgi||7.13 “Asosiy yo'lning yo'nalishi” jadvalchasi 2.1 belgisi bilan birga chorrahada asosiy yo'l qayerga burilishini ko'rsatadi.",
"76.1":"belgi||3.1 “Kirish taqiqlangan” belgisi hamma transportga tegishli, faqat belgilangan yo'nalishli transport mustasno.",
"76.3":"belgi||3.3 belgisi faqat mexanik transportni taqiqlaydi. Velosiped, ot-arava va yo'nalishli transport harakatlanishi mumkin.",
"76.4":"belgi||3.4 belgisida vazn yozilgan bo'lsa, taqiq to'liq vazni shu ko'rsatkichdan ortiq yuk avtomobillariga tegishli.",
"76.7":"belgi||3.6 belgisi sekin yuradigan traktorlarni yo'ldan chiqaradi, shunda umumiy oqim tezligi oshadi.",
"76.10":"belgi||3.8 belgisi sekin yuradigan ot-aravalarni cheklaydi, mexanik transport harakati yengillashadi.",
"77.4":"belgi||3.12 belgisi o'qqa tushadigan og'irlikni cheklaydi, umumiy vaznni emas. 17 tonna uch o'qqa bo'linsa, har biriga 6 tonnadan kam tushadi.",
"77.6":"belgi||Yuk bilan birga balandlik 3,6 m, belgi esa 3,5 m dan baland transportni taqiqlaydi.",
"77.9":"belgi||3.18.1 belgisining ta'siri belgilangan yo'nalishli transportga tegishli emas, qolganlarga o'ngga burilish taqiqlanadi.",
"78.2":"belgi||3.18.2 belgisi faqat chapga burilishni taqiqlaydi, qayrilib olishga ruxsat qoladi.",
"78.3":"belgi||3.19 belgisi faqat qayrilib olishni taqiqlaydi. Chapga burilish mumkin.",
"78.5":"belgi||3.20 belgisi ta'sirida ham soatiga 40 km dan sekin yurayotgan yakka transportni quvib o'tish mumkin.",
"78.7":"belgi||3.26 belgisi tovush ishorasini taqiqlaydi, faqat yo'l-transport hodisasining oldini olish holati mustasno.",
"78.8":"belgi||3.27 “To'xtash taqiqlangan” belgisining ta'siri belgilangan yo'nalishli transportga tegishli emas.",
"78.9":"belgi||3.28 to'xtab turishni taqiqlaydi. Yuk ortish yoki tushirish uchun to'xtash mumkin, nogironligi bor haydovchilarga esa istisno qilingan.",
"79.3":"belgi||4.1.1 belgisi qarshisida faqat to'g'riga harakatlanish mumkin, burilish va qayrilish taqiqlanadi.",
"79.5":"belgi||4.1.3 belgisi chapga burilishga ruxsat beradi. Chapga ruxsat bergan belgi qayrilib olishga ham ruxsat beradi.",
"79.7":"navbat||Aylanma harakatdagi avtomobil asosiy yo'lda. Kirish oldida “Yo'l bering” belgisi bor, shuning uchun qizil avtomobil sariqni o'tkazib yuboradi.",
"79.8":"toxtash||Ikkala transport yo'lning ikki chetida ro'parama-ro'para to'xtagan va oraliqni toraytirib qo'ygan. Biletga ko'ra ikkalasi ham qoidani buzgan.",
"79.9":"toxtash|91-band|Bekatdan 15 metrdan yaqin joyda to'xtash taqiqlanadi, chunki bu avtobusga bekatga kirish va chiqishni qiyinlashtiradi.",
"79.10":"navbat|!|Biletda avtobus belgilangan. Lekin svetofor ishlab turganda imtiyoz belgilari hisobga olinmaydi va 99-bandga ko'ra chapga burilayotgan avtomobil qarshidan to'g'riga kelayotganga yo'l beradi.",
};
const L = []; const a = s => s.replace(/ʻ/g, "'").replace(/ʼ/g, "'");
for (const [k, c] of Object.entries(BELGI)) if (!X[k]) L.push(`${k}|belgi||${c} “${a(SIGNS[c].n)}” belgisi. ${a(SIGNS[c].d)}`);
for (const [k, v] of Object.entries(X)) L.push(k + "|" + v);
fs.writeFileSync("/tmp/w/pt/izoh4.txt", L.join("\n") + "\n"); console.log(L.length);

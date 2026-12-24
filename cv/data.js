// Olam CV — tayyor namunalar (10 kasb), motivatsion xat shablonlari (5 til) va rang palitrasi.
// Namunalardagi ism, kompaniya va aloqa ma’lumotlari o‘ylab topilgan.

export const COLORS = ['#5b3fd6', '#1f3a5f', '#111111', '#16365c', '#0e4194', '#1f9d8a', '#16a34a', '#a07d4a', '#7a1f2b', '#e2553a', '#c2185b', '#0891b2'];
export const FREE_COLORS = ['#5b3fd6', '#1f3a5f', '#111111', '#1f9d8a', '#7a1f2b', '#e2553a'];

const S = (o) => o;
export const SAMPLES = [
  S({ key: 'dev', job: 'Dasturchi', icon: '💻', tpl: 'developer', data: {
    title: 'Frontend dasturchi', lang: 'uz', tpl: 'developer',
    p: { first: 'Jasur', last: 'Karimov', headline: 'Frontend dasturchi · React / TypeScript', phone: '+998 90 123 45 67', email: 'jasur.karimov@email.uz', address: 'Toshkent, O‘zbekiston', link: 'github.com/jasurdev', link2: 'linkedin.com/in/jasurkarimov' },
    about: { summary: '5 yillik tajribaga ega frontend dasturchi. Yuqori yuklamali veb-ilovalar, Telegram Mini App va onlayn do‘konlar interfeyslarini yarataman. Toza kod, tezkor ishlash va foydalanuvchi tajribasiga katta e’tibor beraman.', goal: 'Mahsulot jamoasida senior frontend dasturchi sifatida murakkab interfeyslar arxitekturasini boshqarish.' },
    exp: [
      { company: 'Digital Bridge MChJ', role: 'Frontend dasturchi (Middle+)', city: 'Toshkent', start: '2022-03', now: true, tasks: 'React va TypeScript asosida onlayn do‘kon interfeysini ishlab chiqish\nDizayn tizimi va 60+ qayta ishlatiladigan komponent yaratish\nCode review va yosh dasturchilarga mentorlik', results: 'Sahifa yuklanish tezligi 2,1 barobar oshdi\nBuyurtma rasmiylashtirish konversiyasi 18% ga ko‘tarildi' },
      { company: 'SoftLine Group', role: 'Junior frontend dasturchi', city: 'Toshkent', start: '2020-06', end: '2022-02', tasks: 'Vue.js da ichki CRM tizimi modullarini yozish\nREST API bilan integratsiya va unit testlar' },
    ],
    edu: [{ school: 'Muhammad al-Xorazmiy nomidagi TATU', field: 'Dasturiy injiniring', degree: 'Bakalavr', start: '2016-09', end: '2020-06' }],
    skills: { pro: 'React, TypeScript, Next.js, Redux Toolkit, REST / GraphQL', computer: 'Git, Docker, Figma, Jira', tech: 'Vite, Webpack, Jest, Playwright, CI/CD', personal: 'Mas’uliyatli, jamoada ishlay oladi, tez o‘rganadi' },
    langs: [{ name: 'O‘zbek', level: 4 }, { name: 'Rus', level: 4 }, { name: 'Ingliz', level: 3 }],
    projects: [{ name: 'Telegram Mini App do‘kon', link: 'github.com/jasurdev/tg-shop', desc: 'To‘lov, savat va buyurtma kuzatuvi bilan to‘liq Mini App. 12 000+ foydalanuvchi.' }],
    certs: [{ name: 'Meta Front-End Developer', org: 'Coursera', date: '2023-05' }],
    interests: 'Open source, shaxmat, velosiped',
  } }),
  S({ key: 'design', job: 'Dizayner', icon: '🎨', tpl: 'creative', data: {
    title: 'UI/UX dizayner', lang: 'uz', tpl: 'creative',
    p: { first: 'Malika', last: 'Rahimova', headline: 'UI/UX dizayner', phone: '+998 93 555 12 34', email: 'malika.design@email.uz', address: 'Samarqand, O‘zbekiston', link: 'behance.net/malikarahimova' },
    about: { summary: 'Mobil ilovalar va veb-servislar uchun qulay, chiroyli interfeyslar yarataman. Foydalanuvchi tadqiqotidan tortib tayyor prototipgacha bo‘lgan butun jarayonni bilaman.' },
    exp: [
      { company: 'Pixel Studio', role: 'UI/UX dizayner', city: 'Samarqand', start: '2021-09', now: true, tasks: 'Mobil bank ilovasi uchun yangi dizayn tizimi\nFoydalanuvchi intervyulari va usability testlar\nDasturchilar bilan birga dizaynni amalga oshirish', results: 'Ilova reytingi 3,9 dan 4,7 ga ko‘tarildi' },
      { company: 'Freelance', role: 'Grafik dizayner', start: '2019-01', end: '2021-08', tasks: 'Logotip, brendbuk va ijtimoiy tarmoq dizaynlari (40+ mijoz)' },
    ],
    edu: [{ school: 'Samarqand davlat universiteti', field: 'Dizayn', degree: 'Bakalavr', start: '2015-09', end: '2019-06' }],
    skills: { pro: 'UI dizayn, UX tadqiqot, prototiplash, dizayn tizimlari', computer: 'Figma, Adobe Illustrator, Photoshop, Protopie', personal: 'Ijodkor, diqqatli, muloqotchan' },
    langs: [{ name: 'O‘zbek', level: 4 }, { name: 'Rus', level: 3 }, { name: 'Ingliz', level: 3 }],
    courses: [{ name: 'Google UX Design', org: 'Coursera', date: '2022-02' }],
    interests: 'Illyustratsiya, fotografiya, sayohat',
  } }),
  S({ key: 'sales', job: 'Sotuvchi', icon: '🛍️', tpl: 'modern', data: {
    title: 'Savdo mutaxassisi', lang: 'uz', tpl: 'modern',
    p: { first: 'Bekzod', last: 'Tursunov', headline: 'Savdo bo‘yicha mutaxassis', phone: '+998 97 222 33 44', email: 'bekzod.t@email.uz', address: 'Andijon, O‘zbekiston' },
    about: { summary: 'Chakana va B2B savdoda 4 yillik tajriba. Mijoz ehtiyojini tez aniqlayman, ishonchli munosabat quraman va savdo rejasini muntazam oshirib bajaraman.' },
    exp: [
      { company: 'Texnomart savdo markazi', role: 'Katta sotuvchi-konsultant', city: 'Andijon', start: '2021-04', now: true, tasks: 'Maishiy texnika bo‘yicha mijozlarga maslahat\nMuddatli to‘lov shartnomalarini rasmiylashtirish\nYangi xodimlarni o‘qitish', results: 'Oylik savdo rejasini 12 oy ketma-ket 115% bajardim\n“Yil sotuvchisi” deb tan olindim (2023)' },
      { company: 'Baraka Market', role: 'Sotuvchi-kassir', start: '2019-08', end: '2021-03', tasks: 'Kassa bilan ishlash, tovar qabul qilish va joylashtirish' },
    ],
    edu: [{ school: 'Andijon iqtisodiyot kolleji', field: 'Savdo ishi', degree: 'O‘rta maxsus', start: '2016-09', end: '2019-06' }],
    skills: { pro: 'Faol sotuv, muzokara, e’tirozlar bilan ishlash, CRM', computer: '1C: Savdo, Excel, Telegram biznes', personal: 'Xushmuomala, stressga chidamli, maqsadga intiluvchan' },
    langs: [{ name: 'O‘zbek', level: 4 }, { name: 'Rus', level: 3 }],
    awards: [{ name: 'Yil sotuvchisi', org: 'Texnomart', date: '2023-12' }],
    license: 'B',
  } }),
  S({ key: 'manager', job: 'Menejer', icon: '📊', tpl: 'professional', data: {
    title: 'Loyiha menejeri', lang: 'uz', tpl: 'professional',
    p: { first: 'Dilnoza', last: 'Abdullayeva', headline: 'Loyiha menejeri (PMP)', phone: '+998 99 876 54 32', email: 'dilnoza.pm@email.uz', address: 'Toshkent, O‘zbekiston', link: 'linkedin.com/in/dilnozaabdullayeva' },
    about: { summary: 'IT va telekom sohasida 7 yillik loyiha boshqaruvi tajribasi. 15 kishilik jamoalarni boshqarganman, loyihalarni o‘z vaqtida va byudjet doirasida topshiraman.', goal: 'Raqamli transformatsiya dasturlarini boshqaruvchi portfel menejeri bo‘lish.' },
    exp: [
      { company: 'NetCom Solutions', role: 'Loyiha menejeri', city: 'Toshkent', start: '2020-01', now: true, tasks: 'Agile/Scrum bo‘yicha 3 ta mahsulot jamoasini boshqarish\nByudjet, muddat va xavflarni rejalashtirish\nBuyurtmachilar bilan muzokaralar', results: '12 ta loyiha muddatida topshirildi\nXarajatlar 14% ga qisqardi' },
      { company: 'Telekom Servis', role: 'Loyiha koordinatori', start: '2017-03', end: '2019-12', tasks: 'Tarmoq qurilish loyihalari hujjatlari va hisobotlari' },
    ],
    edu: [{ school: 'Toshkent davlat iqtisodiyot universiteti', field: 'Menejment', degree: 'Magistr', start: '2014-09', end: '2016-06' }],
    skills: { pro: 'Loyiha boshqaruvi, Agile/Scrum, xavflarni boshqarish, byudjetlash', computer: 'Jira, Confluence, MS Project, Excel', personal: 'Yetakchilik, tizimli fikrlash, muzokara' },
    langs: [{ name: 'O‘zbek', level: 4 }, { name: 'Rus', level: 4 }, { name: 'Ingliz', level: 4 }],
    certs: [{ name: 'PMP — Project Management Professional', org: 'PMI', date: '2021-10' }, { name: 'Professional Scrum Master I', org: 'Scrum.org', date: '2020-05' }],
  } }),
  S({ key: 'teacher', job: 'O‘qituvchi', icon: '📚', tpl: 'elegant', data: {
    title: 'Ingliz tili o‘qituvchisi', lang: 'uz', tpl: 'elegant',
    p: { first: 'Shahnoza', last: 'Yusupova', headline: 'Ingliz tili o‘qituvchisi · IELTS 8.0', phone: '+998 91 444 55 66', email: 'shahnoza.teacher@email.uz', address: 'Buxoro, O‘zbekiston' },
    about: { summary: '6 yildan beri maktab o‘quvchilari va kattalarga ingliz tilini o‘rgataman. Kommunikativ metod va zamonaviy raqamli vositalardan foydalanaman. O‘quvchilarimning 80% dan ortig‘i IELTS 6.5+ natija olgan.' },
    exp: [
      { company: 'Bright Future o‘quv markazi', role: 'Katta o‘qituvchi', city: 'Buxoro', start: '2020-09', now: true, tasks: 'IELTS va General English guruhlarini o‘qitish\nO‘quv dasturi va testlar tayyorlash\nYangi o‘qituvchilar uchun metodik seminarlar', results: '120+ o‘quvchi IELTS 6.5 va undan yuqori natija oldi' },
      { company: '21-maktab', role: 'Ingliz tili o‘qituvchisi', start: '2018-09', end: '2020-08', tasks: '5–9-sinflarda dars berish, til to‘garagi tashkil etish' },
    ],
    edu: [{ school: 'Buxoro davlat universiteti', field: 'Ingliz tili va adabiyoti', degree: 'Bakalavr', start: '2014-09', end: '2018-06' }],
    skills: { pro: 'IELTS tayyorlov, kommunikativ metod, dars rejalash', computer: 'Google Classroom, Quizlet, Canva', personal: 'Sabrli, ijodkor, rag‘batlantiruvchi' },
    langs: [{ name: 'O‘zbek', level: 4 }, { name: 'Ingliz', level: 4 }, { name: 'Rus', level: 3 }],
    certs: [{ name: 'IELTS Academic — 8.0', org: 'British Council', date: '2022-06' }, { name: 'CELTA', org: 'Cambridge', date: '2021-08' }],
    interests: 'Kitob o‘qish, kino, psixologiya',
  } }),
  S({ key: 'driver', job: 'Haydovchi', icon: '🚚', tpl: 'classic', data: {
    title: 'Haydovchi', lang: 'uz', tpl: 'classic',
    p: { first: 'Akmal', last: 'Nazarov', headline: 'Yuk mashinasi haydovchisi (C, CE)', phone: '+998 94 777 88 99', email: 'akmal.nazarov@email.uz', address: 'Qarshi, O‘zbekiston', birth: '1988-04-12' },
    about: { summary: '12 yillik avariyasiz haydash tajribasi. Shahar va xalqaro yo‘nalishlarda yuk tashiganman. Texnikani yaxshi bilaman, hujjatlarni tartibli yuritaman.' },
    exp: [
      { company: 'TransLogistic MChJ', role: 'Xalqaro yuk tashish haydovchisi', city: 'Qarshi', start: '2017-05', now: true, tasks: 'O‘zbekiston — Qozog‘iston — Rossiya yo‘nalishlarida yuk tashish\nYo‘l varaqasi va bojxona hujjatlarini yuritish\nTransportning texnik holatini nazorat qilish', results: '600 000+ km avariyasiz' },
      { company: 'Qashqadaryo qurilish', role: 'Haydovchi', start: '2012-03', end: '2017-04', tasks: 'Qurilish materiallarini tashish' },
    ],
    edu: [{ school: 'Qarshi avtotransport kolleji', field: 'Avtomobillarga texnik xizmat', degree: 'O‘rta maxsus', start: '2004-09', end: '2007-06' }],
    skills: { pro: 'Xalqaro marshrutlar, tez yordam ta’miri, takograf', personal: 'Intizomli, mas’uliyatli, sog‘lom turmush tarzi' },
    langs: [{ name: 'O‘zbek', level: 4 }, { name: 'Rus', level: 3 }],
    license: 'B, C, CE',
  } }),
  S({ key: 'chef', job: 'Oshpaz', icon: '👨‍🍳', tpl: 'executive', data: {
    title: 'Oshpaz', lang: 'uz', tpl: 'executive',
    p: { first: 'Sardor', last: 'Qodirov', headline: 'Bosh oshpaz o‘rinbosari', phone: '+998 95 321 65 87', email: 'sardor.chef@email.uz', address: 'Toshkent, O‘zbekiston' },
    about: { summary: 'Milliy va Yevropa oshxonasida 8 yillik tajriba. Menyu ishlab chiqish, tannarxni hisoblash va 10 kishilik oshxona jamoasini boshqarishni bilaman. Sanitariya talablariga qat’iy amal qilaman.' },
    exp: [
      { company: '“Navro‘z” restorani', role: 'Bosh oshpaz o‘rinbosari', city: 'Toshkent', start: '2021-02', now: true, tasks: 'Mavsumiy menyu ishlab chiqish\nMahsulot buyurtmasi va ombor hisobi\nOshpazlar smenasini boshqarish', results: 'Oziq-ovqat isrofi 22% ga kamaydi\nMenyudagi 15 ta yangi taom eng ko‘p sotiluvchilarga kirdi' },
      { company: 'City Hotel', role: 'Oshpaz', start: '2016-06', end: '2021-01', tasks: 'Banket va nonushta menyusi, issiq taomlar sexi' },
    ],
    edu: [{ school: 'Toshkent turizm kolleji', field: 'Oshpazlik', degree: 'O‘rta maxsus', start: '2013-09', end: '2016-06' }],
    skills: { pro: 'Milliy oshxona, Yevropa oshxonasi, menyu tannarxi, HACCP', personal: 'Ijodkor, tezkor, jamoani boshqara oladi' },
    langs: [{ name: 'O‘zbek', level: 4 }, { name: 'Rus', level: 3 }, { name: 'Turk', level: 2 }],
    courses: [{ name: 'Fransuz oshxonasi asoslari', org: 'Culinary Academy', date: '2019-11' }],
  } }),
  S({ key: 'student', job: 'Talaba', icon: '🎓', tpl: 'student', data: {
    title: 'Talaba', lang: 'uz', tpl: 'student', order: ['summary', 'education', 'experience', 'skills', 'languages', 'projects', 'certs', 'courses', 'awards', 'interests', 'license'],
    p: { first: 'Madina', last: 'Ergasheva', headline: 'Iqtisodiyot talabasi · amaliyot izlayapman', phone: '+998 88 123 98 76', email: 'madina.ergasheva@email.uz', address: 'Namangan, O‘zbekiston', link: 'linkedin.com/in/madinaergasheva' },
    about: { summary: 'Iqtisodiyot fakulteti 3-kurs talabasi. Moliyaviy tahlil va ma’lumotlar bilan ishlashga qiziqaman. Amaliyot orqali bilimimni real loyihalarda qo‘llamoqchiman.' },
    edu: [{ school: 'Namangan davlat universiteti', field: 'Iqtisodiyot', degree: 'Bakalavr (3-kurs)', start: '2022-09', end: '2026-06', info: 'GPA 4.6 / 5. Talabalar ilmiy jamiyati a’zosi.' }],
    exp: [{ company: 'Ipak Yo‘li bank filiali', role: 'Amaliyotchi', start: '2024-07', end: '2024-08', tasks: 'Mijozlar arizalarini ro‘yxatga olish\nKredit hujjatlarini tayyorlashda yordam' }],
    skills: { pro: 'Moliyaviy tahlil asoslari, hisobotlar', computer: 'Excel, Power BI, Google Sheets', personal: 'Tirishqoq, tez o‘rganadi, tashabbuskor' },
    langs: [{ name: 'O‘zbek', level: 4 }, { name: 'Ingliz', level: 3 }, { name: 'Rus', level: 2 }],
    projects: [{ name: 'Viloyat kichik biznesi tahlili', desc: 'Ilmiy maqola: 300 ta tadbirkor so‘rovnomasi asosida.' }],
    awards: [{ name: 'Universitet olimpiadasi, 2-o‘rin', org: 'NamDU', date: '2023-04' }],
    interests: 'Volontyorlik, debat, voleybol',
  } }),
  S({ key: 'engineer', job: 'Muhandis', icon: '⚙️', tpl: 'europass', data: {
    title: 'Elektr muhandisi', lang: 'uz', tpl: 'europass',
    p: { first: 'Otabek', last: 'Saidov', headline: 'Elektr muhandisi', phone: '+998 90 987 65 43', email: 'otabek.saidov@email.uz', address: 'Navoiy, O‘zbekiston', birth: '1992-09-03' },
    about: { summary: 'Sanoat korxonalarida elektr ta’minoti tizimlarini loyihalash va ekspluatatsiya qilishda 9 yillik tajriba. Energiya tejash loyihalarini amalga oshirganman.' },
    exp: [
      { company: 'Navoiy sanoat kompleksi', role: 'Bosh elektr muhandisi', city: 'Navoiy', start: '2019-01', now: true, tasks: '0,4–10 kV elektr tarmoqlarini ekspluatatsiya qilish\nTa’mirlash rejalari va xavfsizlik nazorati\n12 nafar elektrchilar brigadasini boshqarish', results: 'Energiya sarfi yiliga 9% ga kamaydi' },
      { company: 'EnergoMontaj', role: 'Loyiha muhandisi', start: '2015-08', end: '2018-12', tasks: 'Podstansiyalar loyihasi, AutoCAD chizmalari' },
    ],
    edu: [{ school: 'Toshkent davlat texnika universiteti', field: 'Elektr energetikasi', degree: 'Bakalavr', start: '2011-09', end: '2015-06' }],
    skills: { pro: 'Elektr ta’minoti, rele himoyasi, PLC, energiya auditi', computer: 'AutoCAD, EPLAN, MS Office', personal: 'Aniqlik, xavfsizlik madaniyati, yetakchilik' },
    langs: [{ name: 'O‘zbek', level: 4 }, { name: 'Rus', level: 4 }, { name: 'Ingliz', level: 2 }],
    certs: [{ name: 'Elektr xavfsizligi, V guruh', org: 'Sanoatgeokontexnazorat', date: '2023-03' }],
    license: 'B',
  } }),
  S({ key: 'marketing', job: 'Marketolog', icon: '📣', tpl: 'minimal', data: {
    title: 'Marketing mutaxassisi', lang: 'uz', tpl: 'minimal',
    p: { first: 'Nigora', last: 'Xolmatova', headline: 'Digital marketing mutaxassisi', phone: '+998 93 246 80 13', email: 'nigora.marketing@email.uz', address: 'Toshkent, O‘zbekiston', link: 'nigora.uz' },
    about: { summary: 'SMM, kontekst reklama va kontent marketing bo‘yicha 5 yillik tajriba. Ma’lumotlarga asoslangan kampaniyalar orqali brendlarning sotuvini oshiraman.' },
    exp: [
      { company: 'Brand Lab agentligi', role: 'Digital marketing menejeri', city: 'Toshkent', start: '2021-05', now: true, tasks: '10+ mijoz uchun reklama strategiyasi\nMeta Ads, Google Ads va Telegram Ads kampaniyalari\nKontent reja va hisobotlar', results: 'Mijozlar uchun lid narxi o‘rtacha 35% arzonlashdi\nInstagram auditoriyasi 6 oyda 4 barobar o‘sdi' },
      { company: 'Fresh Food', role: 'SMM mutaxassisi', start: '2019-09', end: '2021-04', tasks: 'Instagram va Telegram kanallarini yuritish' },
    ],
    edu: [{ school: 'Jahon iqtisodiyoti va diplomatiya universiteti', field: 'Xalqaro marketing', degree: 'Bakalavr', start: '2015-09', end: '2019-06' }],
    skills: { pro: 'Strategiya, target reklama, SEO, kopirayting, analitika', computer: 'Meta Business Suite, Google Analytics 4, Canva, Notion', personal: 'Kreativ, tahliliy fikrlaydi, muloqotchan' },
    langs: [{ name: 'O‘zbek', level: 4 }, { name: 'Rus', level: 4 }, { name: 'Ingliz', level: 3 }],
    certs: [{ name: 'Google Ads Search', org: 'Google', date: '2022-09' }],
    interests: 'Brending, podkastlar, yugurish',
  } }),
];

// ---------- motivatsion xat shablonlari ----------
// {name} {role} {company} {recipient} {intro} {why} {skills} {years}
export const LETTERS = {
  standard: { name: 'Standart', desc: 'Har qanday vakansiya uchun', free: true },
  experienced: { name: 'Tajribali mutaxassis', desc: 'Natijalar va tajribaga urg‘u', free: false },
  junior: { name: 'Yangi boshlovchi', desc: 'Talaba va bitiruvchilar uchun', free: false },
  career: { name: 'Kasb almashtirish', desc: 'Yangi sohaga o‘tayotganlar uchun', free: false },
  short: { name: 'Qisqa va lo‘nda', desc: 'Email yoki Telegram uchun', free: false },
};
export const LETTER_ORDER = ['standard', 'experienced', 'junior', 'career', 'short'];
const LT = {
  uz: {
    standard: '{dear}\n\nSizning kompaniyangizdagi {role} lavozimiga o‘z nomzodimni taklif qilmoqchiman. {intro}\n\n{why}\n\nMening asosiy ko‘nikmalarim: {skills}. Ishonchim komilki, bu bilim va tajriba {company} jamoasiga foyda keltiradi.\n\nRezyumemni ilova qilaman. Suhbat uchun qulay vaqtda siz bilan uchrashishdan mamnun bo‘laman. E’tiboringiz uchun rahmat.',
    experienced: '{dear}\n\n{years} yillik tajribamni {company}dagi {role} lavozimida qo‘llash istagida ushbu xatni yozmoqdaman. {intro}\n\nOldingi ish joylarimda aniq natijalarga erishganman va mas’uliyatni o‘z zimmamga olishga odatlanganman. {why}\n\nKuchli tomonlarim: {skills}. Jamoangizga tezda qo‘shilib, birinchi oylardanoq natija ko‘rsatishga tayyorman.\n\nRezyumemda batafsil ma’lumot berilgan. Suhbatga taklif qilsangiz, minnatdor bo‘lardim.',
    junior: '{dear}\n\n{company}dagi {role} lavozimiga ariza bermoqdaman. {intro}\n\nGarchi ish tajribam hali katta bo‘lmasa-da, o‘qish davomida olgan bilimlarim va amaliyotdagi ishlarim meni bu yo‘nalishga tayyorladi. {why}\n\nMen {skills} bo‘yicha bilimga egaman, tez o‘rganaman va yangi vazifalardan qo‘rqmayman. Sizning jamoangizda rivojlanish va foyda keltirish imkoniyatini juda qadrlayman.\n\nSuhbatga taklif etsangiz, mamnuniyat bilan kelaman. Rahmat.',
    career: '{dear}\n\n{company}dagi {role} lavozimi menga juda qiziq. {intro}\n\nOldingi sohamda shakllangan ko‘nikmalarim — tahliliy fikrlash, mas’uliyat va odamlar bilan ishlash — yangi yo‘nalishimda ham katta afzallik beradi. {why}\n\nSo‘nggi vaqtda {skills} bo‘yicha bilimimni chuqurlashtirdim va uni amalda qo‘llashga tayyorman.\n\nKasbiy yo‘limdagi bu muhim qadamni sizning jamoangizda qo‘yishni istayman. Suhbat uchun vaqt ajratsangiz, xursand bo‘laman.',
    short: '{dear}\n\n{role} vakansiyasi bo‘yicha murojaat qilyapman. {intro} Asosiy ko‘nikmalarim: {skills}.\n\n{why}\n\nRezyumemni ilova qildim. Qulay vaqtda suhbatlashishga tayyorman. Rahmat!',
  },
  ru: {
    standard: '{dear}\n\nПрошу рассмотреть мою кандидатуру на должность «{role}» в компании {company}. {intro}\n\n{why}\n\nМои ключевые навыки: {skills}. Уверен(а), что мои знания и опыт будут полезны команде {company}.\n\nРезюме прилагаю. Буду рад(а) встретиться в удобное для вас время. Благодарю за внимание.',
    experienced: '{dear}\n\nПишу вам, чтобы предложить свой опыт работы ({years} лет) на должности «{role}» в {company}. {intro}\n\nНа предыдущих местах работы я добивался(ась) измеримых результатов и привык(ла) брать на себя ответственность. {why}\n\nМои сильные стороны: {skills}. Готов(а) быстро включиться в работу и показать результат уже в первые месяцы.\n\nПодробности — в резюме. Буду благодарен(на) за приглашение на собеседование.',
    junior: '{dear}\n\nОткликаюсь на вакансию «{role}» в компании {company}. {intro}\n\nПусть мой опыт работы пока невелик, знания, полученные во время учёбы и стажировки, подготовили меня к этой роли. {why}\n\nЯ владею навыками: {skills}, быстро учусь и не боюсь новых задач. Буду ценить возможность расти и приносить пользу в вашей команде.\n\nС удовольствием приду на собеседование. Спасибо.',
    career: '{dear}\n\nДолжность «{role}» в {company} мне очень интересна. {intro}\n\nНавыки, сформированные в прежней сфере — аналитическое мышление, ответственность, работа с людьми, — станут преимуществом и на новом направлении. {why}\n\nВ последнее время я углубил(а) знания в области: {skills} и готов(а) применять их на практике.\n\nХочу сделать этот важный шаг в карьере именно в вашей команде. Буду рад(а) возможности пообщаться.',
    short: '{dear}\n\nОткликаюсь на вакансию «{role}». {intro} Ключевые навыки: {skills}.\n\n{why}\n\nРезюме во вложении. Готов(а) к разговору в удобное время. Спасибо!',
  },
  en: {
    standard: '{dear}\n\nI am writing to apply for the {role} position at {company}. {intro}\n\n{why}\n\nMy key skills include {skills}. I am confident that my knowledge and experience would be a valuable addition to the {company} team.\n\nPlease find my CV attached. I would welcome the opportunity to discuss my application at your convenience. Thank you for your consideration.',
    experienced: '{dear}\n\nI am excited to bring my {years} years of experience to the {role} role at {company}. {intro}\n\nIn my previous positions I have consistently delivered measurable results and taken ownership of complex work. {why}\n\nMy core strengths are {skills}. I am ready to get up to speed quickly and deliver impact from the very first months.\n\nMy CV provides further details. I would be grateful for the opportunity to interview.',
    junior: '{dear}\n\nI would like to apply for the {role} position at {company}. {intro}\n\nWhile my professional experience is still growing, my studies and internship have prepared me well for this role. {why}\n\nI have skills in {skills}, I learn fast and I enjoy new challenges. I would truly value the chance to grow and contribute as part of your team.\n\nI would be happy to attend an interview. Thank you.',
    career: '{dear}\n\nThe {role} position at {company} strongly appeals to me. {intro}\n\nThe skills I built in my previous field — analytical thinking, responsibility and working with people — will be a real advantage in this new direction. {why}\n\nRecently I have deepened my knowledge of {skills} and I am ready to apply it in practice.\n\nI would love to take this important career step with your team and would welcome the chance to talk.',
    short: '{dear}\n\nI am applying for the {role} vacancy. {intro} My key skills: {skills}.\n\n{why}\n\nMy CV is attached. I am available for a call at any convenient time. Thank you!',
  },
  tr: {
    standard: '{dear}\n\n{company} bünyesindeki {role} pozisyonu için başvurmak istiyorum. {intro}\n\n{why}\n\nTemel yeteneklerim: {skills}. Bilgi ve deneyimimin {company} ekibine değer katacağına inanıyorum.\n\nÖzgeçmişimi ekte sunuyorum. Uygun bir zamanda görüşme fırsatı bulmaktan memnuniyet duyarım. İlginiz için teşekkür ederim.',
    experienced: '{dear}\n\n{years} yıllık deneyimimi {company} şirketindeki {role} pozisyonunda kullanmak istiyorum. {intro}\n\nÖnceki görevlerimde ölçülebilir sonuçlar elde ettim ve sorumluluk almaya alışkınım. {why}\n\nGüçlü yönlerim: {skills}. Ekibinize hızla uyum sağlayıp ilk aylardan itibaren sonuç üretmeye hazırım.\n\nAyrıntılar özgeçmişimde yer alıyor. Görüşmeye davet ederseniz memnun olurum.',
    junior: '{dear}\n\n{company} şirketindeki {role} pozisyonuna başvuruyorum. {intro}\n\nİş deneyimim henüz sınırlı olsa da eğitimim ve stajım beni bu role hazırladı. {why}\n\n{skills} konularında bilgi sahibiyim, hızlı öğrenirim ve yeni görevlerden çekinmem. Ekibinizde gelişme ve katkı sağlama fırsatını çok önemsiyorum.\n\nGörüşmeye memnuniyetle gelirim. Teşekkürler.',
    career: '{dear}\n\n{company} şirketindeki {role} pozisyonu ilgimi çok çekiyor. {intro}\n\nÖnceki alanımda kazandığım analitik düşünme, sorumluluk ve insanlarla çalışma becerileri yeni alanımda da büyük avantaj sağlayacak. {why}\n\nSon dönemde {skills} konularında bilgimi derinleştirdim ve bunu uygulamaya hazırım.\n\nKariyerimdeki bu önemli adımı sizin ekibinizde atmak isterim. Görüşme fırsatı için şimdiden teşekkür ederim.',
    short: '{dear}\n\n{role} ilanınız için başvuruyorum. {intro} Temel yeteneklerim: {skills}.\n\n{why}\n\nÖzgeçmişim ektedir. Uygun bir zamanda görüşmeye hazırım. Teşekkürler!',
  },
  de: {
    standard: '{dear}\n\nhiermit bewerbe ich mich um die Stelle als {role} bei {company}. {intro}\n\n{why}\n\nZu meinen wichtigsten Kenntnissen gehören {skills}. Ich bin überzeugt, dass mein Wissen und meine Erfahrung das Team von {company} bereichern.\n\nMeinen Lebenslauf finden Sie im Anhang. Über die Gelegenheit zu einem persönlichen Gespräch freue ich mich sehr.',
    experienced: '{dear}\n\ngerne möchte ich meine Berufserfahrung von {years} Jahren als {role} bei {company} einbringen. {intro}\n\nIn meinen bisherigen Positionen habe ich messbare Ergebnisse erzielt und Verantwortung übernommen. {why}\n\nMeine Stärken sind {skills}. Ich kann mich schnell einarbeiten und bereits in den ersten Monaten Ergebnisse liefern.\n\nWeitere Details entnehmen Sie bitte meinem Lebenslauf. Über eine Einladung zum Vorstellungsgespräch freue ich mich.',
    junior: '{dear}\n\nhiermit bewerbe ich mich um die Stelle als {role} bei {company}. {intro}\n\nAuch wenn meine Berufserfahrung noch wächst, haben mich Studium und Praktikum gut auf diese Aufgabe vorbereitet. {why}\n\nIch verfüge über Kenntnisse in {skills}, lerne schnell und nehme neue Herausforderungen gerne an. Die Chance, mich in Ihrem Team weiterzuentwickeln, würde ich sehr schätzen.\n\nÜber ein Vorstellungsgespräch freue ich mich. Vielen Dank.',
    career: '{dear}\n\ndie Stelle als {role} bei {company} spricht mich sehr an. {intro}\n\nDie Fähigkeiten aus meinem bisherigen Bereich — analytisches Denken, Verantwortungsbewusstsein und Teamarbeit — sind auch in meiner neuen Richtung ein klarer Vorteil. {why}\n\nZuletzt habe ich meine Kenntnisse in {skills} vertieft und möchte sie nun in der Praxis anwenden.\n\nDiesen wichtigen beruflichen Schritt würde ich gerne in Ihrem Team gehen und freue mich auf ein Gespräch.',
    short: '{dear}\n\nhiermit bewerbe ich mich auf die Stelle als {role}. {intro} Meine wichtigsten Kenntnisse: {skills}.\n\n{why}\n\nMein Lebenslauf liegt bei. Für ein Gespräch stehe ich jederzeit gerne zur Verfügung. Vielen Dank!',
  },
};
const DEAR = { uz: r => (r ? `Hurmatli ${r}!` : 'Hurmatli ishga qabul qilish bo‘limi!'), ru: r => (r ? `Уважаемый(ая) ${r}!` : 'Уважаемый(ая) руководитель!'), en: r => (r ? `Dear ${r},` : 'Dear Hiring Manager,'), tr: r => (r ? `Sayın ${r},` : 'Sayın Yetkili,'), de: r => (r ? `Sehr geehrte(r) ${r},` : 'Sehr geehrte Damen und Herren,') };
const FALL = { uz: { role: 'ushbu', company: 'kompaniyangiz', skills: 'kasbiy bilimlar', years: 'bir necha' }, ru: { role: 'специалист', company: 'вашей компании', skills: 'профессиональные знания', years: 'несколько' }, en: { role: 'advertised', company: 'your company', skills: 'relevant professional skills', years: 'several' }, tr: { role: 'ilgili', company: 'şirketiniz', skills: 'mesleki bilgiler', years: 'birkaç' }, de: { role: 'ausgeschriebene Position', company: 'Ihrem Unternehmen', skills: 'fundierte Fachkenntnisse', years: 'mehreren' } };
export function letterText(tpl, lang, v) {
  const t = (LT[lang] || LT.uz)[tpl] || LT.uz.standard, F = FALL[lang] || FALL.uz;
  const map = { dear: (DEAR[lang] || DEAR.uz)(String(v.recipient || '').trim()), role: v.role || F.role, company: v.company || F.company, intro: v.intro || '', why: v.why || '', skills: v.skills || F.skills, years: v.years || F.years, name: v.name || '' };
  return t.replace(/\{(\w+)\}/g, (_, k) => String(map[k] ?? '').trim()).replace(/ +\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/ {2,}/g, ' ').trim();
}
// CV ma’lumotidan xat uchun ko‘nikma va tajriba yili
export function fromCv(cv) {
  const sk = cv?.skills || {}; const list = [sk.pro, sk.tech, sk.computer].join(',').split(/[\n,;]+/).map(s => s.trim()).filter(Boolean).slice(0, 4);
  let months = 0; for (const e of cv?.exp || []) { const a = /^(\d{4})-(\d{2})/.exec(e.start || ''), b = e.now ? [0, new Date().getFullYear(), new Date().getMonth() + 1] : /^(\d{4})-(\d{2})/.exec(e.end || ''); if (a && b) months += Math.max(0, (b[1] - a[1]) * 12 + (b[2] - a[2])); }
  return { skills: list.join(', '), years: months >= 12 ? String(Math.round(months / 12)) : '' };
}

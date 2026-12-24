// Olam · Ramazon 2027 (1448). Hech qanday soxta ma’lumot yo‘q:
// — sana: xalqaro astronomik hisob (Qozog‘iston/Qirg‘iziston diniy idoralari taqvimi, Diyanet) — O‘zbekiston musulmonlari idorasi e’lon qilganda tasdiqlanadi;
// — namoz vaqtlari: qurilmada hisoblanadi (bomdod/xufton 15.5°, asr — Hanafiy, shom — quyosh botishi + ihtiyot), islom.uz taqvimi bilan ±1 daqiqa mos (tekshirilgan);
// — fitr/fidya/zakot: O‘zbekiston musulmonlari idorasi Fatvo markazi qarori (2026/1447), 2027 uchun e’lon qilinganda yangilanadi.
const tg = window.Telegram?.WebApp;
const START = '2027-02-08'; // 1-ramazon 1448 (taxminiy)
const FATVO = {
  year: '2026 (1447)',
  url: 'https://fatvo.uz/',
  nisob: 100000000
};
const FITR = [
  { k: 'bugdoy', uz: '2 kg bug‘doy', ru: '2 кг пшеницы', en: '2 kg wheat', v: 10000 },
  { k: 'un', uz: '2 kg bug‘doy uni', ru: '2 кг пшеничной муки', en: '2 kg wheat flour', v: 12000 },
  { k: 'arpa', uz: '4 kg arpa', ru: '4 кг ячменя', en: '4 kg barley', v: 20000 },
  { k: 'mayiz', uz: '2 kg mayiz', ru: '2 кг изюма', en: '2 kg raisins', v: 110000 },
  { k: 'xurmo', uz: '4 kg xurmo', ru: '4 кг фиников', en: '4 kg dates', v: 200000 }
];
const REGIONS = [
  ['Toshkent', 41.2995, 69.2401],
  ['Andijon', 40.7821, 72.3442],
  ['Buxoro', 39.7681, 64.4556],
  ['Farg‘ona', 40.3864, 71.7864],
  ['Guliston', 40.4897, 68.7842],
  ['Jizzax', 40.1158, 67.8422],
  ['Namangan', 40.9983, 71.6726],
  ['Navoiy', 40.0844, 65.3792],
  ['Nukus', 42.46, 59.61],
  ['Nurafshon', 41.04, 69.36],
  ['Qarshi', 38.8606, 65.7891],
  ['Samarqand', 39.6542, 66.9597],
  ['Termiz', 37.2242, 67.2783],
  ['Urganch', 41.55, 60.6333]
];
const KAABA = [21.4225, 39.8262];
const DUAS = [
  {
    id: 'niyat',
    t: {
      uz: 'Saharlik (ro‘za tutish) niyati',
      ru: 'Намерение на пост (сухур)',
      en: 'Intention for the fast (suhur)'
    },
    ar: 'نَوَيْتُ أَنْ أَصُومَ صَوْمَ شَهْرِ رَمَضَانَ مِنَ الْفَجْرِ إِلَى الْمَغْرِبِ خَالِصًا لِلهِ تَعَالَى، اَللهُ أَكْبَرُ',
    tr: 'Navaytu an asuma sovma shahri ramazona minal fajri ilal mag‘ribi, xolisan lillahi ta’ala. Allohu akbar.',
    mn: {
      uz: 'Ramazon oyining ro‘zasini subhdan to kun botguncha xolis Alloh uchun tutmoqni niyat qildim. Alloh buyukdir.',
      ru: 'Я намерен(а) держать пост месяца Рамадан от рассвета до заката искренне ради Аллаха. Аллах велик.',
      en: 'I intend to fast the month of Ramadan from dawn until sunset sincerely for Allah. Allah is the Greatest.'
    },
    sr: 'O‘zbekiston musulmonlari idorasi Ramazon taqvimi'
  },
  {
    id: 'iftor',
    t: { uz: 'Iftorlik duosi', ru: 'Дуа при разговении', en: 'Dua for breaking the fast' },
    ar: 'اَللَّهُمَّ لَكَ صُمْتُ وَبِكَ آمَنْتُ وَعَلَيْكَ تَوَكَّلْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ، فَاغْفِرْ لِي يَا غَفَّارُ مَا قَدَّمْتُ وَمَا أَخَّرْتُ',
    tr: 'Allohumma laka sumtu va bika amantu va ‘alayka tavakkaltu va ‘ala rizqika aftartu, fag‘firli ya G‘offaru ma qoddamtu va ma axxortu.',
    mn: {
      uz: 'Ey Alloh, ushbu ro‘zamni Sen uchun tutdim, Senga iymon keltirdim, Senga tavakkal qildim va bergan rizqing bilan iftor qildim. Ey gunohlarni kechiruvchi Zot, avvalgi va keyingi gunohlarimni mag‘firat qilgil.',
      ru: 'О Аллах, ради Тебя я постился, в Тебя уверовал, на Тебя уповаю и Твоим уделом разговляюсь. О Прощающий, прости мне прежние и последующие грехи.',
      en: 'O Allah, for You I fasted, in You I believe, upon You I rely, and with Your provision I break my fast. O Forgiver, forgive my past and future sins.'
    },
    sr: 'O‘zbekiston musulmonlari idorasi Ramazon taqvimi'
  },
  {
    id: 'zahaba',
    t: { uz: 'Iftordan so‘ng', ru: 'После разговения', en: 'After breaking the fast' },
    ar: 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللهُ',
    tr: 'Zahabaz-zoma’u vabtallatil-‘uruqu va sabatal-ajru in sha Alloh.',
    mn: {
      uz: 'Chanqoq ketdi, tomirlar namlandi va inshaalloh, ajr sobit bo‘ldi.',
      ru: 'Ушла жажда, увлажнились жилы, и награда утвердилась, если пожелает Аллах.',
      en: 'The thirst is gone, the veins are moistened, and the reward is confirmed, if Allah wills.'
    },
    sr: 'Abu Dovud, 2357-hadis'
  },
  {
    id: 'qadr',
    t: { uz: 'Qadr kechasi duosi', ru: 'Дуа в Ночь Предопределения', en: 'Dua for Laylat al-Qadr' },
    ar: 'اَللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
    tr: 'Allohumma innaka ‘afuvvun tuhibbul ‘afva fa’fu ‘anni.',
    mn: {
      uz: 'Ey Alloh, albatta Sen kechiruvchisan, kechirishni yaxshi ko‘rasan, bas, meni kechirgin.',
      ru: 'О Аллах, поистине, Ты Прощающий, любишь прощать, так прости же меня.',
      en: 'O Allah, You are the Pardoner, You love to pardon, so pardon me.'
    },
    sr: 'Termiziy, 3513-hadis'
  }
];
const L = {
  uz: {
    title: 'Ramazon',
    until: 'RAMAZONGACHA',
    days: 'kun',
    after: 'RAMAZON HAYITI MUBORAK',
    afterT: 'Alloh ro‘za va ibodatlaringizni qabul qilsin!',
    note: 'Sana diniy boshqarma e’loniga ko‘ra tasdiqlanadi',
    hijri: '1-ramazon 1448',
    prayer: 'Namoz vaqti',
    qibla: 'Qibla',
    duas: 'Duolar',
    fast: '30 kunlik ro‘za',
    fastPre: 'Ramazon boshlanganda har kuni tutgan ro‘zangizni belgilab borasiz.',
    fastOn: 'Tutgan kuningizni bosib belgilang. Belgilar Telegram hisobingizda saqlanadi.',
    recipes: 'RAMAZON RETSEPTLARI',
    all: 'Barchasi',
    recipe: 'RETSEPT',
    iftorR: 'Iftorlik shirinliklari',
    saharR: 'Saharlik taomlari',
    fz: 'Fitriya va zakot',
    fzP: 'Oilangiz uchun miqdorni hisoblang',
    fzS: 'Miqdor rasmiy tavsiya asosida',
    calc: 'Hisoblash',
    iftorDua: 'IFTORLIK DUOSI',
    allDuas: 'Barcha duolar',
    foot: 'Namoz vaqtlari qurilmada hisoblanadi (±1 daqiqa). Aniq vaqt uchun masjid imomi yoki islom.uz.',
    names: ['Bomdod (saharlik)', 'Quyosh', 'Peshin', 'Asr', 'Shom (iftor)', 'Xufton'],
    next: 'Keyingi',
    left: 'qoldi',
    h: 'soat',
    m: 'daqiqa',
    pNote:
      'Vaqtlar O‘zbekiston musulmonlari idorasi taqvimi uslubida hisoblanadi (bomdod va xufton 15,5°, asr — Hanafiy mazhabi). islom.uz bilan farq odatda 1 daqiqagacha.',
    taqvim: 'Ramazon taqvimi (taxminiy)',
    sahar: 'Saharlik',
    iftor: 'Iftor',
    date: 'Sana',
    qNote: 'Qibla yo‘nalishi shimoldan soat mili bo‘yicha',
    qStart: 'Kompasni yoqish',
    qNo: 'Bu qurilmada kompas topilmadi. Telefonni tekis tuting yoki yo‘nalishni burchak bo‘yicha toping.',
    qHow: 'Telefonni tekis tuting va 🕋 belgisi tepaga kelguncha buriling.',
    qOk: 'Qibla tomonga qaradingiz ✓',
    fitr: 'Fitr',
    fidya: 'Fidya',
    zakot: 'Zakot',
    people: 'Oila a’zolari soni',
    product: 'Mahsulot (yoki uning qiymati)',
    perP: 'kishi boshiga',
    total: 'Jami fitr sadaqasi',
    fidDays: 'Tutilmagan ro‘za kunlari',
    fidT: 'Jami fidya',
    fidNote:
      'Fidya — uzrli sabab bilan ro‘za tuta olmaydigan (masalan, keksalik yoki surunkali kasallik) kishi uchun. Bir kunlik fidya fitr sadaqasi miqdoricha.',
    wealth: 'Bir yil to‘lgan jami mablag‘ (so‘m)',
    wealthH: 'Naqd pul, kartadagi mablag‘, tilla va tijorat molining qiymati',
    zakT: 'Zakot miqdori (2,5%)',
    zakNo: 'Mablag‘ingiz nisobdan kam — zakot farz emas.',
    nisob: 'Nisob',
    fNote: 'Miqdorlar: O‘zbekiston musulmonlari idorasi Fatvo markazi qarori',
    fNote2: '2027 yil miqdorlari e’lon qilinganda yangilanadi. Fitr sadaqasi hayit namozigacha beriladi.',
    src: 'manba',
    som: 'so‘m',
    wk: ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'],
    mo: [
      'yanvar',
      'fevral',
      'mart',
      'aprel',
      'may',
      'iyun',
      'iyul',
      'avgust',
      'sentabr',
      'oktabr',
      'noyabr',
      'dekabr'
    ]
  },
  ru: {
    title: 'Рамадан',
    until: 'ДО РАМАДАНА',
    days: 'дн.',
    after: 'С ПРАЗДНИКОМ УРАЗА-БАЙРАМ',
    afterT: 'Да примет Аллах ваш пост и поклонение!',
    note: 'Дата подтверждается объявлением духовного управления',
    hijri: '1 рамадана 1448',
    prayer: 'Время намаза',
    qibla: 'Кибла',
    duas: 'Дуа',
    fast: '30 дней поста',
    fastPre: 'С началом Рамадана отмечайте каждый день поста.',
    fastOn: 'Нажмите на день, чтобы отметить пост. Отметки хранятся в вашем Telegram.',
    recipes: 'РЕЦЕПТЫ К РАМАДАНУ',
    all: 'Все',
    recipe: 'РЕЦЕПТ',
    iftorR: 'Сладости к ифтару',
    saharR: 'Блюда для сухура',
    fz: 'Фитр и закят',
    fzP: 'Рассчитайте сумму для семьи',
    fzS: 'Суммы по официальной рекомендации',
    calc: 'Рассчитать',
    iftorDua: 'ДУА ПРИ РАЗГОВЕНИИ',
    allDuas: 'Все дуа',
    foot: 'Время намаза рассчитывается на устройстве (±1 мин). Точное время — у имама мечети или на islom.uz.',
    names: ['Фаджр (сухур)', 'Восход', 'Зухр', 'Аср', 'Магриб (ифтар)', 'Иша'],
    next: 'Следующий',
    left: 'осталось',
    h: 'ч',
    m: 'мин',
    pNote:
      'Расчёт по методике календаря Управления мусульман Узбекистана (фаджр и иша 15,5°, аср — ханафитский). Разница с islom.uz обычно до 1 минуты.',
    taqvim: 'Календарь Рамадана (предварительный)',
    sahar: 'Сухур',
    iftor: 'Ифтар',
    date: 'Дата',
    qNote: 'Направление киблы по часовой стрелке от севера',
    qStart: 'Включить компас',
    qNo: 'Компас на этом устройстве не найден. Ориентируйтесь по углу.',
    qHow: 'Держите телефон горизонтально и поворачивайтесь, пока 🕋 не окажется сверху.',
    qOk: 'Вы смотрите в сторону киблы ✓',
    fitr: 'Фитр',
    fidya: 'Фидья',
    zakot: 'Закят',
    people: 'Членов семьи',
    product: 'Продукт (или его стоимость)',
    perP: 'на человека',
    total: 'Итого садака-фитр',
    fidDays: 'Пропущенные дни поста',
    fidT: 'Итого фидья',
    fidNote:
      'Фидья — для тех, кто по уважительной причине не может поститься (пожилой возраст, хроническая болезнь). Фидья за день равна садака-фитр.',
    wealth: 'Имущество, которым владеете год (сум)',
    wealthH: 'Наличные, деньги на картах, золото и стоимость товара',
    zakT: 'Сумма закята (2,5%)',
    zakNo: 'Сумма ниже нисаба — закят не обязателен.',
    nisob: 'Нисаб',
    fNote: 'Суммы: решение Фетва-центра Управления мусульман Узбекистана',
    fNote2: 'Обновится после объявления сумм на 2027 год. Садака-фитр выплачивается до праздничного намаза.',
    src: 'источник',
    som: 'сум',
    wk: ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'],
    mo: [
      'января',
      'февраля',
      'марта',
      'апреля',
      'мая',
      'июня',
      'июля',
      'августа',
      'сентября',
      'октября',
      'ноября',
      'декабря'
    ]
  },
  en: {
    title: 'Ramadan',
    until: 'UNTIL RAMADAN',
    days: 'days',
    after: 'EID MUBARAK',
    afterT: 'May Allah accept your fasting and worship!',
    note: 'The date is confirmed by the religious board’s announcement',
    hijri: '1 Ramadan 1448',
    prayer: 'Prayer times',
    qibla: 'Qibla',
    duas: 'Duas',
    fast: '30-day fasting',
    fastPre: 'Once Ramadan starts, mark each day you fast.',
    fastOn: 'Tap a day to mark your fast. Marks are saved in your Telegram.',
    recipes: 'RAMADAN RECIPES',
    all: 'All',
    recipe: 'RECIPE',
    iftorR: 'Iftar sweets',
    saharR: 'Suhur dishes',
    fz: 'Fitr & zakat',
    fzP: 'Calculate the amount for your family',
    fzS: 'Amounts per official guidance',
    calc: 'Calculate',
    iftorDua: 'IFTAR DUA',
    allDuas: 'All duas',
    foot: 'Prayer times are calculated on your device (±1 min). For exact times ask your mosque or see islom.uz.',
    names: ['Fajr (suhur)', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib (iftar)', 'Isha'],
    next: 'Next',
    left: 'left',
    h: 'h',
    m: 'min',
    pNote:
      'Calculated using the Muslim Board of Uzbekistan calendar method (Fajr and Isha 15.5°, Hanafi Asr). Usually within 1 minute of islom.uz.',
    taqvim: 'Ramadan calendar (preliminary)',
    sahar: 'Suhur',
    iftor: 'Iftar',
    date: 'Date',
    qNote: 'Qibla direction, clockwise from north',
    qStart: 'Turn on compass',
    qNo: 'No compass found on this device. Use the angle to find the direction.',
    qHow: 'Hold the phone flat and turn until 🕋 is at the top.',
    qOk: 'You are facing the Qibla ✓',
    fitr: 'Fitr',
    fidya: 'Fidya',
    zakot: 'Zakat',
    people: 'Family members',
    product: 'Product (or its value)',
    perP: 'per person',
    total: 'Total sadaqat al-fitr',
    fidDays: 'Missed fasting days',
    fidT: 'Total fidya',
    fidNote:
      'Fidya is for those who cannot fast for a valid reason (old age, chronic illness). One day of fidya equals sadaqat al-fitr.',
    wealth: 'Wealth held for a full year (UZS)',
    wealthH: 'Cash, card balances, gold and trade goods',
    zakT: 'Zakat due (2.5%)',
    zakNo: 'Your wealth is below nisab — zakat is not obligatory.',
    nisob: 'Nisab',
    fNote: 'Amounts: Fatwa Center of the Muslim Board of Uzbekistan',
    fNote2:
      'Will be updated when the 2027 amounts are announced. Sadaqat al-fitr is given before the Eid prayer.',
    src: 'source',
    som: 'UZS',
    wk: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    mo: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December'
    ]
  }
};
let lang = 'uz';
try {
  lang = localStorage.getItem('olam-language') || 'uz';
} catch {}
if (!L[lang]) lang = 'uz';
document.documentElement.lang = lang;
const t = L[lang];
const esc = s =>
  String(s ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const app = document.getElementById('app');

// ---------- vaqt (Toshkent, UTC+5) ----------
const TZ = 5;
const qp = new URLSearchParams(location.search).get('d'); // faqat sinov: ?d=2027-02-12T10:00
const nowMs = () =>
  qp && !isNaN(Date.parse(qp + 'Z')) ? Date.parse(qp + 'Z') - TZ * 3600e3 + (Date.now() - LOAD) : Date.now();
const LOAD = Date.now();
const local = ms => new Date(ms + TZ * 3600e3); // UTC getterlar = Toshkent vaqti
const dayIdx = ms => Math.floor((ms + TZ * 3600e3) / 86400e3);
const START_IDX = Math.floor(Date.parse(START + 'T00:00:00Z') / 86400e3);
const ramDay = () => dayIdx(nowMs()) - START_IDX + 1; // 1..30 Ramazon ichida
const dateTxt = (idx, withWk = true) => {
  const d = new Date(idx * 86400e3);
  const s =
    lang === 'en'
      ? `${t.mo[d.getUTCMonth()]} ${d.getUTCDate()}`
      : lang === 'ru'
        ? `${d.getUTCDate()} ${t.mo[d.getUTCMonth()]}`
        : `${d.getUTCDate()}-${t.mo[d.getUTCMonth()]}`;
  return withWk ? `${s}, ${t.wk[d.getUTCDay()]}` : s;
};

// ---------- namoz vaqtlari (astronomik hisob) ----------
function sunPos(jd) {
  const D = jd - 2451545.0;
  const g = (((357.529 + 0.98560028 * D) % 360) * Math.PI) / 180;
  const q = (280.459 + 0.98564736 * D) % 360;
  const Lr = ((((q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) % 360) + 360) % 360) * (Math.PI / 180);
  const e = ((23.439 - 0.00000036 * D) * Math.PI) / 180;
  const RA = (Math.atan2(Math.cos(e) * Math.sin(Lr), Math.cos(Lr)) * 180) / Math.PI / 15;
  const dec = Math.asin(Math.sin(e) * Math.sin(Lr));
  let eq = q / 15 - (((RA % 24) + 24) % 24);
  eq = ((((eq + 12) % 24) + 24) % 24) - 12;
  return { dec, eq };
}
function prayerTimes(idx, lat, lon) {
  const jd = idx + 2440587.5 - lon / 360; // idx: 1970-01-01 dan kunlar
  const { dec, eq } = sunPos(jd + 0.5);
  const noon = 12 - eq - lon / 15 + TZ;
  const la = (lat * Math.PI) / 180;
  const ha = a => {
    const c =
      (-Math.sin((a * Math.PI) / 180) - Math.sin(la) * Math.sin(dec)) / (Math.cos(la) * Math.cos(dec));
    return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI / 15;
  };
  const aa = Math.atan(1 / (2 + Math.tan(Math.abs(la - dec))));
  const asr =
    noon +
    (Math.acos((Math.sin(aa) - Math.sin(la) * Math.sin(dec)) / (Math.cos(la) * Math.cos(dec))) * 180) /
      Math.PI /
      15;
  const h = [noon - ha(15.5), noon - ha(0.833), noon, asr, noon + ha(0.833) + 3.5 / 60, noon + ha(15.5)];
  return h.map(x => Math.round(x * 60)); // daqiqa (kun boshidan)
}
const hm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
let region = 0;
try {
  region = Math.max(
    0,
    REGIONS.findIndex(r => r[0] === localStorage.getItem('one-ramazon-region'))
  );
} catch {}
const R = () => REGIONS[region];

// ---------- saqlash (Telegram CloudStorage, bo‘lmasa localStorage) ----------
const KEY = 'ramazon1448_days';
const cloud = tg?.CloudStorage && tg.isVersionAtLeast?.('6.9') ? tg.CloudStorage : null;
let marked = new Set();
function loadDays(cb) {
  const parse = v =>
    new Set(
      String(v || '')
        .split(',')
        .map(Number)
        .filter(n => n >= 1 && n <= 30)
    );
  let lv = '';
  try {
    lv = localStorage.getItem(KEY) || '';
  } catch {}
  marked = parse(lv);
  if (!cloud) return cb();
  cloud.getItem(KEY, (err, v) => {
    if (!err && v) marked = parse(v);
    cb();
  });
}
function saveDays() {
  const v = [...marked].sort((a, b) => a - b).join(',');
  try {
    localStorage.setItem(KEY, v);
  } catch {}
  cloud?.setItem(KEY, v, () => {});
}

// ---------- ikonlar ----------
const IC = {
  clock:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  comp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 6l3 7h-6z" fill="currentColor"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M9 8h6M9 12h6"/></svg>'
};

// ---------- asosiy sahifa ----------
function countdownCard() {
  const d = ramDay();
  const stars = [
    [62, 30],
    [70, 78],
    [86, 64],
    [55, 58],
    [92, 30]
  ]
    .map(([x, y]) => `<i class="st" style="left:${x}%;top:${y}%"></i>`)
    .join('');
  let small, big, unit, sub;
  if (d < 1) {
    small = t.until;
    big = 1 - d;
    unit = t.days;
    sub = `${dateTxt(START_IDX)} · ${t.hijri}`;
  } else if (d <= 30) {
    small = { uz: `RAMAZONNING ${d}-KUNI`, ru: `РАМАДАН · ${d}-Й ДЕНЬ`, en: `RAMADAN · DAY ${d}` }[lang];
    big = d;
    unit = '/ 30';
    const p = prayerTimes(dayIdx(nowMs()), R()[1], R()[2]);
    sub = `${t.sahar} ${hm(p[0])} · ${t.iftor} ${hm(p[4])} · ${esc(R()[0])}`;
  } else {
    small = t.after;
    big = '🌙';
    unit = '';
    sub = t.afterT;
  }
  return `<section class="cd"><i class="glow"></i>${stars}<i class="moon"></i><small>${esc(small)}</small><div class="n"><b>${big}</b><span>${esc(unit)}</span></div><div class="dt">${sub}</div><div class="nt">${esc(t.note)}</div></section>`;
}
function daysGrid() {
  const d = ramDay();
  let h = '';
  for (let i = 1; i <= 30; i++) {
    const on = marked.has(i);
    const can = d >= 1 && i <= Math.min(d, 30);
    h += `<button type="button" data-day="${i}" class="${on ? 'on' : ''}${i === d && !on ? ' cur' : ''}" ${can ? '' : 'disabled'} aria-pressed="${on}" aria-label="${i}">${on ? '✓' : i === d || (can && !on) ? i : ''}</button>`;
  }
  return h;
}
function render() {
  const iftor = DUAS[1];
  app.innerHTML = `
  <header class="hd"><button class="bk" type="button" data-back aria-label="Orqaga">‹</button><h1>${esc(t.title)}</h1><button class="rg" type="button" data-open="prayer">📍 ${esc(R()[0])}</button></header>
  ${countdownCard()}
  <nav class="qk">
    <button type="button" data-open="prayer"><i>${IC.clock}</i>${esc(t.prayer)}</button>
    <button type="button" data-open="qibla"><i>${IC.comp}</i>${esc(t.qibla)}</button>
    <button type="button" data-open="duas"><i>${IC.book}</i>${esc(t.duas)}</button>
  </nav>
  <section class="cardx"><div class="ch"><h3>${esc(t.fast)}</h3><em id="fc">${marked.size} / 30</em></div><div class="days" id="days">${daysGrid()}</div><p class="hint">${esc(ramDay() >= 1 && ramDay() <= 30 ? t.fastOn : t.fastPre)}</p></section>
  <div class="sec"><span>${esc(t.recipes)}</span><a href="../#recipes">${esc(t.all)}</a></div>
  <div class="rcs">
    <a class="rc" href="../#recipes/iftor" style="background-image:url('../assets/desert/recipes/nishalda.webp?v=2')"><small>${esc(t.recipe)}</small><b>${esc(t.iftorR)}</b></a>
    <a class="rc" href="../#recipes/sahar" style="background-image:url('../assets/desert/recipes/moshxorda.webp?v=2')"><small>${esc(t.recipe)}</small><b>${esc(t.saharR)}</b></a>
  </div>
  <section class="cardx fz"><div><h3>${esc(t.fz)}</h3><p>${esc(t.fzP)}</p><div class="src">${esc(t.fzS)}</div></div><button class="btn" type="button" data-open="fitr">${esc(t.calc)}</button></section>
  <section class="cardx du"><div class="q">❝</div><small>${esc(t.iftorDua)}</small><p>${esc(iftor.tr)}</p><button type="button" data-open="duas">${esc(t.allDuas)} →</button></section>
  <p class="foot">${esc(t.foot)}</p>`;
}

// ---------- oynalar ----------
let closeCb = null;
function sheet(title, body, onClose) {
  closeSheet();
  const w = document.createElement('div');
  w.className = 'sh-w';
  w.innerHTML = `<div class="sh" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="grab"></div><div class="top"><h2>${esc(title)}</h2><button class="x" type="button" data-close aria-label="Yopish">✕</button></div><div class="bd">${body}</div></div>`;
  w.addEventListener('click', e => {
    if (e.target === w || e.target.closest('[data-close]')) closeSheet();
  });
  document.body.appendChild(w);
  document.body.style.overflow = 'hidden';
  closeCb = onClose || null;
  return w.querySelector('.bd');
}
function closeSheet() {
  const w = document.querySelector('.sh-w');
  if (!w) return false;
  w.remove();
  document.body.style.overflow = '';
  if (closeCb) closeCb();
  closeCb = null;
  return true;
}
const regionSelect = () =>
  `<select class="sel" data-region aria-label="Hudud">${REGIONS.map((r, i) => `<option value="${i}" ${i === region ? 'selected' : ''}>${esc(r[0])}</option>`).join('')}</select>`;

let tick = null;
function openPrayer() {
  const bd = sheet(t.prayer, '', () => clearInterval(tick));
  const draw = () => {
    const now = nowMs();
    const di = dayIdx(now);
    const lt = local(now);
    const mins = lt.getUTCHours() * 60 + lt.getUTCMinutes();
    const p = prayerTimes(di, R()[1], R()[2]);
    let nx = p.findIndex(x => x > mins);
    let nxT = nx >= 0 ? p[nx] : prayerTimes(di + 1, R()[1], R()[2])[0] + 1440;
    if (nx < 0) nx = 0;
    const left = nxT - mins;
    let tq = '';
    for (let i = 1; i <= 30; i++) {
      const pi = prayerTimes(START_IDX + i - 1, R()[1], R()[2]);
      tq += `<tr class="${START_IDX + i - 1 === di ? 'today' : ''}"><td>${i}</td><td>${dateTxt(START_IDX + i - 1, false)}</td><td>${hm(pi[0])}</td><td>${hm(pi[4])}</td></tr>`;
    }
    bd.innerHTML = `${regionSelect()}
      <div class="pt">${p.map((x, i) => `<div class="${i === nx ? 'nx' : ''}"><span>${esc(t.names[i])}</span><b>${hm(x)}</b></div>`).join('')}</div>
      <div class="nxt">${esc(t.next)}: <b>${esc(t.names[nx])}</b> — ${Math.floor(left / 60) ? `${Math.floor(left / 60)} ${t.h} ` : ''}${left % 60} ${t.m} ${esc(t.left)}</div>
      <h4>${esc(t.taqvim)} · ${esc(R()[0])}</h4>
      <table class="tbl"><thead><tr><th>№</th><th>${esc(t.date)}</th><th>${esc(t.sahar)}</th><th>${esc(t.iftor)}</th></tr></thead><tbody>${tq}</tbody></table>
      <p class="note">${esc(t.pNote)} ${esc(t.note)}.</p>`;
  };
  draw();
  tick = setInterval(draw, 30000);
  bd.addEventListener('change', e => {
    if (e.target.matches('[data-region]')) setRegion(+e.target.value, draw);
  });
}
function setRegion(i, redraw) {
  region = i;
  try {
    localStorage.setItem('one-ramazon-region', R()[0]);
  } catch {}
  redraw?.();
  const rg = document.querySelector('.hd .rg');
  if (rg) rg.textContent = '📍 ' + R()[0];
  if (ramDay() >= 1 && ramDay() <= 30) document.querySelector('.cd').outerHTML = countdownCard();
}
function bearing(lat, lon) {
  const r = Math.PI / 180;
  const [kl, ko] = KAABA;
  const y = Math.sin((ko - lon) * r);
  const x = Math.cos(lat * r) * Math.tan(kl * r) - Math.sin(lat * r) * Math.cos((ko - lon) * r);
  return (Math.atan2(y, x) / r + 360) % 360;
}
function openQibla() {
  let stop = () => {};
  const bd = sheet(t.qibla, '', () => stop());
  const draw = () => {
    const b = bearing(R()[1], R()[2]);
    bd.innerHTML = `${regionSelect()}
      <div class="cmp"><div class="rose" id="rose"><span>N</span><span class="e">E</span><span class="s">S</span><span class="w">W</span><i class="arw" style="transform:rotate(${b}deg)"></i></div><i class="dot"></i></div>
      <div class="qb">${Math.round(b)}°<small>${esc(t.qNote)}</small></div>
      <p class="note" id="qmsg" style="text-align:center"></p>
      <button class="cbtn" type="button" id="qgo">🧭 ${esc(t.qStart)}</button>`;
  };
  draw();
  bd.addEventListener('change', e => {
    if (e.target.matches('[data-region]')) {
      setRegion(+e.target.value, draw);
      stop();
    }
  });
  bd.addEventListener('click', async e => {
    if (!e.target.closest('#qgo')) return;
    const msg = bd.querySelector('#qmsg');
    const b = bearing(R()[1], R()[2]);
    let got = false;
    const apply = heading => {
      got = true;
      const rose = bd.querySelector('#rose');
      if (!rose) return;
      rose.style.transform = `rotate(${-heading}deg)`;
      const diff = Math.abs(((((b - heading) % 360) + 540) % 360) - 180);
      msg.innerHTML = diff < 6 ? `<b class="ok">${esc(t.qOk)}</b>` : esc(t.qHow);
    };
    // 1) Telegram DeviceOrientation (Bot API 8.0+)
    if (tg?.DeviceOrientation && tg.isVersionAtLeast?.('8.0')) {
      const h = () => {
        const a = tg.DeviceOrientation.alpha;
        if (a != null && tg.DeviceOrientation.absolute) apply((360 - (a * 180) / Math.PI) % 360);
      };
      tg.onEvent('deviceOrientationChanged', h);
      tg.DeviceOrientation.start({ refresh_rate: 100, need_absolute: true });
      stop = () => {
        tg.offEvent('deviceOrientationChanged', h);
        tg.DeviceOrientation.stop();
      };
    }
    // 2) Brauzer: iOS webkitCompassHeading yoki deviceorientationabsolute
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission)
        await DeviceOrientationEvent.requestPermission();
    } catch {}
    const ho = e2 => {
      if (e2.webkitCompassHeading != null) apply(e2.webkitCompassHeading);
      else if (e2.absolute && e2.alpha != null) apply((360 - e2.alpha) % 360);
    };
    addEventListener('deviceorientationabsolute', ho);
    addEventListener('deviceorientation', ho);
    const prev = stop;
    stop = () => {
      prev();
      removeEventListener('deviceorientationabsolute', ho);
      removeEventListener('deviceorientation', ho);
    };
    msg.textContent = '…';
    setTimeout(() => {
      if (!got) msg.textContent = t.qNo;
    }, 2500);
  });
}
function openDuas() {
  sheet(
    t.duas,
    DUAS.map(
      d =>
        `<article class="dua"><h3>${esc(d.t[lang])}</h3><div class="ar" lang="ar">${esc(d.ar)}</div><p class="tr">${esc(d.tr)}</p><p class="mn">${esc(d.mn[lang])}</p><p class="sr">${esc(t.src)}: ${esc(d.sr)}</p></article>`
    ).join('')
  );
}
function openFitr() {
  const st = { tab: 'fitr', n: 4, p: 'bugdoy', days: 30, w: '' };
  const bd = sheet(t.fz, '');
  const draw = () => {
    const pr = FITR.find(x => x.k === st.p);
    const opts = `<div class="opts">${FITR.map(x => `<button type="button" data-p="${x.k}" aria-pressed="${x.k === st.p}"><span>${esc(x[lang])}</span><b>${fmt(x.v)} ${esc(t.som)}</b></button>`).join('')}</div>`;
    let body = '';
    if (st.tab === 'fitr')
      body = `<div class="row"><label>${esc(t.people)}</label><div class="stp"><button type="button" data-n="-1">−</button><input class="inp" inputmode="numeric" data-inp="n" value="${st.n}"><button type="button" data-n="1">+</button></div></div>
        <h4>${esc(t.product)}</h4>${opts}
        <div class="res"><small>${esc(t.total)}</small><b>${fmt(pr.v * st.n)} ${esc(t.som)}</b><p>${fmt(pr.v)} ${esc(t.som)} (${esc(t.perP)}) × ${st.n}</p></div>`;
    else if (st.tab === 'fidya')
      body = `<div class="row"><label>${esc(t.fidDays)}</label><div class="stp"><button type="button" data-d="-1">−</button><input class="inp" inputmode="numeric" data-inp="days" value="${st.days}"><button type="button" data-d="1">+</button></div></div>
        <h4>${esc(t.product)}</h4>${opts}
        <div class="res"><small>${esc(t.fidT)}</small><b>${fmt(pr.v * st.days)} ${esc(t.som)}</b><p>${fmt(pr.v)} ${esc(t.som)} × ${st.days}</p></div>
        <p class="note">${esc(t.fidNote)}</p>`;
    else {
      const w = Number(String(st.w).replace(/\D/g, '')) || 0;
      body = `<h4>${esc(t.wealth)}</h4><input class="inp wide" inputmode="numeric" data-inp="w" placeholder="0" value="${w ? fmt(w) : ''}"><p class="note">${esc(t.wealthH)}</p>
        <div class="res"><small>${esc(t.nisob)}: ${fmt(FATVO.nisob)} ${esc(t.som)} (≈ 85 g 585)</small>${w >= FATVO.nisob ? `<b>${fmt(w * 0.025)} ${esc(t.som)}</b><p>${esc(t.zakT)}</p>` : `<p>${w ? esc(t.zakNo) : '—'}</p>`}</div>`;
    }
    bd.innerHTML = `<div class="tabs">${['fitr', 'fidya', 'zakot'].map(k => `<button type="button" data-tab="${k}" aria-pressed="${st.tab === k}">${esc(t[k])}</button>`).join('')}</div>${body}
      <p class="note">${esc(t.fNote)}, ${esc(FATVO.year)} — <a href="${FATVO.url}" target="_blank" rel="noopener">fatvo.uz</a>. ${esc(t.fNote2)}</p>`;
  };
  draw();
  bd.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tab) st.tab = b.dataset.tab;
    else if (b.dataset.p) st.p = b.dataset.p;
    else if (b.dataset.n) st.n = Math.min(50, Math.max(1, st.n + Number(b.dataset.n)));
    else if (b.dataset.d) st.days = Math.min(30, Math.max(1, st.days + Number(b.dataset.d)));
    else return;
    draw();
  });
  bd.addEventListener('change', e => {
    const k = e.target.dataset.inp;
    if (!k) return;
    if (k === 'n') st.n = Math.min(50, Math.max(1, parseInt(e.target.value, 10) || 1));
    if (k === 'days') st.days = Math.min(30, Math.max(1, parseInt(e.target.value, 10) || 1));
    draw();
  });
  bd.addEventListener('input', e => {
    if (e.target.dataset.inp !== 'w') return;
    const digits = e.target.value.replace(/\D/g, '').slice(0, 15);
    st.w = digits;
    const res = bd.querySelector('.res');
    const w = Number(digits) || 0;
    e.target.value = w ? fmt(w) : '';
    res.innerHTML = `<small>${esc(t.nisob)}: ${fmt(FATVO.nisob)} ${esc(t.som)} (≈ 85 g 585)</small>${w >= FATVO.nisob ? `<b>${fmt(w * 0.025)} ${esc(t.som)}</b><p>${esc(t.zakT)}</p>` : `<p>${w ? esc(t.zakNo) : '—'}</p>`}`;
  });
}

// ---------- hodisalar ----------
const goHome = () => (location.href = '../');
app.addEventListener('click', e => {
  if (e.target.closest('[data-back]')) return goHome();
  const o = e.target.closest('[data-open]');
  if (o) {
    tg?.HapticFeedback?.impactOccurred?.('light');
    ({ prayer: openPrayer, qibla: openQibla, duas: openDuas, fitr: openFitr })[o.dataset.open]();
    return;
  }
  const d = e.target.closest('[data-day]');
  if (d && !d.disabled) {
    const i = Number(d.dataset.day);
    if (marked.has(i)) marked.delete(i);
    else marked.add(i);
    saveDays();
    tg?.HapticFeedback?.selectionChanged?.();
    document.getElementById('days').innerHTML = daysGrid();
    document.getElementById('fc').textContent = `${marked.size} / 30`;
  }
});
try {
  if (tg) {
    tg.ready();
    tg.expand();
    tg.setHeaderColor?.('#140b07');
    tg.setBackgroundColor?.('#140b07');
    tg.BackButton.show();
    tg.BackButton.onClick(() => {
      if (!closeSheet()) goHome();
    });
  }
} catch {}
document.title = `${t.title} 2027 — Olam`;
loadDays(render);

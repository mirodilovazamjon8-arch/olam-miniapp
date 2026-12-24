// Olam SNAKE — umumiy sozlamalar (UI + render + meta). Simulyatsiya konstantalari: sim/world.js
export const VERSION = '1.1.0';
export const STORE_KEY = 'one-snake-v1';
export const COIN = 'Olam Coin';

// Skinlar: colors — segmentlar navbatma-navbat bo‘yaladi. price — Olam Coin.
export const SKINS = [
  { id: 0, name: 'Neon binafsha', colors: ['#9b5cff', '#c39bff'], price: 0 },
  { id: 1, name: 'Kiber pushti', colors: ['#ff4fd8', '#ffa3ef'], price: 150 },
  { id: 2, name: 'Muz', colors: ['#38d9ff', '#b3f3ff'], price: 250 },
  { id: 3, name: 'Zahar', colors: ['#7dff5a', '#d1ffb8'], price: 300 },
  { id: 4, name: 'Olov', colors: ['#ff6a3d', '#ffc27a'], price: 400 },
  { id: 5, name: 'Oltin', colors: ['#ffc44d', '#fff1b8'], price: 600 },
  { id: 6, name: 'Galaktika', colors: ['#6b5cff', '#ff4fd8', '#38d9ff'], price: 900 },
  { id: 7, name: 'Qora mushuk', colors: ['#1d1630', '#9b5cff'], price: 1200 }
];

// Bosh aksessuarlari (render/mascot.js da 3D modellari bor)
export const ACCESSORIES = [
  { id: 'none', name: 'Aksessuarsiz', icon: '∅', price: 0 },
  { id: 'party', name: 'Bayram qalpoq', icon: '🥳', price: 200 },
  { id: 'glasses', name: 'Qora ko‘zoynak', icon: '🕶️', price: 250 },
  { id: 'headset', name: 'Quloqchin', icon: '🎧', price: 300 },
  { id: 'horns', name: 'Shoxlar', icon: '😈', price: 350 },
  { id: 'halo', name: 'Nur halqa', icon: '😇', price: 450 },
  { id: 'crown', name: 'Oltin toj', icon: '👑', price: 700 }
];

// Bir martalik kuchaytirgichlar (Inventarda yoqiladi, keyingi o‘yin boshida sarflanadi)
export const BOOSTERS = [
  { id: 'magnet', name: 'Magnit', icon: '🧲', price: 60, desc: 'Ovqatni uzoqroqdan tortib oladi' },
  { id: 'shield', name: 'Qalqon', icon: '🛡️', price: 50, desc: 'Boshida 8 soniya to‘liq himoya' },
  { id: 'start', name: 'Katta start', icon: '🚀', price: 80, desc: 'O‘yinni 2 barobar uzun boshlaysiz' },
  { id: 'coin2', name: '2x Olam Coin', icon: '💰', price: 100, desc: 'O‘yin oxirida tangalar ×2' }
];

export const BOT_NAMES = ['Sardor', 'Malika', 'Jasur', 'Dilnoza', 'Bek', 'Aziz', 'Nigora', 'Timur', 'Shahzod', 'Laylo',
  'Otabek', 'Zarina', 'Bobur', 'Kamola', 'Rustam', 'Madina', 'Sherzod', 'Gulnoza', 'Ulug‘bek', 'Feruza'];
// Turnir/reyting jadvallaridagi Olam botlari uchun qo‘shimcha taxalluslar
export const NICKS = ['NeonKing', 'Kobra', 'Anaconda', 'Ilonchi', 'Python_uz', 'Zilola', 'Javohir', 'Sevara', 'Diyor', 'Asal',
  'Bekzod', 'Nodira', 'Umid', 'Sanjar', 'Lola', 'Kamron', 'Mohira', 'Islom', 'ShaxPro', 'Viper', 'Dilshod', 'Mushuk', 'Raptor', 'Yulduz'];

export const MODES = {
  arena: { title: 'Arena', bots: 14, food: 300 },
  solo: { title: 'Mashq', bots: 0, food: 220 },
  blitz: { title: 'Blits', bots: 12, food: 360, time: 90 },
  attract: { title: 'Menyu fon', bots: 10, food: 260 }      // menyu orqasidagi jonli 3D sahna
};

// Mukofotlar
export const coinsFor = (score, kills) => (score > 0 ? 2 : 0) + Math.floor(score / 15) + kills * 8;
export const xpFor = (score, kills, alive) => 10 + Math.floor(score / 8) + kills * 25 + Math.floor(alive / 6);

// Daraja: l-darajadan keyingisiga 100 + (l-1)*60 XP
export function levelInfo(xp) {
  let level = 1, need = 100, rest = Math.max(0, xp | 0);
  while (rest >= need) { rest -= need; level++; need = 100 + (level - 1) * 60; }
  return { level, cur: rest, need, pct: rest / need };
}
export const LEVEL_TITLES = ['Yangi ilon', 'Ovchi', 'Yirtqich', 'Kobra', 'Anakonda', 'Neon afsona'];
export const levelTitle = l => LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, Math.floor((l - 1) / 5))];

// Kunlik vazifalar havzasi: type sum — yig‘iladi, max — bir o‘yindagi eng yaxshi, rank — o‘rin ≤ n
export const MISSION_POOL = [
  { id: 'score', type: 'max', key: 'score', text: 'Bir o‘yinda {n} ochko to‘plang', n: [300, 600, 1000], coin: [40, 70, 120] },
  { id: 'kills', type: 'sum', key: 'kills', text: 'Jami {n} ta ilonni yenging', n: [2, 4, 6], coin: [50, 90, 140] },
  { id: 'eat', type: 'sum', key: 'eaten', text: '{n} ta ovqat yeng', n: [150, 300, 500], coin: [30, 60, 100] },
  { id: 'games', type: 'sum', key: 'games', text: '{n} ta o‘yin o‘ynang', n: [2, 3, 5], coin: [25, 40, 70] },
  { id: 'boost', type: 'sum', key: 'boost', text: 'Tezlanishni jami {n} soniya ishlating', n: [15, 30, 60], coin: [30, 50, 80] },
  { id: 'top', type: 'rank', key: 'bestRank', text: 'Arenada top-{n} ga kiring', n: [5, 3, 1], coin: [40, 80, 150] },
  { id: 'alive', type: 'max', key: 'alive', text: 'Bir o‘yinda {n} soniya tirik qoling', n: [60, 120, 180], coin: [35, 60, 100] },
  { id: 'blitz', type: 'max', key: 'blitzScore', text: 'Blits rejimida {n} ochko oling', n: [200, 400, 700], coin: [40, 70, 110] }
];
export const STREAK_REWARDS = [20, 30, 40, 50, 70, 90, 150];

export const TOURNAMENTS = [
  { id: 'daily', icon: '🏆', name: 'Kunlik kubok', desc: 'Arena · kuniga 3 urinish', mode: 'arena', attempts: 3, period: 'day', top: 1800, prizes: [300, 180, 120, 60] },
  { id: 'blitz', icon: '⚡', name: 'Blits turniri', desc: '90 soniya · kuniga 5 urinish', mode: 'blitz', attempts: 5, period: 'day', top: 900, prizes: [250, 150, 100, 50] },
  { id: 'weekly', icon: '👑', name: 'Haftalik liga', desc: 'Arena · cheksiz urinish', mode: 'arena', attempts: 0, period: 'week', top: 3200, prizes: [1000, 600, 400, 150] }
];

export const PROMO = { ONE2027: 500, ONESNAKE: 300 };

export const FOOD_COLORS = ['#b46bff', '#ff4fd8', '#38d9ff', '#7dff5a', '#ffc44d', '#ff6a3d'];

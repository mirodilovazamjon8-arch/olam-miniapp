# Olam — Telegram Mini App

Bir ilovada o‘ynang, yangi taomlar o‘rganing va kundalik ishlarni tez bajaring.

Telegram Web App (Mini App) asosida ishlaydigan, sof statik (HTML + CSS + JavaScript) veb-ilova. Build bosqichi talab qilinmaydi — fayllar to‘g‘ridan-to‘g‘ri brauzerda ishlaydi va Vercel orqali avtomatik deploy qilinadi.

**Jonli sayt:** https://olam-miniapp.vercel.app

## ✨ Xususiyatlar

### 🏠 Bosh sahifa
- Eng yuqori ochko, sevimli retsept va bajarilgan ishlar statistikasi (localStorage)
- Kun retsepti va tezkor o‘yinlarga o‘tish

### 🃏 O‘yinlar
- **Xotira kartalari** — 12 ta kartadan 6 juftni toping
- **Tez hisob** — 60 soniyada ko‘proq masala yeching
- **Sonni top** — 1 dan 100 gacha yashiringan sonni toping

### 🍲 Retseptlar
- 8 ta mahalliy o‘zbek retsepti (osh, shurpa, lag‘mon, samsa, manti, achichuk, baursak, shakar halva) — tarkibi va bosqichlari bilan
- Kategoriya bo‘yicha filtrlash, qidiruv va sevimlilarga qo‘shish
- Xalqaro taomlar uchun [TheMealDB API](https://www.themealdb.com/api.php) integratsiyasi (onlayn rejimda)

### 🧰 Xizmatlar (Tools)
- **Kalkulyator** — tez hisoblash
- **Valyuta konvertori** — UZS, USD, EUR, RUB, GBP, KZT, TRY ([ExchangeRate API](https://open.er-api.com), kesh bilan)
- **Vazifalar ro‘yxati** — kun tartibini saqlash (localStorage)
- **BMI hisoblagich** — tana vazni indeksi

### 📱 Telegram integratsiyasi
- `Telegram.WebApp` — tema (light/dark), haptic feedback, BackButton, MainButton
- Brauzerda ham to‘liq ishlaydi (Telegram bo‘lmasa ham)

## 📁 Loyiha tuzilmasi

```
olam-miniapp/
├── index.html    # Kirish sahifasi (Telegram Web App scripti bilan)
├── app.js        # Barcha mantiq: navigatsiya, o‘yinlar, retseptlar, xizmatlar
├── styles.css    # Telegram native ko‘rinishi, light/dark tema
├── vercel.json   # Vercel sozlamalari
└── README.md
```

## 🚀 Ishga tushirish (lokal)

Hech qanday o‘rnatish talab qilinmaydi. Papkani veb-server orqali oching:

```bash
# Python (ixtiyoriy)
python3 -m http.server 8000
# yoki Node
npx serve .
```

So‘ng brauzerda `http://localhost:8000` ni oching.

> `index.html` ni to‘g‘ridan-to‘g‘ri fayl sifatida ochish ham mumkin, lekin modul/CORS cheklovlaridan qochish uchun lokal server tavsiya etiladi.

## ☁️ Deploy (Vercel)

Bu repo Vercel loyihasi **olam-miniapp** ga ulangan:

1. GitHub da `olam-miniapp` (public) repo yaratiladi va kod push qilinadi
2. Vercel → Project Settings → Git → shu repo tanlanadi
3. Har bir `main` ga push — avtomatik production deploy
4. Har bir branch/PR — preview deploy

Sozlamalar: Framework `Vite` (statik), Build Command `true` (no-op), Output `.` — qo‘shimcha build kerak emas.

## 🤖 Telegram Botga ulash

1. [@BotFather](https://t.me/BotFather) orqali bot yarating
2. `/mybots` → bot → Bot Settings → Menu Button yoki Web App URL ga `https://olam-miniapp.vercel.app` ni yozing
3. Bot menyusi orqali Mini App ochiladi

## 🛠 Texnologiyalar

- HTML5, CSS3 (Telegram theme variables), Vanilla JavaScript (IIFE, `localStorage`)
- Telegram Web App API — https://core.telegram.org/bots/webapps
- TheMealDB API, ExchangeRate API (fetch, AbortController timeout bilan)

## 📄 Litsenziya

Shaxsiy / o‘quv loyihasi.

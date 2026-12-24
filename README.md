# Olam — Telegram Mini App

Olam mini-ilovasi: o'yinlar (2048, X-O, Xotira, SNAKE, Pet World, BOWLING, Mafia, TERRITORY), 50 ta retsept, foydali bo'limlar (HOME, TA'LIM, QR, CV, FINANCE, HALAL, stiker), Ramazon 2027, sovg'a ruletkasi va boshqalar.

## Texnologiya
- Statik HTML/CSS/JS (SPA + sub-ilovalar)
- Telegram WebApp API integratsiyasi
- UZ / RU / ENG tillari
- Vercel — har bir push'dan keyin avtomatik deploy

## Lokal ishga tushirish
```bash
python3 -m http.server 8000
```

## API
- `GET /api/bot` — obuna darvozasi
- `POST /api/feedback` — fikr-mulohaza (ixtiyoriy: `TELEGRAM_TOKEN`, `FEEDBACK_CHAT_ID` env)
- `GET /api/mars-config` — Mars konfiguratsiyasi

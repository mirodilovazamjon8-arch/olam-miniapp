# MARS — dunyo ma'lumotlari (uylar / yerlar)

Dunyo **Cloudflare Worker** `playrell-mars` ichidagi `MarsWorld` Durable Object'da saqlanadi:

| Kalit | Ma'nosi |
|---|---|
| `plot:<id>` | uchastka: `owner`, `oname`, `house`, `yard`, `items`, `pets`, `shop`, `sale` |
| `player:<id>` | o'yinchi: `coins`, `xp`, `veh`, `friends`, `av` … |
| `owners` | egalar ro'yxati |
| `nodes2`, `events`, `racetop`, `lst`, `week`, `champ`, `racewins`, `hist`, `sus` | dunyo holati |

Repo (Vercel) faqat brauzer qismi — **uylarni shu yerdan o'chirib bo'lmaydi**, ular worker bazasida.

## Admin yo'llari (worker ichida, maxfiy kalit bilan)

- `GET /__admin/dump?key=<ADMIN_KEY>` — barcha uchastka va o'yinchilarni JSON qilib qaytaradi (zaxira nusxa).
- `GET /__admin/reset-houses?key=<ADMIN_KEY>` — **A-rejim**: barcha uylar, yerlar, do'konlar tozalanadi
  (`plot:*` → `{}`, `owners` → `[]`, onlayn o'yinchilarga yangilangan xarita yuboriladi). O'yinchilarning
  **tangasi, XP, transporti, do'stlari saqlanadi**.
- `/mars/health` — `{online, owned}` (nechta yer egali).

`ADMIN_KEY` qiymati worker kodida (`qr-main.js`, `const ADMIN_KEY = "…"`) turadi va **public repo'ga yozilmaydi**.
Admin kalitni bilgan odam dunyoni o'chira oladi — ish tugagach `__admin` marshrutlarini butunlay olib tashlab, workerni qayta deploy qiling.
Almashtirish: worker kodida shu satrni o'zgartirib Deploy qilish kifoya. Kerak bo'lmasa — ikkala
`__admin` yo'lini o'chirib tashlash mumkin.

## Deploy (Cloudflare API)

```
PUT https://api.cloudflare.com/client/v4/accounts/<ACC>/workers/scripts/playrell-mars
  metadata = {"main_module":"qr-main.js","compatibility_date":"2025-09-01",
              "bindings":[ ...mavjud bindinglar..., {"type":"secret_text","name":"TELEGRAM_BOT_TOKEN","text":"<token>"} ]}
  fayl: qr-main.js
```
Diqqat: `secret_text` uchun `text` majburiy — aks holda 10021 xatosi. `TELEGRAM_BOT_TOKEN` — @onesuperapp
botining tokeni (initData shu token bilan tekshiriladi).

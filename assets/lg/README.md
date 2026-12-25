# ONE | SUPER APP — Liquid Glass dizayn tizimi

Barcha sahifalar shu bitta qatlam orqali yangilanadi:

```
assets/lg/lg.css   ← dizayn tizimi (tokens, shisha panellar, dock, animatsiya)
assets/lg/lg.js    ← runtime (aurora fon, palitra dvigateli, press feedback)
```

Har bir `index.html` ga eng oxirida ulanadi:

```html
<link rel="stylesheet" href="/assets/lg/lg.css?v=8">
<script src="/assets/lg/lg.js?v=13" defer></script>
```

## Tokenlar
| Nomi | Qiymat |
|---|---|
| Deep Navy | `#080B2D` |
| Electric Blue | `#164BFF` |
| Royal Blue | `#2448D8` |
| Purple | `#7445FF` |
| Lavender | `#B7A2FF` |
| Glass White | `rgba(255,255,255,.12)` |
| Glass Border | `rgba(255,255,255,.25)` |
| Blur | `26px` / `saturate(165%)` |
| Radius | 12 / 16 / 20 / 26 / 34 px |

## Qatlamlar
1. `#lg-bg` — aurora gradient + 3 ta sekin harakatlanuvchi blob (faqat `transform`,
   `filter: blur()` emas — telefon GPU'si uchun arzon).
2. Shisha panellar — `backdrop-filter` + ichki yorug'lik aksi (`inset box-shadow`)
   + specular sheen (`::before`).
3. Suzuvchi pastki dock (≤900px) — `.sidebar` shisha pill'ga aylanadi,
   faol element animatsiyalangan indikator bilan, `env(safe-area-inset-bottom)` hisobga olinadi.
4. Palitra dvigateli (`lg.js`) — mavjud sahifalardagi "cho'l" (amber/qum/jigarrang)
   va oq kartochkalarni navy/binafsha shisha palitrasiga o'giradi (inline, layout'ga tegmasdan).
5. Kontrast qo'riqchisi — qorong'i fonda qolib ketgan qorong'i matnni oqartiradi.

## Xavfsizlik / barqarorlik
- Backend, API, DB, o'yin mexanikasi va foydalanuvchi ma'lumotlariga **tegilmagan**.
- `@supports not (backdrop-filter)` → quyma yarim shaffof fon (fallback).
- `prefers-reduced-motion` → animatsiyalar o'chadi.
- One MARS (WebGL) sahifasida `#lg-bg` va blur **o'chirilgan** (FPS uchun).
- QR plaginlari (`canvas`, `qr-*`, `plate`) oq fonini saqlaydi — skanerlash buzilmaydi.
- Favqulodda o'chirish: istalgan sahifaga `?lg=off` qo'shish
  (yoki `localStorage.setItem('lg','off')`).

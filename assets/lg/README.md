# ONE | SUPER APP — orqa fon qatlami

Referens rasm bo'yicha **slanets (slate) gradient** fon. Dizayn qayta ishlanmagan:
barcha kartalar, tugmalar, o'yinlar va mafiya UI avvalgidek qoldi.

```
assets/lg/lg.css  ← fon (gradient + yuqori panel/sidebar shaffofligi)
assets/lg/lg.js   ← fon runtime (Telegram header/background rangi)
```

Har bir `index.html` ga eng oxirida ulanadi:
```html
<link rel="stylesheet" href="/assets/lg/lg.css?v=12">
<script src="/assets/lg/lg.js?v=15" defer></script>
```

## Ranglar (rasmdan olingan)
| Nuqta | Rang |
|---|---|
| yuqori o'ng (eng to'q) | `#08131b` / `#0f1d26` |
| o'rta | `#24363d` → `#354a53` |
| pastki chap (eng och) | `#8a9da2` / `#85989c` |

Gradient: pastki-chapda yorug' radial + yuqori-o'ngda to'q radial + 180° chiziqli o'tish
(`background-attachment: fixed`, shuning uchun sahifa aylantirilganda ham barqaror).

## Variantlar
- **Standart** — matn o'qilishi uchun yengil to'q parda bilan (tavsiya etiladi).
- `?lg=light` — referens rasmga eng yaqin, ochroq slate.
- `?lg=full` — to'liq "liquid glass" tizimi (alohida fayl: `lg-full.css` / `lg-full.js`),
  hozir o'chirilgan, lekin bir parametr bilan yoqiladi.

## Eslatma
WebGL (One MARS) sahifasida hech qanday qo'shimcha qatlam yo'q — fon o'zgarishi FPS'ga ta'sir qilmaydi.

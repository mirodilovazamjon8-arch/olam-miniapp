# STREET RACING UZBEKISTAN — 3D poyga (Telegram Mini App)

Three.js asosidagi haqiqiy 3D poyga: Cobalt modeli, fizika, g‘ildirak animatsiyasi,
orqadan silliq kamera, mobil boshqaruv.

```
olam-miniapp/racing/
├── index.html          # HUD, tugmalar, ekranlar (Telegram WebApp init)
├── game.js             # sahna, fizika, kamera, GLB yuklash (asosiy kod)
├── models/
│   └── cobalt.glb      # ← MODEL SHU YERGA (hozir yo'q — pastga qarang)
└── vendor/             # three.js + GLTFLoader + DRACOLoader (CDN kerak emas)
```

## 1. Modelni joylashtirish

GLB faylni ikki joydan biriga qo‘ying:

```
olam-miniapp/racing/models/cobalt.glb      ← tavsiya (loyiha ichida)
olam-miniapp/public/models/cobalt.glb      ← muqobil
```

Loader uch manzilni ketma-ket tekshiradi: `./models/cobalt.glb`,
`../public/models/cobalt.glb`, `/models/cobalt.glb`.
Fayl topilmasa o‘yin baribir ishlaydi (vaqtinchalik kuzov + ogohlantirish ko‘rsatiladi).

**Model o‘lchami va markazi avtomatik tuzatiladi:**
- eng katta o‘q (uzunlik) `4.48 m` ga (haqiqiy Cobalt) keltiriladi;
- X/Z markazi 0 ga, pastki nuqtasi yerga (y=0) qo‘yiladi;
- model uzunligi X bo‘ylab bo‘lsa, avtomatik 90° buriladi.

**Materiallar saqlanadi** — faqat soya (`castShadow/receiveShadow`) va
`envMapIntensity` qo‘shiladi, geometriya va teksturalar o‘zgartirilmaydi.

## 1b. Garaj — bir nechta mashina

`racing/models/cars.json` katalogi garajni belgilaydi:

```json
{ "cars": [
  { "id": "cobalt", "name": "Chevrolet Cobalt", "file": "models/cobalt.glb", "len": 4.48 },
  { "id": "nexia",  "name": "Chevrolet Nexia",  "file": "models/nexia.glb",  "len": 4.35 }
] }
```

- fayl yo‘q bo‘lsa — o‘yin faqat `models/cobalt.glb` ni ishlatadi;
- `len` — shu mashinaning haqiqiy uzunligi (metr), normallashtirish shu qiymatga bo‘ladi;
- `up` — modelning «yuqori» o‘qi: `"y"`, `"z"` yoki `"x"` (avtomatik aniqlash ba’zi modellarda
  xato bo‘ladi — o‘shanda qo‘lda ko‘rsatiladi);
- `rot` — qo‘shimcha burilish gradusda: `[x, y, z]` (masalan `[180,0,0]` — ag‘darilgan model);
- `size` — fayl hajmi (bot o‘zi yozadi);
- start ekranida mashinalar **tugmalar** ko‘rinishida chiqadi, tanlov `localStorage`da saqlanadi;
- mashina almashtirilganda eski model `dispose()` qilinadi (xotira o‘smaydi).

**Katalog avtomatik to‘ldiriladi:** botga `.glb` yuborilsa, fayl
`racing/models/<nom>.glb` ga saqlanadi va `cars.json` ga shu mashina qo‘shiladi.

## 2. G‘ildiraklar qanday aniqlanadi

1. Barcha mesh’lar nomi tekshiriladi: `wheel|tyre|tire|rim|disk|disc|g‘ildirak|koleso`
   (masalan `wheel_FL`, `Tire_FR_01`, `rim_rl`);
2. nom bo‘yicha topilganlar markazi bo‘yicha guruhlanadi va **eng katta 4 tasi** olinadi;
3. ular markazlar bo‘yicha kvadrantlarga bo‘linadi: `fl`, `fr`, `rl`, `rr`;
4. har biri o‘z markazi atrofida aylanadigan **pivot**ga ko‘chiriladi;
5. old g‘ildiraklar rul bilan `Y` o‘qida buriladi, hammasi tezlikka qarab `X` o‘qida aylanadi.

**Agar GLB’da g‘ildiraklar alohida ajratilmagan bo‘lsa** (bitta mesh ichida qolgan bo‘lsa):
- o‘yin ishlayveradi, lekin g‘ildirak aylanishi bo‘lmaydi;
- ekranda ogohlantirish chiqadi (`⚠️ g‘ildiraklar ajratilmagan`);
- yechim: Blender’da 4 g‘ildirakni alohida obyekt qilib, nomiga `wheel_fl`,
  `wheel_fr`, `wheel_rl`, `wheel_rr` qo‘yib qayta eksport qilish (GLB, +Y up, Draco — ixtiyoriy).

## 3. Boshqaruv

| Amal | Mobil | Klaviatura |
|------|-------|-----------|
| Gaz | ▲ GAZ tugmasi | `W` / `↑` |
| Tormoz / orqaga | ▮ TORMOZ | `S` / `↓` |
| Rul | ◀ ▶ | `A D` / `← →` |
| Kamera almashtirish | 🎥 tugmasi | `C` |

Kameralar: **orqa** (default) · **yaqin** · **kokpit** · **kino**.

## 4. Fizika (arcade, `physics` obyekti)

```
maxSpeed 52 m/s (~187 km/h) · accel 9.2 m/s² · brake 20 m/s² · rollDrag 1.5
rul chegarasi tezlik bilan kamayadi (56 m/s da ~0.17 rad)
drift: rul + tezlik bo'yicha yon siljish, drift hisobi HUD'da
yo'ldan chiqsa — 1.6 marta sekinlashish
```

## 5. Mobil optimizatsiya

- `devicePixelRatio` cheklangan (mobil 1.5, desktop 2);
- mobil qurilmada `antialias` o‘chiq, soya xaritasi 1024 (desktop 2048);
- postprocessing yo‘q, obyektlar soni cheklangan (segmentlar 9, ustunlar 32, binolar 20);
- yo‘l segmentlari va binolar **qayta ishlatiladi** (recycle) — xotira o‘smaydi;
- `powerPreference: high-performance`.

## 6. Ishga tushirish

Lokal (Oddiy HTTP server — ES modullar uchun kerak):

```bash
cd olam-miniapp
python3 -m http.server 8913
# brauzer: http://localhost:8913/racing/
```

Vercel: `main` ga push — `https://olam-miniapp.vercel.app/racing/`
(saytdagi «O‘yinlar» ro‘yxatida «STREET RACING» kartasi ham bor).

## 6b. Haqiqiy shahar xaritasi (Andijan va boshqalar)

O'yinda ikkita dunyo bor: **Trassa** (protsedural) va **Andijan xaritasi**
(OpenStreetMap'dan olingan haqiqiy ko'chalar + binolar).

```
racing/
  maps/andijan.json      # OSM'dan yasalgan xarita (2.09 MB)
  city.js                # xaritani 3D sahnaga qurish + to'qnashuv
  tools/osm2map.py       # OSM → JSON konvertor
```

Yoqish: bosh ekranda «🏙 Andijan xaritasi» tugmasi yoki havola
`/racing/?map=andijan` (tanlov `localStorage`da eslab qolinadi).

Boshqa shahar qo'shish (masalan Namangan, Farg'ona, Toshkent):

```bash
python3 racing/tools/osm2map.py --name namangan \
  --bbox 40.9600,71.6000,41.0100,71.7000 \
  --out racing/maps/namangan.json
```

`--bbox lat0,lon0,lat1,lon1` — shahar atrofidagi to'g'ri to'rtburchak.
Keyin `game.js` dagi `world.mapId` ni yoki tugma `data-map` ini shu nomga
o'zgartirish kifoya. Katta shahar = katta fayl: 1 km² ≈ 100–200 KB.

**To'qnashuv:** har bir bino AABB sifatida 40 m katakli fazoviy to'rga
yoziladi; `city.blocked(x, z, pad)` mashina o'ta oladimi-yo'qmi deydi.
Bino burchagida mashina sirpanadi, to'g'ridan-to'g'ri urilsa tezlik 35% ga tushadi.

**Ish unumi:** binolar 400 m bo'laklarga (chunk) bo'linadi — kamera ko'rmagan
bo'lak GPU'ga yuborilmaydi. Fasadlar bitta canvas tekstura (derazalar) + har
binoning o'z rangi (vertex color) bilan chiziladi, shuning uchun draw call kam.

**Litsenziya:** xarita ma'lumoti © OpenStreetMap contributors, **ODbL 1.0**.
Ilova ichida pastda «© OpenStreetMap contributors (ODbL)» yozuvi turadi —
uni olib tashlash ODbL'ni buzadi. `CREDITS.md` ga ham yozilgan.

## 6c. Versiya va kesh (telefonda eski kod qolib ketmasligi uchun)

`racing/build.txt` — build raqami. `game.js` ichidagi `BUILD` bilan bir xil bo`lishi shart.
Sahifa ochilganda `build.txt` (keshsiz) o`qiladi; raqam boshqacha bo`lsa — sahifa
o`zi yangilanadi (`?u=...` bilan). Shuning uchun har safar o`zgartirishdan keyin:

1. `racing/build.txt` ga yangi raqam yozing;
2. `game.js` dagi `const BUILD = '...'` ni ham xuddi shunga o`zgartiring;
3. `index.html` dagi `./game.js?v=...` ni ham shunga moslang.

`?v=` ni o`zgartirmasangiz telefon eski `game.js` ni keshdan olib, buzilgan ko`rinishi mumkin.

## 7. Muammolarni tekshirish

| Belgi | Sabab / yechim |
|-------|----------------|
| Qora ekran | `index.html` fayl:// bilan ochilgan — HTTP server kerak |
| «cobalt.glb topilmadi» | fayl `racing/models/cobalt.glb` da emas |
| G‘ildiraklar aylanmaydi | GLB’da alohida `wheel_*` nodelar yo‘q (2-bo‘lim) |
| Model juda katta/kichik | `applyCarBounds()` dagi `targetLen = 4.48` ni o‘zgartiring |
| Model yon tomonda yotibdi | `applyCarBounds()` da 90° burilish sharti (X > Z) |
| Past FPS | soya xaritasini 1024 ga tushiring, `antialias: false` |
| Xarita yuklanmaydi | `maps/<nom>.json` yo'q yoki JSON buzuq — `osm2map.py` ni qayta ishga tushiring |
| Shaharda mashina yer ostida | `maps/*.json` dagi `spawn` noto'g'ri — bbox/`spawn` ni tekshiring |
| Mashina ag‘darilgan / yonbosh yotgan | `cars.json` da `up` va `rot` ni to‘g‘rilang |
| G‘ildiraklar aylanmaydi | modelda ular kuzov bilan birlashgan — Blender’da ajratish kerak |
| Yurganda mashina ustida «arvoh» kuzov paydo bo‘ladi | g‘ildirak deb noto‘g‘ri qism tanlangan — endi `_validWheels()` buni to‘xtatadi; modelga `rot`/`up` qo‘shib qayta tekshiring |
| Mashina orqasi bilan yuryapti | `cars.json` da `rot: [0, 180, 0]` qo‘ying |

Konsolga qarang: `window.SRU` orqali sahna, mashina, g‘ildiraklar va fizikaga
to‘g‘ridan-to‘g‘ri kirish mumkin (`SRU.physics.speed`, `SRU.wheels.fl`, …).

## 7. v2 dvigatel (realistik) — `racing/v2/`

| Fayl | Vazifasi |
|---|---|
| `v2/main.js` | renderer, tsikl, fizika (old/yon siljish, drift, osma, shikast), kamera, HUD |
| `v2/env.js` | HDRI osmon + IBL, quyosh/soya, tuman (Poly Haven CC0) |
| `v2/textures.js` | PBR materiallar (ambientCG CC0) |
| `v2/metro.js` | shahar generatori: yo'llar, trotuar, belgilar, zebra, chiroqlar, svetoforlar, parklar, avtoturargoh |
| `v2/traffic.js` | harakatlanayotgan/to'xtab turgan mashinalar (fonda yuklanadi) |
| `v2/car.js` | GLB yuklash + g'ildirak pivotlari (eski tekshirilgan quvur) |

### Muhim: `models/web/` — brauzer uchun yengillashtirilgan nusxalar
Asl GLB'lar (8–19 MB) `models/` da **o'zgarmagan** holda turadi.
Brauzer uchun `gltf-transform` bilan nusxa yasaladi: teksturalar 1024 ga kichraytirilgan + Draco siqish.
Materiallar va nodalar tuzilishi **saqlanadi** (Draco faqat mesh siqadi), shuning uchun g'ildirak quvuri ishlaydi.
Qayta yasash:
```bash
gltf-transform resize --width 1024 --height 1024 models/<nom>.glb /tmp/mid.glb
gltf-transform draco /tmp/mid.glb models/web/<nom>.glb
```
`cars.json` da `web` maydoni shu faylni ko'rsatadi; bo'lmasa asl fayl yuklanadi.

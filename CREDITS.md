# CREDITS — One MARS assetlarining manbalari

Bu loyihada ishlatilgan **barcha** tashqi assetlar shu yerda qayd etiladi: manba, muallif, litsenziya.
Qoida: faqat **CC0 / CC-BY / public domain**; CC-BY bo'lsa muallif nomi majburiy ko'rsatiladi.
Login/to'lov talab qiladigan manbalar ro'yxatga "kutilmoqda" deb yoziladi va soxta shakl yasaladi.

---

## 1. Teksturalar — ambientCG (CC0 1.0 Universal)

Barcha materiallar: <https://ambientcg.com> · Litsenziya: **CC0 1.0** (mualliflik ko'rsatish shart emas,
lekin minnatdorchilik uchun yozildi). Mualliflar: ambientCG / Lennart Demes va hissa qo'shuvchilar.
1K JPG to'plamlaridan PBR xaritalar olindi, mobil byudjet uchun qayta o'lchandi (1024 / 512).

| Fayl (`mars/assets/tex/`) | Manba asset | Original | Ishlatilishi |
|---|---|---|---|
| `regolith_color/normal/rough.jpg` | [Ground104](https://ambientcg.com/a/Ground104) | 1K JPG | asosiy Mars tuprog'i (shahar atrofi) |
| `dune_color/normal/rough.jpg` | [Ground097](https://ambientcg.com/a/Ground097) | 1K JPG | qum tepaliklari / so'qmoqlar |
| `dust_color/normal/rough.jpg` | [Ground080](https://ambientcg.com/a/Ground080) | 1K JPG | mayda chang, uzoq masofa |
| `cliff_color/normal/rough.jpg` | [Rock038](https://ambientcg.com/a/Rock038) | 1K JPG | qatlamli qoyalar (cliffs) |
| `rock_color/normal/rough.jpg` | [Rock030](https://ambientcg.com/a/Rock030) | 1K JPG | sochilgan toshlar, xarsanglar |

## 2. Modellar

| Fayl (`mars/assets/glb/`) | Manba | Litsenziya | Muallif | Holat |
|---|---|---|---|---|
| `glb/Soldier.glb` (2.1 MB) | [three.js examples](https://github.com/mrdoob/three.js/tree/r170/examples/models/gltf) | MIT (repo) — model "Vanguard" | three.js namunalari | **ishlatilmoqda** — personaj (idle/walk/run animatsiyalari) |
| `glb/ferrari.glb` (1.6 MB) | [three.js examples](https://github.com/mrdoob/three.js/tree/r170/examples/models/gltf) | MIT (repo) — Draco bilan siqilgan | three.js namunalari | **ishlatilmoqda** — avtomobil (`Body_Color` materiali o'yinchi rangiga bo'yaladi) |
| — | NASA 3D Resources (<https://science.nasa.gov/3d-resources/>) | Public domain (NASA) | NASA/JPL-Caltech | rejalashtirilgan (rover, apparat) |
| — | Poly Haven models (<https://polyhaven.com/models>) | CC0 | Poly Haven contributors | rejalashtirilgan (qoyalar, prop) |
| — | Sketchfab CC0/CC-BY | CC0 / CC-BY | asset sahifasida ko'rsatiladi | rejalashtirilgan |

**Kutilmoqda (login talab qiladi):** Mixamo (<https://www.mixamo.com>) — personaj animatsiyalari
(walk / run / jump / idle). Yuklab olish uchun Adobe akkaunt kerak. Akkaunt bo'lmasa muqobil:
CC0 skeletli personaj (Quaternius / Poly Haven) + o'zimiz yozgan animatsiya.


## 2b. One MARS — odamlar (personajlar)

Manba: **vinish.dev — Free Casual People** · <https://vinish.dev/free-3d-models/casual-people>
Litsenziya: **CC BY 4.0** · yuklab olish uchun login/akkaunt kerak emas · har bir model ichida
`asset.copyright` maydonida mualliflik satri saqlanadi.

| Fayl (`mars/assets/glb/people/`) | Model | Uchburchak | Animatsiya |
|---|---|---|---|
| `man-in-hoodie.glb` | "Man in Hoodie" by vinish.dev | 16 328 | Idle, Walk, Run |
| `man-in-flannel-shirt.glb` | "Man in Flannel Shirt" by vinish.dev | 13 928 | Idle, Walk, Run |
| `woman-in-denim-jacket.glb` | "Woman in Denim Jacket" by vinish.dev | 14 256 | Idle, Walk, Run |
| `woman-in-tracksuit.glb` | "Woman in Tracksuit" by vinish.dev | 14 412 | Idle, Walk, Run |

Kredit satri (o'yin ichida ko'rsatish uchun):
"Casual People" by vinish.dev (<https://vinish.dev/free-3d-models/people>), CC BY 4.0

Barcha modellar **20 000 uchburchakdan kam** (telefon uchun), bo'yi o'yinda **1.75** birlikka
keltiriladi. Kiyim rangi har bir personajda dasturiy (material `color` ko'paytmasi) o'zgartiriladi —
qo'shimcha fayl yuklanmaydi. Skafandr/dubulg'a modellari (`Soldier.glb`) va multfilm uslubidagi
`Michelle.glb` o'yindan olib tashlandi.

## 3. Kod kutubxonalari

| Kutubxona | Versiya | Litsenziya | Fayl |
|---|---|---|---|
| three.js | r170 | MIT | `pet/three.module.min.js` |
| three.js addons (GLTFLoader, DRACOLoader, KTX2Loader, SkeletonUtils, BufferGeometryUtils, WorkerPool, ktx-parse, zstddec) | r170 | MIT | `pet/addons/**` |
| Draco dekoder | gltf 1.5.x (three r170 bilan) | Apache-2.0 | `mars/assets/decoders/draco/` |
| Basis Universal (KTX2 transkoder) | three r170 bilan | Apache-2.0 | `mars/assets/decoders/basis/` |
| Telegram WebApp JS | — | Telegram | `telegram-web-app.js` (CDN) |

**Ogohlantirish (reliz oldidan hal qilinadi):** `ferrari.glb` — Ferrari brendidagi avtomobil modeli.
Shaxsiy/o'quv loyihasida muammo yo'q, lekin **tijoriy relizda savdo belgisi (trademark) xavfi** bor.
Shu sababli relizdan oldin uni brendsiz umumiy avtomobil modeliga almashtirish tavsiya etiladi
(yoki Mixamo/Sketchfab'dan litsenziyalangan model olinadi — login kerak, sizdan so'raladi).

## 4. Referens rasmlar (faqat solishtirish uchun, o'yin ichida ishlatilmaydi)

- NASA / JPL-Caltech Mars fotolari — **public domain** (Curiosity, Perseverance) — `mars/reference/`
  papkasiga yuklanadi, faqat ko'rinishni solishtirish uchun.

## 5. O'zimiz yaratgan narsalar

Qolgan hamma narsa (protsedural binolar, HUD, ikonkalar, shaderlar, ovoz yo'q) — loyiha kodi,
litsenziya loyiha bilan bir xil.

## 6. DOKON (ONE STORE) mahsulot suratlari — `dokon/img/1..14.png`

Do'kondagi kiyim/sumka suratlari — **AI studio render** (Arena image model) bilan yaratilgan
original tasvirlar: hech qanday tayyor foto litsenziyasi ishlatilmagan, fon olib tashlanib
shaffof PNG qilingan (`tools/cutout.py` bilan qayta ishlanadi).
Litsenziya: loyiha bilan bir xil — erkin foydalanish, o'zgartirish va almashtirish mumkin.
Real do'kon suratlari bo'lsa — shu fayllarning ustiga `img/<id>.png` nomi bilan qo'yish kifoya.

## 7. STREET RACING — Andijan shahar xaritasi

`racing/maps/andijan.json` — **OpenStreetMap** ma'lumotlaridan yasalgan
(Overpass API, `racing/tools/osm2map.py`): ko'chalar, binolar, parklar, suv.
Ma'lumot: **© OpenStreetMap contributors**, litsenziya **ODbL 1.0**
(https://www.openstreetmap.org/copyright). ODbL talabi bo'yicha o'yin
ekranining pastida «© OpenStreetMap contributors (ODbL)» yozuvi ko'rsatiladi —
uni olib tashlash litsenziyani buzadi. Boshqa shaharlar ham shu manbadan,
xuddi shu shart bilan qo'shiladi.

---

## 9. Racing (3D shahar) — yangi dvigatel assetlari

### PBR teksturalar — ambientCG (CC0 1.0)
Manba: <https://ambientcg.com> · Litsenziya: **CC0 1.0** · 1K JPG to'plamlari, mobil uchun 1024/512 ga kichraytirilgan.

| Fayl (`racing/v2/tex/`) | Manba asset | Ishlatilishi |
|---|---|---|
| `asphalt_c/n/r.jpg` | [Asphalt014](https://ambientcg.com/a/Asphalt014) | ko'cha asfalti (rang + normal + roughness) |
| `paver_c/n.jpg` | [PavingStones070](https://ambientcg.com/a/PavingStones070) | trotuar qoplamasi |
| `concrete_c/n.jpg` | [Concrete034](https://ambientcg.com/a/Concrete034) | bordyur, bo'rtma devor, siluet binolar |
| `glass_c/n/m/r.jpg` | [Facade001](https://ambientcg.com/a/Facade001) | shisha parda devor (osmono'par binolar) |
| `office_c/n.jpg` | [Facade012](https://ambientcg.com/a/Facade012) | ofis binolari oynalari |
| `night_c.jpg` | [Facade008](https://ambientcg.com/a/Facade008) | tungi yoritilgan oynalar (zaxira) |
| `grass_c/n.jpg` | [Grass004](https://ambientcg.com/a/Grass004) | parklar, maysazor |

### HDRI osmon — Poly Haven (CC0)
Manba: <https://polyhaven.com> · Litsenziya: **CC0** · 1K HDR.

| Fayl (`racing/v2/hdr/`) | Manba |
|---|---|
| `day.hdr` | [kloppenheim_06_puresky](https://polyhaven.com/a/kloppenheim_06_puresky) |
| `sunset.hdr` | [venice_sunset](https://polyhaven.com/a/venice_sunset) |

### Ko'cha obyektlari (daraxt, chiroq, skameyka) — Poly Haven (CC0)
Manba: <https://polyhaven.com/models> · Litsenziya: **CC0** · model + teksturalar `gltf-transform` bilan kichraytirilgan (tri / tekstura 512 / Draco).

| Fayl (`racing/models/props/`) | Manba model | Hajmi (optimizatsiyadan keyin) |
|---|---|---|
| `tree.glb` | [tree_small_02](https://polyhaven.com/a/tree_small_02) | 733 KB · 24 711 tri · 9 tekstura (512px) |
| `street_lamp.glb` | [street_lamp_01](https://polyhaven.com/a/street_lamp_01) | 169 KB · 7 820 tri |
| `seating.glb` | [modular_street_seating](https://polyhaven.com/a/modular_street_seating) | 560 KB · 13 984 tri (kit — skameyka qismi ishlatiladi) |

Ular `racing/v2/props.js` da `InstancedMesh` orqali qo'yiladi (daraxt — park va trotuar bo'ylab, chiroq — markaziy yo'l, skameyka — parklar).

### O'zi yaratilgan PBR xaritalar — `racing/v2/tex/`
`paint_normal.jpg`, `paint_rough.jpg` (avto lak mikro-normal/roughness), `tire_normal.jpg` (shina), `glass_rough.jpg` — numpy/PIL bilan protsedura sifatida yasalgan, litsenziya cheklovi yo'q.

### Fizika dvigateli — Rapier 3D (Apache-2.0)
`racing/vendor/rapier/rapier.es.js` — [@dimforge/rapier3d-compat 0.14.0](https://www.npmjs.com/package/@dimforge/rapier3d-compat) (WASM inline base64, litsenziya fayli: `racing/vendor/rapier/LICENSE`).
Ishlatilishi: `racing/v2/physics.js` — qattiq jismlar, 4 g'ildirakli ray-cast osma, kolliziyalar.

### Avtomobil modellari
`racing/models/*.glb` — loyiha egasi tomonidan yuklangan modellar (o'zgartirilmasdan, faqat masshtab/markaz tuzatiladi).

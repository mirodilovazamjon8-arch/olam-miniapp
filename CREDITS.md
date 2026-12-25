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

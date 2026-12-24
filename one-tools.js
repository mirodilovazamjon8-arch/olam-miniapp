// Olam — Foydali bo‘limlar: o‘yin bo‘lmagan barcha bo‘limlar bitta sahifada.
export const TOOLS = [
  { id: 'home', name: 'Olam HOME', text: 'Uy va interyerni 2D/3D loyihalash', img: './assets/desert/c-home.webp', href: './home/', tag: '' },
  { id: 'til', name: 'Olam TA’LIM', text: 'Ingliz, rus va turk tillarini mashq qilib o‘rganing', img: './assets/desert/c-til.webp', href: './til/', tag: 'YANGI' },
  { id: 'qr', name: 'Olam QR', text: 'QR kod yarating, dizayn bering va skanerlang', img: './assets/desert/c-qr.webp', href: './qr/', tag: 'YANGI' },
  { id: 'cv', name: 'Olam CV', text: 'Professional rezyume, Cover Letter va A4 PDF', img: './assets/desert/c-cv.webp', href: './cv/', tag: 'YANGI' },
  { id: 'fin', name: 'Olam FINANCE', text: 'Daromad, xarajat, budjet, jamg‘arma va qarzlar', img: './assets/desert/c-fin.webp', href: './fin/', tag: 'YANGI' },
  { id: 'halal', name: 'Olam HALAL', text: 'Mahsulotni skanerlang: halollik va boykot — manbalar bilan', img: './assets/desert/c-halal.webp', href: './halal/', tag: 'YANGI' },
  { id: 'stiker', name: 'Stiker va emoji', text: 'O‘z paketingizni yarating', img: './assets/desert/c-stickers.webp', href: './stiker/', tag: '' },
];

function css() {
  if (document.querySelector('link[data-one-games]')) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = './one-games.css?v=6'; l.dataset.oneGames = '1';
  document.head.append(l);
}

export function htmlTools() {
  css();
  return `<div class="recipes-page games-page tools-page"><a href="#home" class="back">← Bosh sahifaga</a>
  <header class="recipes-hero tools-hero"><div><span>Olam · FOYDALI</span><h1>Foydali<br>bo‘limlar</h1><p>Loyihalash, til o‘rganish, QR kod, rezyume, shaxsiy moliya, halol skaner va stikerlar — hammasi bir joyda.</p></div></header>
  <section><div class="recipes-title"><div><span>${TOOLS.length} TA BO‘LIM</span><h2>Nima qilamiz?</h2></div></div>
  <div class="gm-grid tl-gm">${TOOLS.map((t, i) => `<a class="gm-card has-img" href="${t.href}" style="--gm-bg:linear-gradient(135deg,#3a2414,#120a06);--gm-img:url(${t.img})"><b class="gm-num">${i + 1}</b>${t.tag ? `<em class="gm-new">${t.tag}</em>` : ''}<strong>${t.name}</strong><small>${t.text}</small></a>`).join('')}</div></section></div>`;
}

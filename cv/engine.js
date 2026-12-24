// Olam CV — joylashtirish dvigateli.
// Bitta model → sahifalar ro‘yxati (chizish buyruqlari). Shu buyruqlardan ham Preview (SVG), ham PDF (jsPDF, tanlanadigan matn) chiziladi,
// shuning uchun Preview va PDF bir xil ko‘rinadi. Sahifa bo‘linishi faqat qatorlar orasida bo‘ladi — matn hech qachon kesilmaydi.

export const PAGE = { W: 595.28, H: 841.89 }; // A4, pt
export const FONTS = {
  inter: { css: 'CV Inter', name: 'Inter' },
  opensans: { css: 'CV Open Sans', name: 'Open Sans' },
  montserrat: { css: 'CV Montserrat', name: 'Montserrat' },
  lora: { css: 'CV Lora', name: 'Lora' },
  ptserif: { css: 'CV PT Serif', name: 'PT Serif' },
  playfair: { css: 'CV Playfair', name: 'Playfair Display' },
  mono: { css: 'CV Mono', name: 'JetBrains Mono' },
};
export const FONT_CHOICES = ['inter', 'opensans', 'montserrat', 'lora', 'ptserif', 'playfair'];
export const FREE_FONTS = ['inter', 'ptserif'];
export const LANGS = { uz: 'O‘zbekcha', ru: 'Русский', en: 'English', tr: 'Türkçe', de: 'Deutsch' };
export const SECTIONS = ['summary', 'experience', 'education', 'skills', 'languages', 'projects', 'certs', 'courses', 'awards', 'interests', 'license'];
const SIDE_KEYS = ['skills', 'languages', 'certs', 'interests', 'license'];

export const LBL = {
  uz: { summary: 'Profil', goal: 'Kasbiy maqsad', experience: 'Ish tajribasi', education: 'Ta’lim', skills: 'Ko‘nikmalar', languages: 'Tillar', certs: 'Sertifikatlar', courses: 'Kurslar', projects: 'Loyihalar', awards: 'Mukofotlar', interests: 'Qiziqishlar', license: 'Haydovchilik guvohnomasi', contact: 'Aloqa', personal: 'Shaxsiy ma’lumotlar', phone: 'Telefon', email: 'Email', address: 'Manzil', birth: 'Tug‘ilgan sana', link: 'Havola', present: 'hozirgacha', results: 'Natijalar', cat: 'Toifa', levels: ['Boshlang‘ich', 'O‘rta', 'Yaxshi', 'Mukammal'], sk: { pro: 'Kasbiy', computer: 'Kompyuter', tech: 'Texnik', personal: 'Shaxsiy fazilatlar' }, months: ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'], regards: 'Hurmat bilan', dear: 'Hurmatli', re: 'Mavzu', page: 'Sahifa' },
  ru: { summary: 'Профиль', goal: 'Профессиональная цель', experience: 'Опыт работы', education: 'Образование', skills: 'Навыки', languages: 'Языки', certs: 'Сертификаты', courses: 'Курсы', projects: 'Проекты', awards: 'Награды', interests: 'Интересы', license: 'Водительские права', contact: 'Контакты', personal: 'Личные данные', phone: 'Телефон', email: 'Email', address: 'Адрес', birth: 'Дата рождения', link: 'Ссылка', present: 'по наст. время', results: 'Достижения', cat: 'Категория', levels: ['Начальный', 'Средний', 'Хороший', 'Свободный'], sk: { pro: 'Профессиональные', computer: 'Компьютерные', tech: 'Технические', personal: 'Личные качества' }, months: ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'], regards: 'С уважением', dear: 'Уважаемый(ая)', re: 'Тема', page: 'Стр.' },
  en: { summary: 'Profile', goal: 'Career objective', experience: 'Work experience', education: 'Education', skills: 'Skills', languages: 'Languages', certs: 'Certificates', courses: 'Courses', projects: 'Projects', awards: 'Awards', interests: 'Interests', license: 'Driving licence', contact: 'Contact', personal: 'Personal details', phone: 'Phone', email: 'Email', address: 'Address', birth: 'Date of birth', link: 'Link', present: 'Present', results: 'Key results', cat: 'Category', levels: ['Beginner', 'Intermediate', 'Advanced', 'Fluent'], sk: { pro: 'Professional', computer: 'Computer', tech: 'Technical', personal: 'Personal qualities' }, months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], regards: 'Sincerely', dear: 'Dear', re: 'Re', page: 'Page' },
  tr: { summary: 'Profil', goal: 'Kariyer hedefi', experience: 'İş deneyimi', education: 'Eğitim', skills: 'Yetenekler', languages: 'Diller', certs: 'Sertifikalar', courses: 'Kurslar', projects: 'Projeler', awards: 'Ödüller', interests: 'İlgi alanları', license: 'Sürücü belgesi', contact: 'İletişim', personal: 'Kişisel bilgiler', phone: 'Telefon', email: 'E-posta', address: 'Adres', birth: 'Doğum tarihi', link: 'Bağlantı', present: 'Halen', results: 'Başarılar', cat: 'Sınıf', levels: ['Başlangıç', 'Orta', 'İyi', 'İleri'], sk: { pro: 'Mesleki', computer: 'Bilgisayar', tech: 'Teknik', personal: 'Kişisel özellikler' }, months: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'], regards: 'Saygılarımla', dear: 'Sayın', re: 'Konu', page: 'Sayfa' },
  de: { summary: 'Profil', goal: 'Berufliches Ziel', experience: 'Berufserfahrung', education: 'Ausbildung', skills: 'Kenntnisse', languages: 'Sprachen', certs: 'Zertifikate', courses: 'Weiterbildung', projects: 'Projekte', awards: 'Auszeichnungen', interests: 'Interessen', license: 'Führerschein', contact: 'Kontakt', personal: 'Persönliche Daten', phone: 'Telefon', email: 'E-Mail', address: 'Adresse', birth: 'Geburtsdatum', link: 'Link', present: 'heute', results: 'Erfolge', cat: 'Klasse', levels: ['Grundkenntnisse', 'Mittel', 'Gut', 'Verhandlungssicher'], sk: { pro: 'Fachlich', computer: 'EDV', tech: 'Technisch', personal: 'Persönliche Stärken' }, months: ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'], regards: 'Mit freundlichen Grüßen', dear: 'Sehr geehrte Damen und Herren', re: 'Betreff', page: 'Seite' },
};

// ---------- ma’lumot modeli ----------
const str = (v, n = 2000) => (typeof v === 'string' ? v : v == null ? '' : String(v)).slice(0, n);
const arr = (v, f, n = 20) => (Array.isArray(v) ? v.slice(0, n).map(f) : []);
export function blank() {
  return norm({});
}
export function norm(d) {
  d = d && typeof d === 'object' ? d : {};
  const p = d.p || {}, a = d.about || {}, s = d.style || {}, sk = d.skills || {}, x = d.extra || {};
  const order = Array.isArray(d.order) ? d.order.filter(k => SECTIONS.includes(k)) : [];
  for (const k of SECTIONS) if (!order.includes(k)) order.push(k);
  const hidden = {}; for (const k of SECTIONS) if (d.hidden && d.hidden[k]) hidden[k] = true;
  return {
    v: 1, title: str(d.title, 80), lang: LBL[d.lang] ? d.lang : 'uz', tpl: str(d.tpl, 20) || 'classic',
    style: { color: /^#[0-9a-f]{6}$/i.test(s.color || '') ? s.color : '', font: FONTS[s.font] && s.font !== 'mono' ? s.font : '', size: Math.min(115, Math.max(88, Number(s.size) || 100)), cols: [1, 2].includes(Number(s.cols)) ? Number(s.cols) : 0, photo: s.photo !== false, density: s.density === 'compact' ? 'compact' : s.density === 'airy' ? 'airy' : 'normal' },
    order, hidden,
    p: { first: str(p.first, 60), last: str(p.last, 60), headline: str(p.headline, 90), photo: /^data:image\/(jpeg|png|webp);base64,/.test(p.photo || '') ? str(p.photo, 300000) : '', phone: str(p.phone, 40), email: str(p.email, 90), address: str(p.address, 120), birth: str(p.birth, 10), link: str(p.link, 200), link2: str(p.link2, 200) },
    about: { summary: str(a.summary, 1500), goal: str(a.goal, 600), bio: str(a.bio, 1500) },
    exp: arr(d.exp, e => ({ company: str(e.company, 90), role: str(e.role, 90), city: str(e.city, 60), start: str(e.start, 7), end: str(e.end, 7), now: !!e.now, tasks: str(e.tasks, 2500), results: str(e.results, 1500) })),
    edu: arr(d.edu, e => ({ school: str(e.school, 120), field: str(e.field, 120), start: str(e.start, 7), end: str(e.end, 7), degree: str(e.degree, 90), info: str(e.info, 800) })),
    skills: { pro: str(sk.pro, 800), computer: str(sk.computer, 800), tech: str(sk.tech, 800), personal: str(sk.personal, 800) },
    langs: arr(d.langs, l => ({ name: str(l.name, 40), level: Math.min(4, Math.max(1, Number(l.level) || 2)) })),
    certs: arr(d.certs, c => ({ name: str(c.name, 120), org: str(c.org, 90), date: str(c.date, 7) })),
    courses: arr(d.courses, c => ({ name: str(c.name, 120), org: str(c.org, 90), date: str(c.date, 7) })),
    projects: arr(d.projects, c => ({ name: str(c.name, 120), link: str(c.link, 200), desc: str(c.desc, 800) })),
    awards: arr(d.awards, c => ({ name: str(c.name, 120), org: str(c.org, 90), date: str(c.date, 7) })),
    interests: str(d.interests ?? x.interests, 400), license: str(d.license ?? x.license, 40),
  };
}

// ---------- yordamchilar ----------
export const fix = s => String(s || '').replace(/([OoGg])['`ʻʼ’]/g, '$1‘').replace(/ʻ/g, '‘').replace(/ʼ/g, '’').replace(/\t/g, ' ').replace(/[\u0000-\u0008\u000b-\u001f]/g, '');
const items = s => fix(s).split(/[\n,;]+/).map(x => x.replace(/^\s*[-•*·]\s*/, '').trim()).filter(Boolean);
const lines = s => fix(s).split(/\n+/).map(x => x.replace(/^\s*[-•*·]\s*/, '').trim()).filter(Boolean);
function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export function mix(a, b, t) { const x = hex2rgb(a), y = hex2rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
const lum = h => { const [r, g, b] = hex2rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
export function fmtMonth(ym, L) {
  const m = /^(\d{4})-(\d{2})$/.exec(ym || ''); if (!m) return /^\d{4}$/.test(ym || '') ? ym : '';
  return L.months[Number(m[2]) - 1] + ' ' + m[1];
}
function range(a, b, now, L) {
  const s = fmtMonth(a, L), e = now ? L.present : fmtMonth(b, L);
  return s && e ? s + ' — ' + e : s || e;
}
const fmtBirth = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? `${m[3]}.${m[2]}.${m[1]}` : ''; };
const cleanUrl = u => String(u || '').replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
const fullUrl = u => (/^https?:\/\//i.test(u) ? u : u ? 'https://' + u : '');
export const fullName = p => fix([p.first, p.last].filter(Boolean).join(' ').trim());
export const initials = p => (((p.first || '').trim()[0] || '') + ((p.last || '').trim()[0] || '')).toUpperCase();

// ---------- matn o‘lchash va qatorlar ----------
function ctxFor(cv, M) {
  const T = TPL[cv.tpl] || TPL.classic;
  const acc = cv.style.color || T.color;
  const sc = cv.style.size / 100, den = cv.style.density === 'compact' ? 0.82 : cv.style.density === 'airy' ? 1.18 : 1;
  const fb = cv.style.font || T.font, fh = cv.style.font ? (T.keepHead ? T.head : cv.style.font) : T.head || T.font;
  const cols = cv.style.cols || T.cols;
  return { cv, T, M, L: LBL[cv.lang], acc, sc, den, fb, fh, cols, ink: T.ink || '#1d1d24', muted: T.muted || '#6b6b78', line: T.lineC || '#dedde6', soft: mix(acc, '#ffffff', 0.9) };
}
const W = (c, s, f, b, z, ls = 0) => c.M.w(s, f, b, z) + ls * Math.max(0, s.length - 1);
function wrap(c, text, f, b, z, width, ls = 0) {
  const out = [];
  for (const para of fix(text).split('\n')) {
    const words = para.split(/ +/).filter(Boolean); let cur = '';
    if (!words.length) continue;
    for (let w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (W(c, t, f, b, z, ls) <= width) { cur = t; continue; }
      if (cur) out.push(cur);
      while (W(c, w, f, b, z, ls) > width && w.length > 1) { // juda uzun so‘z (havola) — harflab bo‘linadi
        let k = w.length; while (k > 1 && W(c, w.slice(0, k), f, b, z, ls) > width) k--;
        out.push(w.slice(0, k)); w = w.slice(k);
      }
      cur = w;
    }
    if (cur) out.push(cur);
  }
  return out;
}
const T_ = (x, y, s, f, b, z, col, ls = 0) => ({ k: 't', x, y, s, f, b: !!b, z, c: col, ls });
const gap = h => ({ h, gap: true, draw() {} });
// matn qatorlari: o = {f,b,z,c,lh,ls,align,bullet,bc,link,indent}
function textRows(c, text, w, o) {
  const z = o.z * c.sc, lh = (o.lh || 1.42) * z, ind = o.bullet ? 11 * c.sc : 0;
  const ls = o.ls || 0, ws = wrap(c, o.upper ? fix(text).toLocaleUpperCase(c.cv.lang) : text, o.f, o.b, z, w - ind - (o.indent || 0), ls);
  return ws.map((s, i) => ({
    h: lh, keep: o.keep && i === 0 ? o.keep : 0,
    draw(out, x, y, ww) {
      const base = y + (lh - z) / 2 + z * 0.8; let tx = x + (o.indent || 0) + ind;
      const tw = W(c, s, o.f, o.b, z, ls);
      if (o.align === 'right') tx = x + ww - tw; else if (o.align === 'center') tx = x + (ww - tw) / 2;
      if (o.bullet && i === 0) out.push({ k: 'c', x: x + (o.indent || 0) + 3 * c.sc, y: base - z * 0.32, r: 1.5 * c.sc, f: o.bc || o.c });
      out.push(T_(tx, base, s, o.f, o.b, z, o.c, ls));
      if (o.link && i === 0) out.push({ k: 'a', x: tx, y: y, w: tw, h: lh, url: o.link });
    },
  }));
}
// ikki tomonli qator: chapda sarlavha, o‘ngda sana (sana sig‘masa sarlavha o‘raladi)
function splitRow(c, left, right, w, lo, ro) {
  const z = lo.z * c.sc, rz = ro.z * c.sc, lh = (lo.lh || 1.4) * z;
  const rw = right ? W(c, right, ro.f, ro.b, rz, ro.ls || 0) : 0;
  const ws = wrap(c, left, lo.f, lo.b, z, w - (rw ? rw + 10 : 0), lo.ls || 0);
  if (!ws.length && right) ws.push('');
  return ws.map((s, i) => ({
    h: lh, keep: i === 0 ? Math.max(1, (lo.keep || 1)) : 0,
    draw(out, x, y, ww) {
      const base = y + (lh - z) / 2 + z * 0.8;
      if (s) out.push(T_(x, base, s, lo.f, lo.b, z, lo.c, lo.ls || 0));
      if (i === 0 && right) out.push(T_(x + ww - rw, base, right, ro.f, ro.b, rz, ro.c, ro.ls || 0));
    },
  }));
}
// "chip"lar (teglar) qatorlarga joylanadi
function chipRows(c, list, w, o) {
  const z = (o.z || 8.2) * c.sc, ph = 6 * c.sc, h = z + 7.5 * c.sc, gx = 4.5 * c.sc, gy = 4.5 * c.sc;
  const rows = []; let cur = [], cw = 0;
  for (const it of list) {
    const tw = W(c, it, o.f, o.b, z) + ph * 2;
    const iw = Math.min(tw, w);
    if (cur.length && cw + iw > w) { rows.push(cur); cur = []; cw = 0; }
    cur.push({ s: it, w: iw }); cw += iw + gx;
  }
  if (cur.length) rows.push(cur);
  return rows.map(r => ({
    h: h + gy,
    draw(out, x, y) {
      let cx = x;
      for (const ch of r) {
        out.push({ k: 'r', x: cx, y, w: ch.w, h, rr: o.round ?? h / 2, f: o.bg || null, s: o.stroke || null, lw: 0.7 });
        out.push(T_(cx + ph, y + h / 2 + z * 0.33, fit(c, ch.s, o.f, o.b, z, ch.w - ph * 2), o.f, o.b, z, o.c));
        cx += ch.w + gx;
      }
    },
  }));
}
function fit(c, s, f, b, z, w) { w += 0.05; if (W(c, s, f, b, z) <= w) return s; while (s.length > 1 && W(c, s + '…', f, b, z) > w) s = s.slice(0, -1); return s + '…'; }

// ---------- bo‘limlar ----------
// har biri: (c, w, side) → qatorlar. side — yon ustun (kichik shrift, och yoki to‘q fon)
function colors(c, side) {
  const dark = side && c.sideDark;
  return { ink: dark ? '#ffffff' : c.ink, muted: dark ? 'rgba(255,255,255,0.72)' : c.muted, acc: dark ? c.sideAcc || '#ffffff' : c.acc, line: dark ? 'rgba(255,255,255,0.25)' : c.line };
}
const SEC = {
  summary(c, w, side) {
    const k = colors(c, side), a = c.cv.about, r = [], z = side ? 8.6 : 9.4;
    if (a.summary) r.push(...textRows(c, a.summary, w, { f: c.fb, z, c: k.ink, lh: 1.5 }));
    if (a.bio) { if (r.length) r.push(gap(4 * c.sc)); r.push(...textRows(c, a.bio, w, { f: c.fb, z, c: k.ink, lh: 1.5 })); }
    if (a.goal) {
      if (r.length) r.push(gap(5 * c.sc));
      r.push(...textRows(c, c.L.goal, w, { f: c.fh, b: true, z: z - 0.4, c: k.acc, keep: 1 }));
      r.push(...textRows(c, a.goal, w, { f: c.fb, z, c: k.ink, lh: 1.5 }));
    }
    return r;
  },
  experience(c, w, side) {
    const k = colors(c, side), r = [], T = c.T;
    c.cv.exp.forEach((e, i) => {
      if (!e.role && !e.company) return;
      if (r.length) r.push(gap(8 * c.sc * c.den));
      const date = range(e.start, e.end, e.now, c.L);
      const sub = [e.company, e.city].filter(Boolean).map(fix).join(' · ');
      if (T.dates === 'right' && !side) {
        r.push(...splitRow(c, fix(e.role || e.company), date, w, { f: c.fh, b: true, z: 10.6, c: k.ink, keep: 2 }, { f: c.fb, z: 8.6, c: k.muted }));
        if (e.role && sub) r.push(...textRows(c, sub, w, { f: c.fb, b: T.subBold, z: 9.2, c: T.subAcc ? k.acc : k.muted }));
      } else {
        r.push(...textRows(c, e.role || e.company, w, { f: c.fh, b: true, z: side ? 9.6 : 10.6, c: k.ink, keep: 2 }));
        const meta = [e.role ? sub : '', date].filter(Boolean).join('  |  ');
        if (meta) r.push(...textRows(c, meta, w, { f: c.fb, z: 8.6, c: T.subAcc ? k.acc : k.muted }));
      }
      const t = lines(e.tasks), res = lines(e.results);
      if (t.length || res.length) r.push(gap(2.5 * c.sc));
      for (const s of t) r.push(...textRows(c, s, w, { f: c.fb, z: 9.1, c: k.ink, bullet: true, bc: k.acc, lh: 1.42 }));
      if (res.length) {
        r.push(...textRows(c, c.L.results + ':', w, { f: c.fb, b: true, z: 8.8, c: k.ink, keep: 1 }));
        for (const s of res) r.push(...textRows(c, s, w, { f: c.fb, z: 9.1, c: k.ink, bullet: true, bc: k.acc, lh: 1.42 }));
      }
    });
    return r;
  },
  education(c, w, side) {
    const k = colors(c, side), r = [], T = c.T;
    c.cv.edu.forEach(e => {
      if (!e.school && !e.field) return;
      if (r.length) r.push(gap(7 * c.sc * c.den));
      const date = range(e.start, e.end, false, c.L);
      const title = [e.degree, e.field].filter(Boolean).map(fix).join(', ') || fix(e.school);
      if (T.dates === 'right' && !side) {
        r.push(...splitRow(c, title, date, w, { f: c.fh, b: true, z: 10.2, c: k.ink, keep: 2 }, { f: c.fb, z: 8.6, c: k.muted }));
        if (title !== fix(e.school) && e.school) r.push(...textRows(c, e.school, w, { f: c.fb, b: T.subBold, z: 9.2, c: T.subAcc ? k.acc : k.muted }));
      } else {
        r.push(...textRows(c, title, w, { f: c.fh, b: true, z: side ? 9.4 : 10.2, c: k.ink, keep: 2 }));
        const meta = [title !== fix(e.school) ? fix(e.school) : '', date].filter(Boolean).join('  |  ');
        if (meta) r.push(...textRows(c, meta, w, { f: c.fb, z: 8.6, c: T.subAcc ? k.acc : k.muted }));
      }
      if (e.info) r.push(...textRows(c, e.info, w, { f: c.fb, z: 9, c: k.ink, lh: 1.45 }));
    });
    return r;
  },
  skills(c, w, side) {
    const k = colors(c, side), r = [], sk = c.cv.skills, style = side ? c.T.sideSkill || 'list' : c.T.skill || 'chips';
    for (const g of ['pro', 'computer', 'tech', 'personal']) {
      const list = items(sk[g]); if (!list.length) continue;
      if (r.length) r.push(gap(5 * c.sc));
      if (style === 'inline') {
        r.push(...richRow(c, c.L.sk[g] + ': ', list.join(', '), w, k, side ? 8.6 : 9.1));
        continue;
      }
      r.push(...textRows(c, c.L.sk[g], w, { f: c.fb, b: true, z: side ? 8.4 : 8.8, c: side ? k.acc : k.ink, keep: 1, upper: !!c.T.skUpper, ls: c.T.skUpper ? 0.5 : 0 }));
      r.push(gap(2 * c.sc));
      if (style === 'chips') r.push(...chipRows(c, list, w, side && c.sideDark ? { f: c.fb, c: '#ffffff', bg: 'rgba(255,255,255,0.14)' } : { f: c.fb, c: c.T.chipInk || k.ink, bg: c.T.chipBg ? c.T.chipBg(c) : side ? '#ffffff' : c.soft, stroke: c.T.chipStroke ? c.acc : null, round: c.T.chipRound }));
      else for (const s of list) r.push(...textRows(c, s, w, { f: c.fb, z: side ? 8.6 : 9, c: k.ink, bullet: true, bc: k.acc, lh: 1.38 }));
    }
    return r;
  },
  languages(c, w, side) {
    const k = colors(c, side), r = [], style = c.T.lang || 'bar';
    c.cv.langs.forEach(l => {
      if (!l.name) return;
      const lvl = c.L.levels[l.level - 1];
      if (style === 'text') { r.push(...splitRow(c, fix(l.name), lvl, w, { f: c.fb, b: true, z: 9.2, c: k.ink }, { f: c.fb, z: 8.8, c: k.muted })); return; }
      r.push(...splitRow(c, fix(l.name), lvl, w, { f: c.fb, b: true, z: side ? 8.8 : 9.2, c: k.ink }, { f: c.fb, z: side ? 7.8 : 8.4, c: k.muted }));
      const h = (style === 'dots' ? 9 : 7) * c.sc;
      r.push({ h: h + 3 * c.sc, draw(out, x, y, ww) {
        const empty = side && c.sideDark ? 'rgba(255,255,255,0.2)' : mix(c.acc, '#ffffff', 0.82), full = side && c.sideDark ? (c.sideAcc || '#ffffff') : c.acc;
        if (style === 'dots') { const rr = 3 * c.sc; for (let i = 0; i < 4; i++) out.push({ k: 'c', x: x + rr + i * (rr * 2 + 4 * c.sc), y: y + rr + 1, r: rr, f: i < l.level ? full : empty }); }
        else { const bh = 3.2 * c.sc; out.push({ k: 'r', x, y: y + 1, w: ww, h: bh, rr: bh / 2, f: empty }); out.push({ k: 'r', x, y: y + 1, w: ww * l.level / 4, h: bh, rr: bh / 2, f: full }); }
      } });
    });
    return r;
  },
  projects(c, w, side) {
    const k = colors(c, side), r = [];
    c.cv.projects.forEach(p => {
      if (!p.name) return;
      if (r.length) r.push(gap(6 * c.sc));
      r.push(...textRows(c, p.name, w, { f: c.fh, b: true, z: 10, c: k.ink, keep: 1 }));
      if (p.link) r.push(...textRows(c, cleanUrl(p.link), w, { f: c.fb, z: 8.6, c: k.acc, link: fullUrl(p.link) }));
      if (p.desc) r.push(...textRows(c, p.desc, w, { f: c.fb, z: 9, c: k.ink, lh: 1.45 }));
    });
    return r;
  },
  certs(c, w, side) { return listSec(c, c.cv.certs, w, side); },
  courses(c, w, side) { return listSec(c, c.cv.courses, w, side); },
  awards(c, w, side) { return listSec(c, c.cv.awards, w, side); },
  interests(c, w, side) {
    const k = colors(c, side), list = items(c.cv.interests); if (!list.length) return [];
    if (c.T.interestChips && !side) return chipRows(c, list, w, { f: c.fb, c: k.ink, bg: c.soft });
    return textRows(c, list.join(', '), w, { f: c.fb, z: side ? 8.6 : 9.2, c: k.ink, lh: 1.45 });
  },
  license(c, w, side) {
    const k = colors(c, side); if (!c.cv.license.trim()) return [];
    return textRows(c, c.L.cat + ': ' + fix(c.cv.license), w, { f: c.fb, z: side ? 8.6 : 9.2, c: k.ink });
  },
};
function listSec(c, list, w, side) {
  const k = colors(c, side), r = [];
  list.forEach(it => {
    if (!it.name) return;
    if (r.length) r.push(gap(4 * c.sc));
    const meta = [fix(it.org), fmtMonth(it.date, c.L)].filter(Boolean).join(' · ');
    if (!side && c.T.dates === 'right') { r.push(...splitRow(c, fix(it.name), fmtMonth(it.date, c.L), w, { f: c.fb, b: true, z: 9.4, c: k.ink }, { f: c.fb, z: 8.6, c: k.muted })); if (it.org) r.push(...textRows(c, it.org, w, { f: c.fb, z: 8.8, c: k.muted })); }
    else { r.push(...textRows(c, it.name, w, { f: c.fb, b: true, z: side ? 8.8 : 9.4, c: k.ink, keep: meta ? 1 : 0 })); if (meta) r.push(...textRows(c, meta, w, { f: c.fb, z: 8.4, c: k.muted })); }
  });
  return r;
}
// "Sarlavha: qiymat" — sarlavha qalin, davomi oddiy (bitta oqimda o‘raladi)
function richRow(c, label, text, w, k, z0) {
  const z = z0 * c.sc, lh = 1.45 * z, lw = W(c, label, c.fb, true, z);
  const first = wrap(c, text, c.fb, false, z, w - lw);
  const head = first[0] || '';
  const rest = wrap(c, text.slice(head.length).trim(), c.fb, false, z, w);
  const rows = [{ h: lh, keep: rest.length ? 1 : 0, draw(out, x, y) { const b = y + (lh - z) / 2 + z * 0.8; out.push(T_(x, b, label, c.fb, true, z, k.ink)); out.push(T_(x + lw, b, head, c.fb, false, z, k.ink)); } }];
  for (const s of rest) rows.push({ h: lh, draw(out, x, y) { out.push(T_(x, y + (lh - z) / 2 + z * 0.8, s, c.fb, false, z, k.ink)); } });
  return rows;
}
// aloqa bloki (yon ustun yoki Europass uchun)
function contactRows(c, w, side, opts = {}) {
  const k = colors(c, side), p = c.cv.p, r = [], L = c.L;
  const list = [[L.phone, p.phone], [L.email, p.email, p.email ? 'mailto:' + p.email : ''], [L.address, p.address], [L.birth, fmtBirth(p.birth)], [L.link, cleanUrl(p.link), fullUrl(p.link)], [L.link, cleanUrl(p.link2), fullUrl(p.link2)]].filter(x => x[1]);
  list.forEach(([lab, val, url], i) => {
    if (i) r.push(gap(4 * c.sc));
    r.push(...textRows(c, lab, w, { f: c.fb, b: true, z: 7.4, c: side ? k.acc : k.muted, upper: true, ls: 0.6, keep: 1 }));
    r.push(...textRows(c, val, w, { f: c.fb, z: 8.6, c: k.ink, link: url, lh: 1.35 }));
  });
  return r;
}
const contactLine = (c) => { const p = c.cv.p; return [p.phone, p.email, p.address, cleanUrl(p.link), cleanUrl(p.link2), fmtBirth(p.birth)].filter(Boolean).map(fix); };
// aloqa qatorlari " · " bilan, bir yoki bir necha qatorga (markaz / chap)
function contactFlow(c, out, x, y, w, o) {
  const p = c.cv.p, parts = [[p.phone, ''], [p.email, p.email ? 'mailto:' + p.email : ''], [p.address, ''], [cleanUrl(p.link), fullUrl(p.link)], [cleanUrl(p.link2), fullUrl(p.link2)], [fmtBirth(p.birth), '']].filter(a => a[0]).map(a => [fix(a[0]), a[1]]);
  const z = o.z * c.sc, sep = o.sep || '  ·  ', lh = z * 1.55; const rows = []; let cur = [], cw = 0;
  const sw = W(c, sep, c.fb, false, z);
  for (const [s, u] of parts) { const tw = W(c, s, c.fb, false, z); if (cur.length && cw + sw + tw > w) { rows.push([cur, cw]); cur = []; cw = 0; } cw += (cur.length ? sw : 0) + tw; cur.push([s, u, tw]); }
  if (cur.length) rows.push([cur, cw]);
  rows.forEach(([row, rw], i) => {
    let cx = o.align === 'center' ? x + (w - rw) / 2 : o.align === 'right' ? x + w - rw : x; const by = y + i * lh + z;
    row.forEach(([s, u, tw], j) => {
      if (j) { out.push(T_(cx, by, sep, c.fb, false, z, o.sc || o.c)); cx += sw; }
      out.push(T_(cx, by, s, c.fb, false, z, o.c)); if (u) out.push({ k: 'a', x: cx, y: by - z, w: tw, h: z * 1.3, url: u }); cx += tw;
    });
  });
  return rows.length * lh;
}
function photo(c, out, x, y, d, o = {}) {
  const p = c.cv.p; if (!c.cv.style.photo) return false;
  if (p.photo) { out.push({ k: 'img', x, y, w: d, h: d, src: p.photo, round: o.square ? 0 : 1, rr: o.rr || 0 }); if (o.ring) out.push({ k: 'c', x: x + d / 2, y: y + d / 2, r: d / 2 + o.ringGap, s: o.ring, lw: o.ringW || 1.4 }); return true; }
  if (o.mono === false) return false;
  const ini = ((p.first || '').trim()[0] || '') + ((p.last || '').trim()[0] || '');
  if (!ini) return false;
  out.push(o.square ? { k: 'r', x, y, w: d, h: d, rr: o.rr || 0, f: o.bg || c.acc } : { k: 'c', x: x + d / 2, y: y + d / 2, r: d / 2, f: o.bg || c.acc });
  const z = d * 0.36, s = ini.toUpperCase(), tw = W(c, s, c.fh, true, z);
  out.push(T_(x + (d - tw) / 2, y + d / 2 + z * 0.36, s, c.fh, true, z, o.fg || '#ffffff'));
  return true;
}
// sarlavha uslublari
function headingRows(c, text, w, side, style) {
  const k = colors(c, side), z = (side ? 9.6 : c.T.hz || 11.5) * c.sc, s = c.T.upper === false ? fix(text) : fix(text).toLocaleUpperCase(c.cv.lang), ls = c.T.upper === false ? 0 : (c.T.hls ?? 1.1);
  const f = c.T.hfont === 'mono' ? 'mono' : c.fh, hcol = side ? (c.sideDark ? '#ffffff' : c.acc) : (c.T.hcol === 'ink' ? k.ink : c.acc);
  const tw = W(c, s, f, true, z, ls), before = (side ? 14 : 17) * c.sc * c.den;
  const st = side ? (c.T.sideHead || 'rule') : style;
  let h = z * 1.5, draw;
  if (st === 'rule') { h = z * 1.9; draw = (o, x, y, ww) => { o.push(T_(x, y + z, s, f, true, z, hcol, ls)); o.push({ k: 'l', x1: x, y1: y + z * 1.55, x2: x + ww, y2: y + z * 1.55, s: side && c.sideDark ? 'rgba(255,255,255,0.3)' : c.T.ruleC || mix(c.acc, '#ffffff', 0.55), lw: 0.8 }); }; }
  else if (st === 'after') { draw = (o, x, y, ww) => { o.push(T_(x, y + z, s, f, true, z, hcol, ls)); o.push({ k: 'l', x1: x + tw + 8, y1: y + z * 0.66, x2: x + ww, y2: y + z * 0.66, s: mix(c.acc, '#ffffff', 0.5), lw: 0.8 }); }; }
  else if (st === 'bar') { draw = (o, x, y) => { o.push({ k: 'r', x, y: y + z * 0.05, w: 3.2 * c.sc, h: z * 1.05, rr: 1.5, f: c.acc }); o.push(T_(x + 9 * c.sc, y + z, s, f, true, z, hcol, ls)); }; }
  else if (st === 'chip') { h = z * 2.1; draw = (o, x, y) => { o.push({ k: 'r', x, y, w: tw + 16 * c.sc, h: z * 1.75, rr: z * 0.875, f: c.acc }); o.push(T_(x + 8 * c.sc, y + z * 1.22, s, f, true, z, '#ffffff', ls)); }; }
  else if (st === 'center') { h = z * 1.8; draw = (o, x, y, ww) => { const cx = x + (ww - tw) / 2; o.push(T_(cx, y + z, s, f, true, z, hcol, ls)); o.push({ k: 'l', x1: cx - 46, y1: y + z * 0.66, x2: cx - 10, y2: y + z * 0.66, s: c.acc, lw: 0.8 }); o.push({ k: 'l', x1: cx + tw + 10, y1: y + z * 0.66, x2: cx + tw + 46, y2: y + z * 0.66, s: c.acc, lw: 0.8 }); }; }
  else if (st === 'dot') { draw = (o, x, y) => { o.push({ k: 'c', x: x + 3.6 * c.sc, y: y + z * 0.62, r: 3.6 * c.sc, f: c.acc }); o.push(T_(x + 13 * c.sc, y + z, s, f, true, z, hcol, ls)); }; }
  else if (st === 'code') { const pre = '// '; const pw = W(c, pre, 'mono', true, z); draw = (o, x, y) => { o.push(T_(x, y + z, pre, 'mono', true, z, c.acc)); o.push(T_(x + pw, y + z, fix(text).toLowerCase(), 'mono', true, z, k.ink)); }; }
  else draw = (o, x, y) => { o.push(T_(x, y + z, s, f, true, z, hcol, ls)); };
  return [gap(before), { h, keep: 3, draw }, gap(4 * c.sc)];
}

// ---------- shablonlar ----------
// Har bir shablon: rang/shrift, ustunlar, sarlavha uslubi va header (1-sahifa boshi).
const M_ = 44;
function hdrCentered(c, out, mode, o = {}) {
  const p = c.cv.p, { W: PW } = PAGE, top = o.top || 46; let y = top;
  if (photo(c, out, PW / 2 - 30, y, 60, { mono: false, ring: o.ring, ringGap: 3 })) y += 72;
  const name = fullName(p) || ' ', z = (o.nz || 26) * c.sc, nls = o.nls ?? 0.6;
  const nm = o.upper ? name.toLocaleUpperCase(c.cv.lang) : name, nw = W(c, nm, c.fh, true, z, nls);
  out.push(T_((PW - nw) / 2, y + z * 0.82, nm, c.fh, true, z, o.nc || c.ink, nls)); y += z * 1.15;
  if (p.headline) { const hz = 10.5 * c.sc, hs = fix(p.headline).toLocaleUpperCase(c.cv.lang), hw = W(c, hs, c.fb, false, hz, 1.6); out.push(T_((PW - hw) / 2, y + hz, hs, c.fb, false, hz, c.acc, 1.6)); y += hz * 1.9; }
  y += contactFlow(c, out, M_, y + 2, PW - 2 * M_, { z: 8.8, c: c.muted, align: 'center', sc: mix(c.acc, '#ffffff', 0.3) }) + 6;
  if (o.double) { out.push({ k: 'l', x1: M_, y1: y, x2: PW - M_, y2: y, s: c.acc, lw: 0.6 }); out.push({ k: 'l', x1: M_, y1: y + 2.6, x2: PW - M_, y2: y + 2.6, s: c.acc, lw: 0.6 }); y += 4; }
  else out.push({ k: 'l', x1: M_, y1: y, x2: PW - M_, y2: y, s: o.rule || c.ink, lw: o.rw || 1.1 });
  return { main: y + 2, side: y + 2 };
}
function hdrLeft(c, out, mode, o = {}) {
  const p = c.cv.p, x = o.x ?? M_, w = (o.w ?? (PAGE.W - 2 * M_)); let y = o.top || 44;
  const ph = o.photo !== false && mode === 1 ? 64 : 0; let tx = x, tw = w;
  if (ph && photo(c, out, x + w - ph, y - 2, ph, { mono: o.mono ?? false, square: o.square, rr: 10 })) tw = w - ph - 16;
  const z = (o.nz || 25) * c.sc;
  for (const s of wrap(c, fullName(p) || ' ', c.fh, true, z, tw, o.nls || 0)) { out.push(T_(tx, y + z * 0.82, s, c.fh, true, z, o.nc || c.ink, o.nls || 0)); y += z * 1.08; }
  if (p.headline) { const hz = 11 * c.sc; for (const s of wrap(c, p.headline, c.fb, !!o.hb, hz, tw)) { out.push(T_(tx, y + hz * 1.1, s, c.fb, !!o.hb, hz, o.hc || c.acc)); y += hz * 1.4; } y += 3; }
  if (o.contact !== false) y += contactFlow(c, out, tx, y + 4, tw, { z: 8.6, c: c.muted, sep: '   ', sc: c.muted }) + 2;
  return { main: Math.max(y, (o.top || 44) + ph) + (o.after ?? 6), side: Math.max(y, (o.top || 44) + ph) + (o.after ?? 6) };
}

export const TPL = {
  classic: {
    name: 'Classic', desc: 'Klassik va rasmiy', free: true, color: '#1f3a5f', font: 'ptserif', cols: 1, side: 'right', sideW: 170, head: 'ptserif', dates: 'right', heading: 'rule', skill: 'inline', sideSkill: 'list', lang: 'text', subAcc: false, subBold: true, hcol: 'ink',
    header(c, out, mode) { return hdrCentered(c, out, mode, { nz: 25, nls: 1, upper: true, rule: c.ink }); },
  },
  modern: {
    name: 'Modern', desc: 'Zamonaviy, rangli yon panel', free: true, color: '#5b3fd6', font: 'inter', cols: 2, side: 'left', sideW: 186, sideTint: 0.92, head: 'inter', dates: 'under', heading: 'bar', skill: 'chips', sideSkill: 'chips', lang: 'bar', subAcc: true, contactInSide: true, upper: false, hz: 13,
    header(c, out, mode) {
      if (mode === 1) return hdrLeft(c, out, mode, { nz: 26, mono: true, photo: true });
      const x = 186 + 26, w = PAGE.W - x - 36; let y = 48;
      const z = 27 * c.sc; for (const s of wrap(c, fullName(c.cv.p) || ' ', c.fh, true, z, w)) { out.push(T_(x, y + z * 0.8, s, c.fh, true, z, c.ink)); y += z * 1.08; }
      if (c.cv.p.headline) { const hz = 12 * c.sc; for (const s of wrap(c, c.cv.p.headline, c.fb, false, hz, w)) { out.push(T_(x, y + hz * 1.1, s, c.fb, false, hz, c.acc)); y += hz * 1.45; } }
      let sy = 40; if (photo(c, out, (186 - 104) / 2, sy, 104, { ring: '#ffffff', ringGap: 0, ringW: 3 })) sy += 122;
      return { main: y + 4, side: sy };
    },
  },
  minimal: {
    name: 'Minimal', desc: 'Sodda va toza', free: true, color: '#111111', font: 'inter', cols: 1, side: 'right', sideW: 160, head: 'inter', dates: 'under', heading: 'plain', labelCol: 112, skill: 'inline', sideSkill: 'list', lang: 'text', hz: 8.6, hls: 1.6, hcol: 'ink', muted: '#76767f', subAcc: false,
    header(c, out, mode) { const r = hdrLeft(c, out, mode, { nz: 24, hc: '#76767f', mono: false, after: 10 }); out.push({ k: 'l', x1: M_, y1: r.main - 4, x2: PAGE.W - M_, y2: r.main - 4, s: '#e4e4ea', lw: 0.8 }); return r; },
  },
  professional: {
    name: 'Professional', desc: 'Korporativ, to‘q sarlavha', free: false, color: '#16365c', font: 'opensans', cols: 2, side: 'right', sideW: 178, sideTint: 0.94, head: 'opensans', dates: 'right', heading: 'rule', skill: 'chips', sideSkill: 'list', lang: 'bar', subAcc: true, subBold: true,
    header(c, out) {
      const { W: PW } = PAGE, hh = 118 * Math.min(1.08, c.sc), p = c.cv.p;
      out.push({ k: 'r', x: 0, y: 0, w: PW, h: hh, f: c.acc });
      let tx = M_, y = 34;
      if (photo(c, out, PW - M_ - 76, (hh - 76) / 2, 76, { bg: mix(c.acc, '#ffffff', 0.25), ring: '#ffffff', ringGap: 0, ringW: 2.5 })) {}
      const z = 25 * c.sc, tw = PW - 2 * M_ - 96;
      for (const s of wrap(c, fullName(p) || ' ', c.fh, true, z, tw)) { out.push(T_(tx, y + z * 0.82, s, c.fh, true, z, '#ffffff')); y += z * 1.1; }
      if (p.headline) { const hz = 11 * c.sc; out.push(T_(tx, y + hz * 1.1, fit(c, fix(p.headline), c.fb, false, hz, tw), c.fb, false, hz, mix(c.acc, '#ffffff', 0.75))); }
      const cy = hh; out.push({ k: 'r', x: 0, y: cy, w: PW, h: 26 * c.sc, f: mix(c.acc, '#ffffff', 0.88) });
      contactFlow(c, out, M_, cy + 7 * c.sc, PW - 2 * M_, { z: 8.4, c: c.ink, sep: '   |   ', sc: mix(c.acc, '#ffffff', 0.5) });
      return { main: cy + 26 * c.sc + 10, side: cy + 26 * c.sc + 10 };
    },
    sideTop: 'header',
  },
  creative: {
    name: 'Creative', desc: 'Kreativ va yorqin', free: false, color: '#e2553a', font: 'montserrat', cols: 2, side: 'left', sideW: 176, head: 'montserrat', dates: 'under', heading: 'chip', skill: 'chips', sideSkill: 'chips', lang: 'dots', subAcc: true, contactInSide: true, hz: 10, chipStroke: true, chipBg: () => '#ffffff', chipInk: '#1d1d24', sideHead: 'plain', interestChips: true,
    deco(c, out, pi) {
      if (pi === 0) { out.push({ k: 'c', x: PAGE.W - 40, y: 30, r: 120, f: mix(c.acc, '#ffffff', 0.86) }); out.push({ k: 'c', x: PAGE.W - 140, y: 112, r: 26, f: mix(c.acc, '#ffffff', 0.7) }); }
      out.push({ k: 'r', x: 0, y: 0, w: 7, h: PAGE.H, f: c.acc });
    },
    header(c, out, mode) {
      const p = c.cv.p, x0 = mode === 1 ? M_ : 176 + 24, w = PAGE.W - x0 - 150; let y = 50;
      const z = 30 * c.sc, f = fix(p.first || ' '), l = fix(p.last || '');
      for (const s of wrap(c, f, c.fh, true, z, w + 100)) { out.push(T_(x0, y + z * 0.8, s, c.fh, true, z, c.ink)); y += z * 1.02; }
      if (l) for (const s of wrap(c, l, c.fh, true, z, w + 100)) { out.push(T_(x0, y + z * 0.8, s, c.fh, true, z, c.acc)); y += z * 1.02; }
      if (p.headline) { const hz = 10.5 * c.sc; y += 4; for (const s of wrap(c, fix(p.headline).toLocaleUpperCase(c.cv.lang), c.fb, true, hz, w + 60, 1.4)) { out.push(T_(x0, y + hz, s, c.fb, true, hz, c.ink, 1.4)); y += hz * 1.5; } }
      if (mode === 1) { photo(c, out, PAGE.W - M_ - 92, 44, 92, { ring: c.acc, ringGap: 4, ringW: 2 }); y += contactFlow(c, out, x0, y + 8, PAGE.W - 2 * M_ - 110, { z: 8.6, c: c.muted, sep: '   ', sc: c.muted }) + 6; return { main: Math.max(y, 150) + 6, side: Math.max(y, 150) + 6 }; }
      let sy = 46; if (photo(c, out, 24 + 8, sy, 112, { ring: c.acc, ringGap: 5, ringW: 2.2 })) sy += 134;
      return { main: y + 8, side: sy };
    },
  },
  elegant: {
    name: 'Elegant', desc: 'Nafis, oltin urg‘u', free: false, color: '#a07d4a', font: 'lora', cols: 1, side: 'right', sideW: 165, head: 'playfair', keepHead: true, dates: 'right', heading: 'center', skill: 'inline', sideSkill: 'list', lang: 'dots', subAcc: true, upper: true, hls: 2, hz: 11, hcol: 'ink',
    header(c, out, mode) { return hdrCentered(c, out, mode, { nz: 30, nls: 0.4, double: true, nc: '#1d1d24', top: 50, ring: c.acc }); },
  },
  executive: {
    name: 'Executive', desc: 'Rahbarlar uchun', free: false, color: '#7a1f2b', font: 'lora', cols: 1, side: 'right', sideW: 168, head: 'montserrat', dates: 'right', heading: 'after', skill: 'inline', sideSkill: 'list', lang: 'text', subAcc: true, subBold: true, summaryBox: true, hz: 10.5, hls: 1.6,
    deco(c, out) { out.push({ k: 'r', x: 0, y: 0, w: PAGE.W, h: 9, f: c.acc }); },
    header(c, out, mode) {
      const p = c.cv.p, PW = PAGE.W, cw = 168; let y = 48;
      const lx = M_, lw = PW - 2 * M_ - cw - 14, z = 28 * c.sc;
      let ph = 0; if (photo(c, out, lx, y, 70, { mono: false, square: true, rr: 4 })) ph = 84;
      const tx = lx + ph, tw = lw - ph;
      for (const s of wrap(c, fullName(p) || ' ', 'ptserif', true, z, tw)) { out.push(T_(tx, y + z * 0.8, s, c.fh === c.fb ? c.fh : 'ptserif', true, z, '#15151c')); y += z * 1.08; }
      if (p.headline) { const hz = 9.6 * c.sc; y += 4; for (const s of wrap(c, fix(p.headline).toLocaleUpperCase(c.cv.lang), c.fh, true, hz, tw, 1.6)) { out.push(T_(tx, y + hz, s, c.fh, true, hz, c.acc, 1.6)); y += hz * 1.5; } }
      let ry = 52; const cx = PW - M_ - cw;
      for (const s of contactLine(c)) { const z2 = 8.6 * c.sc, t = fit(c, s, c.fb, false, z2, cw), tw2 = W(c, t, c.fb, false, z2); out.push(T_(cx + cw - tw2, ry + z2, t, c.fb, false, z2, c.ink)); ry += z2 * 1.6; }
      const end = Math.max(y, ry, 48 + (ph ? 70 : 0)) + 12; out.push({ k: 'l', x1: M_, y1: end, x2: PW - M_, y2: end, s: '#15151c', lw: 1.4 });
      return { main: end + 2, side: end + 2 };
    },
  },
  student: {
    name: 'Student', desc: 'Talabalar uchun', free: false, color: '#1f9d8a', font: 'montserrat', cols: 2, side: 'right', sideW: 172, sideTint: 0.92, sideRound: true, head: 'montserrat', dates: 'under', heading: 'dot', skill: 'chips', sideSkill: 'chips', lang: 'dots', subAcc: true, upper: false, hz: 12.5, interestChips: true,
    header(c, out, mode) {
      const PW = PAGE.W, h = 112 * Math.min(1.1, c.sc), p = c.cv.p;
      out.push({ k: 'r', x: 26, y: 26, w: PW - 52, h, rr: 18, f: mix(c.acc, '#ffffff', 0.88) });
      let tx = 50; if (photo(c, out, 46, 26 + (h - 78) / 2, 78, { ring: '#ffffff', ringGap: 0, ringW: 3 })) tx = 140;
      let y = 26 + 22; const z = 24 * c.sc, tw = PW - tx - 50;
      for (const s of wrap(c, fullName(p) || ' ', c.fh, true, z, tw)) { out.push(T_(tx, y + z * 0.8, s, c.fh, true, z, c.ink)); y += z * 1.05; }
      if (p.headline) { const hz = 10.6 * c.sc; out.push(T_(tx, y + hz * 1.1, fit(c, fix(p.headline), c.fb, true, hz, tw), c.fb, true, hz, c.acc)); y += hz * 1.6; }
      contactFlow(c, out, tx, y + 3, tw, { z: 8.2, c: c.ink, sep: '  ·  ', sc: c.acc });
      return { main: 26 + h + 8, side: 26 + h + 22 };
    },
  },
  developer: {
    name: 'Developer', desc: 'Dasturchilar uchun', free: false, color: '#16a34a', font: 'inter', cols: 2, side: 'left', sideW: 184, sideDark: '#0f172a', sideAcc: '#4ade80', head: 'inter', hfont: 'mono', dates: 'under', heading: 'code', skill: 'chips', sideSkill: 'chips', lang: 'bar', subAcc: true, contactInSide: true, upper: false, hz: 12, sideHead: 'mono', chipStroke: true, chipBg: () => '#ffffff', chipRound: 4,
    header(c, out, mode) {
      const p = c.cv.p;
      if (mode === 1) { out.push({ k: 'r', x: 0, y: 0, w: PAGE.W, h: 8, f: c.acc }); return hdrLeft(c, out, mode, { nz: 25, mono: true, photo: true, top: 46 }); }
      const x = 184 + 26, w = PAGE.W - x - 36; let y = 46;
      out.push(T_(x, y + 9 * c.sc, '<hello world />', 'mono', false, 9 * c.sc, c.acc)); y += 20 * c.sc;
      const z = 26 * c.sc; for (const s of wrap(c, fullName(p) || ' ', c.fh, true, z, w)) { out.push(T_(x, y + z * 0.8, s, c.fh, true, z, '#0f172a')); y += z * 1.08; }
      if (p.headline) { const hz = 11 * c.sc; for (const s of wrap(c, p.headline, 'mono', false, hz, w)) { out.push(T_(x, y + hz * 1.1, s, 'mono', false, hz, c.acc)); y += hz * 1.5; } }
      let sy = 40; if (photo(c, out, (184 - 96) / 2, sy, 96, { square: true, rr: 14, bg: '#1e293b', fg: '#4ade80' })) sy += 114;
      return { main: y + 6, side: sy };
    },
  },
  europass: {
    name: 'Europass', desc: 'Yevropa uslubi', free: false, color: '#0e4194', font: 'opensans', cols: 1, side: 'right', sideW: 165, head: 'opensans', dates: 'under', heading: 'plain', labelCol: 132, labelRight: true, skill: 'inline', sideSkill: 'list', lang: 'text', subAcc: true, upper: false, hz: 10.5, hcol: 'acc', europass: true,
    deco(c, out) { out.push({ k: 'r', x: 0, y: 0, w: PAGE.W, h: 5, f: c.acc }); },
    header(c, out, mode) {
      const p = c.cv.p, lx = M_, lw = 132, x = lx + lw + 14, w = PAGE.W - x - M_; let y = 40;
      const hasPh = photo(c, out, lx + lw - 74, y, 74, { mono: false, square: true, rr: 2 });
      const z = 22 * c.sc; for (const s of wrap(c, fullName(p) || ' ', c.fh, true, z, w)) { out.push(T_(x, y + z * 0.85, s, c.fh, true, z, c.acc)); y += z * 1.15; }
      if (p.headline) { const hz = 11 * c.sc; for (const s of wrap(c, p.headline, c.fb, false, hz, w)) { out.push(T_(x, y + hz * 1.1, s, c.fb, false, hz, c.ink)); y += hz * 1.45; } }
      y += 6; const L = c.L, z2 = 8.6 * c.sc;
      const list = [[L.phone, p.phone], [L.email, p.email, p.email ? 'mailto:' + p.email : ''], [L.address, p.address], [L.birth, fmtBirth(p.birth)], [L.link, cleanUrl(p.link), fullUrl(p.link)], [L.link, cleanUrl(p.link2), fullUrl(p.link2)]].filter(a => a[1]);
      for (const [lab, val, u] of list) {
        const lt = fix(lab), lw2 = W(c, lt, c.fb, false, z2);
        out.push(T_(x, y + z2, lt + ':', c.fb, false, z2, c.muted));
        const vx = x + Math.max(78 * c.sc, lw2 + 10), vs = fit(c, fix(val), c.fb, false, z2, w - (vx - x));
        out.push(T_(vx, y + z2, vs, c.fb, true, z2, c.ink)); if (u) out.push({ k: 'a', x: vx, y, w: W(c, vs, c.fb, true, z2), h: z2 * 1.3, url: u });
        y += z2 * 1.65;
      }
      y = Math.max(y, hasPh ? 40 + 84 : y) + 6;
      out.push({ k: 'l', x1: lx, y1: y, x2: PAGE.W - M_, y2: y, s: mix(c.acc, '#ffffff', 0.6), lw: 0.8 });
      return { main: y + 2, side: y + 2 };
    },
  },
};
export const TPL_ORDER = ['classic', 'modern', 'minimal', 'professional', 'creative', 'elegant', 'executive', 'student', 'developer', 'europass'];

// ---------- asosiy joylashtirish ----------
export function layout(cvIn, M) {
  const cv = norm(cvIn), c = ctxFor(cv, M), T = c.T, PW = PAGE.W, PH = PAGE.H;
  const mode = c.cols === 2 ? 2 : 1;
  const sideOn = mode === 2;
  c.sideDark = sideOn && T.sideDark ? T.sideDark : null; c.sideAcc = T.sideAcc ? (cv.style.color ? mix(cv.style.color, '#ffffff', 0.45) : T.sideAcc) : null;
  const pages = [[]];
  const pg = i => { while (pages.length <= i) pages.push([]); return pages[i]; };
  const hdr = [];
  const hpos = T.header(c, hdr, mode);
  // geometriya
  const top2 = 40, bottom = PH - 40;
  let main, side = null;
  const sw = T.sideW || 170;
  if (!sideOn) main = { x: M_, w: PW - 2 * M_ };
  else if (T.side === 'left') { side = { x: 22, w: sw - 40 }; main = { x: sw + 26, w: PW - sw - 26 - 36 }; }
  else { main = { x: 36, w: PW - sw - 36 - 24 }; side = { x: PW - sw + 4, w: sw - 30 }; }
  if (sideOn && T.side === 'left' && c.sideDark) side = { x: 20, w: sw - 38 };
  // bo‘limlarni ustunlarga ajratish
  const order = cv.order.filter(k => !cv.hidden[k]);
  const mainKeys = [], sideKeys = [];
  for (const k of order) (sideOn && SIDE_KEYS.includes(k) ? sideKeys : mainKeys).push(k);
  const labelCol = !sideOn && T.labelCol ? T.labelCol * Math.min(1.08, c.sc) : 0;
  function build(keys, col, isSide) {
    const rows = [];
    if (isSide && T.contactInSide) { const cr = contactRows(c, col.w, true); if (cr.length) rows.push(...headingRows(c, c.L.contact, col.w, true, T.heading).slice(1), ...cr); }
    for (const k of keys) {
      let body;
      if (k === 'summary' && T.summaryBox && !isSide) {
        const inner = SEC.summary(c, col.w - 24 - labelCol, false); if (!inner.length) continue;
        body = boxed(c, inner, 12);
      } else body = SEC[k](c, labelCol && !isSide ? col.w - labelCol - 14 : col.w, isSide);
      if (!body.length) continue;
      if (labelCol && !isSide) { rows.push(gap(13 * c.sc * c.den)); rows.push(labelRow(c, c.L[k], labelCol)); rows.push(...body.map(r => indentRow(r, labelCol + 14))); }
      else { const hr = headingRows(c, c.L[k], col.w, isSide, T.heading); if (!rows.length && !isSide) hr[0] = gap(6 * c.sc); rows.push(...hr, ...body); }
    }
    return rows;
  }
  const mainRows = build(mainKeys, main, false);
  const sideRows = sideOn ? build(sideKeys, side, true) : [];
  const nMain = flowRows(mainRows, main, hpos.main, top2, bottom, pg);
  const nSide = sideOn ? flowRows(sideRows, side, hpos.side, top2, bottom, pg) : 1;
  const n = Math.max(nMain, nSide, 1);
  // fonlar (har sahifa) — boshida chiziladi, keyin matn ustidan
  const out = [];
  for (let i = 0; i < n; i++) {
    const bg = [];
    if (sideOn) {
      const sideBg = c.sideDark || (T.sideTint ? mix(c.acc, '#ffffff', T.sideTint) : null);
      if (sideBg) {
        const sx = T.side === 'left' ? 0 : PW - sw - 14, sy = i === 0 && T.sideTop === 'header' ? hpos.side - 10 : 0;
        if (T.sideRound) bg.push({ k: 'r', x: PW - sw - 12, y: i === 0 ? hpos.side - 12 : 24, w: sw - 2, h: PH - (i === 0 ? hpos.side - 12 : 24) - 24, rr: 16, f: sideBg });
        else bg.push({ k: 'r', x: sx, y: sy, w: T.side === 'left' ? sw : sw + 14, h: PH - sy, f: sideBg });
      } else if (T.side === 'left') bg.push({ k: 'l', x1: sw - 4, y1: i === 0 ? hpos.side : 36, x2: sw - 4, y2: PH - 36, s: mix(c.acc, '#ffffff', 0.7), lw: 1 });
    }
    if (T.deco) T.deco(c, bg, i, mode);
    if (i === 0) bg.push(...hdr);
    const ops = [...bg, ...pg(i)];
    if (n > 1) { const z = 7.5, s = `${c.L.page} ${i + 1} / ${n}`, tw = W(c, s, c.fb, false, z); ops.push(T_(PW - 30 - tw, PH - 18, s, c.fb, false, z, '#9a9aa6')); }
    out.push(ops);
  }
  return { pages: out, W: PW, H: PH, cv, fonts: usedFonts(out) };
}
function flowRows(rows, col, top0, top, bottom, pg) {
  let pi = 0, y = top0, atTop = false; // 1-sahifada sarlavhadan keyingi oraliq saqlanadi
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r.gap && atTop) continue;
    let need = r.h; for (let j = 1; j <= (r.keep || 0) && i + j < rows.length; j++) need += rows[i + j].h;
    if (y + need > bottom && !atTop) { pi++; y = top; atTop = true; if (r.gap) continue; }
    if (y + r.h > bottom && !atTop) { pi++; y = top; atTop = true; }
    r.draw(pg(pi), col.x, y, col.w); y += r.h; if (!r.gap) atTop = false;
  }
  return pi + 1;
}
function indentRow(r, dx) { return { ...r, draw: (o, x, y, w) => r.draw(o, x + dx, y, w - dx) }; }
function labelRow(c, text, lw) {
  const T = c.T, z = (T.hz || 9) * c.sc, s = T.upper === false ? fix(text) : fix(text).toLocaleUpperCase(c.cv.lang), ls = T.upper === false ? 0 : (T.hls ?? 1.2);
  return { h: 0, keep: 2, draw(o, x, y) {
    const ws = wrap(c, s, c.fh, true, z, lw, ls);
    ws.forEach((t, i) => { const tw = W(c, t, c.fh, true, z, ls); o.push(T_(T.labelRight ? x + lw - tw : x, y + z * 1.05 + i * z * 1.3, t, c.fh, true, z, T.hcol === 'ink' ? c.ink : c.acc, ls)); });
  } };
}
function boxed(c, inner, pad) {
  // qatorlarni och fonli blokka o‘raydi (sahifa bo‘linsa har bo‘lak o‘z fonida)
  return inner.map((r, i) => ({ ...r, h: r.h + (i === 0 ? pad : 0) + (i === inner.length - 1 ? pad : 0), draw(o, x, y, w) {
    o.push({ k: 'r', x, y, w, h: r.h + (i === 0 ? pad : 0) + (i === inner.length - 1 ? pad : 0) + 0.6, f: c.soft });
    if (i === 0) o.push({ k: 'r', x, y, w: 3, h: r.h + pad + (inner.length === 1 ? pad : 0), f: c.acc });
    else o.push({ k: 'r', x, y, w: 3, h: r.h + (i === inner.length - 1 ? pad : 0) + 0.6, f: c.acc });
    r.draw(o, x + 12, y + (i === 0 ? pad : 0), w - 24);
  } }));
}
function usedFonts(pages) { const s = new Set(); for (const p of pages) for (const o of p) if (o.k === 't') s.add(o.f + (o.b ? ':b' : ':r')); return [...s]; }
export function fontsFor(cvIn) {
  const cv = norm(cvIn), T = TPL[cv.tpl] || TPL.classic;
  const s = new Set([cv.style.font || T.font, cv.style.font && !T.keepHead ? cv.style.font : T.head || T.font]);
  if (T.hfont === 'mono' || T.sideHead === 'mono' || cv.tpl === 'developer') s.add('mono');
  if (cv.tpl === 'executive') s.add('ptserif');
  return [...s];
}

// ---------- motivatsion xat ----------
export function layoutLetter(L0, cvIn, M) {
  const cv = norm(cvIn || {}), c = ctxFor(cv, M), PW = PAGE.W, PH = PAGE.H, L = LBL[L0.lang] || LBL.uz; c.L = L;
  c.acc = L0.color || cv.style.color || c.T.color;
  const pages = [[]], pg = i => { while (pages.length <= i) pages.push([]); return pages[i]; };
  const p = { ...cv.p }; for (const [k, v] of Object.entries(L0.p || {})) if (v) p[k] = v; c.cv = { ...cv, p };
  const out0 = pg(0); let y = 54;
  out0.push({ k: 'r', x: 0, y: 0, w: PW, h: 6, f: c.acc });
  const z = 22 * c.sc; for (const s of wrap(c, fullName(p) || ' ', c.fh, true, z, PW - 2 * 56)) { out0.push(T_(56, y + z * 0.8, s, c.fh, true, z, c.ink)); y += z * 1.1; }
  if (p.headline) { const hz = 10.5 * c.sc; out0.push(T_(56, y + hz * 1.1, fit(c, fix(p.headline), c.fb, false, hz, PW - 112), c.fb, false, hz, c.acc)); y += hz * 1.6; }
  y += contactFlow(c, out0, 56, y + 4, PW - 112, { z: 8.6, c: c.muted, sep: '  ·  ', sc: c.acc }) + 8;
  out0.push({ k: 'l', x1: 56, y1: y, x2: PW - 56, y2: y, s: mix(c.acc, '#ffffff', 0.5), lw: 0.8 }); y += 22;
  const rows = [];
  const zb = 10.2, col = { x: 56, w: PW - 112 };
  const date = L0.date ? fmtDay(L0.date, L) : '';
  if (date) rows.push(...textRows(c, date, col.w, { f: c.fb, z: 9.4, c: c.muted, align: 'right' }), gap(8));
  const to = [L0.recipient, L0.company].filter(Boolean).map(fix);
  for (const s of to) rows.push(...textRows(c, s, col.w, { f: c.fb, b: true, z: zb, c: c.ink }));
  if (to.length) rows.push(gap(12));
  if (L0.role) rows.push(...richRow(c, L.re + ': ', fix(L0.role), col.w, { ink: c.ink }, zb), gap(12));
  for (const para of String(L0.body || '').split(/\n\s*\n/)) { const t = para.replace(/\n/g, ' ').trim(); if (!t) continue; rows.push(...textRows(c, t, col.w, { f: c.fb, z: zb, c: c.ink, lh: 1.6 }), gap(9)); }
  rows.push(gap(8), ...textRows(c, L.regards + ',', col.w, { f: c.fb, z: zb, c: c.ink, keep: 1 }), ...textRows(c, fullName(p), col.w, { f: c.fh, b: true, z: zb + 0.6, c: c.ink }));
  const n = flowRows(rows, col, y, 50, PH - 48, pg);
  return { pages: pages.slice(0, n), W: PW, H: PH, fonts: usedFonts(pages) };
}
function fmtDay(d, L) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? `${Number(m[3])} ${L.months[Number(m[2]) - 1]} ${m[1]}` : ''; }
export function fontsForLetter(cvIn) { return fontsFor(cvIn); }

// ---------- chizish: SVG ----------
const ex = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const n2 = v => Math.round(v * 100) / 100;
export function toSVG(page, opt = {}) {
  let defs = '', body = '', clip = 0;
  for (const o of page) {
    if (o.k === 'r') body += `<rect x="${n2(o.x)}" y="${n2(o.y)}" width="${n2(Math.max(0, o.w))}" height="${n2(Math.max(0, o.h))}"${o.rr ? ` rx="${n2(o.rr)}"` : ''} fill="${o.f || 'none'}"${o.s ? ` stroke="${o.s}" stroke-width="${o.lw || 1}"` : ''}/>`;
    else if (o.k === 'c') body += `<circle cx="${n2(o.x)}" cy="${n2(o.y)}" r="${n2(o.r)}" fill="${o.f || 'none'}"${o.s ? ` stroke="${o.s}" stroke-width="${o.lw || 1}"` : ''}/>`;
    else if (o.k === 'l') body += `<line x1="${n2(o.x1)}" y1="${n2(o.y1)}" x2="${n2(o.x2)}" y2="${n2(o.y2)}" stroke="${o.s}" stroke-width="${o.lw || 1}"/>`;
    else if (o.k === 't') body += `<text x="${n2(o.x)}" y="${n2(o.y)}" font-family="'${FONTS[o.f].css}'" font-weight="${o.b ? 700 : 400}" font-size="${n2(o.z)}" fill="${o.c}"${o.ls ? ` letter-spacing="${o.ls}"` : ''}>${ex(o.s)}</text>`;
    else if (o.k === 'img') {
      const id = (opt.id || 'p') + 'c' + clip++;
      if (o.round) defs += `<clipPath id="${id}"><circle cx="${n2(o.x + o.w / 2)}" cy="${n2(o.y + o.h / 2)}" r="${n2(o.w / 2)}"/></clipPath>`;
      else defs += `<clipPath id="${id}"><rect x="${n2(o.x)}" y="${n2(o.y)}" width="${n2(o.w)}" height="${n2(o.h)}" rx="${n2(o.rr || 0)}"/></clipPath>`;
      body += `<image href="${o.src}" x="${n2(o.x)}" y="${n2(o.y)}" width="${n2(o.w)}" height="${n2(o.h)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PAGE.W} ${PAGE.H}" class="cv-page-svg" style="font-kerning:none;font-variant-ligatures:none;text-rendering:geometricPrecision"><rect width="${PAGE.W}" height="${PAGE.H}" fill="#ffffff"/>${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>`;
}

// ---------- chizish: PDF (jsPDF) ----------
function rgba(col) {
  if (col && col.startsWith('rgba')) { const m = col.match(/[\d.]+/g).map(Number); return { hex: '#' + m.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join(''), a: m[3] }; }
  return { hex: col, a: 1 };
}
export function drawPDF(doc, pages, setFont) {
  // shaffof ranglar (yon panel ustida) oq/qora fonga aralashtirilib to‘liq rangga aylantiriladi — PDF va SVG bir xil chiqadi
  pages.forEach((page, i) => {
    if (i) doc.addPage('a4', 'portrait');
    const solid = (col, under) => { const { hex, a } = rgba(col); return a >= 1 ? hex : mix(under || '#ffffff', hex, a); };
    let lastBg = '#ffffff';
    for (const o of page) {
      if (o.k === 'r') {
        if (o.f) { const f = solid(o.f, lastBg); doc.setFillColor(f); if (o.w > 120 && o.h > 120) lastBg = f; }
        if (o.s) { doc.setDrawColor(solid(o.s, lastBg)); doc.setLineWidth(o.lw || 1); }
        const st = o.f && o.s ? 'FD' : o.f ? 'F' : 'S';
        if (o.rr) doc.roundedRect(o.x, o.y, Math.max(0, o.w), Math.max(0, o.h), Math.min(o.rr, o.w / 2, o.h / 2), Math.min(o.rr, o.w / 2, o.h / 2), st); else doc.rect(o.x, o.y, Math.max(0, o.w), Math.max(0, o.h), st);
      } else if (o.k === 'c') {
        if (o.f) doc.setFillColor(solid(o.f, lastBg)); if (o.s) { doc.setDrawColor(solid(o.s, lastBg)); doc.setLineWidth(o.lw || 1); }
        doc.circle(o.x, o.y, o.r, o.f && o.s ? 'FD' : o.f ? 'F' : 'S');
      } else if (o.k === 'l') { doc.setDrawColor(solid(o.s, lastBg)); doc.setLineWidth(o.lw || 1); doc.line(o.x1, o.y1, o.x2, o.y2); }
      else if (o.k === 't') {
        setFont(o.f, o.b); doc.setFontSize(o.z); doc.setTextColor(solid(o.c, lastBg));
        doc.text(o.s, o.x, o.y, o.ls ? { charSpace: o.ls } : undefined);
      } else if (o.k === 'img') {
        const fmt = /^data:image\/png/.test(o.src) ? 'PNG' : 'JPEG';
        doc.saveGraphicsState();
        if (o.round) doc.circle(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, null); else if (o.rr) doc.roundedRect(o.x, o.y, o.w, o.h, o.rr, o.rr, null); else doc.rect(o.x, o.y, o.w, o.h, null);
        doc.clip(); doc.discardPath();
        try { doc.addImage(o.src, fmt, o.x, o.y, o.w, o.h, undefined, 'FAST'); } catch { /* rasm buzilgan bo‘lsa o‘tkazib yuboriladi */ }
        doc.restoreGraphicsState();
      } else if (o.k === 'a') doc.link(o.x, o.y, o.w, o.h, { url: o.url });
    }
  });
}

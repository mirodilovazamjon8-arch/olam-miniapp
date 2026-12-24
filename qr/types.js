// Olam QR — 11 ta QR turi: forma maydonlari, QR matniga aylantirish (encode) va skanerlangan matnni aniqlash (detect).

const I = {
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L12 5.6"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4L12 18.4"/>',
  telegram: '<path d="M21 4 3 11l6 2.2M21 4l-3 16-9-6.8M21 4 9 13.2V19l3.2-3.4"/>',
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/>',
  wifi: '<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.4a9.5 9.5 0 0 1 13 0M8.6 15.7a5 5 0 0 1 6.8 0"/><circle cx="12" cy="19" r="1" fill="currentColor"/>',
  text: '<path d="M5 6h14M5 11h14M5 16h9"/>',
  phone: '<path d="M6.6 3.5h2.6l1.4 4.2-2 1.4a12 12 0 0 0 6.3 6.3l1.4-2 4.2 1.4v2.6a2 2 0 0 1-2.2 2A17 17 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z"/>',
  contact: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9.5" cy="11" r="2.3"/><path d="M5.8 16.5a4 4 0 0 1 7.4 0M14.5 10h3.5M14.5 13.5h3.5"/>',
  email: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m3.8 7 8.2 6 8.2-6"/>',
  location: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  whatsapp: '<path d="M4 20l1.2-4A8.3 8.3 0 1 1 8.4 19z"/><path d="M9 8.6c0 3.4 3 6.4 6.4 6.4l1-1.6-2-1-1 .8a4.5 4.5 0 0 1-2.4-2.4l.8-1-1-2z"/>',
  payment: '<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>',
};
export const icon = (k, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${I[k] || I.text}</svg>`;

const enc = encodeURIComponent;
const fail = m => { throw new Error(m); };
const digits = s => String(s || '').replace(/\D/g, '');
export function normUrl(s) {
  s = String(s || '').trim();
  if (!s) fail('Havolani kiriting');
  if (/^(javascript|data|vbscript|file):/i.test(s)) fail('Bunday havola xavfli, ruxsat berilmaydi');
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s;
  let u; try { u = new URL(s); } catch { fail('Havola noto‘g‘ri yozilgan'); }
  if (!/^https?:$/.test(u.protocol)) fail('Havola http:// yoki https:// bilan boshlanishi kerak');
  if (!u.hostname.includes('.')) fail('Sayt manzili noto‘g‘ri (masalan: example.com)');
  return u.href;
}
function normPhone(s, need = true) {
  const raw = String(s || '').trim(); let d = digits(raw);
  if (!d) { if (need) fail('Telefon raqamini kiriting'); return ''; }
  if (d.length === 9) d = '998' + d; // O‘zbekiston: 90 123 45 67
  if (d.length < 7 || d.length > 15) fail('Telefon raqami noto‘g‘ri');
  return '+' + d;
}
const user = (s, re, what) => {
  s = String(s || '').trim().replace(/^@/, '').replace(/^https?:\/\//i, '').replace(/^(www\.)?(t\.me|telegram\.me|instagram\.com|instagr\.am)\//i, '').replace(/[/?#].*$/, '');
  if (!s) fail(what + 'ni kiriting');
  if (!re.test(s)) fail(what + ' noto‘g‘ri');
  return s;
};
const wifiEsc = s => String(s).replace(/([\\;,:"])/g, '\\$1');
const vEsc = s => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

export const TYPES = [
  { id: 'link', title: 'Havola', desc: 'Istalgan sayt yoki havola', dyn: true,
    fields: [{ k: 'url', label: 'Sayt manzili', type: 'url', ph: 'example.com', req: 1 }],
    encode: f => normUrl(f.url), name: f => { try { return new URL(normUrl(f.url)).hostname.replace(/^www\./, ''); } catch { return 'Havola'; } } },
  { id: 'telegram', title: 'Telegram', desc: 'Profil, kanal yoki bot', dyn: true,
    fields: [
      { k: 'kind', label: 'Turi', type: 'seg', opts: [['profile', 'Profil'], ['channel', 'Kanal / guruh'], ['bot', 'Bot']], def: 'profile' },
      { k: 'user', label: 'Username yoki havola', type: 'text', ph: '@username yoki t.me/…', req: 1 },
      { k: 'start', label: 'Start parametri (ixtiyoriy)', type: 'text', ph: 'promo2027', show: f => f.kind === 'bot' },
    ],
    encode: f => {
      const v = String(f.user || '').trim();
      const inv = v.match(/(?:t\.me|telegram\.me)\/(\+[\w-]{6,}|joinchat\/[\w-]{6,})/i);
      if (inv) return 'https://t.me/' + inv[1];
      const u = user(v, /^[A-Za-z][A-Za-z0-9_]{3,31}$/, 'Username');
      const st = f.kind === 'bot' && f.start ? String(f.start).trim() : '';
      if (st && !/^[\w-]{1,64}$/.test(st)) fail('Start parametri: faqat lotin harf, raqam, _ va -');
      return 'https://t.me/' + u + (st ? '?start=' + st : '');
    }, name: f => { try { return '@' + user(f.user, /.+/, 'x'); } catch { return 'Telegram'; } } },
  { id: 'instagram', title: 'Instagram', desc: 'Instagram profil havolasi', dyn: true,
    fields: [{ k: 'user', label: 'Username yoki havola', type: 'text', ph: '@username', req: 1 }],
    encode: f => 'https://instagram.com/' + user(f.user, /^[A-Za-z0-9._]{1,30}$/, 'Username'), name: f => { try { return '@' + user(f.user, /.+/, 'x'); } catch { return 'Instagram'; } } },
  { id: 'wifi', title: 'Wi‑Fi', desc: 'Parolsiz ulanish uchun', dyn: false,
    fields: [
      { k: 'ssid', label: 'Tarmoq nomi (SSID)', type: 'text', ph: 'Uy_WiFi', req: 1 },
      { k: 'sec', label: 'Xavfsizlik', type: 'seg', opts: [['WPA', 'WPA/WPA2/WPA3'], ['WEP', 'WEP'], ['nopass', 'Parolsiz']], def: 'WPA' },
      { k: 'pass', label: 'Parol', type: 'password', ph: 'Wi‑Fi paroli', show: f => f.sec !== 'nopass' },
      { k: 'hidden', label: 'Yashirin tarmoq', type: 'toggle' },
    ],
    encode: f => {
      const ssid = String(f.ssid || ''); if (!ssid.trim()) fail('Tarmoq nomini kiriting');
      const sec = f.sec || 'WPA', pass = String(f.pass || '');
      if (sec !== 'nopass' && !pass) fail('Parolni kiriting yoki “Parolsiz”ni tanlang');
      if (sec === 'WPA' && pass.length < 8) fail('WPA paroli kamida 8 belgidan iborat bo‘ladi');
      return `WIFI:T:${sec};S:${wifiEsc(ssid)};${sec !== 'nopass' ? `P:${wifiEsc(pass)};` : ''}${f.hidden ? 'H:true;' : ''};`;
    }, name: f => 'Wi‑Fi: ' + (f.ssid || '') },
  { id: 'text', title: 'Matn', desc: 'Oddiy matn yoki eslatma', dyn: false,
    fields: [{ k: 'text', label: 'Matn', type: 'textarea', ph: 'Matnni yozing…', req: 1, max: 1200 }],
    encode: f => { const t = String(f.text || '').trim(); if (!t) fail('Matnni yozing'); return t; }, name: f => String(f.text || '').trim().split('\n')[0].slice(0, 40) || 'Matn' },
  { id: 'phone', title: 'Telefon', desc: 'Bir bosishda qo‘ng‘iroq', dyn: false,
    fields: [{ k: 'phone', label: 'Telefon raqami', type: 'tel', ph: '+998 90 123 45 67', req: 1 }],
    encode: f => 'tel:' + normPhone(f.phone), name: f => { try { return normPhone(f.phone); } catch { return 'Telefon'; } } },
  { id: 'contact', title: 'Kontakt', desc: 'Vizitka (vCard)', dyn: false,
    fields: [
      { k: 'first', label: 'Ism', type: 'text', ph: 'Ali', req: 1 }, { k: 'last', label: 'Familiya', type: 'text', ph: 'Valiyev' },
      { k: 'phone', label: 'Telefon', type: 'tel', ph: '+998 90 123 45 67' }, { k: 'phone2', label: 'Qo‘shimcha telefon', type: 'tel', ph: 'ixtiyoriy' },
      { k: 'email', label: 'Email', type: 'email', ph: 'ali@example.com' }, { k: 'org', label: 'Kompaniya', type: 'text', ph: 'ixtiyoriy' },
      { k: 'title', label: 'Lavozim', type: 'text', ph: 'ixtiyoriy' }, { k: 'url', label: 'Sayt', type: 'url', ph: 'ixtiyoriy' },
      { k: 'adr', label: 'Manzil', type: 'text', ph: 'Toshkent, …' }, { k: 'note', label: 'Izoh', type: 'textarea', ph: 'ixtiyoriy', max: 300 },
    ],
    encode: f => {
      if (!String(f.first || '').trim()) fail('Ismni kiriting');
      const tel = normPhone(f.phone, false), tel2 = normPhone(f.phone2, false);
      if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) fail('Email noto‘g‘ri');
      if (!tel && !f.email) fail('Telefon yoki email kiriting');
      const L = ['BEGIN:VCARD', 'VERSION:3.0', `N:${vEsc(f.last)};${vEsc(f.first)};;;`, `FN:${vEsc((f.first + ' ' + (f.last || '')).trim())}`];
      if (f.org) L.push('ORG:' + vEsc(f.org)); if (f.title) L.push('TITLE:' + vEsc(f.title));
      if (tel) L.push('TEL;TYPE=CELL:' + tel); if (tel2) L.push('TEL;TYPE=WORK:' + tel2);
      if (f.email) L.push('EMAIL:' + f.email.trim()); if (f.url) L.push('URL:' + normUrl(f.url));
      if (f.adr) L.push('ADR:;;' + vEsc(f.adr) + ';;;;'); if (f.note) L.push('NOTE:' + vEsc(f.note));
      L.push('END:VCARD'); return L.join('\n');
    }, name: f => ((f.first || '') + ' ' + (f.last || '')).trim() || 'Kontakt' },
  { id: 'email', title: 'Email', desc: 'Manzil va tayyor xabar', dyn: false,
    fields: [{ k: 'to', label: 'Email manzili', type: 'email', ph: 'info@example.com', req: 1 }, { k: 'subject', label: 'Mavzu', type: 'text', ph: 'ixtiyoriy' }, { k: 'body', label: 'Xabar matni', type: 'textarea', ph: 'ixtiyoriy', max: 800 }],
    encode: f => {
      const to = String(f.to || '').trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) fail('Email manzili noto‘g‘ri');
      const q = [f.subject && 'subject=' + enc(f.subject), f.body && 'body=' + enc(f.body)].filter(Boolean).join('&');
      return 'mailto:' + to + (q ? '?' + q : '');
    }, name: f => f.to || 'Email' },
  { id: 'location', title: 'Joylashuv', desc: 'Xarita manzili yoki koordinata', dyn: true,
    fields: [
      { k: 'mode', label: 'Qanday kiritasiz', type: 'seg', opts: [['coords', 'Koordinata'], ['address', 'Manzil']], def: 'coords' },
      { k: 'lat', label: 'Kenglik (latitude)', type: 'text', ph: '41.311081', show: f => f.mode !== 'address', geo: 1 },
      { k: 'lng', label: 'Uzunlik (longitude)', type: 'text', ph: '69.240562', show: f => f.mode !== 'address' },
      { k: 'address', label: 'Manzil', type: 'text', ph: 'Toshkent, Amir Temur xiyoboni', show: f => f.mode === 'address' },
      { k: 'map', label: 'Xarita', type: 'seg', opts: [['google', 'Google Maps'], ['yandex', 'Yandex Xarita'], ['geo', 'geo: (umumiy)']], def: 'google' },
    ],
    encode: f => {
      const map = f.map || 'google';
      if (f.mode === 'address') {
        const a = String(f.address || '').trim(); if (!a) fail('Manzilni kiriting');
        if (map === 'yandex') return 'https://yandex.uz/maps/?text=' + enc(a);
        if (map === 'geo') return 'geo:0,0?q=' + enc(a);
        return 'https://maps.google.com/?q=' + enc(a);
      }
      const lat = Number(String(f.lat || '').replace(',', '.')), lng = Number(String(f.lng || '').replace(',', '.'));
      if (!String(f.lat || '').trim() || !Number.isFinite(lat) || Math.abs(lat) > 90) fail('Kenglik −90 … 90 oralig‘ida bo‘lsin');
      if (!String(f.lng || '').trim() || !Number.isFinite(lng) || Math.abs(lng) > 180) fail('Uzunlik −180 … 180 oralig‘ida bo‘lsin');
      const la = +lat.toFixed(6), lo = +lng.toFixed(6);
      if (map === 'yandex') return `https://yandex.uz/maps/?pt=${lo},${la}&z=17&l=map`;
      if (map === 'geo') return `geo:${la},${lo}`;
      return `https://maps.google.com/?q=${la},${lo}`;
    }, name: f => f.mode === 'address' ? (f.address || 'Joylashuv') : 'Joylashuv' },
  { id: 'whatsapp', title: 'WhatsApp', desc: 'Raqam orqali chat ochish', dyn: true,
    fields: [{ k: 'phone', label: 'WhatsApp raqami', type: 'tel', ph: '+998 90 123 45 67', req: 1 }, { k: 'text', label: 'Tayyor xabar (ixtiyoriy)', type: 'textarea', ph: 'Assalomu alaykum!', max: 500 }],
    encode: f => 'https://wa.me/' + digits(normPhone(f.phone)) + (f.text ? '?text=' + enc(f.text) : ''), name: f => { try { return 'WhatsApp ' + normPhone(f.phone); } catch { return 'WhatsApp'; } } },
  { id: 'payment', title: 'To‘lov', desc: 'To‘lov havolasi yoki karta', dyn: true,
    fields: [
      { k: 'kind', label: 'Turi', type: 'seg', opts: [['link', 'To‘lov havolasi'], ['card', 'Karta ma’lumoti']], def: 'link' },
      { k: 'url', label: 'Havola (Payme, Click, Uzum, Paynet…)', type: 'url', ph: 'https://payme.uz/…', show: f => f.kind !== 'card' },
      { k: 'card', label: 'Karta raqami', type: 'text', ph: '8600 1234 5678 9012', show: f => f.kind === 'card', mode: 'numeric' },
      { k: 'holder', label: 'Karta egasi', type: 'text', ph: 'ALI VALIYEV', show: f => f.kind === 'card' },
      { k: 'amount', label: 'Summa, so‘m (ixtiyoriy)', type: 'text', ph: '50000', show: f => f.kind === 'card', mode: 'numeric' },
      { k: 'note', label: 'To‘lov maqsadi (ixtiyoriy)', type: 'text', ph: 'Buyurtma №125', show: f => f.kind === 'card' },
    ],
    encode: f => {
      if (f.kind !== 'card') return normUrl(f.url);
      const c = digits(f.card); if (c.length !== 16) fail('Karta raqami 16 ta raqamdan iborat bo‘lsin');
      const amt = digits(f.amount);
      return ['To‘lov ma’lumotlari', 'Karta: ' + c.replace(/(\d{4})(?=\d)/g, '$1 '), f.holder && 'Egasi: ' + String(f.holder).trim(),
        amt && 'Summa: ' + Number(amt).toLocaleString('ru-RU').replace(/\u00a0/g, ' ') + ' so‘m', f.note && 'Maqsad: ' + String(f.note).trim()].filter(Boolean).join('\n');
    }, name: f => f.kind === 'card' ? 'Karta ' + digits(f.card).slice(-4) : (() => { try { return new URL(normUrl(f.url)).hostname; } catch { return 'To‘lov'; } })() },
];
export const T = Object.fromEntries(TYPES.map(t => [t.id, t]));
export const PAY_HOSTS = ['payme.uz', 'checkout.paycom.uz', 'paycom.uz', 'click.uz', 'my.click.uz', 'uzumbank.uz', 'uzum.uz', 'paynet.uz', 'apelsin.uz', 'humans.uz', 'oson.uz', 'upay.uz', 'anorbank.uz', 'tbcbank.uz'];

// ---------------------------------------------------------------- skanerlangan matnni aniqlash
const un = s => String(s).replace(/\\([\\;,:"])/g, '$1');
function wifiParse(s) {
  const o = {}; const re = /([TSPH]):((?:\\.|[^;])*);/g; let m;
  while ((m = re.exec(s.slice(5)))) o[m[1]] = un(m[2]);
  return o;
}
function vcardParse(s) {
  const o = { tel: [] };
  s.replace(/\r/g, '').replace(/\n[ \t]/g, '').split('\n').forEach(line => {
    const i = line.indexOf(':'); if (i < 0) return;
    const k = line.slice(0, i).split(';')[0].toUpperCase(), v = line.slice(i + 1).replace(/\\n/g, '\n').replace(/\\([,;\\])/g, '$1');
    if (k === 'FN') o.fn = v; else if (k === 'N' && !o.fn) o.fn = v.split(';').reverse().filter(Boolean).join(' ');
    else if (k === 'TEL') o.tel.push(v); else if (k === 'EMAIL') o.email = v; else if (k === 'ORG') o.org = v.replace(/;/g, ' ');
    else if (k === 'TITLE') o.title = v; else if (k === 'URL') o.url = v; else if (k === 'ADR') o.adr = v.split(';').filter(Boolean).join(', '); else if (k === 'NOTE') o.note = v;
  });
  return o;
}
function mecardParse(s) {
  const o = { tel: [] }; const re = /(N|TEL|EMAIL|URL|ADR|NOTE|ORG):((?:\\.|[^;])*);/g; let m;
  while ((m = re.exec(s.slice(7)))) { const v = un(m[2]); if (m[1] === 'N') o.fn = v.split(',').reverse().join(' ').trim(); else if (m[1] === 'TEL') o.tel.push(v); else o[m[1].toLowerCase()] = v; }
  return o;
}
// Natija: { type, title, rows:[[label, value]], url?, action? }
export function detect(raw) {
  const s = String(raw || '').trim();
  if (/^WIFI:/i.test(s)) {
    const w = wifiParse(s), sec = (w.T || 'nopass').toUpperCase();
    return { type: 'wifi', title: 'Wi‑Fi tarmog‘i', rows: [['Tarmoq', w.S || '—'], ['Xavfsizlik', sec === 'NOPASS' ? 'Parolsiz' : sec], ...(w.P ? [['Parol', w.P]] : []), ...(w.H === 'true' ? [['Yashirin', 'Ha']] : [])], copy: w.P || '', copyLabel: 'Parolni nusxalash', fields: { ssid: w.S || '', sec: sec === 'WEP' ? 'WEP' : sec === 'NOPASS' || !w.P ? 'nopass' : 'WPA', pass: w.P || '', hidden: w.H === 'true' } };
  }
  if (/^BEGIN:VCARD/i.test(s) || /^MECARD:/i.test(s)) {
    const c = /^MECARD:/i.test(s) ? mecardParse(s) : vcardParse(s);
    return { type: 'contact', title: c.fn || 'Kontakt', rows: [['Ism', c.fn || '—'], ...c.tel.map(t => ['Telefon', t]), ...(c.email ? [['Email', c.email]] : []), ...(c.org ? [['Kompaniya', c.org]] : []), ...(c.title ? [['Lavozim', c.title]] : []), ...(c.url ? [['Sayt', c.url]] : []), ...(c.adr ? [['Manzil', c.adr]] : []), ...(c.note ? [['Izoh', c.note]] : [])], vcard: /^BEGIN:VCARD/i.test(s) ? s : null, tel: c.tel[0], fields: (() => { const n = (c.fn || '').trim(), i = n.indexOf(' '); return { first: i > 0 ? n.slice(0, i) : n, last: i > 0 ? n.slice(i + 1) : '', phone: c.tel[0] || '', phone2: c.tel[1] || '', email: c.email || '', org: c.org || '', title: c.title || '', url: c.url || '', adr: c.adr || '', note: (c.note || '').slice(0, 300) }; })() };
  }
  if (/^tel:/i.test(s)) return { type: 'phone', title: 'Telefon raqami', rows: [['Raqam', s.slice(4)]], tel: s.slice(4), fields: { phone: s.slice(4) } };
  if (/^(smsto|sms):/i.test(s)) { const [, num, msg] = s.match(/^(?:smsto|sms):([^:?]*)[:?]?(?:body=)?(.*)$/i) || []; return { type: 'phone', title: 'SMS', rows: [['Raqam', num || ''], ...(msg ? [['Xabar', decodeURIComponent(msg)]] : [])], sms: s }; }
  if (/^mailto:/i.test(s) || /^MATMSG:/i.test(s)) {
    let to = '', sub = '', body = '';
    if (/^mailto:/i.test(s)) { const [a, q = ''] = s.slice(7).split('?'); to = decodeURIComponent(a); const p = new URLSearchParams(q); sub = p.get('subject') || ''; body = p.get('body') || ''; }
    else { const g = k => (s.match(new RegExp(k + ':((?:\\\\.|[^;])*);')) || [])[1] || ''; to = g('TO'); sub = g('SUB'); body = g('BODY'); }
    return { type: 'email', title: 'Email', rows: [['Kimga', to], ...(sub ? [['Mavzu', sub]] : []), ...(body ? [['Xabar', body]] : [])], mail: /^mailto:/i.test(s) ? s : 'mailto:' + to + '?subject=' + enc(sub) + '&body=' + enc(body), fields: { to, subject: sub, body } };
  }
  if (/^geo:/i.test(s)) {
    const m = s.match(/^geo:(-?[\d.]+),(-?[\d.]+)/i), q = (s.match(/[?&]q=([^&]+)/) || [])[1];
    const url = m && !(+m[1] === 0 && +m[2] === 0) ? `https://maps.google.com/?q=${m[1]},${m[2]}` : q ? 'https://maps.google.com/?q=' + q : null;
    return { type: 'location', title: 'Joylashuv', rows: m ? [['Koordinata', m[1] + ', ' + m[2]], ...(q ? [['Manzil', decodeURIComponent(q)]] : [])] : [['Manzil', decodeURIComponent(q || '')]], url, fields: m ? { mode: 'coords', lat: m[1], lng: m[2], map: 'geo' } : null };
  }
  if (/^https?:\/\/\S+$/i.test(s)) {
    let u; try { u = new URL(s); } catch { u = null; }
    if (u) {
      const h = u.hostname.replace(/^www\./, '').toLowerCase();
      let type = 'link', title = 'Havola';
      if (/^(t\.me|telegram\.me|telegram\.dog)$/.test(h)) { type = 'telegram'; title = 'Telegram'; }
      else if (/(^|\.)instagram\.com$|^instagr\.am$/.test(h)) { type = 'instagram'; title = 'Instagram'; }
      else if (/^(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)$/.test(h)) { type = 'whatsapp'; title = 'WhatsApp'; }
      else if (/(^|\.)maps\.google\.|google\.[a-z.]+$/.test(h) && /maps|[?&]q=/.test(u.href) || /yandex\.[a-z.]+$/.test(h) && u.pathname.startsWith('/maps') || /^maps\.app\.goo\.gl$|^goo\.gl$/.test(h) && u.pathname.startsWith('/maps')) { type = 'location'; title = 'Xaritadagi joy'; }
      else if (PAY_HOSTS.some(p => h === p || h.endsWith('.' + p))) { type = 'payment'; title = 'To‘lov havolasi'; }
      return { type, title, rows: [['Manzil', u.href]], url: u.href };
    }
  }
  if (/^To‘lov ma’lumotlari\n/.test(s) || /^Karta: \d{4}/m.test(s)) return { type: 'payment', title: 'To‘lov ma’lumotlari', rows: s.split('\n').slice(1).map(l => { const i = l.indexOf(':'); return i > 0 ? [l.slice(0, i), l.slice(i + 1).trim()] : ['', l]; }), copy: (s.match(/Karta: ([\d ]+)/) || [])[1]?.replace(/ /g, '') || '', copyLabel: 'Karta raqamini nusxalash' };
  if (/^[a-z][a-z0-9+.-]{1,20}:\S+$/i.test(s) && !/\s/.test(s)) return { type: 'link', title: 'Maxsus havola', rows: [['Manzil', s]], url: s, odd: true };
  return { type: 'text', title: 'Matn', rows: [['Matn', s]] };
}

// ---------------------------------------------------------------- havola xavfsizligi
const SAFE = ['t.me', 'telegram.org', 'telegram.me', 'instagram.com', 'wa.me', 'whatsapp.com', 'google.com', 'youtube.com', 'youtu.be', 'yandex.uz', 'yandex.ru', 'yandex.com', 'maps.google.com', 'olam-miniapp.vercel.app', 'playrell-mars.timaau90.workers.dev', 'apple.com', 'microsoft.com', 'wikipedia.org', 'github.com', 'gov.uz', 'my.gov.uz', 'facebook.com', 'tiktok.com', 'x.com', 'twitter.com', 'linkedin.com', 'olx.uz', 'uzum.uz', 'kun.uz', 'daryo.uz', 'gazeta.uz', ...PAY_HOSTS];
const SHORT = ['bit.ly', 'tinyurl.com', 'cutt.ly', 'goo.gl', 't.ly', 'is.gd', 'rb.gy', 'shorturl.at', 'ow.ly', 'tiny.cc', 'v.gd', 'qrco.de', 'clck.ru', 'u.to', 'rebrand.ly', 'bl.ink', 's.id'];
const BAD_TLD = ['zip', 'mov', 'xyz', 'top', 'click', 'tk', 'ml', 'ga', 'cf', 'gq', 'work', 'support', 'rest', 'fit', 'loan', 'cam', 'icu', 'buzz', 'monster'];
const BRANDS = ['telegram', 'instagram', 'whatsapp', 'google', 'payme', 'click', 'uzum', 'apple', 'paypal', 'facebook', 'humo', 'uzcard', 'bank'];
// Natija: { level: 'safe' | 'unknown' | 'warn', notes: [...] }
export function linkRisk(href) {
  let u; try { u = new URL(href); } catch { return { level: 'warn', notes: ['Havola noto‘g‘ri yozilgan'] }; }
  const h = u.hostname.toLowerCase().replace(/^www\./, ''), notes = [];
  if (!/^https?:$/.test(u.protocol)) return { level: 'warn', notes: ['Bu oddiy sayt havolasi emas (' + u.protocol + '). Ehtiyot bo‘ling.'] };
  if (u.protocol === 'http:') notes.push('Shifrlanmagan ulanish (http). Parol yoki karta ma’lumotini kiritmang.');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.includes(':')) notes.push('Sayt nomi o‘rniga IP manzil ishlatilgan.');
  if (h.split('.').some(p => p.startsWith('xn--'))) notes.push('Manzilda o‘xshash harflar bo‘lishi mumkin (punycode) — soxta sayt belgisi.');
  if (u.username || u.password || /@/.test(u.href.split('?')[0].slice(8))) notes.push('Havolada “@” belgisi bor — haqiqiy manzil boshqa bo‘lishi mumkin.');
  if (SHORT.includes(h)) notes.push('Qisqartirilgan havola — qayerga olib borishi ko‘rinmaydi.');
  if (BAD_TLD.includes(h.split('.').pop())) notes.push('Bu domen zonasi firibgarlikda ko‘p uchraydi.');
  if (/\.(apk|exe|msi|bat|scr|jar|dmg)(\?|$)/i.test(u.pathname)) notes.push('Havola dastur faylini yuklab oladi. Noma’lum manbadan o‘rnatmang.');
  const safe = SAFE.some(d => h === d || h.endsWith('.' + d));
  if (!safe && BRANDS.some(b => h.includes(b))) notes.push('Manzilda mashhur brend nomi bor, lekin bu uning rasmiy sayti emas.');
  if (href.length > 300) notes.push('Havola juda uzun.');
  if (notes.length) return { level: 'warn', notes, host: h };
  return { level: safe ? 'safe' : 'unknown', notes: safe ? ['Ma’lum va ishonchli sayt.'] : ['Noma’lum sayt. Shaxsiy ma’lumot kiritishdan oldin manzilni tekshiring.'], host: h };
}

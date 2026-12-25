// One MAFIA — bosh sahifa, menyular va sahifalar. O'yin xonasi lobby.js da (window.OneMafiaGame).
const tg = window.Telegram?.WebApp;
const LOCAL = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
const API = LOCAL ? 'https://playrell-mars.timaau90.workers.dev' : '';
const $ = (s, r = document) => r.querySelector(s);
const safe = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = { get: (k, d = '') => { try { return localStorage.getItem(k) ?? d } catch { return d } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch { } } };
const people = [['student', 'Talaba'], ['business', 'Biznesmen'], ['taxi', 'Taksist'], ['doctor', 'Doktor'], ['teacher', 'Ustoz']];
const ROLE = { don: ['🎩', 'Don'], mafia: ['🔪', 'Mafia'], shifokor: ['💉', 'Shifokor'], komissar: ['🕵️', 'Komissar'], tansoqchi: ['🛡️', 'Tansoqchi'], serjant: ['👮', 'Serjant'], manyak: ['🪓', 'Manyak'], 'tinch-aholi': ['👥', 'Tinch aholi'] };
const ROLE_TEXT = {
  don: 'Mafia sardori. Tunda sheriklari bilan qurbon tanlaydi.', mafia: 'Tunda Don bilan birga qurbon tanlaydi. Maqsad — shaharni egallash.',
  komissar: 'Har tunda bitta o‘yinchini tekshiradi yoki unga o‘q uzadi.', shifokor: 'Har tunda bitta o‘yinchini (o‘zini ham) davolaydi.',
  tansoqchi: 'Tunda bitta o‘yinchini hujumdan himoya qiladi.', serjant: 'Komissarga yordamchi: tunda tekshiradi.',
  manyak: 'Yakka o‘yinchi. Oxirgi bo‘lib tirik qolsa yutadi.', 'tinch-aholi': 'Kunduz muhokama qiladi va ovoz beradi. Mafiani toping!'
};
const CAPS = [5, 6, 8, 10, 12, 15, 20];
const MODES = {
  classic: { name: 'Klassik', icon: '🎭', text: 'Standart qoidalar', d: 90, n: 30, v: 30, edit: true },
  pro: { name: 'Pro', icon: '💎', text: 'Ko‘proq rol, ovoz o‘zgarmaydi', d: 120, n: 40, v: 40 },
  quick: { name: 'Tezkor', icon: '⚡', text: 'Qisqa vaqt, oddiy rollar', d: 45, n: 20, v: 20 },
  friends: { name: 'Do‘stlar', icon: '🤝', text: 'Yopiq, faqat kod bilan', d: 90, n: 30, v: 30, edit: true },
  tournament: { name: 'Turnir', icon: '🏆', text: 'Qat’iy qoidalar, kuzatuvchilar', d: 120, n: 40, v: 40 },
  custom: { name: 'Maxsus', icon: '⚙️', text: 'Hammasini o‘zingiz sozlang', d: 90, n: 30, v: 30, edit: true }
};
const RARITY = { common: 'Oddiy', rare: 'Noyob', epic: 'Epik', legendary: 'Afsonaviy' };

let me = null, hero = null, page = 'home', toastTimer = 0;
const cfg = { mode: 'classic', capacity: 10, discussion: 90, night: 30, vote: 30, private: false, spectators: true, auto_start: true, fill_bots: false, vote_change: true, roles: { tansoqchi: true, serjant: true, manyak: false, mafia: 0 } };

// ---------- yordamchilar
const settings = () => ({ sound: ls.get('om-sound', '1') === '1', motion: ls.get('om-motion', 'full'), gfx: ls.get('om-gfx', /Android [4-8]\b|iPhone OS (9|10|11)_/.test(navigator.userAgent) ? 'low' : 'high') });
let audio = null;
function beep(f = 520, d = 0.06) {
  if (!settings().sound) return;
  try { audio ||= new AudioContext(); const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f; o.type = 'triangle'; g.gain.setValueAtTime(0.06, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + d); o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + d) } catch { }
}
function haptic(kind = 'light') { try { tg?.HapticFeedback?.impactOccurred(kind) } catch { } }
function toast(text, bad) {
  const t = $('#om-toast'); if (!t) return; t.textContent = text; t.className = 'om-toast show' + (bad ? ' bad' : '');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.className = 'om-toast', 3200);
}
// REST so'rovlari Vercel proksisi (/mapi/*) orqali ketadi — brauzer CORS'ga urilmaydi.
const apiUrl = path => LOCAL ? API + path : '/mapi/' + path.replace(/^\/api\//, '');
async function api(path, body) {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch(apiUrl(path), {
      method: body ? 'POST' : 'GET',
      headers: { 'X-Init-Data': tg?.initData || '', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store', signal: ctl.signal
    });
    let data = {}; try { data = await r.json() } catch { }
    return { status: r.status, ...data };
  } catch {
    return { status: 0, ok: false, error: 'Server bilan aloqa yo‘q' };
  } finally { clearTimeout(timer) }
}
const tgUser = () => tg?.initDataUnsafe?.user || null;
const myName = () => ls.get('olam-display-name') || tgUser()?.first_name || 'O‘yinchi';
const myAvatar = () => { const a = ls.get('olam-mafia-avatar', 'student-erkak'); return /^(student|business|taxi|doctor|teacher)-(erkak|ayol)$/.test(a) ? a : 'student-erkak' };
const avatarUrl = a => `/assets/characters/${a}.webp?v=3`;
function request(action, extra = {}) {
  const avatar = myAvatar();
  return { action, name: ls.get('olam-display-name') || '', gender: avatar.endsWith('-ayol') ? 'ayol' : 'erkak', avatar, init_data: tg?.initData || '', ...extra };
}
function go(action, extra) {
  const game = window.OneMafiaGame; if (!game) { toast('O‘yin moduli yuklanmadi. Sahifani yangilang.', true); return }
  beep(660); haptic('medium'); toast('Ulanmoqda…'); game.connect(request(action, extra));
}

// Rollar tarkibi — server room_config.roster_list bilan bir xil (faqat ko'rsatish uchun; tarqatish serverda)
function composition(n, c) {
  const m = c.mode === 'custom' && c.roles.mafia ? Math.max(1, Math.min(c.roles.mafia, (n - 1) >> 1)) : c.mode === 'classic' ? (n < 10 ? 1 : 3) : (n < 7 ? 1 : n < 11 ? 2 : n < 16 ? 3 : 4);
  const r = (m === 1 ? ['mafia'] : ['don', ...Array(m - 1).fill('mafia')]).concat(['shifokor', 'komissar']);
  const o = c.mode === 'classic' ? { t: 7, s: 8, m: 15 } : c.mode === 'quick' ? {} : ['pro', 'tournament'].includes(c.mode) ? { t: 6, s: 7, m: 12 } : { t: c.roles.tansoqchi ? 6 : 99, s: c.roles.serjant ? 7 : 99, m: c.roles.manyak ? 9 : 99 };
  if (n >= (o.t || 99)) r.push('tansoqchi'); if (n >= (o.s || 99)) r.push('serjant'); if (n >= (o.m || 99)) r.push('manyak');
  const out = {}; r.slice(0, n).concat(Array(Math.max(0, n - r.length)).fill('tinch-aholi')).forEach(x => out[x] = (out[x] || 0) + 1); return out;
}
const compHtml = (n, c) => Object.entries(composition(n, c)).map(([r, k]) => `<span class="om-chip">${ROLE[r][0]} ${ROLE[r][1]}${k > 1 ? ' ×' + k : ''}</span>`).join('');

// ---------- qobiq
function shell() {
  if ($('#om-home')) return;
  const el = document.createElement('div'); el.id = 'om-home';
  el.innerHTML = `<header class="om-top">
      <button class="om-me" data-go="profile" aria-label="Profil"><img id="om-ava" alt=""><span><b id="om-name"></b><small id="om-level">1-daraja</small></span></button>
      <div class="om-logo"><span>One <em>MAFIA</em></span></div>
      <button class="om-coin" data-go="market" aria-label="Coin balansi"><i>◎</i><b id="om-bal">—</b></button>
      <button class="om-gear" data-go="settings" aria-label="Sozlamalar">⚙</button></header>
    <main id="om-page"></main>
    <nav class="om-nav">${[['home', '🏠', 'Asosiy'], ['top', '🏅', 'Reyting'], ['market', '🛍', 'Market'], ['missions', '🎯', 'Vazifalar'], ['profile', '👤', 'Profil']].map(([p, i, t]) => `<button data-go="${p}" data-nav="${p}"><i>${i}</i><span>${t}</span></button>`).join('')}</nav>
    <div id="om-toast" class="om-toast" role="status"></div>`;
  document.body.prepend(el);
  el.addEventListener('click', onClick); el.addEventListener('input', onInput); el.addEventListener('change', onInput);
  el.addEventListener('submit', e => { e.preventDefault(); const code = String(new FormData(e.target).get('code') || '').trim().toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(code)) { toast('Kod 5 ta belgidan iborat.', true); return } go(e.submitter?.value === 'spectate' ? 'spectate' : 'join', { code }) });
  tg?.BackButton?.onClick(() => history.back());
  addEventListener('popstate', () => { const p = (location.hash.match(/^#\/(\w+)/) || [])[1] || 'home'; render(p, false) });
}
function header() {
  $('#om-ava').src = tgUser()?.photo_url || avatarUrl(myAvatar());
  $('#om-name').textContent = myName();
  $('#om-level').textContent = me?.stats ? `${me.stats.level}-daraja` : 'Mehmon';
  $('#om-bal').textContent = me && me.verified && me.balance != null ? me.balance : '—';
}
async function loadMe() {
  try { me = await api('/api/me'); } catch { me = null }
  header(); if (['profile', 'market'].includes(page)) render(page, false);
}

// ---------- sahifalar
const PAGES = {
  home() {
    const s = settings();
    return `<section class="om-hero">${s.gfx === 'high' ? '<canvas id="om-3d"></canvas>' : '<div class="om-hero-flat"><span class="om-hero-glow"></span></div>'}
      <div class="om-hero-copy"><span class="om-kicker">🌙 Shahar uxlamoqda…</span><h1>Kim <em>mafia</em>?</h1><p>Rolingizni yashiring, do‘stlaringizni aldang, shaharni qutqaring.</p></div></section>
    <div class="om-actions">
      <button class="om-play" data-act="quick"><span>▶</span>O‘YNASH<small>Tezkor xonaga kirish</small></button>
      <div class="om-row"><button class="om-btn" data-go="friends">🤝 Do‘stlar bilan o‘ynash</button><button class="om-btn" data-go="create">➕ Xona yaratish</button></div>
      <button class="om-btn bots" data-act="bots">🤖 10 ta bot bilan sinab o‘ynash</button>
      <div class="om-row"><button class="om-btn ghost" data-go="rooms">🚪 Ochiq xonalar</button><button class="om-btn ghost" data-go="rules">📜 Qoidalar</button></div>
    </div>`;
  },
  create() {
    const m = MODES[cfg.mode], editable = !!m.edit;
    const slider = (k, label, lo, hi, step) => `<label class="om-slider"><span>${label}<b>${cfg[k]} s</b></span><input type="range" data-cfg="${k}" min="${lo}" max="${hi}" step="${step}" value="${cfg[k]}" ${editable ? '' : 'disabled'}></label>`;
    const toggle = (k, label, dis) => `<label class="om-toggle ${dis ? 'dis' : ''}"><span>${label}</span><input type="checkbox" data-cfg="${k}" ${cfg[k] ? 'checked' : ''} ${dis ? 'disabled' : ''}><i></i></label>`;
    return `${title('➕ Xona yaratish', 'Sozlamalarni tanlang — server ularni tekshiradi')}
    <h3 class="om-h">Rejim</h3><div class="om-modes">${Object.entries(MODES).map(([k, v]) => `<button class="om-mode ${cfg.mode === k ? 'on' : ''}" data-mode="${k}"><i>${v.icon}</i><b>${v.name}</b><small>${v.text}</small></button>`).join('')}</div>
    <h3 class="om-h">O‘yinchilar soni</h3><div class="om-caps">${CAPS.map(n => `<button class="${cfg.capacity === n ? 'on' : ''}" data-cap="${n}">${n}</button>`).join('')}</div>
    <div class="om-table-preview" style="--n:${cfg.capacity}">${Array.from({ length: cfg.capacity }, (_, i) => `<i style="--a:${i / cfg.capacity}turn"></i>`).join('')}<b>${cfg.capacity}</b></div>
    <h3 class="om-h">Rollar tarkibi</h3><div class="om-chips">${compHtml(cfg.capacity, cfg)}</div>
    ${cfg.mode === 'custom' ? `<div class="om-card">${['tansoqchi', 'serjant', 'manyak'].map(r => `<label class="om-toggle"><span>${ROLE[r][0]} ${ROLE[r][1]}</span><input type="checkbox" data-role="${r}" ${cfg.roles[r] ? 'checked' : ''}><i></i></label>`).join('')}
      <label class="om-slider"><span>Mafia soni<b>${cfg.roles.mafia || 'avto'}</b></span><input type="range" data-role="mafia" min="0" max="4" value="${cfg.roles.mafia}"></label></div>` : ''}
    <h3 class="om-h">Vaqtlar</h3><div class="om-card">${slider('discussion', '☀️ Muhokama', 30, 300, 15)}${slider('night', '🌙 Tun', 15, 90, 5)}${slider('vote', '🗳️ Ovoz berish', 15, 90, 5)}${editable ? '' : '<p class="om-muted">Bu rejimda vaqtlar qat’iy. O‘zgartirish uchun “Maxsus” yoki “Klassik”ni tanlang.</p>'}</div>
    <h3 class="om-h">Qoidalar</h3><div class="om-card">
      ${toggle('private', '🔒 Yopiq xona (faqat kod bilan)', cfg.mode === 'friends' || cfg.mode === 'quick')}
      ${toggle('spectators', '👁 Kuzatuvchilarga ruxsat', cfg.mode === 'tournament')}
      ${toggle('vote_change', '🔁 Ovozni o‘zgartirish mumkin', !editable)}
      ${toggle('auto_start', '⏱ Avtomatik boshlash (60 s kutish)')}
      ${toggle('fill_bots', '🤖 Bo‘sh joylarni botlar bilan to‘ldirish')}
      <p class="om-muted">${cfg.fill_bots ? '🤖 Bot xonasi yopiq bo‘ladi, coin va reyting yozilmaydi (sinov uchun). ' : ''}Xona to‘lsa yoki hamma “Tayyor” bossa — o‘yin 10 soniyada boshlanadi. Egasi istalgan payt (5+ kishi) boshlay oladi. Ovoz teng bo‘lsa hech kim chiqmaydi.</p></div>
    <button class="om-play small" data-act="create">✅ Xonani ochish</button>`;
  },
  friends(code = '') {
    return `${title('🤝 Do‘stlar bilan', 'Yopiq xona oching yoki kod bilan kiring')}
    <div class="om-card om-center"><p>Yopiq xona ro‘yxatda ko‘rinmaydi — faqat kod yoki taklif havolasi bilan kiriladi.</p>
      <div class="om-caps">${CAPS.map(n => `<button class="${cfg.capacity === n ? 'on' : ''}" data-cap="${n}">${n}</button>`).join('')}</div>
      <button class="om-play small" data-act="friends">🔒 Yopiq xona ochish</button></div>
    <h3 class="om-h">Kod bilan kirish</h3>
    <form class="om-card om-join"><input name="code" maxlength="5" placeholder="ABC23" value="${safe(code)}" autocapitalize="characters" autocomplete="off"><button class="om-btn" value="join">Kirish</button><button class="om-btn ghost" value="spectate">👁 Kuzatish</button></form>
    <p class="om-muted om-center">Xonaga kirgach “📨 Taklif qilish” tugmasi orqali Telegram do‘stlaringizga havola yuboring.</p>`;
  },
  rooms() {
    setTimeout(loadRooms, 0);
    return `${title('🚪 Ochiq xonalar', 'Kirish yoki kuzatish')}<div id="om-rooms" class="om-list"><div class="om-skel"></div><div class="om-skel"></div></div>
      <button class="om-btn ghost wide" data-act="rooms">↻ Yangilash</button>`;
  },
  top() {
    setTimeout(() => loadTop(ls.get('om-top', 'week')), 0);
    return `${title('🏅 Reyting', 'G‘alabalar bo‘yicha')}<div class="om-tabs">${[['day', 'Kun'], ['week', 'Hafta'], ['month', 'Oy'], ['all', 'Umumiy']].map(([k, t]) => `<button data-top="${k}" class="${ls.get('om-top', 'week') === k ? 'on' : ''}">${t}</button>`).join('')}</div><div id="om-top" class="om-list"><div class="om-skel"></div><div class="om-skel"></div></div>`;
  },
  market() {
    const cat = ls.get('om-mcat', 'buff');
    const cats = [['buff', '⚡ Baflar'], ['clothes', '👕 Kiyim'], ['suits', '🤵 Kostyum'], ['glasses', '🕶 Ko‘zoynak'], ['hats', '🎩 Shlyapa'], ['anim', '💃 Animatsiya'], ['entry', '✨ Kirish effekti'], ['frames', '🖼 Ramka'], ['decor', '🏛 Xona bezagi']];
    const items = me?.catalog || {};
    const body = cat === 'buff' ? Object.entries(items).map(([k, v]) => `<article class="om-item r-${v.rarity}"><i>${v.icon}</i><div><b>${safe(v.name)}</b><span class="om-rar">${RARITY[v.rarity]}</span><p>${safe(v.text)}</p><small>Sizda: ${me?.inventory?.[k] || 0} ta</small></div><button class="om-btn" data-buy="${k}">◎ ${v.price}</button></article>`).join('') || '<div class="om-skel"></div>'
      : `<div class="om-card om-center"><p class="om-big">🧵</p><b>Kosmetika do‘koni tayyorlanmoqda</b><p class="om-muted">Kiyim, kostyum va effektlar avatar muharriri bilan birga keyingi bosqichda qo‘shiladi. Coin’laringiz saqlanadi.</p></div>`;
    return `${title('🛍 Market', me?.verified ? `Balans: ◎ ${me.balance}` : 'Xarid uchun One’ni Telegram orqali oching')}
      <div class="om-tabs scroll">${cats.map(([k, t]) => `<button data-mcat="${k}" class="${cat === k ? 'on' : ''}">${t}</button>`).join('')}</div><div class="om-list">${body}</div>
      ${me?.history?.length ? `<h3 class="om-h">Tranzaksiyalar</h3><div class="om-card om-hist">${me.history.map(h => `<p><span>${safe(reason(h.reason))}</span><small>${safe(String(h.created_at).slice(0, 16))}</small><b class="${h.delta > 0 ? 'plus' : 'minus'}">${h.delta > 0 ? '+' : ''}${h.delta}</b></p>`).join('')}</div>` : ''}`;
  },
  missions() {
    setTimeout(loadMissions, 0);
    return `${title('🎯 Vazifalar', 'Har kuni yangilanadi (Toshkent vaqti)')}<div id="om-miss" class="om-list"><div class="om-skel"></div><div class="om-skel"></div></div>`;
  },
  profile() {
    const st = me?.stats, g = myAvatar().endsWith('-ayol') ? 'ayol' : 'erkak';
    return `${title('👤 Profil', me?.verified ? 'Telegram orqali tasdiqlangan' : 'Mehmon rejimi — natijalar saqlanmaydi')}
    <div class="om-profile"><img src="${safe(avatarUrl(myAvatar()))}" alt=""><div><b>${safe(myName())}</b><span>${st ? st.level + '-daraja' : 'Mehmon'}</span>
      ${st ? `<div class="om-xp"><i style="width:${Math.round(100 * st.xp / st.need)}%"></i></div><small>${st.xp}/${st.need} XP</small>` : ''}</div></div>
    ${st ? `<div class="om-stats"><p><b>${st.games}</b>O‘yin</p><p><b>${st.wins}</b>G‘alaba</p><p><b>${st.games ? Math.round(100 * st.wins / st.games) : 0}%</b>Yutuq</p><p><b>${st.survived}</b>Tirik qoldi</p></div>` : ''}
    <h3 class="om-h">Personaj</h3><div class="om-tabs"><button data-gender="erkak" class="${g === 'erkak' ? 'on' : ''}">👨 Erkak</button><button data-gender="ayol" class="${g === 'ayol' ? 'on' : ''}">👩 Ayol</button></div>
    <div class="om-avatars">${people.map(([id, t]) => `<button data-ava="${id}-${g}" class="${myAvatar() === `${id}-${g}` ? 'on' : ''}"><img src="${avatarUrl(`${id}-${g}`)}" alt="" loading="lazy"><span>${t}</span></button>`).join('')}</div>
    <h3 class="om-h">Inventar</h3><div class="om-chips">${me?.inventory && Object.keys(me.inventory).length ? Object.entries(me.inventory).map(([k, q]) => `<span class="om-chip">${k === 'shield' ? '🛡 Himoya' : k === 'document' ? '📄 Hujjat' : '🎭 Faol rol'} ×${q}</span>`).join('') : '<span class="om-muted">Hozircha bo‘sh</span>'}</div>
    <p class="om-muted">Ismni One bosh sahifasidagi tugma orqali o‘zgartirasiz. Kiyim muharriri keyingi bosqichda.</p>`;
  },
  settings() {
    const s = settings();
    const seg = (k, opts, v) => `<div class="om-seg">${opts.map(([val, t]) => `<button data-set="${k}" data-val="${val}" class="${v === val ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    return `${title('⚙ Sozlamalar', '')}
    <div class="om-card"><p class="om-label">🔊 Ovoz effektlari</p>${seg('om-sound', [['1', 'Yoniq'], ['0', 'O‘chiq']], s.sound ? '1' : '0')}
      <p class="om-label">✨ Animatsiyalar</p>${seg('om-motion', [['full', 'To‘liq'], ['low', 'Kam']], s.motion)}
      <p class="om-label">🖥 Grafika</p>${seg('om-gfx', [['high', 'Yuqori (3D)'], ['low', 'Past (tez)']], s.gfx)}</div>
    <a class="om-btn ghost wide" href="https://t.me/onesuperapp" target="_blank" rel="noopener">💬 Mafia guruhimiz ↗</a>
    <a class="om-btn ghost wide" href="/" target="_top">← One bosh sahifa</a>`;
  },
  rules() {
    return `${title('📜 Qoidalar', 'Rollar va o‘yin bosqichlari')}
    <div class="om-card"><p>🌙 <b>Tun</b> — rollar yashirin harakat qiladi. ☀️ <b>Kun</b> — tun natijasi e’lon qilinadi, muhokama. 🗳️ <b>Ovoz</b> — eng ko‘p ovoz olgan o‘yinchi oxirgi so‘zdan keyin chiqadi; teng bo‘lsa hech kim chiqmaydi.</p></div>
    <div class="om-list">${Object.entries(ROLE).map(([k, [i, n]]) => `<article class="om-item"><i>${i}</i><div><b>${n}</b><p>${ROLE_TEXT[k]}</p></div></article>`).join('')}</div>
    <p class="om-muted">Mafia: mafia soni qolganlarga teng bo‘lsa yutadi. Tinch aholi: barcha mafia va manyak chiqsa yutadi.</p>`;
  }
};
const title = (t, s) => `<div class="om-title"><button class="om-back" data-back aria-label="Orqaga">‹</button><div><h2>${t}</h2>${s ? `<p>${safe(s)}</p>` : ''}</div></div>`;
const reason = r => ({ win: '🏆 G‘alaba', mission: '🎯 Vazifa', shield: '🛡 Himoya xaridi', document: '📄 Hujjat xaridi' }[r] || r);

function render(p, push = true, arg) {
  if (!PAGES[p]) p = 'home';
  page = p; hero?.dispose(); hero = null;
  const root = $('#om-page'); root.innerHTML = PAGES[p](arg); root.className = 'om-page om-p-' + p; root.scrollTop = 0; scrollTo(0, 0);
  document.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === p));
  if (push) history.pushState(null, '', p === 'home' ? location.pathname + location.search : '#/' + p);
  try { p === 'home' ? tg?.BackButton?.hide() : tg?.BackButton?.show() } catch { }
  if (p === 'home' && $('#om-3d')) import('./hero3d.js?v=om-3').then(m => { if (page === 'home' && $('#om-3d')) hero = m.startHero($('#om-3d'), { seats: 8, quality: settings().gfx }) }).catch(() => { const c = $('#om-3d'); if (c) c.outerHTML = '<div class="om-hero-flat"><span class="om-hero-glow"></span></div>' });
}

async function loadRooms() {
  const box = $('#om-rooms'); if (!box) return;
  try {
    const r = await api('/api/rooms');
    if (!r.ok) throw 0;
    box.innerHTML = r.rooms.length ? r.rooms.map(x => `<article class="om-room"><div><b>${MODES[x.mode]?.icon || '🎭'} ${MODES[x.mode]?.name || x.mode} · ${safe(x.code)}</b><small>${safe(x.host || 'Xona')} · ${x.players}/${x.capacity} · ${x.phase === 'lobby' ? 'kutmoqda' : 'o‘yin ketmoqda'}</small></div>
      ${x.joinable ? `<button class="om-btn" data-join="${safe(x.code)}">Kirish</button>` : ''}${x.spectators ? `<button class="om-btn ghost" data-spec="${safe(x.code)}">👁</button>` : ''}</article>`).join('')
      : `<div class="om-card om-center"><p class="om-big">🌃</p><b>Hozir ochiq xona yo‘q</b><p class="om-muted">O‘YNASH tugmasi yangi xona ochadi va boshqalar sizga qo‘shiladi.</p><button class="om-btn" data-act="quick">▶ O‘ynash</button></div>`;
  } catch { box.innerHTML = '<div class="om-card om-center">Server bilan aloqa yo‘q. Keyinroq urinib ko‘ring.</div>' }
}
async function loadTop(period) {
  const box = $('#om-top'); if (!box) return;
  try {
    const r = await api('/api/top?period=' + period);
    const rows = r.rows || r.top || [];
    if (!r.ok) throw 0;
    box.innerHTML = rows.length ? rows.map((x, i) => `<article class="om-rank ${x.me ? 'me' : ''}"><em>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</em><div><b>${safe(x.name)}${x.me ? ' · siz' : ''}</b><small>${x.level}-daraja · ${x.games} o‘yin · ${x.rate}%</small></div><strong>${x.wins} 🏆</strong></article>`).join('')
      : `<div class="om-card om-center"><p class="om-big">🏅</p><b>Bu davrda hali natija yo‘q</b><p class="om-muted">Telegram orqali o‘ynang — g‘alabalar shu yerga yoziladi.</p></div>`;
  } catch { box.innerHTML = '<div class="om-card om-center">Reytingni yuklab bo‘lmadi.</div>' }
}
async function loadMissions() {
  const box = $('#om-miss'); if (!box) return;
  try {
    const r = await api('/api/missions');
    if (!r.ok) { box.innerHTML = `<div class="om-card om-center"><p class="om-big">🔐</p><b>${safe(r.error || 'Vazifalar yuklanmadi')}</b></div>`; return }
    if (!r.missions || !r.missions.length) { box.innerHTML = '<div class="om-card om-center"><p class="om-big">🎯</p><b>Bugun uchun vazifalar hali yo‘q</b><p class="om-muted">Kunlik vazifalar Toshkent vaqti bilan yangilanadi. O‘yin o‘ynab turing.</p></div>'; return }
    box.innerHTML = r.missions.map(m => `<article class="om-mission ${m.claimed ? 'done' : ''}"><div><b>${safe(m.name)}</b><div class="om-xp"><i style="width:${Math.round(100 * m.progress / m.need)}%"></i></div><small>${m.progress}/${m.need} · ◎ ${m.reward}</small></div>
      <button class="om-btn" data-claim="${m.id}" ${m.claimed || m.progress < m.need ? 'disabled' : ''}>${m.claimed ? '✓ Olindi' : m.progress < m.need ? 'Jarayonda' : 'Olish'}</button></article>`).join('');
  } catch { box.innerHTML = '<div class="om-card om-center">Server bilan aloqa yo‘q.</div>' }
}

async function onClick(e) {
  const t = e.target.closest('button,a'); if (!t) return;
  const d = t.dataset;
  if (t.tagName === 'BUTTON') beep(480, 0.04);
  if (d.go) return render(d.go);
  if ('back' in d) return history.length > 1 ? history.back() : render('home');
  if (d.act === 'quick') return go('quick');
  if (d.act === 'create') { const { fill_bots, ...rest } = cfg; const c = { ...rest, roles: cfg.mode === 'custom' ? cfg.roles : undefined }; return go('create', fill_bots ? { config: c, bots: cfg.capacity - 1 } : { config: c }) }
  if (d.act === 'bots') return go('create', { config: { mode: 'classic', capacity: 10 }, bots: 9 });
  if (d.act === 'friends') return go('create', { config: { mode: 'friends', capacity: cfg.capacity, private: true } });
  if (d.act === 'rooms') return loadRooms();
  if (d.join) return go('join', { code: d.join });
  if (d.spec) return go('spectate', { code: d.spec });
  if (d.mode) { const m = MODES[d.mode]; cfg.mode = d.mode; cfg.discussion = m.d; cfg.night = m.n; cfg.vote = m.v; cfg.private = d.mode === 'friends'; cfg.vote_change = !['pro', 'tournament'].includes(d.mode); cfg.spectators = d.mode !== 'quick' && d.mode !== 'friends'; return rerender() }
  if (d.cap) { cfg.capacity = +d.cap; return rerender() }
  if (d.top) { ls.set('om-top', d.top); document.querySelectorAll('[data-top]').forEach(b => b.classList.toggle('on', b === t)); return loadTop(d.top) }
  if (d.mcat) { ls.set('om-mcat', d.mcat); return rerender() }
  if (d.gender) { ls.set('olam-gender', d.gender); ls.set('olam-mafia-avatar', myAvatar().replace(/-(erkak|ayol)$/, '-' + d.gender)); header(); return rerender() }
  if (d.ava) { ls.set('olam-mafia-avatar', d.ava); ls.set('olam-gender', d.ava.split('-')[1]); header(); rerender(); if (me?.verified) api('/api/profile', { name: myName(), avatar: d.ava }).catch(() => { }); return toast('Personaj saqlandi ✓') }
  if (d.set) { ls.set(d.set, d.val); document.documentElement.dataset.motion = settings().motion; return rerender() }
  if (d.claim) {
    t.disabled = true; const r = await api('/api/claim', { id: d.claim }).catch(() => ({}));
    if (r.ok) { beep(880, 0.15); haptic('heavy'); toast(`+${r.reward} coin olindi!`); loadMe() } else toast(r.error || 'Xatolik', true);
    return loadMissions();
  }
  if (d.buy) {
    const item = me?.catalog?.[d.buy]; if (!item) return;
    if (!me?.verified) return toast('Xarid uchun One’ni Telegram ichida oching.', true);
    if (!confirm(`${item.name} — ◎ ${item.price}. Sotib olasizmi?`)) return;
    const key = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
    t.disabled = true;
    let r = await api('/api/buy', { item: d.buy, key }).catch(() => null);
    if (!r || r.status === 503) r = await api('/api/buy', { item: d.buy, key }).catch(() => ({ error: 'Aloqa yo‘q' })); // xuddi shu kalit: ikki marta yechilmaydi
    if (r.ok) { beep(990, 0.18); haptic('heavy'); toast(`${item.name} sotib olindi ✓`) } else toast(r.error || 'Xarid amalga oshmadi', true);
    return loadMe();
  }
}
function onInput(e) {
  const t = e.target;
  if (t.dataset.cfg) { cfg[t.dataset.cfg] = t.type === 'checkbox' ? t.checked : +t.value; if (t.type === 'range') { t.previousElementSibling.querySelector('b').textContent = t.value + ' s'; return } return }
  if (t.dataset.role) { cfg.roles[t.dataset.role] = t.type === 'checkbox' ? t.checked : +t.value; if (e.type === 'change' || t.type === 'checkbox') rerender(); else t.previousElementSibling.querySelector('b').textContent = t.value === '0' ? 'avto' : t.value }
}
function rerender() { const y = scrollY; render(page, false); scrollTo(0, y) }

// ---------- lobby.js bilan aloqa
window.OneMafia = {
  show(notice) {
    shell(); document.body.classList.remove('in-room'); $('#om-home').hidden = false;
    if (!$('#om-page').innerHTML || hero === null && page === 'home') {
      const sp = new URLSearchParams(location.search), start = tg?.initDataUnsafe?.start_param || '';
      const code = (sp.get('room') || (start.match(/^mafia_([A-Z0-9]{5})$/i) || [])[1] || '').toUpperCase();
      const p = (location.hash.match(/^#\/(\w+)/) || [])[1];
      if (code && !sessionStorage.getItem('om-invite-' + code)) { sessionStorage.setItem('om-invite-' + code, '1'); render('friends', false, code); toast('Taklif: ' + code + ' xonasi') }
      else render(p || page, false);
    }
    if (notice) toast(notice, true); else $('#om-toast').className = 'om-toast';
    loadMe();
  },
  hide() { hero?.dispose(); hero = null; if ($('#om-home')) $('#om-home').hidden = true; document.body.classList.add('in-room') },
  sound: beep, haptic
};
document.documentElement.dataset.motion = settings().motion;
try { tg?.ready(); tg?.expand(); tg?.setHeaderColor?.('#07040d'); tg?.setBackgroundColor?.('#07040d') } catch { }

/* =====================================================================
   ONE — «Xatolik haqida xabar» endpointi
   POST /api/feedback
   body: { initData, text, kind: 'bug'|'idea'|'note', section?, image? (dataURL) }

   - initData HMAC-SHA256 bilan tekshiriladi (bot tokeni, WebAppData)
   - Murojaat bot orqali admin chatga yuboriladi (ADMIN_CHAT_ID)
   - Kuniga 5 ta murojaat (foydalanuvchi bo'yicha), counter GitHub state repo'da
   - Payload: matn + (ixtiyoriy) skrinshot rasm
   ===================================================================== */
const crypto = require('crypto');

const TOKEN = process.env.BOT_TOKEN || process.env.TELEGRAM_TOKEN || '';
const ADMIN = process.env.ADMIN_CHAT_ID || process.env.FEEDBACK_CHAT_ID || '';
const GH = process.env.GH_TOKEN || '';
const REPO = process.env.STATE_REPO || 'mirodilovazamjon8-arch/olam-mafia-state';
const FILE = 'feedback.json';
const LIMIT = 5;
const MIN_TEXT = 10;
const MAX_TEXT = 1200;
const MAX_IMAGE_BYTES = 3.5 * 1024 * 1024;

const KIND_LABEL = { bug: '🐞 Xatolik', idea: '💡 Taklif', note: '💬 Fikr' };

/* ---------------- initData tekshiruvi ---------------- */
function verifyInitData(initData) {
  if (!initData || typeof initData !== 'string') return { ok: false, error: "initData yo'q" };
  let params;
  try { params = new URLSearchParams(initData); } catch (e) { return { ok: false, error: 'initData buzilgan' }; }
  const hash = params.get('hash') || '';
  params.delete('hash');
  const dataCheckString = [...params.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  const calc = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');
  const a = Buffer.from(calc, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { ok: false, error: 'Imzo mos emas' };
  let user = null;
  try { user = JSON.parse(params.get('user') || 'null'); } catch (e) { /* jim */ }
  if (!user || !user.id) return { ok: false, error: 'Foydalanuvchi topilmadi' };
  /* imzo 24 soatdan eski bo'lsa qabul qilinmaydi */
  const authDate = Number(params.get('auth_date') || 0);
  if (authDate && Date.now() / 1000 - authDate > 36 * 3600) return { ok: false, error: 'Imzo eskirgan' };
  return { ok: true, user };
}

/* ---------------- sana (UTC+5, O'zbekiston) ---------------- */
function dayKey(d) {
  const ms = (d ? d.getTime() : Date.now()) + 5 * 3600 * 1000;
  const x = new Date(ms);
  return x.getUTCFullYear() + '-' + String(x.getUTCMonth() + 1).padStart(2, '0') + '-' + String(x.getUTCDate()).padStart(2, '0');
}
function stamp(d) {
  const x = new Date((d ? d.getTime() : Date.now()) + 5 * 3600 * 1000);
  const p = (n) => String(n).padStart(2, '0');
  return `${x.getUTCFullYear()}-${p(x.getUTCMonth() + 1)}-${p(x.getUTCDate())} ${p(x.getUTCHours())}:${p(x.getUTCMinutes())} (UTC+5)`;
}

/* ---------------- GitHub state (limit hisobi) ---------------- */
async function readStore() {
  if (!GH) return null;
  const url = `https://api.github.com/repos/${REPO}/contents/${FILE}`;
  const r = await fetch(url, { headers: { authorization: 'Bearer ' + GH, accept: 'application/vnd.github+json' } });
  if (r.status === 404) return { data: { day: '', users: {} }, sha: null };
  if (!r.ok) return null;
  const j = await r.json();
  let data = { day: '', users: {} };
  try {
    data = JSON.parse(Buffer.from(j.content || '', 'base64').toString('utf8')) || data;
  } catch (e) { /* buzilgan bo'lsa yangidan boshlaymiz */ }
  if (!data.users || typeof data.users !== 'object') data.users = {};
  return { data, sha: j.sha };
}

async function writeStore(data, sha) {
  if (!GH) return false;
  const url = `https://api.github.com/repos/${REPO}/contents/${FILE}`;
  const body = {
    message: 'feedback: limit hisobi ' + dayKey(),
    content: Buffer.from(JSON.stringify(data), 'utf8').toString('base64')
  };
  if (sha) body.sha = sha;
  const r = await fetch(url, {
    method: 'PUT',
    headers: { authorization: 'Bearer ' + GH, accept: 'application/vnd.github+json', 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  return r.ok;
}

/* ---------------- foydali ---------------- */
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function parseDataUrl(s) {
  if (!s || typeof s !== 'string') return null;
  const m = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(s);
  if (!m) return null;
  let buf;
  try { buf = Buffer.from(m[2], 'base64'); } catch (e) { return null; }
  if (!buf.length || buf.length > MAX_IMAGE_BYTES) return null;
  return { mime: m[1] === 'image/jpg' ? 'image/jpeg' : m[1], buf };
}

async function sendTelegram(payload, image) {
  const base = `https://api.telegram.org/bot${TOKEN}`;
  if (image) {
    const fd = new FormData();
    fd.append('chat_id', ADMIN);
    fd.append('caption', payload.slice(0, 1020));
    fd.append('parse_mode', 'HTML');
    fd.append('photo', new Blob([image.buf], { type: image.mime }), 'skrinshot.jpg');
    const r = await fetch(`${base}/sendPhoto`, { method: 'POST', body: fd });
    if (r.ok) return true;
    /* rasm ketmasa — matn bilan yuboramiz */
    console.error('[feedback] sendPhoto:', r.status, (await r.text()).slice(0, 200));
  }
  const r2 = await fetch(`${base}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      chat_id: ADMIN,
      text: payload.length > 4000 ? payload.slice(0, 4000) + '…' : payload,
      parse_mode: 'HTML',
      disable_web_page_preview: true
    })
  });
  if (!r2.ok) console.error('[feedback] sendMessage:', r2.status, (await r2.text()).slice(0, 200));
  return r2.ok;
}

/* ---------------- handler ---------------- */
module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: "Faqat POST so'rov qabul qilinadi" });
    return;
  }

  if (!TOKEN) { res.status(503).json({ ok: false, error: 'Bot tokeni sozlanmagan' }); return; }
  if (!ADMIN) { res.status(503).json({ ok: false, error: 'Admin chat sozlanmagan' }); return; }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') { res.status(400).json({ ok: false, error: "So'rov bo'sh" }); return; }

  /* 1) initData */
  const v = verifyInitData(body.initData);
  if (!v.ok) {
    if (!body.initData) {
      res.status(401).json({ ok: false, code: 'no_init', error: "initData yo'q — ilovani Telegram ichida oching." });
      return;
    }
    if (v.error === 'Imzo eskirgan') {
      res.status(401).json({ ok: false, code: 'old_init', error: "Sessiya eskirgan — Telegram'ni qayta oching." });
      return;
    }
    res.status(401).json({ ok: false, code: 'bad_init', error: "Imzo mos emas" });
    return;
  }
  const user = v.user;

  /* 2) matn */
  const text = String(body.text == null ? '' : body.text).replace(/\s+\n/g, '\n').trim();
  if (text.length < MIN_TEXT) { res.status(400).json({ ok: false, error: `Matn juda qisqa — kamida ${MIN_TEXT} belgi yozing.` }); return; }
  if (text.length > MAX_TEXT) { res.status(400).json({ ok: false, error: `Matn juda uzun — ${MAX_TEXT} belgidan oshmasin.` }); return; }

  const kind = Object.prototype.hasOwnProperty.call(KIND_LABEL, body.kind) ? body.kind : 'note';
  const section = String(body.section || 'Bosh sahifa').slice(0, 40);
  const image = parseDataUrl(body.image);
  if (body.image && !image) {
    res.status(400).json({ ok: false, error: "Rasmni qabul qilib bo'lmadi. Kichikroq rasm tanlang." });
    return;
  }

  /* 3) kunlik limit (5 ta) */
  const today = dayKey();
  const uid = String(user.id);
  let store = null;
  let used = 0;
  let left = LIMIT;
  try {
    store = await readStore();
    if (store) {
      const d = store.data;
      if (d.day !== today) { d.day = today; d.users = {}; }
      used = Number(d.users[uid] || 0) || 0;
      if (used >= LIMIT) {
        res.status(429).json({
          ok: false,
          code: 'limit',
          error: "Bugun uchun 5 ta murojaat yubordingiz. Ertaga qayta urinib ko'ring.",
          left: 0
        });
        return;
      }
    }
  } catch (e) {
    console.error('[feedback] limit o\'qilmadi:', e.message);
  }

  /* 4) admin chatga yuborish */
  const uname = user.username ? '@' + user.username : '—';
  const name = [user.first_name, user.last_name].filter(Boolean).join(' ') || '—';
  const caption =
    `<b>${KIND_LABEL[kind]}</b> · ONE\n` +
    `👤 ${esc(name)} (${esc(uname)})\n` +
    `🆔 <code>${esc(uid)}</code>\n` +
    `🧭 ${esc(section)} · ${esc(stamp())}\n` +
    `📊 Bugun: ${used + 1}/${LIMIT}\n\n` +
    `${esc(text)}`;

  let sent = false;
  try {
    sent = await sendTelegram(caption, image);
  } catch (e) {
    console.error('[feedback] yuborish xatosi:', e.message);
  }
  if (!sent) {
    res.status(502).json({ ok: false, error: "Xabar yuborilmadi. Keyinroq urinib ko'ring." });
    return;
  }

  /* 5) limitni yozish (yuborilgandan keyin) */
  if (store) {
    try {
      const d = store.data;
      if (d.day !== today) { d.day = today; d.users = {}; }
      d.users[uid] = (Number(d.users[uid] || 0) || 0) + 1;
      /* faqat oxirgi 2 kun ma'lumoti qoladi */
      left = Math.max(0, LIMIT - d.users[uid]);
      await writeStore(d, store.sha);
    } catch (e) {
      console.error('[feedback] limit yozilmadi:', e.message);
      left = Math.max(0, LIMIT - (used + 1));
    }
  } else {
    left = LIMIT - 1;
  }

  res.status(200).json({ ok: true, left });
};

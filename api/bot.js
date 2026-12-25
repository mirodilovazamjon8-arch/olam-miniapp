// /api/bot?sub=1 — Telegram majburiy obuna (@Oneapp_news) tekshiruvi.
//
// Mijoz (one-sub.js) `x-init-data` sarlavhasida Telegram WebApp initData yuboradi.
// Server: initData HMAC'ini bot tokeni bilan tekshiradi → getChatMember.
// Bot kanalda admin bo'lmasa Telegram "member list is inaccessible" qaytaradi —
// bunday holatda foydalanuvchini bloklamaymiz (fail-open), lekin sabab qaytariladi.
const crypto = require('crypto');

const BOT_TOKEN = (process.env.TELEGRAM_TOKEN || process.env.TELEGRAM_BOT_TOKEN || '').trim();
const CHANNEL = (process.env.SUB_CHANNEL || '@Oneapp_news').trim();
const CHANNEL_URL = (process.env.SUB_CHANNEL_URL || 'https://t.me/OneApp_News').trim();
const MAX_AGE = 86400; // initData 24 soat amal qiladi
const MEMBER = new Set(['creator', 'administrator', 'member']);

function verifyInitData(initData) {
  const raw = String(initData || '');
  if (!raw || !BOT_TOKEN) return null;
  let params;
  try { params = new URLSearchParams(raw); } catch { return null; }
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const dataCheckString = [...params.entries()]
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
  const calc = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');
  if (calc.length !== hash.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(calc, 'hex'), Buffer.from(hash, 'hex'))) return null;
  const authDate = Number(params.get('auth_date') || 0);
  if (!authDate || Date.now() / 1000 - authDate > MAX_AGE) return null;
  try { return { user: JSON.parse(params.get('user') || 'null'), authDate }; } catch { return null; }
}

async function getChatMember(userId) {
  const url = `https://api.telegram.org/bot${BOT_TOKEN}/getChatMember?chat_id=${encodeURIComponent(CHANNEL)}&user_id=${userId}`;
  const r = await fetch(url, { cache: 'no-store' });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) return { ok: false, error: j.description || `HTTP ${r.status}` };
  return { ok: true, member: j.result || {} };
}

module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store');
  const q = req.query || {};
  const want = String(q.sub || '') === '1';

  if (!want) {
    // Diagnostika: /api/bot → bot, kanal va admin holati
    let botAdmin = null;
    if (BOT_TOKEN) {
      const me = BOT_TOKEN.split(':')[0];
      const r = await getChatMember(me).catch(() => ({ ok: false, error: 'network' }));
      botAdmin = r.ok ? MEMBER.has((r.member || {}).status) || r.member.status === 'administrator' : false;
    }
    return res.status(200).json({ ok: true, channel: CHANNEL, channel_url: CHANNEL_URL, token_set: !!BOT_TOKEN, bot_admin: botAdmin });
  }

  const v = verifyInitData(req.headers['x-init-data']);
  if (!v || !v.user || !v.user.id) {
    // Telegram tashqarisida yoki initData eskirgan — mijoz o'zi qaror qiladi
    return res.status(401).json({ ok: false, member: false, reason: 'init' });
  }
  if (!BOT_TOKEN) return res.status(200).json({ ok: true, member: true, reason: 'no-token' });

  const uid = v.user.id;
  if (uid === 9034716064) return res.status(200).json({ ok: true, member: true, reason: 'owner' });

  const r = await getChatMember(uid).catch(() => ({ ok: false, error: 'network' }));
  if (!r.ok) {
    // Bot kanal admini emas yoki tarmoq xatosi → bloklamaymiz
    return res.status(200).json({ ok: true, member: true, reason: 'telegram', error: r.error });
  }
  const st = String((r.member || {}).status || '');
  const isMember = st === 'restricted' ? !!(r.member || {}).is_member : MEMBER.has(st);
  return res.status(200).json({ ok: true, member: isMember, status: st });
};

/* =====================================================================
   ONE BEKAT — progress (serverless)
   - initData HMAC-SHA256 bilan tekshiriladi (bot tokeni)
   - progress GitHub'dagi maxfiy "state" reposida, fayl: bekat.json
   - kalit: Telegram user_id
   So'rov:  POST /api/bekat  { initData, action: 'load' | 'save',
             level, coins, cleared:[...] }
   ===================================================================== */
const crypto = require('crypto');

const TOKEN = process.env.BOT_TOKEN || process.env.TELEGRAM_TOKEN || '';
const GH = process.env.GH_TOKEN || '';
const REPO = process.env.STATE_REPO || 'mirodilovazamjon8-arch/olam-mafia-state';
const FILE = 'bekat.json';
const MAX_USERS = 3000;

function verifyInitData(initData) {
  if (!initData || typeof initData !== 'string') return { ok: false, error: "initData yo'q" };
  let params;
  try { params = new URLSearchParams(initData); } catch (e) { return { ok: false, error: 'initData buzilgan' }; }
  const hash = params.get('hash') || '';
  if (!hash) return { ok: false, error: 'hash yo\'q' };
  params.delete('hash');
  const dataCheckString = [...params.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  const calc = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');
  const a = Buffer.from(calc, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { ok: false, error: 'Imzo mos emas' };
  /* amal qilish muddati (24 soat) */
  const authDate = Number(params.get('auth_date') || 0);
  if (authDate && Date.now() / 1000 - authDate > 86400) return { ok: false, error: "initData eskirgan" };
  let user = null;
  try { user = JSON.parse(params.get('user') || 'null'); } catch (e) {}
  if (!user || !user.id) return { ok: false, error: 'Foydalanuvchi topilmadi' };
  return { ok: true, user };
}

function ghHeaders() {
  return {
    Authorization: 'Bearer ' + GH,
    'User-Agent': 'one-bekat',
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json'
  };
}

async function readStore() {
  const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${FILE}`, { headers: ghHeaders() });
  if (r.status === 404) return { data: { users: {} }, sha: null };
  if (!r.ok) throw new Error("state o'qilmadi (" + r.status + ')');
  const j = await r.json();
  let data = {};
  try { data = JSON.parse(Buffer.from(j.content || '', 'base64').toString('utf8')); } catch (e) { data = {}; }
  if (!data || !data.users) data = { users: {} };
  return { data, sha: j.sha };
}

async function writeStore(data, sha) {
  const body = {
    message: 'bekat: progress yangilandi',
    content: Buffer.from(JSON.stringify(data)).toString('base64')
  };
  if (sha) body.sha = sha;
  const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${FILE}`, {
    method: 'PUT', headers: ghHeaders(), body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error('state yozilmadi (' + r.status + ')');
}

const clampInt = (v, a, b) => {
  const n = Math.round(Number(v) || 0);
  return n < a ? a : n > b ? b : n;
};

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST kerak' });
  if (!TOKEN) return res.status(503).json({ ok: false, error: 'Bot tokeni sozlanmagan' });
  if (!GH) return res.status(503).json({ ok: false, error: 'State saqlash sozlanmagan' });

  const body = req.body || {};
  const auth = verifyInitData(body.initData);
  if (!auth.ok) return res.status(401).json({ ok: false, error: auth.error });
  const uid = String(auth.user.id);

  try {
    const { data, sha } = await readStore();
    data.users = data.users || {};
    const prev = data.users[uid] || { level: 1, coins: 0, cleared: [] };

    if (body.action === 'save') {
      /* faqat oldinga: daraja va tangalar kamaymaydi (undo/shuffle xarajati bundan mustasno) */
      const level = Math.max(prev.level || 1, clampInt(body.level, 1, 200));
      const coins = clampInt(body.coins, 0, 1000000);
      const clearedSet = new Set((prev.cleared || []).concat([].concat(body.cleared || []).map((n) => clampInt(n, 1, 200))));
      const cleared = [...clearedSet].sort((a, b) => a - b).slice(0, 200);
      data.users[uid] = {
        n: String(auth.user.first_name || auth.user.username || 'Bekat').slice(0, 24),
        level, coins, cleared, t: Date.now()
      };
      /* fayl hajmini cheklaymiz: eng eski yozuvlarni o'chiramiz */
      const keys = Object.keys(data.users);
      if (keys.length > MAX_USERS) {
        keys.sort((a, b) => (data.users[a].t || 0) - (data.users[b].t || 0));
        keys.slice(0, keys.length - MAX_USERS).forEach((k) => { delete data.users[k]; });
      }
      try { await writeStore(data, sha); } catch (e) { /* yozilmasa ham javob qaytadi */ }
      return res.status(200).json({ ok: true, progress: data.users[uid] });
    }

    if (body.action === 'load') {
      return res.status(200).json({
        ok: true,
        progress: {
          level: prev.level || 1,
          coins: prev.coins || 0,
          cleared: prev.cleared || []
        }
      });
    }

    return res.status(400).json({ ok: false, error: "Noma'lum amal" });
  } catch (e) {
    console.error('[bekat] xato:', e.message);
    return res.status(500).json({ ok: false, error: 'Progress vaqtincha ishlamayapti' });
  }
};

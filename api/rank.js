/* =====================================================================
   ONE — haftalik reyting (real foydalanuvchilar)
   - initData HMAC-SHA256 bilan tekshiriladi (bot tokeni)
   - XP ma'lumoti GitHub'dagi maxfiy "state" reposida (STATE_REPO) saqlanadi
   - Pullik API yo'q, demo ishtirokchilar yo'q
   ===================================================================== */
const crypto = require('crypto');

const TOKEN = process.env.BOT_TOKEN || process.env.TELEGRAM_TOKEN || '';
const GH = process.env.GH_TOKEN || '';
const REPO = process.env.STATE_REPO || 'mirodilovazamjon8-arch/olam-mafia-state';
const FILE = 'rank.json';
const MAX_USERS = 300;

function verifyInitData(initData) {
  if (!initData || typeof initData !== 'string') return { ok: false, error: 'initData yo\'q' };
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
  try { user = JSON.parse(params.get('user') || 'null'); } catch (e) {}
  if (!user || !user.id) return { ok: false, error: 'Foydalanuvchi topilmadi' };
  return { ok: true, user };
}

function weekKey(d) {
  const t = d || new Date();
  const date = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date - yStart) / 86400000 + 1) / 7);
  return date.getUTCFullYear() + '-W' + String(week).padStart(2, '0');
}

function ghHeaders() {
  return {
    Authorization: 'Bearer ' + GH,
    'User-Agent': 'one-rank',
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json'
  };
}

async function readStore() {
  const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${FILE}`, { headers: ghHeaders() });
  if (r.status === 404) return { data: { week: weekKey(), users: {} }, sha: null };
  if (!r.ok) throw new Error('state o\'qilmadi (' + r.status + ')');
  const j = await r.json();
  let data = {};
  try { data = JSON.parse(Buffer.from(j.content || '', 'base64').toString('utf8')); } catch (e) { data = {}; }
  if (!data || !data.users) data = { week: weekKey(), users: {} };
  return { data, sha: j.sha };
}

async function writeStore(data, sha) {
  const body = {
    message: 'rank: ' + weekKey() + ' yangilandi',
    content: Buffer.from(JSON.stringify(data)).toString('base64')
  };
  if (sha) body.sha = sha;
  const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${FILE}`, {
    method: 'PUT', headers: ghHeaders(), body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error('state yozilmadi (' + r.status + ')');
}

function displayName(u) {
  const first = String(u.first_name || '').trim();
  const last = String(u.last_name || '').trim();
  if (!first) return 'O\'quvchi';
  return last ? first + ' ' + last.slice(0, 1).toUpperCase() + '.' : first;
}

function rowsOf(data, meId) {
  const wk = weekKey();
  const arr = Object.keys(data.users || {})
    .map((id) => {
      const u = data.users[id];
      return { id, name: u.n || 'O\'quvchi', xp: u.w === wk ? (u.xp || 0) : 0, me: String(id) === String(meId) };
    })
    .filter((u) => u.xp > 0)
    .sort((a, b) => b.xp - a.xp);
  return arr.slice(0, 50);
}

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
  const week = weekKey();

  try {
    const { data, sha } = await readStore();
    if (data.week !== week) {           /* yangi hafta — eski natijalar nolga */
      data.week = week;
      Object.keys(data.users || {}).forEach((k) => { data.users[k].w = week; data.users[k].xp = 0; });
    }
    data.users = data.users || {};

    if (body.action === 'submit') {
      const xp = Math.max(0, Math.min(100000, Math.round(Number(body.xp) || 0)));
      const prev = data.users[uid];
      const keep = prev && prev.w === week ? (prev.xp || 0) : 0;
      data.users[uid] = { n: displayName(auth.user), w: week, xp: Math.max(keep, xp), t: Date.now() };
      /* fayl hajmini cheklaymiz */
      const keys = Object.keys(data.users);
      if (keys.length > MAX_USERS) {
        keys.sort((a, b) => (data.users[b].xp || 0) - (data.users[a].xp || 0));
        keys.slice(MAX_USERS).forEach((k) => { delete data.users[k]; });
      }
      try { await writeStore(data, sha); } catch (e) { /* yozilmasa ham reyting qaytadi */ }
    }

    const rows = rowsOf(data, uid);
    const myIndex = rows.map((r) => r.me).indexOf(true);
    return res.status(200).json({
      ok: true,
      week,
      rows,
      me: myIndex >= 0 ? { rank: myIndex + 1, xp: rows[myIndex].xp } : { rank: 0, xp: 0 },
      total: rows.length
    });
  } catch (e) {
    console.error('[rank] xato:', e.message);
    return res.status(500).json({ ok: false, error: 'Reyting vaqtincha ishlamayapti' });
  }
};

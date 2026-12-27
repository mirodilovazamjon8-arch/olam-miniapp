// Fikr-mulohaza qabul qilish. TELEGRAM_TOKEN + FEEDBACK_CHAT_ID sozlangansa — botga yuboradi.
// Xavfsizlik: IP bo'yicha daqiqada 5 ta so'rov, maydonlar uzunligi cheklangan (spam to'sig'i).
const HITS = new Map();          // ip -> [timestamp]
const LIMIT = 5, WINDOW = 60e3, MAX_TEXT = 800;
const clip = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);

function allowed(ip, now) {
  const list = (HITS.get(ip) || []).filter((t) => now - t < WINDOW);
  if (list.length >= LIMIT) { HITS.set(ip, list); return false; }
  list.push(now); HITS.set(ip, list);
  if (HITS.size > 5000) HITS.clear();
  return true;
}

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ ok: false }); return; }
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim()
    || (req.socket && req.socket.remoteAddress) || 'unknown';
  if (!allowed(ip, Date.now())) { res.status(429).json({ ok: false, error: 'limit' }); return; }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const token = process.env.TELEGRAM_TOKEN;
    const chat = process.env.FEEDBACK_CHAT_ID;
    if (token && chat) {
      const text = `📩 One fikr-mulohaza\nBo'lim: ${clip(body.section, 40) || '-'}`
        + `\nTuri: ${clip(body.kind, 40) || '-'}\n${clip(body.text, MAX_TEXT) || ''}`;
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chat, text }),
      });
    }
    res.status(200).json({ ok: true, id: String(Date.now()) });
  } catch (e) {
    res.status(200).json({ ok: true, id: String(Date.now()) });
  }
};

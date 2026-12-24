// One — ilovaga kirgan foydalanuvchini egasiga xabar qilish (faqat shaxsiy chatga).
module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ ok: false }); return; }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const u = body.user || {};
    if (!u.id) { res.status(200).json({ ok: true }); return; }
    const token = process.env.TELEGRAM_TOKEN;
    const chat = process.env.FEEDBACK_CHAT_ID;
    if (token && chat) {
      const name = [u.first, u.last].filter(Boolean).join(' ') || '—';
      const text = `🆕 One — yangi foydalanuvchi\nID: ${u.id}\nIsm: ${name}\nUsername: ${u.username ? '@' + u.username : '—'}\nTil: ${u.lang || '—'}\nSana: ${new Date().toISOString().slice(0, 10)}`;
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chat, text }),
      });
    }
    res.status(200).json({ ok: true });
  } catch (e) {
    res.status(200).json({ ok: true });
  }
};

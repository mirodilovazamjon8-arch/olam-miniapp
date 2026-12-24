// Fikr-mulohaza qabul qilish. TELEGRAM_TOKEN + FEEDBACK_CHAT_ID sozlangansa — botga yuboradi.
module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ ok: false }); return; }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const token = process.env.TELEGRAM_TOKEN;
    const chat = process.env.FEEDBACK_CHAT_ID;
    if (token && chat) {
      const text = `📩 Olam fikr-mulohaza\nBo'lim: ${body.section || '-'}\nTuri: ${body.kind || '-'}\n${body.text || ''}`;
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

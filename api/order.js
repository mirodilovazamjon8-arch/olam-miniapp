// /api/order — ONE STORE buyurtmasi. initData HMAC tekshiriladi, narx faqat serverdan.
// Env: TELEGRAM_TOKEN (majburiy), ORDER_CHAT_ID (ixtiyoriy, default — egasi).
const crypto = require('crypto');

const TOKEN = (process.env.TELEGRAM_TOKEN || '').trim();
const OWNER = String(process.env.ORDER_CHAT_ID || process.env.FEEDBACK_CHAT_ID || '9034716064').trim();
const MAX_AGE = 86400;
const LIMIT = 30;

// Narxlar faqat shu yerdan — mijoz yuborgan narxga ishonilmaydi
const PRODUCTS = {
  1: ["Qizil ko‘ylak", 890000], 2: ["Qora ko‘ylak", 750000],
  3: ["Krem ko‘ylak", 820000], 4: ["Pushti ko‘ylak", 690000],
  5: ["Qora sumka", 450000], 6: ["Oq sumka", 420000],
  7: ["Kumush ko‘ylak", 990000], 8: ["Zumrad ko‘ylak", 940000],
  9: ["Ko‘k palto", 1350000], 10: ["Jigarrang palto", 1290000],
  11: ["Oq futbolka", 180000], 12: ["Qora futbolka", 180000],
  13: ["Binafsha ko‘ylak", 860000], 14: ["Jigarrang sumka", 480000],
};

function verify(initData) {
  const raw = String(initData || '');
  if (!raw || !TOKEN) return null;
  let p; try { p = new URLSearchParams(raw); } catch { return null; }
  const hash = p.get('hash'); if (!hash) return null;
  p.delete('hash');
  const check = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  const calc = crypto.createHmac('sha256', secret).update(check).digest('hex');
  if (calc.length !== hash.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(calc, 'hex'), Buffer.from(hash, 'hex'))) return null;
  const age = Number(p.get('auth_date'));
  if (!age || Date.now() / 1000 - age > MAX_AGE) return null;
  try { return JSON.parse(p.get('user') || '{}'); } catch { return null; }
}

const clip = (v, n) => String(v == null ? '' : v).trim().slice(0, n);

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ ok: false, error: 'method' }); return; }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const user = verify(body.initData);
    if (!user || !user.id) return res.status(401).json({ ok: false, error: 'init' });

    const cart = Array.isArray(body.cart) ? body.cart : [];
    const name = clip(body.name, 60), phone = clip(body.phone, 20), address = clip(body.address, 200);
    if (!cart.length || cart.length > LIMIT || !name || !phone || !address)
      return res.status(400).json({ ok: false, error: 'data' });

    let total = 0, lines = [];
    for (const it of cart) {
      const row = PRODUCTS[Number(it && it.id)];
      if (!row) return res.status(400).json({ ok: false, error: 'product' });
      const [title, price] = row;
      const size = clip(it.size, 3) || '-';
      total += price;
      lines.push(`• ${title} (${size}) — ${price.toLocaleString('ru-RU')} so‘m`);
    }
    const text = [
      '🛍 Yangi buyurtma — ONE STORE',
      ...lines,
      `Jami: ${total.toLocaleString('ru-RU')} so‘m`,
      `Ism: ${name}`, `Tel: ${phone}`, `Manzil: ${address}`,
      `Telegram: ${user.username ? '@' + user.username : user.id}`,
    ].join('\n');

    const r = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: OWNER, text }),
    });
    if (!r.ok) { const t = await r.text().catch(() => ''); return res.status(502).json({ ok: false, error: 'tg', detail: t.slice(0, 120) }); }
    return res.status(200).json({ ok: true, total });
  } catch (e) {
    return res.status(400).json({ ok: false, error: 'bad' });
  }
};

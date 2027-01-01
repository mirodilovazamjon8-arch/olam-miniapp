/* =====================================================================
   ONE STIKER — server tomoni (Vercel serverless)
   Telegram Bot API: uploadStickerFile / createNewStickerSet / addStickerToSet
   Bot tokeni FAQAT shu yerda (env: BOT_TOKEN) turadi.
   initData har so'rovda HMAC-SHA256 bilan tekshiriladi.
   ===================================================================== */
const crypto = require('crypto');

const TOKEN = process.env.BOT_TOKEN || process.env.TELEGRAM_TOKEN || '';
const API = (m) => `https://api.telegram.org/bot${TOKEN}/${m}`;
const MAX_TOTAL = 4 * 1024 * 1024; // 4 MB (Vercel limiti)

function verifyInitData(initData) {
  if (!initData || typeof initData !== 'string') return { ok: false, error: 'initData yo\'q' };
  let params;
  try {
    params = new URLSearchParams(initData);
  } catch (e) {
    return { ok: false, error: 'initData buzilgan' };
  }
  const hash = params.get('hash') || '';
  params.delete('hash');
  const dataCheckString = [...params.entries()]
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  const calc = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');
  const a = Buffer.from(calc, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, error: 'Imzo mos emas (initData)' };
  }
  // auth_date 24 soatdan eski bo'lmasin
  const authDate = Number(params.get('auth_date') || 0);
  if (!authDate || Date.now() / 1000 - authDate > 86400) {
    return { ok: false, error: 'Sessiya eskirgan, qaytadan oching' };
  }
  let user = null;
  try { user = JSON.parse(params.get('user') || 'null'); } catch (e) {}
  if (!user || !user.id) return { ok: false, error: 'Foydalanuvchi topilmadi' };
  return { ok: true, user };
}

const CALLS = [];
function logCall(method, ok, info) {
  const line = `[tg] ${method} ok=${ok} ${info || ''}`.trim();
  CALLS.push(line);
  console.log(line);
}

async function tg(method, payload) {
  let r;
  try {
    r = await fetch(API(method), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (e) {
    logCall(method, false, 'network: ' + String(e.message || e));
    throw new Error(`${method}: tarmoq xatosi (${String(e.message || e)})`);
  }
  const j = await r.json().catch(() => ({ ok: false, description: 'javob o\'qilmadi' }));
  if (!j.ok) {
    logCall(method, false, `http=${r.status} description="${j.description || 'xato'}" code=${j.error_code || ''}`);
    const err = new Error(`${method}: ${j.description || 'xato'}`);
    err.tg = j.description || '';
    err.code = j.error_code || 0;
    throw err;
  }
  logCall(method, true, method === 'sendMessage' || method === 'sendSticker' ? `chat=${payload.chat_id}` : '');
  return j.result;
}

async function tgUpload(userId, dataUrl, format) {
  const m = /^data:([^;]+);base64,(.+)$/.exec(String(dataUrl || ''));
  if (!m) throw new Error('Rasm formati noto\'g\'ri');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 900 * 1024) throw new Error('Rasm juda katta (900 KB dan oshmasin)');
  const ext = format === 'video' ? 'webm' : (m[1].indexOf('webp') > -1 ? 'webp' : 'png');
  const form = new FormData();
  form.append('user_id', String(userId));
  form.append('sticker_format', format);
  form.append('sticker', new Blob([buf], { type: m[1] }), `s.${ext}`);
  const r = await fetch(API('uploadStickerFile'), { method: 'POST', body: form });
  const j = await r.json().catch(() => ({ ok: false, description: 'yuklash xatosi' }));
  if (!j.ok) {
    logCall('uploadStickerFile', false, `http=${r.status} description="${j.description || 'xato'}"`);
    throw new Error('uploadStickerFile: ' + (j.description || 'xato'));
  }
  logCall('uploadStickerFile', true, `${Math.round(buf.length / 1024)}KB ${ext}`);
  return j.result.file_id;
}

function slugify(title) {
  const map = {
    'o‘': 'o', 'o\'': 'o', 'g‘': 'g', 'g\'': 'g', 'ş': 's', 'ç': 'c', 'ñ': 'n',
    'ʻ': '', '’': '', '‘': ''
  };
  let s = String(title || 'one').toLowerCase();
  Object.keys(map).forEach((k) => { s = s.split(k).join(map[k]); });
  s = s.replace(/@\S+/g, ' ').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
  return s || 'one_pack';
}


async function main(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST kerak' });
  if (!TOKEN) {
    return res.status(503).json({
      ok: false,
      error: 'Bot tokeni sozlanmagan',
      hint: 'Vercel → olam-miniapp → Settings → Environment Variables → BOT_TOKEN qo\'shing va redeploy qiling.'
    });
  }

  CALLS.length = 0;
  const body = req.body || {};
  if (body.action === 'info') {
    try {
      const me = await tg('getMe', {});
      return res.status(200).json({ ok: true, id: me.id, username: me.username, name: me.first_name, canJoin: me.can_join_groups });
    } catch (e) {
      return res.status(400).json({ ok: false, error: String(e.message || e) });
    }
  }
  const auth = verifyInitData(body.initData);
  if (!auth.ok) return res.status(401).json({ ok: false, error: auth.error });
  const userId = auth.user.id;

  const action = body.action === 'add' ? 'add' : 'create';
  const format = body.type === 'video' ? 'video' : 'static';
  const stickerType = body.type === 'emoji' ? 'custom_emoji' : 'regular';
  const items = Array.isArray(body.items) ? body.items : [];
  if (!items.length) return res.status(400).json({ ok: false, error: 'Rasm yo\'q' });

  const total = items.reduce((s, it) => s + String(it.dataUrl || '').length, 0);
  if (total > MAX_TOTAL) {
    return res.status(413).json({ ok: false, error: 'Juda ko\'p rasm — bo\'lib yuboring' });
  }

  try {
    const me = await tg('getMe', {});
    const botUsername = me.username || 'OnesuperApp';

    // diqqat: Telegram to'plam ostida bot nomini (@onesuperapp) O'ZI ko'rsatadi,
    // shuning uchun sarlavhaga qo'shimcha yozilmaydi — takror bo'lmasin.
    let title = String(body.title || 'ONE to\'plam').replace(/\s*@\S+\s*$/, '').trim().slice(0, 64) || 'ONE to\'plam';

    let setName = body.setName && /^[A-Za-z0-9_]{3,64}$/.test(body.setName) ? body.setName : '';
    if (action === 'create') {
      // nom takrorlanmasligi uchun qisqa tasodifiy qo'shimcha
      const base = slugify(title).slice(0, 40);
      const rnd = Math.random().toString(36).slice(2, 6);
      setName = `${base}_${rnd}_by_${botUsername}`.slice(0, 64);
    }
    if (!setName) return res.status(400).json({ ok: false, error: 'To\'plam nomi yo\'q' });

    // 1) fayllarni yuklash
    const stickers = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const fileId = await tgUpload(userId, it.dataUrl, format);
      stickers.push({
        sticker: fileId,
        format,
        emoji_list: [String(it.emoji || '😀').slice(0, 2) || '😀']
      });
    }

    // 2) to'plam yaratish / mavjudiga qo'shish
    if (action === 'create') {
      await tg('createNewStickerSet', {
        user_id: userId,
        name: setName,
        title,
        sticker_format: format,
        sticker_type: stickerType,
        stickers: JSON.stringify(stickers)
      });
    } else {
      for (const s of stickers) {
        await tg('addStickerToSet', { user_id: userId, name: setName, sticker: JSON.stringify(s) });
      }
    }

    // 3) bot chatiga "qo'shish" xabari
    const isEmoji = stickerType === 'custom_emoji';
    const link = `https://t.me/${isEmoji ? 'addemoji' : 'addstickers'}/${setName}`;
    const text = action === 'create'
      ? `✅ «${title}» tayyor!\n\n${stickers.length} ta ${isEmoji ? 'emoji' : 'stiker'} qo'shildi. Pastdagi tugma bilan Telegram'ga qo'shing.`
      : `➕ «${title}» to'plamiga ${stickers.length} ta yangi ${isEmoji ? 'emoji' : 'stiker'} qo'shildi.`;

    // stikerning o'zini chatga yuboramiz (avatar/emblem ko'rinishida)
    try {
      if (stickers.length) {
        await tg('sendSticker', { chat_id: userId, sticker: stickers[0].sticker });
      }
    } catch (e) {
      console.error('[sticker] sendSticker xatosi:', e.message);
    }

    await tg('sendMessage', {
      chat_id: userId,
      text,
      disable_web_page_preview: true,
      reply_markup: {
        inline_keyboard: [[{ text: isEmoji ? '😎 Emojini qo\'shish' : '📦 To\'plamni qo\'shish', url: link }]]
      }
    });

    return res.status(200).json({
      ok: true,
      name: setName,
      title,
      link,
      botUsername,
      added: stickers.length,
      action,
      callLog: CALLS
    });
  } catch (e) {
    console.error('[sticker] FAIL', e.message, '| calls:', CALLS.join(' | '));
    return res.status(400).json({
      ok: false,
      error: String(e.message || e).slice(0, 300),
      tg: e.tg || null,
      logs: CALLS
    });
  }
}

module.exports = main;

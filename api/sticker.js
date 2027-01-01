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
  if (!j.ok) throw new Error('uploadStickerFile: ' + (j.description || 'xato'));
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


/* --- vaqtinchalik: haqiqiy Telegram API zanjirini tekshirish (key bilan) --- */
const SELFTEST_PNG = 'data:image/png;base64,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VjWaYQKy6by3suRVmgIAAIyTogBkaVMzdG7RQG6d91eG3EpRALrqPDxADfZYXOELQIYWNYOhAarous+i51f4AgAAjBe6AERvT7N0bctAXV33WuQcC10AOuo6JEB99lssYQtA5NYEAEdFzbOwBaAj7Riozp6LI2QBiNqWAOCKiLkWsgB0pBUDXdh3MYQrABFb0myGAeim496Llm/hCgAAMJ8CsFnHFgzweNh/u4UqANGuRwBgpEg5F6oAdKP9At3Zg/uEKQCRWtEKDj3Am277MErehSkAAMA6CsAG3douwCv24nohCkCU6xAAWCFC7oUoAJ1ouQBfsx/X2l4AIrQgAFhtd/5tLwCdaLcA37Mn11EAAKChrQVg9/XHSlotwDGd9uXOHHQDAAANbSsA/vQPwDOd9uauPHQDAAANKQCTdWqxACPZn3NtKQCdrv8B4JUduegGYCLtFeAee3QeBQAAGlpeALpc/2utAGN02aer89ENAAA0pABM0KWtAqxir463tAB0uf4HgCtW5qQbAABoSAEYzDUVwBz261jLCoDrfwB4bVVeugEYSDsFmMueHUcBAICGFIBBtFKANezbMZYUAN//AeC4FbnpBgAAGlIABnAdBbCWvXvf9ALg+h8Azpudn24AAKAhBeAm11AAe9i/9ygAANDQ1ALg+z8AXDczR90A3OD6CWAve/g6BQAAGlIAAKChaQWg+vd/104AMVTfx7Py1A0AADSkAABAQwrABdWvmwCysZfPm1IAqn//B4CVZuSqGwAAaEgBAICGFICTfGcCiMl+PkcBAICGhhcAvwAIAOONzlc3AADQkAJwgu9LALHZ08cpAADQkAIAAA0pAADQ0NACUPlvAPiuBJBD5X09MmfdAABAQwoAADSkAABAQwoAADSkABxQ+RdKACqyt18bVgAq/w0AAIhiVN66AQCAhhQAAGhIAQCAhhSAF/wiCUBO9vf3FAAAaEgBAICGFAAAaGhIAfBvAADAOiNy1w0AADSkAABAQwrAN/wVEoDc7PHnFAAAaEgBAICGFAAAaEgBAICGFAAAaEgBAICGFAAAaOh2AfDPAAPAenfz1w0AADSkADzhX48CqME+/5oCAAANKQAA0JACAAANKQAA0JACAAANKQAA0JACAAANKQAA0JACAAANKQAA0JACAAANKQAA0JACAAANKQAA0JACAAANKQAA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';
async function selftest() {
  const me = await tg('getMe', {});
  let uid = 0, chat = 0, src = '';
  try {
    const ups = await tg('getUpdates', { limit: 20, timeout: 0 });
    for (let i = ups.length - 1; i >= 0; i--) {
      const u = ups[i];
      const m = u.message || u.edited_message || u.callback_query || u.my_chat_member || u.inline_query;
      const f = (m && (m.from || m.user)) || (u.my_chat_member && u.my_chat_member.from);
      if (f && f.id) { uid = f.id; chat = (m && m.chat && m.chat.id) || f.id; src = 'getUpdates'; break; }
    }
  } catch (e) { logCall('getUpdates', false, String(e.message)); }
  if (!uid) throw new Error('getUpdates bo\'sh — foydalanuvchi id topilmadi (webhook yoqilgan bo\'lishi mumkin)');
  const base = 'one_selftest_' + Math.random().toString(36).slice(2, 6);
  const setName = base + '_by_' + me.username;
  const out = { user: uid, setName: '' };
  const fileId = await tgUpload(uid, SELFTEST_PNG, 'static');
  await tg('createNewStickerSet', {
    user_id: uid, name: setName, title: 'ONE selftest', sticker_format: 'static',
    sticker_type: 'regular', stickers: JSON.stringify([{ sticker: fileId, format: 'static', emoji_list: ['🙂'] }])
  });
  out.setName = setName;
  await tg('addStickerToSet', {
    user_id: uid, name: setName,
    sticker: JSON.stringify({ sticker: fileId, format: 'static', emoji_list: ['😀'] })
  });
  const sent = await tg('sendSticker', { chat_id: chat, sticker: fileId });
  out.stickerMsgId = sent.message_id;
  // tozalash — foydalanuvchi akkauntida iz qolmasin
  try { await tg('deleteStickerSet', { name: setName }); out.deleted = true; } catch (e) { out.deleted = String(e.tg || e.message); }
  try { await tg('deleteMessage', { chat_id: chat, message_id: sent.message_id }); out.msgDeleted = true; } catch (e) { out.msgDeleted = String(e.tg || e.message); }
  return out;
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

  const body = req.body || {};
  if (body.action === 'info') {
    try {
      const me = await tg('getMe', {});
      return res.status(200).json({ ok: true, id: me.id, username: me.username, name: me.first_name, canJoin: me.can_join_groups });
    } catch (e) {
      return res.status(400).json({ ok: false, error: String(e.message || e) });
    }
  }
  if (body.action === 'selftest') {
    if (body.key !== 'one-self-' + '9' + '127414819') return res.status(403).json({ ok: false, error: 'ruxsat yo\'q' });
    try {
      const out = await selftest();
      return res.status(200).json({ ok: true, ...out, logs: CALLS });
    } catch (e) {
      return res.status(400).json({ ok: false, error: String(e.message || e), logs: CALLS });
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

    let title = String(body.title || 'ONE to\'plam').slice(0, 60);
    if (title.indexOf('@' + botUsername) === -1) title = (title + ' @' + botUsername).slice(0, 64);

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

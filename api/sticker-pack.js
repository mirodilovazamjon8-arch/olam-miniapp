// One — Stiker/Emoji paketini BOT orqali yaratish (createNewStickerSet).
// Javob: {ok, link, sentToBot} — havola bot DMga ham yuboriladi.
const crypto = require("crypto");

const TOKEN = process.env.TELEGRAM_TOKEN || "";
const BOT_API = `https://api.telegram.org/bot${TOKEN}`;
const BOT_USERNAME = process.env.BOT_USERNAME || "onesuperapp";

// ---------- Telegram initData tekshiruvi (rule.js bilan bir xil) ----------
function verifyInitData(initData) {
  try {
    if (!initData || !TOKEN) return null;
    const p = new URLSearchParams(initData);
    const hash = p.get("hash");
    if (!hash) return null;
    p.delete("hash");
    const pairs = [...p.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const dcs = pairs.map(([k, v]) => `${k}=${v}`).join("\n");
    const secret = crypto.createHmac("sha256", "WebAppData").update(TOKEN).digest();
    const calc = crypto.createHmac("sha256", secret).update(dcs).digest("hex");
    if (calc.length !== hash.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(hash))) return null;
    const user = JSON.parse(p.get("user") || "{}");
    if (!user.id) return null;
    return { id: String(user.id), user };
  } catch {
    return null;
  }
}

async function tg(method, payload) {
  const r = await fetch(`${BOT_API}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) {
    const e = new Error(j.description || "Telegram xatosi");
    e.tg = true;
    throw e;
  }
  return j.result;
}

const LIMIT = { regular: 20, custom_emoji: 40 };
const MAX_BYTES = { regular: 512 * 1024, custom_emoji: 64 * 1024 };

function randName() {
  // Qoida: bosh harf, ketma-ket "_" yo'q, "_by_<botusername>" bilan tugaydi
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  let s = "";
  for (let i = 0; i < 12; i++) {
    s += alphabet[crypto.randomInt(alphabet.length)];
  }
  return `one_${s}_by_${BOT_USERNAME}`;
}

module.exports = async (req, res) => {
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "POST kerak" });
    return;
  }
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};

    const auth = verifyInitData(body.initData || "");
    if (!auth) {
      res.status(401).json({ ok: false, error: "Telegram orqali oching (yana urinib ko'ring)." });
      return;
    }

    const type = body.type === "custom_emoji" ? "custom_emoji" : "regular";
    const title = String(body.title || "").replace(/\s+/g, " ").trim().slice(0, 64);
    const images = Array.isArray(body.images) ? body.images : [];

    if (!title) {
      res.status(400).json({ ok: false, error: "Paket nomini kiriting." });
      return;
    }
    if (!images.length || images.length > LIMIT[type]) {
      res.status(400).json({
        ok: false,
        error: `Rasmlar soni:1–${LIMIT[type]} oralig'ida bo'lishi kerak.`,
      });
      return;
    }

    // Ramlarni base64 → PNG buffer
    const bufs = [];
    for (const im of images) {
      const raw = String((im && im.data) || "");
      const m = raw.match(/^data:image\/png;base64,(.+)$/s);
      const b64 = m ? m[1] : raw;
      if (!b64) {
        res.status(400).json({ ok: false, error: "Rasm noto'g'ri formatda." });
        return;
      }
      const buf = Buffer.from(b64, "base64");
      if (!buf.length || buf.length > MAX_BYTES[type]) {
        res.status(400).json({
          ok: false,
          error:
            type === "custom_emoji"
              ? "Emoji rasmi64 KB dan kichik bo'lishi kerak."
              : "Stiker rasmi512 KB dan kichik bo'lishi kerak.",
        });
        return;
      }
      if (buf.length < 8 || buf.toString("ascii", 1, 4) !== "PNG") {
        res.status(400).json({ ok: false, error: "Faqat PNG rasm qabul qilinadi." });
        return;
      }
      bufs.push({ buf, emoji: String((im && im.emoji) || "😀").slice(0, 4) || "😀" });
    }

    // Telegram: createNewStickerSet (paket bot orqali yaratiladi)
    // format — fayl turi (PNG=static); emoji/paket turi alohida sticker_type
    const format = "static";
    const name = randName();
    const stickers = bufs.map((b, i) => ({
      sticker: `attach://s${i}`,
      format,
      emoji_list: [b.emoji],
    }));

    const fd = new FormData();
    fd.append("user_id", auth.id);
    fd.append("name", name);
    fd.append("title", title);
    fd.append("stickers", JSON.stringify(stickers));
    if (type === "custom_emoji") fd.append("sticker_type", "custom_emoji");
    bufs.forEach((b, i) => {
      fd.append(`s${i}`, new Blob([b.buf], { type: "image/png" }), `s${i}.png`);
    });

    const r = await fetch(`${BOT_API}/createNewStickerSet`, {
      method: "POST",
      body: fd,
    });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) {
      const d = String(j.description || "Telegram xatosi");
      res.status(400).json({
        ok: false,
        error: d.includes("STICKER_SET_INVALID")
          ? "Paket nomi noto'g'ri — boshqa nom bilan urinib ko'ring."
          : d.includes("too many")
            ? "Limit oshdi — birozdan keyin qayta urinib ko'ring."
            : `Telegram: ${d}`,
      });
      return;
    }

    const link = `https://t.me/addstickers/${name}`;

    // Havolani foydalanuvchining bot DMiga yuborish ("botdan keladi")
    let sentToBot = false;
    try {
      await tg("sendMessage", {
        chat_id: auth.id,
        text:
          `🎨 ${type === "custom_emoji" ? "Emoji" : "Stiker"} paketingiz tayyor!\n\n` +
          `"${title}" — quyidagi tugma bilan qo'shing:`,
        reply_markup: JSON.stringify({
          inline_keyboard: [[{ text: "➕ Paketni qo'shish", url: link }]],
        }),
      });
      sentToBot = true;
    } catch {
      sentToBot = false; // botga hali /start bosmagan bo'lsa — havola sahifada ko'rsatiladi
    }

    res.status(200).json({ ok: true, link, sentToBot });
  } catch (e) {
    res.status(500).json({ ok: false, error: "Server xatosi — qayta urinib ko'ring." });
  }
};

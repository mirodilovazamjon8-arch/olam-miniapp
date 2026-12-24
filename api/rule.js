// One — Sovg'a ruletkasi: REAL rejim (kunlik1 marta), baza — maxfiy GitHub repo rule.json
// initData HMAC tekshiruvi (Telegram WebApp) + GH_TOKEN/STATE_REPO bilan saqlash.
const crypto = require("crypto");

const TOKEN = process.env.TELEGRAM_TOKEN || "";
const GH_TOKEN = process.env.GH_TOKEN || "";
const STATE_REPO = process.env.STATE_REPO || ""; // masalan: user/olam-mafia-state
const FILE = "rule.json";
const API_ROOT = STATE_REPO
  ? `https://api.github.com/repos/${STATE_REPO}/contents/${FILE}`
  : "";

const MEM = { users: {} }; // dev (env yo'q)
let SHA = null; // oxirgi fayl sha (cache)

// Server jadvali (faqat coin sovg'alar — haqiqiy pul bilan)
const TIERS = {
  free: { cost: 0, items: [[5, 4000], [10, 3000], [20, 1800], [50, 800], [100, 350], [500, 50]] },
  t10: { cost: 10, items: [[5, 4800], [10, 3000], [15, 1400], [20, 650], [50, 150]] },
  t50: { cost: 50, items: [[20, 4500], [40, 2800], [60, 1500], [100, 870], [200, 300]] },
  t100: { cost: 100, items: [[40, 4600], [70, 2800], [120, 1400], [200, 750], [400, 300], [1000, 50]] },
};

const RULES = { daily: 5, game: 2, ref: 30, refDays: 3, gameCap: 20, refPerDay: 5 };

const tz = (ms) => new Date(ms + 5 * 3600e3); // UTC+5
const todayStr = (ms = Date.now()) => tz(ms).toISOString().slice(0, 10);
function nextFreeMs(ms = Date.now()) {
  const d = tz(ms);
  const utcMidnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
  return utcMidnight - 5 * 3600e3;
}
function weekKey(ms = Date.now()) {
  const d = tz(ms);
  const day = (d.getUTCDay() + 6) % 7; // dushanba=0
  return todayStr(ms - day * 86400e3);
}
function weekResetMs(ms = Date.now()) {
  const d = tz(ms);
  const day = (d.getUTCDay() + 6) % 7;
  const utcMonday = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day + 7);
  return utcMonday - 5 * 3600e3;
}

function tiersOut() {
  const out = {};
  for (const [k, v] of Object.entries(TIERS)) {
    out[k] = {
      cost: v.cost,
      items: v.items.map(([c, w]) => ({ k: "c" + c, c, w })),
    };
  }
  return out;
}

// ---------- Telegram initData tekshiruvi ----------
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
    const ok = crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(hash));
    if (!ok) return null;
    const user = JSON.parse(p.get("user") || "{}");
    if (!user.id) return null;
    return { id: String(user.id), user };
  } catch {
    return null;
  }
}

// ---------- Baza (maxfiy GitHub repo) ----------
function gh(method, payload) {
  const data = payload == null ? null : JSON.stringify(payload);
  return fetch(API_ROOT, {
    method,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/vnd.github+json",
      Authorization: `token ${GH_TOKEN}`,
      "User-Agent": "olam-rule",
    },
    body: data,
  }).then(async (r) => {
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const e = new Error("gh " + r.status);
      e.status = r.status;
      throw e;
    }
    return j;
  });
}

async function loadDb() {
  if (!GH_TOKEN || !STATE_REPO) return MEM;
  try {
    const d = await gh("GET");
    SHA = d.sha || null;
    const text = Buffer.from(d.content || "", "base64").toString("utf-8");
    const db = JSON.parse(text || "{}");
    if (!db.users) db.users = {};
    return db;
  } catch (e) {
    if (e.status === 404) {
      SHA = null;
      return { users: {} };
    }
    throw e; // server xatosi — yozmaslik kerak
  }
}

async function saveDb(db) {
  if (!GH_TOKEN || !STATE_REPO) {
    MEM.users = db.users;
    return;
  }
  const content = Buffer.from(JSON.stringify(db), "utf-8").toString("base64");
  const put = (sha) => {
    const body = { message: `rule ${Date.now()}`, content };
    if (sha) body.sha = sha;
    return gh("PUT", body);
  };
  try {
    const d = await put(SHA);
    SHA = (d.content && d.content.sha) || SHA;
  } catch (e) {
    if (e.status === 409) {
      const meta = await gh("GET");
      SHA = meta.sha;
      const d = await put(SHA);
      SHA = (d.content && d.content.sha) || SHA;
    } else if (e.status === 404 && SHA == null) {
      const d = await put(null);
      SHA = (d.content && d.content.sha) || SHA;
    } else {
      throw e;
    }
  }
}

// ---------- Yordamchilar ----------
function meOut(u, now) {
  const today = todayStr(now);
  return {
    coins: u.coins || 0,
    freeOk: (u.lastSpin || "") !== today,
    nextFree: nextFreeMs(now),
    earned: u.earned || 0,
    week: u.week || 0,
    spins: u.spins || 0,
    refs: { pending: 0, paid: 0 },
    now,
    frozen: false,
  };
}

function ensureUser(db, uid, name) {
  let u = db.users[uid];
  if (!u) {
    u = {
      coins: 0,
      spins: 0,
      earned: 0,
      week: 0,
      weekKey: weekKey(),
      lastSpin: "",
      log: [],
      name: name || "",
    };
    db.users[uid] = u;
  }
  if (u.weekKey !== weekKey()) {
    u.weekKey = weekKey();
    u.week = 0;
  }
  if (name && !u.name) u.name = name;
  return u;
}

function pickTier(tier) {
  const t = TIERS[tier];
  if (!t) return null;
  const tot = t.items.reduce((s, [, w]) => s + w, 0);
  let r = crypto.randomInt(tot);
  for (const [c, w] of t.items) {
    r -= w;
    if (r < 0) return c;
  }
  return t.items[t.items.length - 1][0];
}

function uidRef(uid) {
  return ("000000" + uid).slice(-6);
}

// ---------- Ops ----------
async function opState(db, uid, name, now) {
  const u = ensureUser(db, uid, name);
  return {
    me: meOut(u, now),
    tiers: tiersOut(),
    ref: uidRef(uid),
    rules: RULES,
    admin: false,
  };
}

async function opSpin(db, uid, name, tier, now) {
  const u = ensureUser(db, uid, name);
  const today = todayStr(now);
  if (u.lastSpin === today) {
    const e = new Error("Bugun allaqachon bir marta aylantirdingiz — ertaga qayta keling!");
    e.status = 400;
    e.code = "free_used";
    throw e;
  }
  const t = TIERS[tier];
  if (!t) {
    const e = new Error("Noto'g'ri daraja");
    e.status = 400;
    e.code = "tier";
    throw e;
  }
  if (t.cost > (u.coins || 0)) {
    const e = new Error("Coin yetarli emas");
    e.status = 400;
    e.code = "coins";
    throw e;
  }
  const prize = pickTier(tier);
  const delta = prize - t.cost;
  u.coins = (u.coins || 0) + delta;
  u.earned = (u.earned || 0) + Math.max(0, prize);
  u.week = (u.week || 0) + Math.max(0, prize);
  u.spins = (u.spins || 0) + 1;
  u.lastSpin = today;
  u.log = u.log || [];
  u.log.unshift({ reason: "spin", created: now, delta });
  u.log = u.log.slice(0, 30);
  await saveDb(db);
  return { item: { c: prize }, me: meOut(u, now) };
}

async function opHistory(db, uid, name, now) {
  const u = ensureUser(db, uid, name);
  return { gifts: [], log: u.log || [] };
}

async function opTop(db, uid, name, now) {
  const me = ensureUser(db, uid, name);
  const rows = Object.entries(db.users)
    .map(([k, v]) => ({ uid: k, name: v.name || "O'yinchi", earned: v.week || 0 }))
    .sort((a, b) => b.earned - a.earned);
  const myIdx = rows.findIndex((r) => r.uid === uid);
  return {
    reset: weekResetMs(now),
    rank: myIdx >= 0 ? myIdx + 1 : null,
    mine: me.week || 0,
    list: rows.slice(0, 10).map((r, i) => ({
      n: i + 1,
      name: r.name,
      earned: r.earned,
      me: r.uid === uid,
    })),
  };
}

async function opShop(db, uid, name, now) {
  const u = ensureUser(db, uid, name);
  return {
    shop: { items: null, mineLeft: 0, perUser: 3, reset: weekResetMs(now) },
    me: meOut(u, now),
  };
}

// ---------- Handler ----------
module.exports = async (req, res) => {
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ error: "method", message: "POST kerak" });
    return;
  }
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const auth = verifyInitData(body.initData || "");
    if (!auth) {
      res.status(401).json({ error: "unauthorized", message: "Telegram orqali kirish kerak" });
      return;
    }
    const db = await loadDb();
    const now = Date.now();
    const uid = auth.id;
    const name =
      [auth.user.first_name, auth.user.last_name].filter(Boolean).join(" ") ||
      auth.user.username ||
      "O'yinchi";

    let out;
    switch (body.op) {
      case "state":
        out = await opState(db, uid, name, now);
        break;
      case "spin":
        out = await opSpin(db, uid, name, body.tier || "free", now);
        break;
      case "history":
        out = await opHistory(db, uid, name, now);
        break;
      case "top":
        out = await opTop(db, uid, name, now);
        break;
      case "shop":
        out = await opShop(db, uid, name, now);
        break;
      default:
        res.status(400).json({ error: "not_available", message: "Hozircha mavjud emas" });
        return;
    }
    res.status(200).json(out);
  } catch (e) {
    if (e && e.code) {
      res.status(e.status || 400).json({ error: e.code, message: e.message });
      return;
    }
    if (e && e.status === 401) {
      res.status(401).json({ error: "unauthorized", message: "Telegram orqali kirish kerak" });
      return;
    }
    res.status(500).json({ error: "server", message: "Server xatosi — keyinroq urinib ko'ring" });
  }
};

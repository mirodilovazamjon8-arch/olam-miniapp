/* =====================================================================
   ONE RANGLAR — progress, reyting va yurishlarni tekshirish
   POST /api/rang  body: { initData, action: 'me'|'complete'|'board', ... }

   - initData HMAC-SHA256 bilan tekshiriladi (BOT_TOKEN)
   - yurishlar serverda qayta o'ynab tekshiriladi (qulf/muz qoidalari bilan)
   - daraja yechilgani tasdiqlansa stars + moves saqlanadi
   - holat GitHub'dagi maxfiy state reposida (STATE_REPO) saqlanadi
   - coin yo'q: bu o'yin faqat yulduz va rekord uchun
   ===================================================================== */
const crypto = require('crypto');

const TOKEN = process.env.BOT_TOKEN || process.env.TELEGRAM_TOKEN || '';
const GH = process.env.GH_TOKEN || '';
const REPO = process.env.STATE_REPO || 'mirodilovazamjon8-arch/olam-mafia-state';
const FILE = 'rang.json';
const MAX_USERS = 4000;
const FULL = 4;

/* daraja imzolari: [fnv imzo, maqsad yurish] */
const RANG = {"1":["14218b2f",4],"2":["9c0a47f9",4],"3":["c6f6ffeb",6],"4":["62c1ef01",9],"5":["6cd3b051",10],"6":["d56b1721",16],"7":["8e78a607",25],"8":["f1ba99b9",21],"9":["6bfddec1",20],"10":["5f2153e7",20],"11":["4fd58a7f",16],"12":["5081ebb7",18],"13":["e8c5d1f",21],"14":["b9d08797",20],"15":["8636fe03",20],"16":["22f4d721",23],"17":["6b11d8a5",23],"18":["e2c2e81f",18],"19":["57342a2d",21],"20":["99b67011",25],"21":["f4373715",23],"22":["94144cf7",22],"23":["90b0cdad",21],"24":["dc847aa5",22],"25":["39d992fb",22],"26":["ae1503d9",24],"27":["407a6855",25],"28":["65f9db1f",24],"29":["4baaded5",25],"30":["1c552e55",25],"31":["21b23c07",24],"32":["c55ffaa1",21],"33":["1c54b49b",24],"34":["63db513d",25],"35":["bbe4e507",25],"36":["51f26385",24],"37":["21ca7ee1",28],"38":["e1ac7baf",25],"39":["9344e6ff",29],"40":["8d1eee1",36],"41":["814fb4df",24],"42":["da465679",25],"43":["65b724a5",24],"44":["346a4ac3",25],"45":["48592bd3",25],"46":["2bf11e31",25],"47":["6de618b9",25],"48":["623d2ef3",25],"49":["9429727f",25],"50":["44b5a03f",25],"51":["1fad567d",25],"52":["e59a13a7",28],"53":["27f157e9",25],"54":["40ea54ad",25],"55":["4716d41",30],"56":["ccbb63d5",25],"57":["1abd3ac1",24],"58":["b6d50019",29],"59":["d58776cd",36],"60":["12db34bd",37],"61":["e75d62f",23],"62":["29e19ef1",28],"63":["b07d555d",31],"64":["fafe4be9",34],"65":["d9daefa5",30],"66":["d50da13d",36],"67":["7e3272e3",33],"68":["b9eddda1",31],"69":["ca0b7f35",40],"70":["8679384b",30],"71":["e0071531",22],"72":["6ade65ab",24],"73":["e8243a5b",36],"74":["f5faa6db",31],"75":["7950ce7b",25],"76":["d6cc48f5",31],"77":["f3f6d809",32],"78":["bf4322b9",25],"79":["e86122ab",40],"80":["fdfc0ac9",40],"81":["71bfb5f7",25],"82":["a7d3a378",25],"83":["865b12d5",34],"84":["ce24a86",28],"85":["abe9804f",29],"86":["ae8fc2ec",32],"87":["e6f80855",25],"88":["78507a2e",32],"89":["ae995902",40],"90":["c1d0f7dc",31],"91":["fae37c77",25],"92":["8d07bdaf",25],"93":["2a5b3754",31],"94":["8b52127f",33],"95":["8fd7ac90",29],"96":["637a128f",32],"97":["e4a91cd6",40],"98":["50319a5e",39],"99":["523a4004",39],"100":["b990c1e6",40],"101":["eac976a0",25],"102":["19d033c4",29],"103":["42bcbb0c",34],"104":["3d9d48d8",25],"105":["9fb60f71",36],"106":["54d823ef",25],"107":["1f5c9bd8",25],"108":["c5515a83",32],"109":["c59dcd61",29],"110":["2ae1d182",39],"111":["ce39f93",28],"112":["3ae57ebc",23],"113":["6cc6fdf8",30],"114":["31a143b9",30],"115":["c36b3a6e",37],"116":["f66fa9a7",31],"117":["de24ef70",33],"118":["ee60e0d1",39],"119":["40d2d203",33],"120":["f9cbef43",33],"121":["c091b944",25],"122":["c7b9cbd1",32],"123":["a7021f8b",33],"124":["be6bf0a2",32],"125":["4e044450",32],"126":["4b9009cd",36],"127":["e0928d62",27],"128":["d5f0a61b",30],"129":["8cdea8a",31],"130":["c01f8c94",34],"131":["de5367e8",29],"132":["6f73a27",33],"133":["e676644c",34],"134":["52021c3d",32],"135":["b8a9ce69",28],"136":["98a9632b",33],"137":["5f5d4fc5",37],"138":["430f1219",40],"139":["370166f4",36],"140":["41fb894d",39],"141":["c38f8bab",38],"142":["bee60707",34],"143":["6d636ee7",36],"144":["99a0c5d7",34],"145":["d908dc38",35],"146":["ebc57dca",35],"147":["5c671f25",39],"148":["f48d1b3d",37],"149":["b0d5c950",37],"150":["380b5b1c",40],"151":["9219fab0",30],"152":["e2ebfd84",40],"153":["101ce80f",36],"154":["35c59334",39],"155":["326bf594",31],"156":["9fd2af1",31],"157":["5e282f49",32],"158":["48e4bf0",38],"159":["5b19b9a3",39],"160":["115a6d3f",40],"161":["2cd35e15",37],"162":["e42941dc",33],"163":["160a2c5b",35],"164":["ebf3aa65",34],"165":["348a45bd",33],"166":["7e7e2caa",36],"167":["58c7520e",35],"168":["a2e2264c",35],"169":["f8d31aa5",38],"170":["94d1b26a",39],"171":["fca40ada",40],"172":["777ab9dc",38],"173":["367338ee",28],"174":["d3a775f0",40],"175":["db495848",33],"176":["16b7a68b",34],"177":["f1e9b501",36],"178":["9af1165f",38],"179":["d0b809f2",39],"180":["b7904ea4",40],"181":["821e9fdb",37],"182":["b68feddb",40],"183":["e3c8ed54",39],"184":["43373d2f",38],"185":["b6278779",36],"186":["490eabec",37],"187":["cc207670",38],"188":["217dfe7e",39],"189":["1fb9a3b8",40],"190":["d0422e50",40],"191":["2008fb9c",40],"192":["1cac1fa9",37],"193":["a46fc14a",37],"194":["ed795938",37],"195":["56eee495",35],"196":["e39a584b",36],"197":["fd03d19e",37],"198":["fe7a19f4",40],"199":["58cbb105",40],"200":["5985aaf2",40]};

function verifyInitData(initData) {
  if (!initData || typeof initData !== 'string') return { ok: false, error: "initData yo'q" };
  let params;
  try { params = new URLSearchParams(initData); } catch (e) { return { ok: false, error: 'initData buzilgan' }; }
  const hash = params.get('hash') || '';
  params.delete('hash');
  const check = [...params.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  const calc = crypto.createHmac('sha256', secret).update(check).digest('hex');
  const a = Buffer.from(calc, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { ok: false, error: 'Imzo mos emas' };
  let user = null;
  try { user = JSON.parse(params.get('user') || 'null'); } catch (e) { /* jim */ }
  if (!user || !user.id) return { ok: false, error: 'Foydalanuvchi topilmadi' };
  return { ok: true, user };
}

function displayName(u) {
  const first = String(u.first_name || '').trim();
  const last = String(u.last_name || '').trim();
  if (!first) return "O'quvchi";
  return last ? first + ' ' + last.slice(0, 1).toUpperCase() + '.' : first;
}

function sig(bottles, locked, frozen) {
  const str = bottles.join('|') + '#' + (locked || []).join(',') + '#' + (frozen || []).join(',');
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return (h >>> 0).toString(16);
}

const top = (b) => (b.length ? b[b.length - 1] : '');
const isFull = (x) => x.length === FULL && x.every((c) => c === x[0]);

/* yurishlarni qayta o'ynaymiz: qonuniymi va daraja yechildimi */
function replay(bottles, locked, frozen, seq) {
  const b = bottles.map((s) => String(s).split(''));
  b.push([]);            /* bitta bepul qo'shimcha shisha (o'yin qoidasi) */
  let lk = locked.slice(), fz = frozen.slice(), free = false;
  if (!seq.length || seq.length > 3000) return false;
  for (const mv of seq) {
    if (!Array.isArray(mv) || mv.length < 2) return false;
    const i = Number(mv[0]), j = Number(mv[1]);
    if (!(i >= 0 && i < b.length && j >= 0 && j < b.length) || i === j) return false;
    if (!free && (lk.includes(i) || lk.includes(j) || fz.includes(i))) return false;
    const s = b[i], d = b[j];
    if (!s.length || d.length >= FULL) return false;
    const c = top(s);
    if (d.length && top(d) !== c) return false;
    let n = 0;
    for (let k = s.length - 1; k >= 0 && s[k] === c; k--) n++;
    n = Math.min(n, FULL - d.length);
    if (n <= 0) return false;
    b[i] = s.slice(0, s.length - n);
    b[j] = d.concat(new Array(n).fill(c));
    if (!free && b.some(isFull) && (lk.length || fz.length)) { lk = []; fz = []; free = true; }
  }
  return b.every((x) => x.length === 0 || isFull(x));
}

function ghHeaders() {
  return {
    Authorization: 'Bearer ' + GH,
    'User-Agent': 'one-rang',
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
    message: 'rang: progress yangilandi',
    content: Buffer.from(JSON.stringify(data)).toString('base64')
  };
  if (sha) body.sha = sha;
  const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${FILE}`, {
    method: 'PUT', headers: ghHeaders(), body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error("state yozilmadi (" + r.status + ')');
}

function starsOf(level, moves) {
  const par = Number(RANG[String(level)][1]);
  return moves <= par ? 3 : moves <= Math.ceil(par * 1.45) ? 2 : 1;
}

function summaryOf(rec) {
  const p = rec.p || {};
  const levels = Object.keys(p).length;
  let stars = 0;
  for (const k in p) stars += p[k] || 0;
  return { levels, stars };
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST kerak' });
  if (!TOKEN) return res.status(503).json({ ok: false, code: 'auth', error: 'Bot tokeni sozlanmagan' });
  if (!GH) return res.status(503).json({ ok: false, code: 'net', error: 'State saqlash sozlanmagan' });

  const body = req.body || {};
  const auth = verifyInitData(body.initData);
  if (!auth.ok) return res.status(401).json({ ok: false, code: 'auth', error: auth.error });
  const uid = String(auth.user.id);
  const action = String(body.action || 'me');

  try {
    const { data, sha } = await readStore();
    data.users = data.users || {};

    if (action === 'complete') {
      const level = Math.round(Number(body.level) || 0);
      const moves = Math.round(Number(body.moves) || 0);
      const seq = Array.isArray(body.seq) ? body.seq : [];
      const bottles = Array.isArray(body.bottles) ? body.bottles.map(String) : [];
      const locked = Array.isArray(body.locked) ? body.locked.map(Number) : [];
      const frozen = Array.isArray(body.frozen) ? body.frozen.map(Number) : [];
      const t = RANG[String(level)];
      if (!t) return res.status(400).json({ ok: false, code: 'level', error: "Bunday daraja yo'q" });
      if (sig(bottles, locked, frozen) !== t[0]) return res.status(400).json({ ok: false, code: 'verify', error: 'Daraja mos emas' });
      if (moves !== seq.length) return res.status(400).json({ ok: false, code: 'verify', error: 'Yurishlar soni mos emas' });
      if (!replay(bottles, locked, frozen, seq)) return res.status(400).json({ ok: false, code: 'verify', error: 'Yurishlar tasdiqlanmadi' });

      const stars = starsOf(level, moves);
      const rec = data.users[uid] || { n: displayName(auth.user), p: {}, t: 0 };
      rec.n = displayName(auth.user);
      rec.p = rec.p || {};
      const prev = rec.p[level] || 0;
      const first = !prev;
      rec.p[level] = Math.max(prev, stars);
      const bestStars = rec.p[level];
      rec.t = Date.now();
      data.users[uid] = rec;

      const keys = Object.keys(data.users);
      if (keys.length > MAX_USERS) {
        keys.sort((a, b) => summaryOf(data.users[b]).levels - summaryOf(data.users[a]).levels);
        keys.slice(MAX_USERS).forEach((k) => { delete data.users[k]; });
      }
      try { await writeStore(data, sha); } catch (e) { console.error('[rang] yozish:', e.message); }
      return res.status(200).json({ ok: true, first, stars: bestStars, saved: true });
    }

    if (action === 'board') {
      const rows = Object.keys(data.users).map((id) => {
        const s = summaryOf(data.users[id]);
        return { uid: id, name: data.users[id].n || "O'quvchi", levels: s.levels, stars: s.stars, me: id === uid };
      }).filter((r) => r.levels > 0)
        .sort((a, b) => b.levels - a.levels || b.stars - a.stars)
        .slice(0, 50);
      return res.status(200).json({ ok: true, top: rows });
    }

    /* me */
    const rec = data.users[uid];
    const progress = rec && rec.p
      ? Object.keys(rec.p).map((k) => ({ level: Number(k), stars: rec.p[k] })).sort((a, b) => a.level - b.level)
      : [];
    const s = rec ? summaryOf(rec) : { levels: 0, stars: 0 };
    return res.status(200).json({ ok: true, progress, levels: s.levels, stars: s.stars });
  } catch (e) {
    console.error('[rang] xato:', e.message);
    return res.status(500).json({ ok: false, code: 'net', error: 'Vaqtincha ishlamayapti' });
  }
};

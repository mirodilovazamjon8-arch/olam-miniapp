// api/rule.js sinovi
process.env.TELEGRAM_TOKEN = 'TESTTOKEN123:abc';
delete process.env.GH_TOKEN; delete process.env.STATE_REPO;
const crypto = require('crypto');
const handler = require('./api/rule.js');

function makeInitData(uid, name) {
  const data = JSON.stringify({ id: uid, first_name: name, username: 'user' + uid });
  const p = new URLSearchParams();
  p.set('user', data);
  p.set('auth_date', String(Math.floor(Date.now() / 1000)));
  const secret = crypto.createHmac('sha256', 'WebAppData').update(process.env.TELEGRAM_TOKEN).digest();
  const dcs = [...p.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, v]) => `${k}=${v}`).join('\n');
  const hash = crypto.createHmac('sha256', secret).update(dcs).digest('hex');
  p.set('hash', hash);
  return p.toString();
}

function call(body) {
  return new Promise((resolve) => {
    const req = { method: 'POST', body: JSON.stringify(body) };
    const res = {
      _status: 200, _json: null,
      status(c) { this._status = c; return this; },
      json(j) { this._json = j; resolve({ status: this._status, body: j }); return this; },
      end() { resolve({ status: this._status, body: null }); return this; },
    };
    handler(req, res);
  });
}

(async () => {
  const fails = [];
  const ok = (c, l) => { console.log(c ? '✅' : '❌', l); if (!c) fails.push(l); };

  //1) yaroqsiz initData
  let r = await call({ op: 'state', initData: 'user=x&hash=bad' });
  ok(r.status === 401, 'yaroqsiz initData →401');

  //2) state
  const id = makeInitData('9034716064', 'Azamjon');
  r = await call({ op: 'state', initData: id });
  ok(r.status === 200 && r.body.me && r.body.tiers && r.body.rules, 'state → me+tiers+rules');
  ok(r.body.me.coins === 0 && r.body.me.freeOk === true, 'boshlang\'ich:0 coin, spin mumkin');
  ok(r.body.tiers.free.items.length === 6 && r.body.tiers.t50.items.length === 5, 'tiers jadvali (faqat coin)');
  ok(r.body.tiers.t50.items.every(x => typeof x.c === 'number'), 't50 da5 ta coin segment');

  //3) spin (free)
  r = await call({ op: 'spin', initData: id, tier: 'free' });
  ok(r.status === 200 && typeof r.body.item.c === 'number', 'spin → item.c (real natija serverda)');
  const prize = r.body.item.c;
  ok(r.body.me.coins === prize, `coin yozildi: ${prize}`);
  ok(r.body.me.spins === 1, 'spins=1');
  ok(r.body.me.freeOk === false, 'bugun spin endi yo\'q');

  //4) ikkinchi spin — kunlik limit
  r = await call({ op: 'spin', initData: id, tier: 'free' });
  ok(r.status === 400 && r.body.error === 'free_used', 'ikkinchi spin → free_used (kunlik limit)');

  //5) history
  r = await call({ op: 'history', initData: id });
  ok(r.status === 200 && r.body.log && r.body.log.length === 1 && r.body.log[0].delta === prize, 'history →1 yozuv');

  //6) top
  r = await call({ op: 'top', initData: id });
  ok(r.status === 200 && r.body.list.length === 1 && r.body.list[0].me === true, 'top → ro\'yxat + men');
  ok(r.body.reset > Date.now(), 'top reset kelajakda');

  //7) shop
  r = await call({ op: 'shop', initData: id });
  ok(r.status === 200 && r.body.shop && r.body.shop.items === null, 'shop → demo kartalar (sotib olish o\'chirilgan)');

  //8) buy — mavjud emas
  r = await call({ op: 'buy', initData: id, gift: 'heart' });
  ok(r.status === 400 && r.body.error === 'not_available', 'buy → not_available');

  //9) boshqa foydalanuvchi alohida
  const id2 = makeInitData('111222333', 'Vali');
  r = await call({ op: 'state', initData: id2 });
  ok(r.status === 200 && r.body.me.coins === 0, 'ikkinchi foydalanuvchi alohida (0 coin)');

  console.log('\n' + (fails.length ? `❌ ${fails.length} xato` : '🎉 BARCHA TESTLAR O\'TDI'));
  process.exit(fails.length ? 1 : 0);
})();

// Olam HOME — Premium: yuklab olish (PNG, PDF, HD render, JSON).
// Tariflar: oylik (30 kun), yillik (365 kun), bir martalik eksport (bitta loyiha uchun).
// To'lov kartaga (qo'lda tasdiqlash): buyurtma -> karta raqami -> "To'ladim" -> admin tasdiqlaydi -> bot faollashtirish tugmasini yuboradi.
import { sheet, esc, copyText, tg } from './ui.js?v=h3';
import { cloudGet, cloudSet, cloudOK } from './sync.js?v=h3';

const LS = 'onehome:prem', LS1 = 'onehome:prem1';
const fmt = n => Number(n).toLocaleString('ru-RU').replace(/\u00a0/g, ' ') + ' so‘m';
const fmtD = s => new Date(s * 1000).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
const decode = t => { try { const [p] = String(t).split('.'); const o = JSON.parse(decodeURIComponent(escape(atob(p.replace(/-/g, '+').replace(/_/g, '/'))))); return o && o.k === 'home' && o.exp ? o : null; } catch { return null; } };
const live = o => o && o.exp * 1000 > Date.now();
async function api(body) {
  let r; try { r = await fetch('/api/home', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } catch { throw new Error('Internet aloqasini tekshiring'); }
  const j = await r.json().catch(() => ({ ok: false, error: 'Server bilan aloqa yo‘q' })); if (!r.ok || j.ok === false) throw new Error(j.error || `Server xatosi (${r.status})`); return j;
}

export const prem = {
  token: '', exp: 0, one: {}, // one: { [loyihaId]: token } — bir martalik eksportlar
  load() {
    try { const t = localStorage.getItem(LS); if (t) this._sub(t); } catch { }
    try { const m = JSON.parse(localStorage.getItem(LS1) || '{}'); for (const [pid, t] of Object.entries(m)) { const o = decode(t); if (live(o) && o.pid === pid) this.one[pid] = t; } } catch { }
    return this;
  },
  _sub(t) { const o = decode(t); if (!o || o.pid) return false; if (o.exp > this.exp || !live(decode(this.token))) { this.token = t; this.exp = o.exp; } return true; },
  _save() {
    try { if (this.token) localStorage.setItem(LS, this.token); localStorage.setItem(LS1, JSON.stringify(this.one)); } catch { }
    if (this.token) cloudSet('prem', this.token); cloudSet('prem1', JSON.stringify(this.one));
  },
  active() { return !!this.token && this.exp * 1000 > Date.now(); },
  until() { return this.exp ? fmtD(this.exp) : ''; },
  canExport(pid) { return this.active() || (!!pid && live(decode(this.one[pid]))); },
  tokenFor(pid) { return this.active() ? this.token : (this.one[pid] || ''); },
  oneUntil(pid) { const o = decode(this.one[pid]); return live(o) ? fmtD(o.exp) : ''; },
  async restore() {
    if (!cloudOK()) return this.active();
    const [t, m] = await Promise.all([cloudGet('prem'), cloudGet('prem1')]);
    if (t) this._sub(t);
    try { for (const [pid, x] of Object.entries(JSON.parse(m || '{}'))) { const o = decode(x); if (live(o) && o.pid === pid && !this.one[pid]) this.one[pid] = x; } } catch { }
    try { if (this.token) localStorage.setItem(LS, this.token); localStorage.setItem(LS1, JSON.stringify(this.one)); } catch { }
    return this.active();
  },
  // kodni faollashtirish; qaytaradi: { kind: 'sub' | 'one', until, pid, pname }
  async activate(t) {
    t = String(t || '').trim().replace(/^.*#\/premium\//, '');
    const o = decode(t); if (!o) throw new Error('Kod noto‘g‘ri');
    if (!live(o)) throw new Error('Kod muddati tugagan');
    await api({ action: 'check', token: t, initData: tg()?.initData || '' });
    if (o.pid) { this.one[o.pid] = t; this._save(); return { kind: 'one', until: fmtD(o.exp), pid: o.pid, pname: o.pn || '' }; }
    this._sub(t); this._save(); return { kind: 'sub', until: fmtD(o.exp) };
  }
};
prem.load();
export const activatedText = r => r.kind === 'one' ? `Bir martalik eksport faollashtirildi${r.pname ? ' · «' + r.pname + '»' : ''} · ${r.until} gacha` : `Premium faollashtirildi · ${r.until} gacha`;

// Premium talab qilinadigan amaldan oldin: ruxsat bo'lsa true, aks holda to'lov oynasi ochiladi
export function ensurePremium(what, toast, project) {
  if (prem.canExport(project?.id)) return true;
  openPremium(what, toast, project); return false;
}
export function openPremium(what = '', toast = () => { }, project = null) {
  const s = sheet('Olam HOME Premium', '', { cls: 'prem' });
  const step1 = async () => {
    s.body.innerHTML = `<div class="prem-hero"><div class="crown">♛</div><div><b>${what ? esc(what) + ' — Premium imkoniyat' : 'Loyihalaringizni yuklab oling'}</b><small>Loyihalash, 3D, yurish va render — bepul. Fayllarni yuklab olish — Premium.</small></div></div>
      <ul class="prem-list"><li>2D reja — PNG (yuqori sifat)</li><li>3D rasm va HD render — PNG/JPG</li><li>PDF hujjat (reja + xonalar ro‘yxati)</li><li>JSON — tahrirlanadigan loyiha fayli</li></ul>
      <div class="plans"><p class="note">Tariflar yuklanmoqda…</p></div>
      <div class="prem-foot"><button class="link" data-code>Menda faollashtirish kodi bor</button></div>`;
    s.body.querySelector('[data-code]').onclick = codeStep;
    try {
      const r = await fetch('/api/home?prices=1'), j = await r.json().catch(() => { throw new Error('Server bilan aloqa yo‘q'); });
      if (!j.ok || !j.plans?.length) throw new Error(j.error || 'Tariflar topilmadi');
      const plans = j.plans.filter(p => !p.one || project), box = s.body.querySelector('.plans');
      const sub = p => p.one ? (project ? `«${esc(project.name)}» loyihasini yuklab olish uchun` : esc(p.sub)) : esc(p.sub);
      box.innerHTML = plans.map((p, i) => `<button class="plan ${i === 0 ? 'on' : ''}" data-p="${p.id}"><div><b>${esc(p.title)}</b><small>${sub(p)}</small></div><span>${fmt(p.a)}</span>${p.tag ? `<em class="ptag">${esc(p.tag)}</em>` : ''}</button>`).join('') + `<button class="btn pri wide" data-buy>Karta orqali to‘lash</button>`;
      let sel = plans[0];
      box.querySelectorAll('.plan').forEach(b => b.onclick = () => { sel = plans.find(p => p.id === b.dataset.p); box.querySelectorAll('.plan').forEach(x => x.classList.toggle('on', x === b)); });
      box.querySelector('[data-buy]').onclick = () => order(sel);
    } catch (e) { s.body.querySelector('.plans').innerHTML = `<p class="note err">${esc(e.message)}. Keyinroq urinib ko‘ring.</p>`; }
  };
  const order = async plan => {
    const initData = tg()?.initData;
    if (!initData) { s.body.innerHTML = `<p>To‘lov faqat Telegram ichida ishlaydi.</p><p class="note">@onesuperapp botini oching → Olam HOME → Premium.</p><div class="mact"><a class="btn pri" href="https://t.me/onesuperapp" target="_blank" rel="noopener">@onesuperapp ni ochish</a></div>`; return; }
    s.body.innerHTML = '<p class="note">Buyurtma yaratilmoqda…</p>';
    try {
      const j = await api({ action: 'create', initData, plan: plan.id, ...(plan.one ? { pid: project.id, pname: project.name } : {}) });
      s.body.innerHTML = `<div class="pay"><small>Buyurtma #${esc(j.order.id)}</small><b class="pay-t">${esc(j.order.title)}</b>
        <div class="pay-row"><span>To‘lov summasi</span><b>${fmt(j.order.amount)}</b><button class="btn ghost sm" data-cp="${j.order.amount}">Nusxa</button></div>
        <div class="pay-row"><span>Karta raqami</span><b class="mono">${esc(j.card)}</b><button class="btn ghost sm" data-cp="${esc(j.card.replace(/\s/g, ''))}">Nusxa</button></div>
        ${j.cardName ? `<div class="pay-row"><span>Karta egasi</span><b>${esc(j.cardName)}</b></div>` : ''}
        <p class="note">Ilovangiz (Click, Payme, bank) orqali aynan shu summani kartaga o‘tkazing, so‘ng «To‘ladim» ni bosing. Admin tekshirgach, bot sizga «Faollashtirish» tugmasini yuboradi.</p>
        <button class="btn pri wide" data-paid>To‘ladim</button></div>`;
      s.body.querySelectorAll('[data-cp]').forEach(b => b.onclick = async () => toast(await copyText(b.dataset.cp) ? 'Nusxa olindi' : 'Nusxa olib bo‘lmadi'));
      s.body.querySelector('[data-paid]').onclick = async e => {
        e.target.disabled = true; e.target.textContent = 'Yuborilmoqda…';
        try { await api({ action: 'paid', initData, ticket: j.ticket }); s.body.innerHTML = `<div class="prem-done"><div class="crown">✓</div><b>To‘lov tekshirilmoqda</b><p class="note">Buyurtma #${esc(j.order.id)} adminga yuborildi. Tasdiqlangach @onesuperapp botida «Faollashtirish» tugmasi keladi — uni bosing.</p><button class="btn ghost wide" data-code>Kodni qo‘lda kiritish</button></div>`; s.body.querySelector('[data-code]').onclick = codeStep; }
        catch (er) { e.target.disabled = false; e.target.textContent = 'To‘ladim'; toast(er.message); }
      };
    } catch (e) { s.body.innerHTML = `<p class="note err">${esc(e.message)}</p><div class="mact"><button class="btn ghost" data-back>Orqaga</button></div>`; s.body.querySelector('[data-back]').onclick = step1; }
  };
  const codeStep = () => {
    s.body.innerHTML = `<p class="note">Bot yuborgan xabardagi faollashtirish kodini yoki havolani joylashtiring.</p><textarea class="minput code" rows="3" placeholder="Kod yoki havola"></textarea><div class="mact"><button class="btn ghost" data-back>Orqaga</button><button class="btn pri" data-ok>Faollashtirish</button></div>`;
    s.body.querySelector('[data-back]').onclick = step1;
    s.body.querySelector('[data-ok]').onclick = async e => { e.target.disabled = true; try { const r = await prem.activate(s.body.querySelector('textarea').value); toast(activatedText(r)); s.close(); } catch (er) { e.target.disabled = false; toast(er.message); } };
  };
  if (prem.active()) { s.body.innerHTML = `<div class="prem-done"><div class="crown">♛</div><b>Premium faol</b><p class="note">${prem.until()} gacha. Barcha yuklab olish imkoniyatlari ochiq.</p></div>`; return s; }
  step1(); return s;
}

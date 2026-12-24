// Ilonim, Market, Inventar
import { Store } from '../storage.js';
import { SKINS, ACCESSORIES, BOOSTERS, PROMO, levelTitle } from '../config.js';
import { fmt, esc, toast, coin, playerName } from './common.js';
import { go } from './router.js';
import { makePage, refreshCoins, tabs, bar } from './page.js';
import { level, dayKey } from '../meta/progress.js';
import { Sfx } from '../audio.js';

const skinDots = s => {
  let h = '';
  for (let i = 6; i >= 0; i--) { const c = s.colors[i % s.colors.length], sz = 13 + (6 - i) * 1.5; h += `<i style="background:${c};color:${c};width:${sz}px;height:${sz}px"></i>`; }
  return `<div class="skin-prev">${h}<svg style="color:${s.colors[0]}"><use href="#cat"/></svg></div>`;
};
const accPrev = a => `<div class="acc-prev"><svg class="acc-cat"><use href="#cat"/></svg><span>${a.icon}</span></div>`;

export function setupShop(app) {
  const ui = { mtab: 'skins', stab: 'skins' };

  // ---------- Ilonim ----------
  makePage('mysnake', 'Ilonim', {
    coins: true,
    render: renderMySnake,
    onClick(act, el) {
      const d = Store.get();
      if (act === 'tab') { ui.stab = el.dataset.tab; Sfx.click(); }
      if (act === 'skin') {
        const id = +el.dataset.id;
        if (!d.owned.includes(id)) { Sfx.error(); toast('Bu skin Marketda sotiladi'); ui.mtab = 'skins'; go('market'); return; }
        Store.set({ skin: id }); Sfx.click();
      }
      if (act === 'acc') {
        const id = el.dataset.id;
        if (!d.accOwned.includes(id)) { Sfx.error(); toast('Bu aksessuar Marketda sotiladi'); ui.mtab = 'acc'; go('market'); return; }
        Store.set({ acc: id }); Sfx.click();
      }
      if (act === 'play') { app.startGame({ mode: 'arena' }); return; }
      renderMySnake(document.getElementById('mysnakeBody'));
    }
  });
  function renderMySnake(body) {
    const d = Store.get(), L = level(), sk = SKINS[d.skin], ac = ACCESSORIES.find(a => a.id === d.acc) || ACCESSORIES[0];
    let list = '';
    if (ui.stab === 'skins') list = SKINS.map(s => `<button class="pick ${d.skin === s.id ? 'on' : ''} ${d.owned.includes(s.id) ? '' : 'locked'}" data-act="skin" data-id="${s.id}" data-sfx>
        <span class="sw" style="background:linear-gradient(135deg,${s.colors.join(',')})"></span><small>${esc(s.name)}</small>${d.owned.includes(s.id) ? '' : '<em>🔒</em>'}</button>`).join('');
    else list = ACCESSORIES.map(a => `<button class="pick ${d.acc === a.id ? 'on' : ''} ${d.accOwned.includes(a.id) ? '' : 'locked'}" data-act="acc" data-id="${a.id}" data-sfx>
        <span class="sw ic">${a.icon}</span><small>${esc(a.name)}</small>${d.accOwned.includes(a.id) ? '' : '<em>🔒</em>'}</button>`).join('');
    body.innerHTML = `<div class="stage" id="snakeStage"><div class="stage-tag"><b>${esc(playerName(Store))}</b><small>${L.level}-daraja · ${levelTitle(L.level)}</small></div><small class="stage-hint">↔ aylantiring</small></div>
      <div class="equip"><div><small>Skin</small><b>${esc(sk.name)}</b></div><div><small>Aksessuar</small><b>${ac.icon} ${esc(ac.name)}</b></div></div>
      ${tabs([['skins', 'Skinlar'], ['acc', 'Aksessuarlar']], ui.stab)}
      <div class="picks">${list}</div>
      <div class="result-grid">
        <div><small>Eng uzun</small><b>${fmt(d.bestLen)}</b></div><div><small>Rekord ochko</small><b>${fmt(d.best)}</b></div>
        <div><small>Yengilgan</small><b>${fmt(d.totalKills)}</b></div><div><small>To‘plam</small><b>${d.owned.length + d.accOwned.length - 1}/${SKINS.length + ACCESSORIES.length - 1}</b></div>
      </div>
      <div class="two"><button class="btn-sec" data-go="market" data-sfx>🛒 Market</button><button class="btn-primary" data-act="play" data-sfx>▶ O‘ynash</button></div>`;
    app.showcase.set(d.skin, d.acc);
    app.showcase.attach(document.getElementById('snakeStage'), 'stage');
  }

  // ---------- Market ----------
  makePage('market', 'Market', {
    coins: true,
    render: renderMarket,
    onClick(act, el) {
      const d = Store.get();
      if (act === 'tab') { ui.mtab = el.dataset.tab; Sfx.click(); }
      if (act === 'skin') {
        const s = SKINS[+el.dataset.id];
        if (d.owned.includes(s.id)) { Store.set({ skin: s.id }); Sfx.click(); toast(`«${s.name}» tanlandi`); }
        else if (Store.buy(s.id, s.price)) { Sfx.buy(); toast(`«${s.name}» sotib olindi va kiyildi!`); }
        else return noMoney(s.price);
      }
      if (act === 'acc') {
        const a = ACCESSORIES.find(x => x.id === el.dataset.id);
        if (d.accOwned.includes(a.id)) { Store.set({ acc: a.id }); Sfx.click(); toast(`${a.icon} ${a.name} kiyildi`); }
        else if (Store.buyAcc(a.id, a.price)) { Sfx.buy(); toast(`${a.icon} ${a.name} sotib olindi!`); }
        else return noMoney(a.price);
      }
      if (act === 'boost') {
        const b = BOOSTERS.find(x => x.id === el.dataset.id);
        if (Store.buyBooster(b.id, b.price)) { Sfx.buy(); toast(`${b.icon} ${b.name} +1 — Inventarda yoqing`); }
        else return noMoney(b.price);
      }
      if (act === 'gift') {
        if (d.gift === dayKey()) return;
        const r = 30 + Math.floor(Math.random() * 10) * 10;
        d.gift = dayKey(); d.coins += r; Store.save(); Sfx.buy(); toast(`🎁 Kunlik sovg‘a: +${r} Olam Coin`);
      }
      if (act === 'promo') {
        const inp = document.getElementById('promoInput'), code = inp.value.trim().toUpperCase();
        if (!PROMO[code]) { Sfx.error(); toast('Promo-kod noto‘g‘ri'); return; }
        if (d.promo.includes(code)) { Sfx.error(); toast('Bu kod allaqachon ishlatilgan'); return; }
        d.promo.push(code); d.coins += PROMO[code]; Store.save(); Sfx.buy(); toast(`✓ +${PROMO[code]} Olam Coin`);
      }
      renderMarket(document.getElementById('marketBody')); refreshCoins();
    }
  });
  function noMoney(price) { Sfx.error(); toast(`Yana ${fmt(price - Store.get().coins)} Olam Coin kerak`); }
  function renderMarket(body) {
    const d = Store.get();
    let h = tabs([['skins', 'Skinlar'], ['acc', 'Aksessuar'], ['boost', 'Kuchaytirgich'], ['gift', 'Sovg‘a']], ui.mtab);
    if (ui.mtab === 'skins') {
      h += '<div class="grid2">' + SKINS.map(s => {
        const own = d.owned.includes(s.id), sel = d.skin === s.id;
        return `<div class="item ${sel ? 'sel' : ''}">${skinDots(s)}<b>${esc(s.name)}</b>
          <button class="${sel ? 'used' : own ? 'use' : 'buy' + (d.coins < s.price ? ' no' : '')}" data-act="skin" data-id="${s.id}" data-sfx ${sel ? 'disabled' : ''}>${sel ? 'Kiyilgan' : own ? 'Kiyish' : coin(s.price)}</button></div>`;
      }).join('') + '</div>';
    } else if (ui.mtab === 'acc') {
      h += '<div class="grid2">' + ACCESSORIES.slice(1).map(a => {
        const own = d.accOwned.includes(a.id), sel = d.acc === a.id;
        return `<div class="item ${sel ? 'sel' : ''}">${accPrev(a)}<b>${esc(a.name)}</b>
          <button class="${sel ? 'used' : own ? 'use' : 'buy' + (d.coins < a.price ? ' no' : '')}" data-act="acc" data-id="${a.id}" data-sfx ${sel ? 'disabled' : ''}>${sel ? 'Kiyilgan' : own ? 'Kiyish' : coin(a.price)}</button></div>`;
      }).join('') + '</div>';
    } else if (ui.mtab === 'boost') {
      h += BOOSTERS.map(b => `<div class="card boost-row"><span class="b-ic">${b.icon}</span><div class="m-txt"><b>${b.name}</b><small>${b.desc}</small><small class="muted">Sizda: ${d.boosters[b.id] || 0} ta</small></div>
        <button class="btn-mini ${d.coins < b.price ? 'no' : ''}" data-act="boost" data-id="${b.id}" data-sfx>${coin(b.price)}</button></div>`).join('');
      h += '<button class="btn-sec" data-go="inventory" data-sfx>🎒 Inventarga o‘tish</button>';
    } else {
      const got = d.gift === dayKey();
      h += `<div class="card gift ${got ? 'claimed' : ''}"><span class="gift-ic">🎁</span><b>Kunlik bepul sovg‘a</b><small>Har kuni 30–120 Olam Coin</small>
        <button class="btn-primary" data-act="gift" data-sfx ${got ? 'disabled' : ''}>${got ? 'Ertaga yana keling ✓' : 'Sovg‘ani ochish'}</button></div>
        <div class="card"><div class="card-h"><b>🎟️ Promo-kod</b></div><label class="field"><input id="promoInput" maxlength="16" placeholder="Kodni kiriting" autocomplete="off"></label>
        <button class="btn-sec" data-act="promo" data-sfx>Faollashtirish</button><small class="muted">Kodlar @onesuperapp kanalida e’lon qilinadi.</small></div>`;
    }
    body.innerHTML = h;
    const inp = document.getElementById('promoInput'); if (inp) inp.addEventListener('keydown', e => e.stopPropagation());
  }

  // ---------- Inventar ----------
  makePage('inventory', 'Inventar', {
    coins: true,
    render: renderInv,
    onClick(act, el) {
      if (act === 'toggle') { Store.toggleBooster(el.dataset.id); Sfx.click(); }
      if (act === 'skin') { Store.set({ skin: +el.dataset.id }); Sfx.click(); }
      if (act === 'acc') { Store.set({ acc: el.dataset.id }); Sfx.click(); }
      renderInv(document.getElementById('inventoryBody'));
    }
  });
  function renderInv(body) {
    const d = Store.get();
    const total = Object.values(d.boosters).reduce((a, b) => a + b, 0);
    let h = `<div class="inv-sum"><div><b>${total}</b><small>kuchaytirgich</small></div><div><b>${d.owned.length}/${SKINS.length}</b><small>skin</small></div><div><b>${d.accOwned.length - 1}/${ACCESSORIES.length - 1}</b><small>aksessuar</small></div></div>`;
    h += `<div class="sec-h"><b>Kuchaytirgichlar</b><small>Yoqilganlar keyingi o‘yinda ishlatiladi</small></div>`;
    h += BOOSTERS.map(b => {
      const n = d.boosters[b.id] || 0, on = d.active.includes(b.id);
      return `<div class="card boost-row ${n ? '' : 'empty'}"><span class="b-ic">${b.icon}<em>${n}</em></span><div class="m-txt"><b>${b.name}</b><small>${b.desc}</small></div>
        ${n ? `<button class="row-sw" data-act="toggle" data-id="${b.id}" data-sfx aria-label="Yoqish"><i class="switch ${on ? 'on' : ''}"></i></button>` : '<button class="btn-mini ghost" data-go="market" data-sfx>Sotib olish</button>'}</div>`;
    }).join('');
    h += `<div class="sec-h"><b>Skinlar</b></div><div class="picks">` + SKINS.filter(s => d.owned.includes(s.id)).map(s =>
      `<button class="pick ${d.skin === s.id ? 'on' : ''}" data-act="skin" data-id="${s.id}" data-sfx><span class="sw" style="background:linear-gradient(135deg,${s.colors.join(',')})"></span><small>${esc(s.name)}</small></button>`).join('') + '</div>';
    h += `<div class="sec-h"><b>Aksessuarlar</b></div><div class="picks">` + ACCESSORIES.filter(a => d.accOwned.includes(a.id)).map(a =>
      `<button class="pick ${d.acc === a.id ? 'on' : ''}" data-act="acc" data-id="${a.id}" data-sfx><span class="sw ic">${a.icon}</span><small>${esc(a.name)}</small></button>`).join('') + '</div>';
    if (d.accOwned.length === 1) h += '<p class="muted small center">Aksessuarlarni Marketdan sotib oling.</p>';
    body.innerHTML = h;
  }
  return ui;
}

/* ONE DOKON — kiyim do'koni (karkas: katalog + qidiruv + savat + buyurtma formasi)
   Mahsulot qo'shish: quyidagi CATALOG massiviga {id,nom,desc,narx,eski,cat,emoji,art,genders,sizes} qo'shing.
   art — 1..6 gacha gradient; keyin rasm bo'lsa: art: 'url(./img/x.webp)' */
const CATALOG = [
  { id:'t1', nom:'Oversize futbolka', desc:'100% paxta, erkin bichim', narx:129000, eski:169000, cat:'erkaklar', emoji:'👕', art:1, sizes:['S','M','L','XL'] },
  { id:'t2', nom:'Klassik ko‘ylak',   desc:'Yengil mato, ofis uchun',  narx:249000, eski:0,      cat:'erkaklar', emoji:'👔', art:2, sizes:['M','L','XL'] },
  { id:'t3', nom:'Hudi (kapyushonli)',desc:'Iliq, qishki',             narx:319000, eski:399000, cat:'erkaklar', emoji:'🧥', art:3, sizes:['M','L','XL'] },
  { id:'t4', nom:'Yozgi ko‘ylak',     desc:'Yengil, gulli naqsh',      narx:289000, eski:0,      cat:'ayollar',  emoji:'👗', art:4, sizes:['S','M','L'] },
  { id:'t5', nom:'Kardigan',          desc:'Yumshoq trikotaj',         narx:259000, eski:329000, cat:'ayollar',  emoji:'🧶', art:5, sizes:['S','M','L'] },
  { id:'t6', nom:'Bolalar kostyumi',  desc:'2–6 yosh',                 narx:189000, eski:0,      cat:'bolalar',  emoji:'🧒', art:6, sizes:['2–3','4–5','6'] },
  { id:'t7', nom:'Krossovka',         desc:'Yengil, kundalik',         narx:449000, eski:529000, cat:'erkaklar', emoji:'👟', art:2, sizes:['40','41','42','43'] },
  { id:'t8', nom:'Sumka',             desc:'Kundalik shahar sumkasi',  narx:199000, eski:0,      cat:'aksessuar',emoji:'👜', art:5, sizes:['One size'] }
];
const CATS = [['all','Barchasi'],['erkaklar','Erkaklar'],['ayollar','Ayollar'],['bolalar','Bolalar'],['aksessuar','Aksessuar']];
const ART = {
  1:'linear-gradient(140deg,#e8eefc,#cdd9f3)', 2:'linear-gradient(140deg,#eef0f2,#d6dade)',
  3:'linear-gradient(140deg,#fbe8e4,#f0c9c1)', 4:'linear-gradient(140deg,#f6ecdc,#e8d5b8)',
  5:'linear-gradient(140deg,#eef6ee,#cfe5d2)', 6:'linear-gradient(140deg,#f3ecfa,#ddd0ef)'
};
const $ = s => document.querySelector(s);
const money = n => n.toLocaleString('ru-RU').replace(/,/g,' ') + " so‘m";
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS = { cart:'one-dokon-cart', orders:'one-dokon-orders' };
const readCart = () => { try { return JSON.parse(localStorage.getItem(LS.cart) || '[]'); } catch { return []; } };
const saveCart = c => { try { localStorage.setItem(LS.cart, JSON.stringify(c)); } catch {} };
const findP = id => CATALOG.find(p => p.id === id);

let state = { q:'', cat:'all', cart:readCart() };

/* ---------- ko'rinish ---------- */
function chipsHTML(){
  return CATS.map(([k,label]) => `<button type="button" data-cat="${k}" class="${state.cat===k?'on':''}">${label}</button>`).join('');
}
function filtered(){
  const q = state.q.trim().toLowerCase();
  return CATALOG.filter(p =>
    (state.cat === 'all' || p.cat === state.cat) &&
    (!q || (p.nom + ' ' + p.desc).toLowerCase().includes(q)));
}
function gridHTML(){
  return filtered().map(p => `<button class="dk-card" type="button" data-p="${p.id}">
    <span class="dk-art" style="background:${ART[p.art]||ART[1]}">${p.emoji}<i>${p.eski?'−'+Math.round((1-p.narx/p.eski)*100)+'%':'YANGI'}</i></span>
    <span class="dk-info"><strong>${esc(p.nom)}</strong><small>${esc(p.desc)}</small>
      <span class="dk-price">${money(p.narx)}</span></span>
  </button>`).join('');
}
function cartCount(){ return state.cart.reduce((n,i)=>n+i.qty,0); }
function cartTotal(){ return state.cart.reduce((s,i)=>{ const p=findP(i.id); return s + (p? p.narx*i.qty:0); },0); }
function render(){
  const g = $('[data-grid]'); if(!g) return;
  const list = filtered();
  g.innerHTML = gridHTML();
  $('[data-empty]').hidden = list.length > 0;
  $('[data-chips]').innerHTML = chipsHTML();
  // savat ko'rsatkichlari
  const c = cartCount(), tot = cartTotal();
  const cnt = $('[data-cart-count]'); if(cnt){ cnt.hidden = c===0; cnt.textContent = c; }
  const bar = $('[data-bar]'); if(bar) bar.hidden = c===0;
  const bt = $('[data-bar-total]'); if(bt) bt.textContent = money(tot);
  const bc = $('[data-bar-count]'); if(bc) bc.textContent = c + ' ta';
  document.body.style.paddingBottom = c ? '86px' : '0';
}
render();

/* ---------- sheet (modal) ---------- */
function closeSheet(){ const s=$('[data-sheet]'); s.hidden = true; s.innerHTML = ''; }
function openSheet(html){ const s=$('[data-sheet]'); s.hidden = false; s.innerHTML = `<div class="dk-sheet-in"><div class="dk-grab"></div>${html}</div>`; s.scrollTop = 0; }
document.addEventListener('click', e => {
  if (e.target.closest('[data-sheet]') && !e.target.closest('.dk-sheet-in')) closeSheet();
});
$('[data-sheet]').addEventListener('click', e => { if (e.target.dataset.close !== undefined) closeSheet(); });

/* ---------- mahsulot ---------- */
let pickedSize = null;
function openProduct(id){
  const p = findP(id); if(!p) return;
  pickedSize = p.sizes[0];
  openSheet(`<div class="dk-hero" style="background:${ART[p.art]||ART[1]}">${p.emoji}</div>
    <h2 class="dk-h2">${esc(p.nom)}</h2>
    <p class="dk-sub">${esc(p.desc)}</p>
    <div class="dk-bigprice">${money(p.narx)} ${p.eski?`<s style="font-size:14px;color:#9aa0a8;font-weight:600">${money(p.eski)}</s>`:''}</div>
    <p class="dk-sub" style="margin-top:14px;font-weight:800;color:#111417">O‘lcham</p>
    <div class="dk-sizes" data-sizes>${p.sizes.map(s=>`<button type="button" data-size="${s}" class="${s===pickedSize?'on':''}">${s}</button>`).join('')}</div>
    <button class="dk-cta" type="button" data-add="${p.id}">Savatga qo‘shish</button>
    <p class="dk-hint">Yetkazib berish va to‘lov keyingi bosqichda ulanadi.</p>`);
}
$('[data-sheet]').addEventListener('click', e => {
  const sz = e.target.closest('[data-size]');
  if (sz){ pickedSize = sz.dataset.size; e.target.closest('[data-sizes]').querySelectorAll('button').forEach(b=>b.classList.toggle('on', b===sz)); return; }
  const add = e.target.closest('[data-add]');
  if (add){
    const id = add.dataset.add;
    const line = state.cart.find(i => i.id===id && i.size===pickedSize);
    if (line) line.qty++; else state.cart.push({ id, size:pickedSize, qty:1 });
    saveCart(state.cart); render(); closeSheet();
    if (window.Telegram?.WebApp?.HapticFeedback) try { Telegram.WebApp.HapticFeedback.impactOccurred('light'); } catch {}
    return;
  }
});

/* ---------- savat ---------- */
function openCart(){
  if (!state.cart.length) return;
  const rows = state.cart.map(i => {
    const p = findP(i.id); if(!p) return '';
    return `<div class="dk-row"><span class="dk-rowart" style="background:${ART[p.art]||ART[1]}">${p.emoji}</span>
      <span class="dk-rowtx"><strong>${esc(p.nom)}</strong><small>${esc(i.size)} · ${money(p.narx)}</small></span>
      <span class="dk-qty"><button type="button" data-dec="${i.id}|${i.size}">−</button><b>${i.qty}</b><button type="button" data-inc="${i.id}|${i.size}">+</button></span></div>`;
  }).join('');
  openSheet(`<h2 class="dk-h2">Savat</h2><div style="margin-top:10px">${rows}</div>
    <div class="dk-total"><span>Jami</span><span>${money(cartTotal())}</span></div>
    <button class="dk-cta" type="button" data-checkout>Buyurtma berish</button>
    <button class="dk-cta alt" type="button" data-close>Davom etish</button>`);
}
$('[data-sheet]').addEventListener('click', e => {
  const dec = e.target.closest('[data-dec]'), inc = e.target.closest('[data-inc]');
  const key = v => { const [id,size] = v.split('|'); return state.cart.find(i => i.id===id && i.size===size); };
  if (dec){ const l = key(dec.dataset.dec); if (l){ l.qty--; if (l.qty<=0) state.cart = state.cart.filter(x=>x!==l); } saveCart(state.cart); render(); state.cart.length?openCart():closeSheet(); return; }
  if (inc){ const l = key(inc.dataset.inc); if (l) l.qty++; saveCart(state.cart); render(); openCart(); return; }
  if (e.target.closest('[data-close]')) return closeSheet();
  if (e.target.closest('[data-checkout]')) return openCheckout();
});

/* ---------- buyurtma ---------- */
function openCheckout(){
  const tg = window.Telegram?.WebApp?.initDataUnsafe?.user || {};
  const nm = [tg.first_name, tg.last_name].filter(Boolean).join(' ');
  openSheet(`<h2 class="dk-h2">Buyurtma</h2>
    <p class="dk-sub">Ma’lumotlaringizni to‘ldiring.</p>
    <form data-form>
      <div class="dk-field"><label>Ism</label><input name="name" required value="${esc(nm)}" placeholder="Ismingiz"></div>
      <div class="dk-field"><label>Telefon</label><input name="phone" required inputmode="tel" placeholder="+998 __ ___ __ __"></div>
      <div class="dk-field"><label>Manzil</label><textarea name="addr" rows="2" required placeholder="Tuman, ko‘cha, uy"></textarea></div>
      <div class="dk-total"><span>Jami</span><span>${money(cartTotal())}</span></div>
      <button class="dk-cta" type="submit">Buyurtmani tasdiqlash</button>
      <p class="dk-hint">To‘lov va buyurtmani adminga yuborish keyingi bosqichda ulanadi — hozir buyurtma faqat shu qurilmada saqlanadi.</p>
    </form>`);
}
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]'); if(!f) return;
  e.preventDefault();
  const fd = new FormData(f);
  const order = {
    id: 'DK' + Date.now().toString(36).toUpperCase().slice(-5),
    items: state.cart.slice(), total: cartTotal(),
    name: String(fd.get('name')||'').trim(), phone: String(fd.get('phone')||'').trim(),
    addr: String(fd.get('addr')||'').trim(), ts: Date.now()
  };
  try { const all = JSON.parse(localStorage.getItem(LS.orders)||'[]'); all.push(order); localStorage.setItem(LS.orders, JSON.stringify(all)); } catch {}
  state.cart = []; saveCart(state.cart); render();
  openSheet(`<div class="dk-ok"><span class="ic">📦</span><b>Buyurtma saqlandi</b>
    <p>№ <b>${order.id}</b><br>${money(order.total)}</p>
    <p style="color:#b8862f">Adminga yuborish va to‘lov keyingi bosqichda ulanadi.</p></div>
    <button class="dk-cta" type="button" data-close>Yopish</button>`);
});
document.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });

/* ---------- filtrlar / qidiruv ---------- */
document.addEventListener('click', e => {
  const c = e.target.closest('[data-cat]');
  if (c){ state.cat = c.dataset.cat; render(); return; }
  const p = e.target.closest('[data-p]');
  if (p){ openProduct(p.dataset.p); return; }
  if (e.target.closest('[data-cart]')) openCart();
});
document.addEventListener('input', e => {
  const q = e.target.closest('[data-q]');
  if (q){ state.q = q.value; render(); }
});
try { const tg = window.Telegram?.WebApp; tg?.ready(); tg?.expand(); tg?.setHeaderColor?.('#f7f7f8'); tg?.setBackgroundColor?.('#f7f7f8'); } catch {}

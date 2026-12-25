/* One — umumiy yuklanish ekrani (barcha o'yinlar uchun bir xil olmos logotip)
   Ishlatish: <script src="../assets/one-loader.js" data-game="BOWLING"></script> */
(function () {
  if (window.__oneLoader) return; window.__oneLoader = 1;
  var s = document.currentScript;
  var game = (s && s.dataset.game) || (document.title || 'One').replace(/^One\s*/i, '');
  var base = (s && s.dataset.base) || (s ? s.src.replace(/assets\/one-loader\.js.*$/, '') : './');
  var icon = base + 'assets/one-icon.png';
  var css = ''
    + '#one-loader{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;'
    + 'background:radial-gradient(circle at 50% 38%,#2a1408,#150a05 70%);transition:opacity .45s ease;color:#fff6e8;'
    + 'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}'
    + '#one-loader.hide{opacity:0;pointer-events:none}'
    + '#one-loader .olc{display:flex;flex-direction:column;align-items:center;text-align:center;padding:24px}'
    + '#one-loader .oll{width:96px;height:96px;border-radius:26px;background:#120a06;display:flex;align-items:center;justify-content:center;'
    + 'box-shadow:0 12px 40px rgba(232,160,96,.35),0 0 0 1px rgba(232,160,96,.25);animation:olp 2.2s ease-in-out infinite}'
    + '#one-loader .oll img{width:76px;height:76px;object-fit:contain;display:block}'
    + '@keyframes olp{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}'
    + '#one-loader h1{margin:20px 0 6px;font-size:30px;letter-spacing:.6px;font-weight:800}'
    + '#one-loader h1 b{color:#f0b860}'
    + '#one-loader p{margin:0 0 18px;font-size:14px;color:#c9a98d}'
    + '#one-loader .olb{width:220px;height:8px;border-radius:9px;background:#3a2219;overflow:hidden}'
    + '#one-loader .olb span{display:block;height:100%;width:10%;border-radius:9px;'
    + 'background:linear-gradient(90deg,#e8a060,#f0b860);transition:width .35s ease}'
    + '#one-loader .olo{margin-top:18px;font-size:13px;color:#a9907c;text-decoration:none;display:none}'
    ;
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var el = document.createElement('div');
  el.id = 'one-loader';
  el.innerHTML = '<div class="olc"><div class="oll"><img src="' + icon + '" alt="One"></div>'
    + '<h1>One <b>' + String(game).toUpperCase() + '</b></h1>'
    + '<div class="olb"><span id="one-loader-bar"></span></div>'
    + '<p id="one-loader-txt">Yuklanmoqda…</p></div>';
  function mount() { document.body.appendChild(el); tick(); }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
  var p = 10, done = false, t0 = Date.now();
  function tick() {
    if (done) return;
    p = Math.min(92, p + Math.random() * 9 + 3);
    var bar = document.getElementById('one-loader-bar'); if (bar) bar.style.width = p + '%';
    if (p < 92) setTimeout(tick, 220);
  }
  function hide() {
    if (done) return; done = true;
    var bar = document.getElementById('one-loader-bar'); if (bar) bar.style.width = '100%';
    var txt = document.getElementById('one-loader-txt'); if (txt) txt.textContent = 'Tayyor!';
    var wait = Math.max(0, 700 - (Date.now() - t0));
    setTimeout(function () { el.classList.add('hide'); setTimeout(function () { el.remove(); }, 500); }, wait);
  }
  if (document.readyState === 'complete') hide();
  else window.addEventListener('load', hide);
  setTimeout(hide, 6000); // har qanday holatda yopiladi
})();

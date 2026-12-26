// One — faqat o'yinlar: MARS, Pet World, Mafia
import {subGate,autoName} from './one-sub.js?v=1';
import {namePrompt,currentName} from './profile.js?v=3';
import {setupLanguages,languageSelector} from './translations.js?v=one-21';
import {htmlGames,setupGames,stopGames} from './one-games.js?v=8';
import {htmlRecipes,setupRecipes,clickRecipes,inputRecipes} from './one-recipes.js?v=5';
import {htmlTools} from './one-tools.js?v=6';
import {mountBanner,bannerLangHook} from './one-banners.js?v=2';
import './one-help.js?v=3';
const main=document.querySelector('#main');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const WL={wheel:['Ruletka','Рулетка','Roulette'],wheelSub:['Bugun bepul','Сегодня бесплатно','Free today']};const wl=k=>WL[k][{ru:1,en:2}[localStorage.getItem('olam-language')]||0];
const WHEEL=(()=>{const C=['#f0b860','#7a3b1c','#e8a35c','#4a2412','#f6c470','#8a4520','#e0924a','#5a2a14'];let p='';for(let i=0;i<8;i++){const a=(i*45-90)*Math.PI/180,b=((i+1)*45-90)*Math.PI/180;p+=`<path d="M20 20L${(20+17*Math.cos(a)).toFixed(2)} ${(20+17*Math.sin(a)).toFixed(2)}A17 17 0 0 1 ${(20+17*Math.cos(b)).toFixed(2)} ${(20+17*Math.sin(b)).toFixed(2)}Z" fill="${C[i]}"/>`}return `<span class="hw-ic" aria-hidden="true"><svg class="hw-rot" viewBox="0 0 40 40"><circle cx="20" cy="20" r="19.2" fill="#2a1408" stroke="#f0b860" stroke-width="1.6"/>${p}<circle cx="20" cy="20" r="5" fill="#fff3dc" stroke="#c97a36" stroke-width="1.4"/></svg><svg class="hw-pin" viewBox="0 0 40 40"><path d="M20 7L16.5 0h7z" fill="#fff3dc" stroke="#7a3b1c" stroke-width=".8"/></svg></span>`})();
const BRAND_ST='width:auto!important;height:24px!important;object-fit:contain;filter:drop-shadow(0 0 7px rgba(255,255,255,.8)) drop-shadow(0 1px 2px rgba(255,255,255,.5))';
const brandFor=cls=>`<span class="section-brand one-badge"><img src="./assets/one-text-black.png" alt="One" style="${BRAND_ST}"></span>`;
const tile=(href,cls,tag,title,text,n)=>`<a href="${href}" class="platform-tile ${cls}">${tag?`<span class="platform-tag${tag==='YANGI'?' is-new':''}">${tag}</span>`:''}${brandFor(cls)}<div class="section-visual" aria-hidden="true"></div><div class="platform-tile-content"><h3>${title}</h3>${text?`<p>${text}</p>`:''}</div><span class="section-number">${n}</span></a>`;
function home(){return `<div class="platform-home">
 <div class="home-tools">${languageSelector()}<a class="home-wheel no-tr" href="./ruletka/" aria-label="Sovg‘a ruletkasi">${WHEEL}<span><b data-hl="wheel">${esc(wl('wheel'))}</b><small data-hl="wheelSub">${esc(wl('wheelSub'))}</small></span></a></div>
 <button type="button" class="home-greeting one-name-btn" data-change-name><span>👋</span><div><small>One’GA XUSH KELIBSIZ</small><strong>Salom, ${esc(currentName())}!</strong></div><em class="one-name-edit">✏️ Ismni o‘zgartirish</em></button>
 <div class="platform-section-head"><div><span>O‘ZINGIZGA YOQQANINI TANLANG</span><h2>Bo‘limlar</h2></div></div>
 <div class="platform-grid premium-section-grid one-grid">
 ${tile('./mars/','mars-section','','One MARS','','01')}
 ${tile('./ramazon/','ramazon-section','YANGI','Ramazon 2027','','02')}
 ${tile('./jobs/','jobs-section one-jobs-wide','YANGI','One JOBS','','03')}
 ${tile('#games','games-section one-games-wide','8 TA','O‘yinlar','','04')}
 ${tile('#tools','tools-section one-tools-wide','7 TA','Foydali bo‘limlar','','05')}
 ${tile('#recipes','recipes-section one-recipes-wide','50 TA','Retseptlar','','06')}
 </div></div>`}
const LGT=()=>{try{const l=localStorage.getItem('olam-language')||'uz';return ['uz','ru','en'].includes(l)?l:'uz'}catch{return 'uz'}};
const T3=(u,r,e)=>{const m={uz:u,ru:r,en:e};return m[LGT()]||u};
function entry(){return `<div class="entry">
 <div class="entry-top"><img class="entry-logo" src="./assets/one-text.png" alt="One"><div class="entry-hi"><strong>${esc(T3('Salom','Привет','Hi'))}, ${esc(currentName())}! 👋</strong><small>${esc(T3('Qaysi bo‘limga kiramiz?','В какой раздел зайдём?','Which section shall we open?'))}</small></div></div>
 <a class="entry-card is-main" href="#home"><span class="entry-art" aria-hidden="true">🎮</span><span class="entry-body"><strong>${esc(T3('Asosiy','Основное','Main'))}</strong><small>${esc(T3('O‘yinlar · Retseptlar · Bo‘limlar','Игры · Рецепты · Разделы','Games · Recipes · Sections'))}</small></span><span class="entry-go" aria-hidden="true">›</span></a>
 <a class="entry-card is-shop" href="./dokon/"><span class="entry-art" aria-hidden="true">🛍️</span><span class="entry-body"><strong>${esc(T3('Dokon','Магазин','Store'))}</strong><small>${esc(T3('Kiyim-kechak do‘koni','Магазин одежды','Clothing store'))}</small></span><span class="entry-go" aria-hidden="true">›</span></a>
 <p class="entry-foot">ONE · 2026</p></div>`}
function curRoute(){const r=location.hash.replace(/^#/,'');if(!r)return '';if(/^tgWebApp/i.test(r))return '';return r}
function render(){stopGames();const h=curRoute();if(h==='online'||h==='mafia'){location.replace('/mafia-lobby/?v=om-1');return}const crumb=document.querySelector('#crumb');document.querySelectorAll('[data-nav]').forEach(n=>n.classList.toggle('active',n.dataset.nav===(h.split('/')[0]==='recipes'||h==='tools'?h.split('/')[0]:h.split('/')[0]==='games'?'games':'home')));if(h==='games'||h.startsWith('games/')){if(crumb)crumb.textContent='O‘yinlar';main.innerHTML=htmlGames(h);setupGames(h);if(h==='games'){main.querySelector('.recipes-hero')?.remove();mountBanner('games')}window.scrollTo(0,0);return}if(h==='tools'){if(crumb)crumb.textContent='Foydali bo‘limlar';main.innerHTML=htmlTools();main.querySelector('.recipes-hero')?.remove();mountBanner('tools');window.scrollTo(0,0);return}if(h==='recipes'||h.startsWith('recipes/')){if(crumb)crumb.textContent='Retseptlar';main.innerHTML=htmlRecipes(h.split('/')[1]);setupRecipes();main.querySelector('.recipes-hero')?.remove();mountBanner('recipes');window.scrollTo(0,0);return}if(!h){if(crumb)crumb.textContent='Boshlash';main.innerHTML=entry();window.scrollTo(0,0);return}if(h&&h!=='home')history.replaceState(null,'',location.pathname);if(crumb)crumb.textContent='Bosh sahifa';main.innerHTML=home();mountBanner('home');window.scrollTo(0,0)}
main.addEventListener('click',e=>{if(e.target.closest('[data-change-name]')){namePrompt();return}clickRecipes(e.target)});main.addEventListener('input',e=>{inputRecipes(e.target)});
try{const tg=window.Telegram?.WebApp;tg?.ready();tg?.expand();tg?.setHeaderColor?.('#1b0e0a');tg?.setBackgroundColor?.('#1b0e0a')}catch{}
try{const sp=window.Telegram?.WebApp?.initDataUnsafe?.start_param||new URLSearchParams(location.search).get('tgWebAppStartParam')||'';if(/^install/.test(sp)&&!sessionStorage.getItem('one-install-go')){sessionStorage.setItem('one-install-go','1');location.replace('/install/?from=bot')}else if(/^terr_?\d{4}$/.test(sp)&&!sessionStorage.getItem('one-terr-go')){sessionStorage.setItem('one-terr-go','1');location.replace('/territory/?room='+sp.replace(/\D/g,''))}else if(/^halal_\d{6,14}$/.test(sp)&&!sessionStorage.getItem('one-halal-go')){sessionStorage.setItem('one-halal-go','1');location.replace('/halal/')}}catch{}
addEventListener('hashchange',render);bannerLangHook(()=>{const o=document.querySelector('.onb');if(o){const k=o.dataset.onb;o.remove();mountBanner(k)}});addEventListener('olam-name-changed',render);
render();
setupLanguages();
autoName();subGate();

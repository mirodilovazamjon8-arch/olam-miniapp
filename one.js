// One — faqat o'yinlar: MARS, Pet World, Mafia
import {subGate,autoName} from './one-sub.js?v=1';
import {namePrompt,currentName} from './profile.js?v=3';
import {setupLanguages,languageSelector} from './translations.js?v=one-21';
import {htmlGames,setupGames,stopGames} from './one-games.js?v=7';
import {htmlRecipes,setupRecipes,clickRecipes,inputRecipes} from './one-recipes.js?v=5';
import {htmlTools} from './one-tools.js?v=6';
import {mountBanner,bannerLangHook} from './one-banners.js?v=1';
import './one-help.js?v=3';
const main=document.querySelector('#main');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const WL={wheel:['Ruletka','Рулетка','Roulette'],wheelSub:['Bugun bepul','Сегодня бесплатно','Free today']};const wl=k=>WL[k][{ru:1,en:2}[localStorage.getItem('olam-language')]||0];
const WHEEL=(()=>{const C=['#f0b860','#7a3b1c','#e8a35c','#4a2412','#f6c470','#8a4520','#e0924a','#5a2a14'];let p='';for(let i=0;i<8;i++){const a=(i*45-90)*Math.PI/180,b=((i+1)*45-90)*Math.PI/180;p+=`<path d="M20 20L${(20+17*Math.cos(a)).toFixed(2)} ${(20+17*Math.sin(a)).toFixed(2)}A17 17 0 0 1 ${(20+17*Math.cos(b)).toFixed(2)} ${(20+17*Math.sin(b)).toFixed(2)}Z" fill="${C[i]}"/>`}return `<span class="hw-ic" aria-hidden="true"><svg class="hw-rot" viewBox="0 0 40 40"><circle cx="20" cy="20" r="19.2" fill="#2a1408" stroke="#f0b860" stroke-width="1.6"/>${p}<circle cx="20" cy="20" r="5" fill="#fff3dc" stroke="#c97a36" stroke-width="1.4"/></svg><svg class="hw-pin" viewBox="0 0 40 40"><path d="M20 7L16.5 0h7z" fill="#fff3dc" stroke="#7a3b1c" stroke-width=".8"/></svg></span>`})();
const BRAND_ST='width:auto!important;height:24px!important;object-fit:contain;filter:drop-shadow(0 0 7px rgba(255,255,255,.8)) drop-shadow(0 1px 2px rgba(255,255,255,.5))';
const brandFor=cls=>`<span class="section-brand one-badge"><img src="./assets/one-text-black.png" alt="One" style="${BRAND_ST}"></span>`;
const tile=(href,cls,tag,title,text,n)=>`<a href="${href}" class="platform-tile ${cls}">${tag?`<span class="platform-tag${tag==='YANGI'?' is-new':''}">${tag}</span>`:''}${brandFor(cls)}<div class="section-visual" aria-hidden="true"></div><div class="platform-tile-content"><h3>${title}</h3>${text?`<p>${text}</p>`:''}</div><span class="section-number">${n}</span></a>`;
const LGT=()=>{try{const l=localStorage.getItem('olam-language')||'uz';return ['uz','ru','en'].includes(l)?l:'uz'}catch{return 'uz'}};
const T3=(u,r,e)=>{const m={uz:u,ru:r,en:e};return m[LGT()]||u};
const hubItems=()=>[
 {href:'#games',art:'./assets/desert/c-games.webp',t:T3('O‘yinlar','Игры','Games'),s:T3('Mafia · Bouling · Snake','Мафия · Боулинг · Змейка','Mafia · Bowling · Snake'),b:T3('8 TA','8 ИГР','8 GAMES')},
 {href:'#tools',art:'./assets/desert/c-tools.webp',t:T3('Foydali bo‘limlar','Полезные разделы','Useful sections'),s:T3('QR · Ish · CV · Halol','QR · Работа · CV · Халяль','QR · Jobs · CV · Halal'),b:T3('7 TA','7 РАЗДЕЛОВ','7 SECTIONS')},
 {href:'#recipes',art:'./assets/desert/c-recipes.webp',t:T3('Retseptlar','Рецепты','Recipes'),s:T3('Har kuni yangi taomlar','Новые блюда каждый день','New dishes every day'),b:T3('50 TA','50 РЕЦЕПТОВ','50 RECIPES')},
 {href:'./mars/',art:'./assets/desert/c-mars.webp',t:'One MARS',s:T3('3D Mars shahri','3D город на Марсе','3D Mars city'),b:T3('YANGI','НОВОЕ','NEW')},
 {href:'./ramazon/',art:'./assets/desert/c-ramazon.webp',t:T3('Ramazon 2027','Рамадан 2027','Ramadan 2027'),s:T3('Ro‘za, namoz, duolar','Пост, намаз, дуа','Fasting and prayer'),b:''},
 {href:'./jobs/',art:'./assets/desert/c-jobs.webp',t:'One JOBS',s:T3('Ish va vakansiyalar','Работа и вакансии','Jobs and vacancies'),b:''}
];
function home(){return `<div class="hub">
 <div class="home-tools">${languageSelector()}<a class="home-wheel no-tr" href="./ruletka/" aria-label="Sovg‘a ruletkasi">${WHEEL}<span><b data-hl="wheel">${esc(wl('wheel'))}</b><small data-hl="wheelSub">${esc(wl('wheelSub'))}</small></span></a></div>
 <button type="button" class="hub-hello one-name-btn" data-change-name><span class="hub-hi" aria-hidden="true">👋</span><span class="hub-hello-tx"><strong>${esc(T3('Salom','Привет','Hi'))}, ${esc(currentName())}!</strong><small>${esc(T3('Qaysi bo‘limga kiramiz?','В какой раздел зайдём?','Which section shall we open?'))}</small></span><em class="one-name-edit">✏️</em></button>
 <div class="hub-list">${hubItems().map(c=>`<a class="hub-card" href="${c.href}"><span class="hub-body"><span class="hub-trow"><strong>${esc(c.t)}</strong></span><small>${esc(c.s)}</small></span><span class="hub-thumb" aria-hidden="true" style="background-image:url('${c.art}')"></span><span class="hub-go" aria-hidden="true">›</span></a>`).join('')}</div>
 <p class="hub-foot">ONE · 2026</p></div>`}
function render(){stopGames();const h=location.hash.slice(1);if(h==='online'||h==='mafia'){location.replace('/mafia-lobby/index.html?v=om-1');return}const crumb=document.querySelector('#crumb');document.querySelectorAll('[data-nav]').forEach(n=>n.classList.toggle('active',n.dataset.nav===(h.split('/')[0]==='recipes'||h==='tools'?h.split('/')[0]:h.split('/')[0]==='games'?'games':'home')));if(h==='games'||h.startsWith('games/')){if(crumb)crumb.textContent='O‘yinlar';main.innerHTML=htmlGames(h);setupGames(h);if(h==='games'){main.querySelector('.recipes-hero')?.remove();mountBanner('games')}window.scrollTo(0,0);return}if(h==='tools'){if(crumb)crumb.textContent='Foydali bo‘limlar';main.innerHTML=htmlTools();main.querySelector('.recipes-hero')?.remove();mountBanner('tools');window.scrollTo(0,0);return}if(h==='recipes'||h.startsWith('recipes/')){if(crumb)crumb.textContent='Retseptlar';main.innerHTML=htmlRecipes(h.split('/')[1]);setupRecipes();main.querySelector('.recipes-hero')?.remove();mountBanner('recipes');window.scrollTo(0,0);return}if(h&&h!=='home')history.replaceState(null,'',location.pathname);if(crumb)crumb.textContent='Bosh sahifa';main.innerHTML=home();window.scrollTo(0,0)}
main.addEventListener('click',e=>{if(e.target.closest('[data-change-name]')){namePrompt();return}clickRecipes(e.target)});main.addEventListener('input',e=>{inputRecipes(e.target)});
try{const tg=window.Telegram?.WebApp;tg?.ready();tg?.expand();tg?.setHeaderColor?.('#1b0e0a');tg?.setBackgroundColor?.('#1b0e0a')}catch{}
try{const sp=window.Telegram?.WebApp?.initDataUnsafe?.start_param||new URLSearchParams(location.search).get('tgWebAppStartParam')||'';if(/^install/.test(sp)&&!sessionStorage.getItem('one-install-go')){sessionStorage.setItem('one-install-go','1');location.replace('/install/?from=bot')}else if(/^terr_?\d{4}$/.test(sp)&&!sessionStorage.getItem('one-terr-go')){sessionStorage.setItem('one-terr-go','1');location.replace('/territory/?room='+sp.replace(/\D/g,''))}else if(/^halal_\d{6,14}$/.test(sp)&&!sessionStorage.getItem('one-halal-go')){sessionStorage.setItem('one-halal-go','1');location.replace('/halal/')}}catch{}
addEventListener('hashchange',render);
// Til almashtirilganda hub matnlari ham yangilansin
document.addEventListener('click',e=>{if(!e.target.closest('[data-language]'))return;setTimeout(()=>{const h=location.hash.slice(1);if(!h||h==='home')render()},0)});bannerLangHook(()=>{const o=document.querySelector('.onb');if(o){const k=o.dataset.onb;o.remove();mountBanner(k)}});addEventListener('olam-name-changed',render);
render();
setupLanguages();
autoName();subGate();

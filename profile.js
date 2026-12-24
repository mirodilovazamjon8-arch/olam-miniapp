// Telegram's client data is used only to suggest a display name; it is not authentication.
const key='olam-display-name';
const clean=s=>String(s??'').replace(/\s+/g,' ').trim().slice(0,64);
export function currentName(){return clean(localStorage.getItem(key))||'Mehmon'}
export function namePrompt(){
 const tg=window.Telegram?.WebApp?.initDataUnsafe?.user;
 const telegramName=tg?(clean(tg.username)?'@'+clean(tg.username):clean([tg.first_name,tg.last_name].filter(Boolean).join(' '))):'';
 const fallback=currentName();
 // Preserve the user's previously selected display name across app openings.
 const proposed=clean(localStorage.getItem(key))||telegramName||fallback;
 const overlay=document.createElement('div');overlay.className='name-overlay';
 overlay.innerHTML=`<section class="name-dialog" role="dialog" aria-modal="true" aria-labelledby="name-title"><div class="name-dialog-icon">👋</div><span class="name-kicker">Olam’GA XUSH KELIBSIZ</span><h1 id="name-title">Qanday nom bilan kirasiz?</h1><p class="name-explain"></p><div class="name-current"><small>HOZIRGI ISMINGIZ</small><strong></strong></div><form class="name-edit" hidden><label>Yangi ismingiz<input name="name" type="text" maxlength="64" required autocomplete="nickname" placeholder="Ismingizni yozing"></label><button class="button" type="submit">Saqlash va davom etish →</button><button class="name-cancel" type="button">← Orqaga</button></form><div class="name-actions"><button class="button name-continue" type="button">Hozirgi ismda davom etish →</button><button class="button secondary name-change" type="button">✏️ Ismni almashtirish</button></div></section>`;
 overlay.querySelector('.name-current strong').textContent=proposed;
 overlay.querySelector('.name-explain').textContent=telegramName?'Telegram’dagi nomingiz aniqlandi. Xohlasangiz, uni o‘zgartirishingiz mumkin.':'Telegram ma’lumotlari mavjud emas. Mehmon nomida davom eting yoki o‘zingizga ism tanlang.';
 document.body.append(overlay);
 const actions=overlay.querySelector('.name-actions'), form=overlay.querySelector('.name-edit'), input=form.elements.name;
 function finish(name){localStorage.setItem(key,clean(name)||'Mehmon');overlay.remove();window.dispatchEvent(new Event('olam-name-changed'))}
 overlay.querySelector('.name-continue').addEventListener('click',()=>finish(proposed));
 overlay.querySelector('.name-change').addEventListener('click',()=>{actions.hidden=true;form.hidden=false;input.value=proposed==='Mehmon'?'':proposed;input.focus();input.select()});
 overlay.querySelector('.name-cancel').addEventListener('click',()=>{form.hidden=true;actions.hidden=false;overlay.querySelector('.name-change').focus()});
 form.addEventListener('submit',e=>{e.preventDefault();if(clean(input.value))finish(input.value);else input.focus()});
 overlay.querySelector('.name-continue').focus();
}

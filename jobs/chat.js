// Olam JOBS — xabarlar: suhbatlar ro‘yxati va real vaqtli chat (matn, rasm, hujjat ≤ 5 MB, o‘qildi belgisi, bloklash, shikoyat).
import {
  S,
  t,
  esc,
  nl,
  ic,
  call,
  toast,
  errMsg,
  sheet,
  confirmBox,
  loading,
  empty,
  errorBox,
  ago,
  date,
  time,
  haptic,
  on,
  wsLive,
  sendWs,
  chooseFile,
  fileToPayload,
  fixUz,
  openLink,
  $,
  $$
} from './core.js?v=j2';
import { avatar, vbadge, reportSheet } from './ui.js?v=j2';

const view = document.getElementById('view');

// ---------- SUHBATLAR RO‘YXATI
async function list({ alive }) {
  const draw = j => {
    view.innerHTML = `<header class="pagehead"><h2>${t('Xabarlar')}</h2><span></span></header>
    <div class="list chats">${
      j.items.length
        ? j.items
            .map(
              c => `<a class="crow ${c.unread ? 'unread' : ''}" href="#/chat/${c.id}">${avatar(c.other.avatar, c.other.name)}
      <div class="grow"><div class="row between"><b>${esc(c.other.name)}${vbadge(c.other.verified)}</b><small>${esc(ago(c.lastAt))}</small></div>
      ${c.vacancyTitle ? `<small class="lavt">${ic('brief')}${esc(c.vacancyTitle)}</small>` : ''}
      <div class="row between"><small class="last">${c.blockedByMe || c.blockedByOther ? ic('block') + t('Bloklangan') : esc(c.last || '')}</small>${c.unread ? `<b class="badge static">${c.unread}</b>` : ''}</div></div></a>`
            )
            .join('')
        : empty(
            'chat',
            t('Hali xabarlar yo‘q'),
            S.me.mode === 'hire'
              ? t('Suhbat ariza yoki nomzodga yuborilgan taklif orqali boshlanadi.')
              : t(
                  'Suhbat vakansiyaga ariza yuborganingizdan yoki ish beruvchi taklif qilganidan keyin boshlanadi.'
                ),
            `<a class="btn sm" href="${S.me.mode === 'hire' ? '#/cands' : '#/search'}">${S.me.mode === 'hire' ? t('Ishchilar katalogi') : t('Vakansiyalarni ko‘rish')}</a>`
          )
    }</div>
    <p class="footnote">${ic('shield')} ${t('Xabarlarni faqat suhbat ishtirokchilari ko‘radi. Hech qachon ishga kirish uchun oldindan pul to‘lamang.')}</p>`;
  };
  const j = await call('conv.list');
  if (!alive()) return;
  draw(j);
  let tm = 0;
  const reload = () => {
    clearTimeout(tm);
    tm = setTimeout(
      () =>
        call('conv.list')
          .then(x => alive() && draw(x))
          .catch(() => {}),
      300
    );
  };
  const off = on((ev, m) => ev === 'rt' && (m.t === 'msg' || m.t === 'read') && reload());
  const poll = setInterval(() => !wsLive() && reload(), 10000);
  return () => {
    off();
    clearInterval(poll);
    clearTimeout(tm);
  };
}

// ---------- CHAT
const fsize = n =>
  n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
async function chat({ m, alive }) {
  const id = m[1];
  let j = await call('conv.get', { id });
  if (!alive()) return;
  let msgs = j.messages,
    more = j.more,
    otherRead = j.otherRead,
    typingT = 0,
    lastTyping = 0,
    sending = false;
  const me = S.me.uid;
  const c = () => j.conv;
  const head = () => `<header class="chat-head glass">
      <button class="icon-btn" onclick="history.length>1?history.back():location.hash='#/chats'">${ic('back')}</button>
      ${c().other.employer && c().other.company ? `<a class="ch-who" href="#/company/${c().other.company}">` : `<div class="ch-who">`}${avatar(c().other.avatar, c().other.name, 'sm')}<div><b>${esc(c().other.name)}${vbadge(c().other.verified)}</b><small data-typing>${c().vacancyTitle ? esc(c().vacancyTitle) : c().other.employer ? t('Ish beruvchi') : t('Nomzod')}</small></div>${c().other.employer && c().other.company ? '</a>' : '</div>'}
      <button class="icon-btn" data-menu>${ic('more')}</button></header>`;
  const bubble = x => {
    if (x.kind === 'system')
      return `<div class="sys-msg"><span>${nl(x.body)}</span><small>${esc(time(x.created))}</small></div>`;
    const mine = x.sender === me;
    let inner = '';
    if (x.kind === 'image' && x.file)
      inner = `<a class="mimg" data-ext="${esc(x.file.url)}" href="#"><img src="${esc(x.file.url)}" alt="" loading="lazy"></a>`;
    else if (x.kind === 'file' && x.file)
      inner = `<a class="mfile" data-ext="${esc(x.file.url)}" href="#">${ic('file')}<span><b>${esc(x.file.name)}</b><small>${esc(fsize(x.file.size))}</small></span>${ic('download')}</a>`;
    else if (x.kind !== 'text') inner = `<i class="muted">${t('Fayl muddati tugagan yoki o‘chirilgan')}</i>`;
    if (x.body)
      inner += `<p>${nl(x.body).replace(/(https?:\/\/[^\s<]+)/g, u => `<a href="#" data-ext="${u}">${u}</a>`)}</p>`;
    const tick = mine
      ? x.pending
        ? `<i class="tick">${ic('clock')}</i>`
        : `<i class="tick ${otherRead >= x.created ? 'read' : ''}">${ic('check')}${otherRead >= x.created ? ic('check') : ''}</i>`
      : '';
    return `<div class="msg ${mine ? 'me' : 'them'} ${x.pending ? 'pending' : ''}" data-mid="${x.id}">${inner}<div class="meta">${esc(time(x.created))}${tick}</div></div>`;
  };
  const day = ts => new Date(ts).toDateString();
  const msgsHtml = () => {
    let out = more
      ? `<button class="btn ghost xs center-btn" data-older>${t('Avvalgi xabarlar')}</button>`
      : '';
    let d = '';
    for (const x of msgs) {
      if (day(x.created) !== d)
        ((d = day(x.created)),
          (out += `<div class="day-sep"><span>${esc(day(x.created) === new Date().toDateString() ? t('Bugun') : date(x.created))}</span></div>`));
      out += bubble(x);
    }
    return (
      out ||
      `<div class="empty sm"><p>${t('Suhbatni boshlang. Xushmuomala bo‘ling va shaxsiy ma’lumotlarni faqat ishonch hosil qilgandan keyin ulashing.')}</p></div>`
    );
  };
  const composer = () => {
    const cv = c();
    if (cv.blockedByMe)
      return `<div class="composer blocked"><span>${t('Siz bu suhbatni blokladingiz')}</span><button class="btn xs ghost" data-unblock>${t('Blokdan chiqarish')}</button></div>`;
    if (cv.blockedByOther)
      return `<div class="composer blocked"><span>${t('Suhbatdosh aloqani chekladi')}</span></div>`;
    return `<form class="composer glass" data-form><button type="button" class="icon-btn" data-attach aria-label="${t('Fayl biriktirish')}">${ic('clip')}</button><textarea rows="1" name="text" maxlength="3000" placeholder="${t('Xabar yozing…')}" enterkeyhint="send"></textarea><button class="send" aria-label="${t('Yuborish')}">${ic('send')}</button></form>`;
  };
  view.innerHTML = `<div class="chat">${head()}<div class="msgs" data-msgs>${msgsHtml()}</div><div data-comp>${composer()}</div></div>`;
  const box = $('[data-msgs]', view);
  const toBottom = (smooth = false) =>
    requestAnimationFrame(() =>
      box.scrollTo({ top: box.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
    );
  const nearBottom = () => box.scrollHeight - box.scrollTop - box.clientHeight < 120;
  const paint = (keep = nearBottom()) => {
    box.innerHTML = msgsHtml();
    if (keep) toBottom();
  };
  const bindComposer = () => {
    $('[data-comp]', view).innerHTML = composer();
    const f = $('[data-form]', view);
    if (!f) return;
    const ta = f.text;
    const grow = () => {
      ta.style.height = 'auto';
      ta.style.height = Math.min(120, ta.scrollHeight) + 'px';
    };
    ta.oninput = () => {
      grow();
      if (Date.now() - lastTyping > 3000) ((lastTyping = Date.now()), sendWs({ t: 'typing', conv: id }));
    };
    ta.onkeydown = e => {
      if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer:fine)').matches) {
        e.preventDefault();
        f.requestSubmit();
      }
    };
    f.onsubmit = async e => {
      e.preventDefault();
      const txt = fixUz(ta.value.trim());
      if (!txt || sending) return;
      ta.value = '';
      grow();
      await send({ text: txt });
      ta.focus();
    };
  };
  const send = async body => {
    sending = true;
    const tmp = {
      id: 'p' + Date.now(),
      sender: me,
      kind: body.file ? (body.file.mime.startsWith('image/') ? 'image' : 'file') : 'text',
      body: body.text || '',
      created: Date.now(),
      pending: true,
      file: body.file
        ? { url: body.preview || '', name: body.file.name, size: Math.round((body.file.b64.length * 3) / 4) }
        : null
    };
    msgs.push(tmp);
    paint(true);
    try {
      const r = await call('msg.send', { conv: id, text: body.text || '', file: body.file });
      const i = msgs.indexOf(tmp);
      if (!msgs.some(x => x.id === r.m.id)) msgs.splice(i, 1, r.m);
      else msgs.splice(i, 1);
      haptic();
      paint(true);
    } catch (e) {
      msgs.splice(msgs.indexOf(tmp), 1);
      paint();
      toast(errMsg(e), 'err');
      if (e.code === 'blocked') reloadAll();
    } finally {
      sending = false;
    }
  };
  const reloadAll = async () => {
    try {
      const x = await call('conv.get', { id });
      if (!alive()) return;
      j = x;
      const pend = msgs.filter(m => m.pending);
      msgs = x.messages.concat(pend);
      otherRead = x.otherRead;
      more = x.more;
      $('.chat-head', view).outerHTML = head();
      paint();
      bindComposer();
    } catch {}
  };
  let rT = 0;
  const off = on((ev, d) => {
    if (ev !== 'rt' || d.conv !== id) return;
    if (d.t === 'msg') {
      if (d.m && !msgs.some(x => x.id === d.m.id)) {
        if (d.m.sender === me && sending) return; // o‘z xabarimiz javobda keladi
        msgs.push(d.m);
        paint();
      }
      clearTimeout(rT);
      rT = setTimeout(reloadAll, d.m ? 600 : 100); // o‘qildi belgisini serverga yozish va blok holatini yangilash
    } else if (d.t === 'read') {
      otherRead = Math.max(otherRead, d.at || Date.now());
      paint();
    } else if (d.t === 'typing') {
      const el = $('[data-typing]', view);
      if (!el) return;
      el.textContent = t('yozmoqda…');
      el.classList.add('lavt');
      clearTimeout(typingT);
      typingT = setTimeout(() => {
        el.textContent = c().vacancyTitle || (c().other.employer ? t('Ish beruvchi') : t('Nomzod'));
        el.classList.remove('lavt');
      }, 3500);
    }
  });
  const poll = setInterval(() => !wsLive() && document.visibilityState === 'visible' && reloadAll(), 6000);

  view.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-older')) {
      b.disabled = true;
      try {
        const x = await call('conv.get', { id, before: msgs.find(m => !m.pending)?.id });
        const h = box.scrollHeight;
        msgs = x.messages.concat(msgs);
        more = x.more;
        paint(false);
        box.scrollTop = box.scrollHeight - h;
      } catch (er) {
        toast(errMsg(er), 'err');
        b.disabled = false;
      }
    }
    if (b.hasAttribute('data-attach')) {
      const f = await chooseFile(
        'image/jpeg,image/png,image/webp,application/pdf,.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain'
      );
      if (!f) return;
      if (f.size > 5 * 1024 * 1024 && !f.type.startsWith('image/'))
        return toast(t('Fayl hajmi 5 MB dan oshmasin'), 'err');
      try {
        const p = await fileToPayload(f);
        if (!p.mime || p.mime === 'application/octet-stream') {
          const ext = (f.name.split('.').pop() || '').toLowerCase();
          p.mime =
            {
              pdf: 'application/pdf',
              doc: 'application/msword',
              docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
              txt: 'text/plain'
            }[ext] || p.mime;
        }
        const preview = p.mime.startsWith('image/') ? `data:${p.mime};base64,${p.b64}` : '';
        await send({ file: p, preview });
      } catch (er) {
        toast(errMsg(er), 'err');
      }
    }
    if (b.hasAttribute('data-unblock')) {
      try {
        await call('conv.block', { id, on: false });
        toast(t('Blokdan chiqarildi'), 'ok');
        reloadAll();
      } catch (er) {
        toast(errMsg(er), 'err');
      }
    }
    if (b.hasAttribute('data-menu')) {
      const cv = c();
      const s = sheet(
        `<div class="pick-list">
        ${cv.kind === 'app' ? `<button class="pick" data-go="#/${cv.other.employer ? 'myapp' : 'app'}/${cv.ref}"><span>${ic('doc')} ${t('Arizani ochish')}</span></button>` : ''}
        ${cv.vacancy ? `<button class="pick" data-go="#/vac/${cv.vacancy}"><span>${ic('brief')} ${t('Vakansiyani ochish')}</span></button>` : ''}
        ${!cv.other.employer ? `<button class="pick" data-go="#/cand/${cv.other.uid}"><span>${ic('user')} ${t('Nomzod profili')}</span></button>` : ''}
        <button class="pick" data-block><span>${ic('block')} ${cv.blockedByMe ? t('Blokdan chiqarish') : t('Bloklash')}</span></button>
        <button class="pick danger-t" data-rep><span>${ic('flag')} ${t('Shikoyat qilish')}</span></button></div>`,
        { title: cv.other.name }
      );
      s.addEventListener('click', async ev => {
        const x = ev.target.closest('button');
        if (!x) return;
        if (x.dataset.go) return (s.close(), (location.hash = x.dataset.go));
        if (x.hasAttribute('data-rep')) return (s.close(), reportSheet('user', cv.other.uid));
        if (x.hasAttribute('data-block')) {
          s.close();
          const onNow = !cv.blockedByMe;
          if (
            onNow &&
            !(await confirmBox(
              t('Bloklasangiz, bu suhbatda xabar yozib bo‘lmaydi va u sizga yangi taklif yubora olmaydi.'),
              t('Bloklash'),
              true
            ))
          )
            return;
          try {
            await call('conv.block', { id, on: onNow });
            toast(onNow ? t('Bloklandi') : t('Blokdan chiqarildi'), 'ok');
            reloadAll();
          } catch (er) {
            toast(errMsg(er), 'err');
          }
        }
      });
    }
  };
  // xabar ustiga uzoq bosish — shikoyat
  let lp = 0;
  box.addEventListener('pointerdown', e => {
    const el = e.target.closest('.msg.them');
    if (!el || !/^\d+$/.test(el.dataset.mid)) return;
    lp = setTimeout(() => {
      haptic('medium');
      const s = sheet(
        `<div class="pick-list"><button class="pick danger-t" data-r><span>${ic('flag')} ${t('Xabar ustidan shikoyat')}</span></button></div>`
      );
      s.querySelector('[data-r]').onclick = () => (s.close(), reportSheet('message', el.dataset.mid));
    }, 550);
  });
  ['pointerup', 'pointercancel', 'pointermove'].forEach(k => box.addEventListener(k, () => clearTimeout(lp)));
  bindComposer();
  toBottom();
  return () => {
    off();
    clearInterval(poll);
    clearTimeout(rT);
    clearTimeout(typingT);
    view.onclick = null;
  };
}

export const CHAT = {
  routes: [
    [/^\/chats$/, p => list(p)],
    [/^\/chat\/([a-z0-9]+)$/, p => chat(p)]
  ]
};

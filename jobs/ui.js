// Olam JOBS — umumiy komponentlar: vakansiya/nomzod/kompaniya kartalari, CV ko‘rinishi, shikoyat, telefon tasdiqlash.
import {
  S,
  REF,
  t,
  esc,
  nl,
  ic,
  salary,
  ago,
  date,
  initials,
  phoneFmt,
  call,
  toast,
  errMsg,
  sheet,
  haptic,
  tg,
  API
} from './core.js?v=j2';

export const logo = (src, name, cls = '') =>
  src
    ? `<img class="logo ${cls}" src="${esc(src)}" alt="" loading="lazy">`
    : `<span class="logo ph ${cls}">${esc(initials(name))}</span>`;
export const avatar = (src, name, cls = '') =>
  src
    ? `<img class="ava ${cls}" src="${esc(src)}" alt="" loading="lazy">`
    : `<span class="ava ph ${cls}">${esc(initials(name))}</span>`;
export const vbadge = (on, label = t('Tasdiqlangan telefon')) =>
  on ? `<span class="vb" title="${esc(label)}">${ic('verified')}</span>` : '';
export const testBadge = on => (on ? `<span class="tag test">${t('TEST')}</span>` : '');
const place = v => [v.district, v.regionName || REF.regionName(v.region)].filter(Boolean).join(', ');

export function vacCard(v, opt = {}) {
  return `<article class="vcard glass ${v.vip ? 'vip' : ''}" data-href="#/vac/${v.id}">
    <div class="vc-top">${logo(v.company?.logo, v.company?.name)}
      <div class="vc-h"><h4>${esc(v.title)}</h4><p>${esc(v.company?.name || '')}${vbadge(v.company?.verified)}</p></div>
      ${opt.noSave ? '' : `<button class="save-btn ${v.saved ? 'on' : ''}" data-save-job="${v.id}" aria-label="${t('Saqlash')}">${ic('bookmark')}</button>`}
    </div>
    <div class="vc-sal">${esc(salary(v))}</div>
    <div class="chips">
      <span class="chip">${ic('pin')}${esc(place(v))}</span>
      <span class="chip">${ic('clock')}${esc(REF.pair('schedules', v.schedule))}</span>
      ${v.work !== 'office' ? `<span class="chip lav">${esc(REF.pair('work', v.work))}</span>` : ''}
      <span class="chip">${ic('brief')}${esc(REF.pair('exp', v.exp))}</span>
    </div>
    <div class="vc-foot"><span>${esc(ago(v.published))}</span>${v.vip ? `<span class="tag vipt">${ic('crown')}VIP</span>` : ''}${testBadge(v.is_test)}${opt.status ? statusTag(v.status) : ''}</div>
  </article>`;
}
export const VSTATUS = {
  active: ['Faol', 'ok'],
  moderation: ['Tekshiruvda', 'warn'],
  draft: ['Qoralama', ''],
  paused: ['To‘xtatilgan', ''],
  closed: ['Yopilgan', ''],
  rejected: ['Rad etildi', 'bad'],
  hidden: ['Yashirilgan', 'bad']
};
export const statusTag = s =>
  `<span class="tag st ${VSTATUS[s]?.[1] || ''}">${esc(t(VSTATUS[s]?.[0] || s))}</span>`;
export const ASTATUS = { new: 'new', review: 'warn', interview: 'lav', accepted: 'ok', rejected: 'bad' };
export const appTag = s =>
  `<span class="tag st ${ASTATUS[s] || ''}">${esc(t(REF.pair('appStatus', s)))}</span>`;

export function candCard(c, opt = {}) {
  return `<article class="ccard glass" data-href="#/cand/${c.uid}">
    <div class="vc-top">${avatar(c.avatar, c.name)}
      <div class="vc-h"><h4>${esc(c.name)}${vbadge(c.verified, t('Telefon tasdiqlangan'))}</h4><p>${esc(c.profession || t('Kasb ko‘rsatilmagan'))}</p></div>
      ${opt.noSave ? '' : `<button class="save-btn ${c.saved ? 'on' : ''}" data-save-cand="${c.uid}" aria-label="${t('Saqlash')}">${ic('bookmark')}</button>`}
    </div>
    <div class="chips">
      ${c.region ? `<span class="chip">${ic('pin')}${esc([c.district, c.regionName].filter(Boolean).join(', '))}</span>` : ''}
      ${c.exp ? `<span class="chip">${ic('brief')}${esc(REF.pair('exp', c.exp))}</span>` : ''}
      ${c.salary ? `<span class="chip lav">${ic('wallet')}${esc(salary({ salary_min: c.salary }))}</span>` : ''}
      ${c.hasCv ? `<span class="chip ok">${ic('doc')}CV</span>` : ''}
      ${c.rating ? `<span class="chip">${ic('star')}${c.rating} (${c.reviews})</span>` : ''}
    </div>
    ${
      c.skills?.length
        ? `<div class="skills">${c.skills
            .slice(0, 5)
            .map(s => `<span>${esc(s)}</span>`)
            .join('')}</div>`
        : ''
    }
    ${testBadge(c.is_test)}
  </article>`;
}
export function compCard(c) {
  return `<a class="compcard glass" href="#/company/${c.id}">${logo(c.logo, c.name, 'lg')}<b>${esc(c.name)}${vbadge(c.verified)}</b><small>${t('{n} ta vakansiya', { n: c.active })}</small></a>`;
}
export const stars = (n, size = '') =>
  `<span class="stars ${size}">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= Math.round(n) ? 'on' : ''}">${ic('star')}</i>`).join('')}</span>`;
export function reviewsBlock(list) {
  if (!list?.length) return '';
  return `<section class="block"><h3>${t('Baholar')}</h3>${list.map(r => `<div class="review glass"><div class="row between">${stars(r.stars, 'sm')}<small class="muted">${esc(date(r.created))}</small></div>${r.body ? `<p>${nl(r.body)}</p>` : ''}<div class="row between"><small class="muted">${esc(r.author)}</small><button class="link-btn sm" data-report="review:${r.id}">${t('Shikoyat')}</button></div></div>`).join('')}</section>`;
}

// ---------- CV ko‘rinishi (Olam CV ma’lumot modeli)
const LV = ['', 'Boshlang‘ich', 'O‘rta', 'Yaxshi', 'Erkin'];
const ym = s => {
  const m = /^(\d{4})-(\d{2})$/.exec(s || '');
  return m ? `${m[2]}.${m[1]}` : s || '';
};
export function cvView(cv) {
  const d = cv?.data || cv || {},
    p = d.p || {};
  const name = [p.first, p.last].filter(Boolean).join(' ');
  const sec = (title, body) => (body ? `<div class="cv-sec"><h5>${esc(t(title))}</h5>${body}</div>` : '');
  const sk = d.skills || {};
  const skills = [sk.pro, sk.computer, sk.tech, sk.personal].filter(Boolean).join(', ');
  return `<div class="cvv">
    <div class="cv-head">${p.photo ? `<img src="${esc(p.photo)}" alt="">` : `<span class="ava ph lg">${esc(initials(name))}</span>`}<div><h4>${esc(name || t('Nomsiz'))}</h4><p>${esc(p.headline || '')}</p>
    <small>${[p.address, p.email].filter(Boolean).map(esc).join(' · ')}</small></div></div>
    ${sec('O‘zi haqida', d.about?.summary ? `<p>${nl(d.about.summary)}</p>` : '')}
    ${sec('Ish tajribasi', (d.exp || []).map(e => `<div class="cv-it"><b>${esc(e.role)}</b><span>${esc(e.company)}${e.city ? ', ' + esc(e.city) : ''}</span><small>${esc([ym(e.start), e.now ? t('hozirgacha') : ym(e.end)].filter(Boolean).join(' — '))}</small>${e.tasks ? `<p>${nl(e.tasks)}</p>` : ''}</div>`).join(''))}
    ${sec('Ta’lim', (d.edu || []).map(e => `<div class="cv-it"><b>${esc(e.school)}</b><span>${esc([e.degree, e.field].filter(Boolean).join(', '))}</span><small>${esc([ym(e.start), ym(e.end)].filter(Boolean).join(' — '))}</small></div>`).join(''))}
    ${sec('Ko‘nikmalar', skills ? `<p>${esc(skills)}</p>` : '')}
    ${sec(
      'Tillar',
      (d.langs || [])
        .filter(l => l.name)
        .map(l => `<span class="pill">${esc(l.name)} · ${esc(t(LV[l.level] || ''))}</span>`)
        .join('')
    )}
    ${sec(
      'Sertifikatlar',
      (d.certs || [])
        .filter(c => c.name)
        .map(
          c =>
            `<div class="cv-it"><b>${esc(c.name)}</b><span>${esc(c.org)}</span><small>${esc(ym(c.date))}</small></div>`
        )
        .join('')
    )}
    ${sec(
      'Portfolio',
      (d.projects || [])
        .filter(c => c.name)
        .map(
          c =>
            `<div class="cv-it"><b>${esc(c.name)}</b>${c.link ? `<span>${esc(c.link)}</span>` : ''}${c.desc ? `<p>${nl(c.desc)}</p>` : ''}</div>`
        )
        .join('')
    )}
  </div>`;
}
// CV PDF: Olam CV modulining PDF generatori bilan yaratib, Telegram chatingizga yuboriladi
let pdfMod = null;
async function loadPdf() {
  if (!window.jspdf)
    await new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = '/cv/lib/jspdf.umd.min.js?v=4.2.1';
      s.onload = res;
      s.onerror = () => rej(new Error(t('PDF kutubxonasi yuklanmadi')));
      document.head.append(s);
    });
  pdfMod ||= await import('/cv/pdf.js?v=c1');
  return pdfMod;
}
export async function cvPdfToChat(cv, btn) {
  const old = btn?.innerHTML;
  if (btn) ((btn.disabled = true), (btn.innerHTML = `<span class="spin"></span>${t('Tayyorlanmoqda…')}`));
  try {
    const P = await loadPdf();
    const out = await P.makePdf(cv.data || cv);
    const u8 = new Uint8Array(out.bytes);
    let s = '';
    for (let i = 0; i < u8.length; i += 0x8000)
      s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    const r = await fetch(`${API}/cv/api/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Init-Data': (await import('./core.js?v=j2')).initData()
      },
      body: JSON.stringify({ b64: btoa(s), name: out.name, caption: '📄 ' + out.name + ' — Olam JOBS' })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.message || t('PDF yuborilmadi'));
    toast(t('PDF Telegram chatingizga yuborildi'), 'ok');
    haptic('ok');
  } catch (e) {
    toast(errMsg(e), 'err');
  } finally {
    if (btn) ((btn.disabled = false), (btn.innerHTML = old));
  }
}
export function cvSheet(cv, title) {
  const s = sheet(
    `${cvView(cv)}<button class="btn wide mt" data-pdf>${ic('download')}${t('PDF’ni Telegram’ga olish')}</button>`,
    { title: title || t('Rezyume'), cls: 'tall' }
  );
  s.querySelector('[data-pdf]').onclick = e => cvPdfToChat(cv, e.currentTarget);
}

// ---------- shikoyat
const REASONS = [
  'Firibgarlik yoki aldov',
  'Soxta e’lon yoki kompaniya',
  'Pul so‘rashmoqda',
  'Haqoratli muomala',
  'Spam',
  'Boshqa sabab'
];
export function reportSheet(kind, id) {
  const s = sheet(
    `<p class="muted">${t('Shikoyatingiz avtomatik moderatsiyaga yuboriladi. Bir nechta tasdiqlangan foydalanuvchi shikoyat qilsa, e’lon yoki hisob cheklanadi.')}</p>
    <div class="pick-list">${REASONS.map(r => `<label class="radio"><input type="radio" name="rs" value="${esc(r)}"><span>${esc(t(r))}</span></label>`).join('')}</div>
    <textarea class="input" rows="3" maxlength="1000" placeholder="${t('Izoh (ixtiyoriy)')}" data-text></textarea>
    <button class="btn wide danger mt" data-send>${t('Shikoyat yuborish')}</button>`,
    { title: t('Shikoyat') }
  );
  s.querySelector('[data-send]').onclick = async e => {
    const reason = s.querySelector('input[name=rs]:checked')?.value;
    if (!reason) return toast(t('Sababni tanlang'), 'err');
    e.currentTarget.disabled = true;
    try {
      const r = await call('report', { kind, id, reason, text: s.querySelector('[data-text]').value });
      toast(r.dup ? t('Siz avval shikoyat qilgansiz') : t('Shikoyat qabul qilindi. Rahmat!'), 'ok');
      s.close();
    } catch (er) {
      toast(errMsg(er), 'err');
      e.currentTarget.disabled = false;
    }
  };
}

// ---------- telefonni Telegram orqali tasdiqlash
export function verifyPhone() {
  return new Promise(resolve => {
    if (!tg?.requestContact) {
      toast(t('Telegram ilovangizni yangilang — raqamni ulashish imkoni yo‘q'), 'err');
      return resolve(false);
    }
    tg.requestContact(async (ok, res) => {
      const raw = res?.response || (typeof res === 'string' ? res : '');
      if (!ok || !raw) {
        toast(t('Raqam ulashilmadi'), 'err');
        return resolve(false);
      }
      try {
        const j = await call('profile.phone', { response: raw });
        S.me = j.me;
        toast(t('Telefon raqami tasdiqlandi'), 'ok');
        haptic('ok');
        resolve(true);
      } catch (e) {
        toast(errMsg(e), 'err');
        resolve(false);
      }
    });
  });
}
export const phoneLine = me =>
  `${esc(phoneFmt(me.phone)) || t('Kiritilmagan')} ${me.phoneVerified ? `<span class="tag ok">${ic('check')}${t('Tasdiqlangan')}</span>` : `<span class="tag warn">${t('Tasdiqlanmagan')}</span>`}`;

// ---------- formalar
export function field(label, inner, hint = '') {
  // bir nechta tugmali maydonlar (seg, ko‘nikmalar, tanlash, havola) label ichida bo‘lmasin — matnga bosish birinchi tugmani bosib yubormasligi uchun
  const tag = /<(button|a )|data-skills/.test(inner) ? 'div' : 'label';
  return `<${tag} class="field"><span class="lbl">${esc(label)}</span>${inner}${hint ? `<small class="hint">${esc(hint)}</small>` : ''}</${tag}>`;
}
export const selectBtn = (name, label, value, placeholder) =>
  `<button type="button" class="input select" data-pick="${name}" data-value="${esc(value || '')}">${value ? esc(label) : `<span class="ph">${esc(placeholder)}</span>`}${ic('down')}</button>`;
export function skillsInput(name, list) {
  return `<div class="skills-in" data-skills="${name}">${(list || []).map(s => `<span class="sk">${esc(s)}<button type="button" data-rm>×</button></span>`).join('')}<input class="sk-in" placeholder="${t('Ko‘nikma qo‘shing va Enter')}" maxlength="40"></div>`;
}
export function bindSkills(root) {
  root.querySelectorAll('[data-skills]').forEach(box => {
    const inp = box.querySelector('.sk-in');
    const add = () => {
      const v = inp.value.replace(/,/g, ' ').trim();
      if (!v) return;
      if ([...box.querySelectorAll('.sk')].length >= 20) return toast(t('Ko‘pi bilan 20 ta'), 'err');
      const s = document.createElement('span');
      s.className = 'sk';
      s.innerHTML = `${esc(v)}<button type="button" data-rm>×</button>`;
      box.insertBefore(s, inp);
      inp.value = '';
    };
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault();
        add();
      }
    });
    inp.addEventListener('blur', add);
    box.addEventListener('click', e => e.target.closest('[data-rm]')?.parentElement.remove());
  });
}
export const readSkills = (root, name) =>
  [...root.querySelectorAll(`[data-skills="${name}"] .sk`)].map(s => s.firstChild.textContent.trim());

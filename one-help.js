// Olam · Yordam va fikr bildirish: Telegram support, FAQ va xatolik haqida xabar berish (bosh sahifa tepasida).
// Matnlar o‘zbek/rus/ingliz tilida shu faylda (umumiy tarjimon bu oynaga tegmaydi: .no-tr).
const SUPPORT_USER = 'onesuperapp';
const SECTIONS = [
  'Umumiy',
  'Olam MARS',
  'O‘yinlar',
  'Olam MAFIA',
  'Olam HOME',
  'Olam TA’LIM',
  'Olam QR',
  'Olam CV',
  'Olam FINANCE',
  'Olam HALAL',
  'Olam JOBS',
  'Retseptlar',
  'Stiker va emoji',
  'Boshqa'
];
const L = {
  title: ['Yordam va fikr bildirish', 'Помощь и отзывы', 'Help & feedback'],
  topHelp: ['Yordam va fikr', 'Помощь и отзывы', 'Help & feedback'],
  topHelpSub: ['Support · FAQ', 'Поддержка · FAQ', 'Support · FAQ'],
  wheel: ['Ruletka', 'Рулетка', 'Roulette'],
  wheelSub: ['Bugun bepul', 'Сегодня бесплатно', 'Free today'],
  sub: [
    'Support · FAQ · Xatolik haqida xabar',
    'Поддержка · FAQ · Сообщить об ошибке',
    'Support · FAQ · Report a bug'
  ],
  support: ['Telegram support', 'Поддержка в Telegram', 'Telegram support'],
  supportSub: [
    '@onesuperapp — savol va muammolar uchun',
    '@onesuperapp — вопросы и проблемы',
    '@onesuperapp — questions and issues'
  ],
  faq: ['Ko‘p so‘raladigan savollar', 'Частые вопросы', 'FAQ'],
  faqSub: [
    'Tez-tez beriladigan savollarga javoblar',
    'Ответы на популярные вопросы',
    'Answers to common questions'
  ],
  report: ['Xatolik haqida xabar berish', 'Сообщить об ошибке', 'Report a problem'],
  reportSub: [
    'Xatolik, taklif yoki fikringizni yuboring',
    'Ошибка, идея или отзыв',
    'A bug, an idea or feedback'
  ],
  close: ['Yopish', 'Закрыть', 'Close'],
  back: ['Orqaga', 'Назад', 'Back'],
  kind: ['Turi', 'Тип', 'Type'],
  bug: ['🐞 Xatolik', '🐞 Ошибка', '🐞 Bug'],
  idea: ['💡 Taklif', '💡 Идея', '💡 Idea'],
  note: ['💬 Fikr', '💬 Отзыв', '💬 Feedback'],
  section: ['Bo‘lim', 'Раздел', 'Section'],
  text: ['Nima bo‘ldi?', 'Что случилось?', 'What happened?'],
  textPh: [
    'Masalan: Olam CV’da PDF yuklab olish tugmasi bosilganda hech narsa bo‘lmayapti…',
    'Например: в Olam CV кнопка скачивания PDF ничего не делает…',
    'For example: in Olam CV the PDF download button does nothing…'
  ],
  shot: [
    '📎 Skrinshot qo‘shish (ixtiyoriy)',
    '📎 Добавить скриншот (необязательно)',
    '📎 Add a screenshot (optional)'
  ],
  shotDel: ['Olib tashlash', 'Удалить', 'Remove'],
  auto: [
    'Qurilma turi, ekran o‘lchami va sahifa manzili avtomatik qo‘shiladi — bu xatolikni tezroq topishga yordam beradi.',
    'Тип устройства, размер экрана и адрес страницы добавятся автоматически — так ошибку найти быстрее.',
    'Device type, screen size and page address are attached automatically to help us find the issue faster.'
  ],
  send: ['Yuborish', 'Отправить', 'Send'],
  sending: ['Yuborilmoqda…', 'Отправка…', 'Sending…'],
  short: [
    'Iltimos, muammoni kamida bir jumla bilan yozing.',
    'Опишите проблему хотя бы одним предложением.',
    'Please describe the problem in at least one sentence.'
  ],
  done: ['Rahmat! Xabaringiz yuborildi', 'Спасибо! Сообщение отправлено', 'Thank you! Your message was sent'],
  doneSub: [
    'Raqami: #{id}. Zarur bo‘lsa, javobni bot orqali yoki @onesuperapp dan olasiz.',
    'Номер: #{id}. При необходимости ответим через бота или @onesuperapp.',
    'Reference: #{id}. If needed, we will reply via the bot or @onesuperapp.'
  ],
  again: ['Yana xabar yozish', 'Написать ещё', 'Send another'],
  noTg: [
    'Xabar yuborish faqat Telegram ichida ishlaydi. Matnni nusxalab, @onesuperapp ga yozing.',
    'Отправка работает только внутри Telegram. Скопируйте текст и напишите @onesuperapp.',
    'Sending works only inside Telegram. Copy the text and message @onesuperapp.'
  ],
  copyOpen: [
    'Nusxalash va @onesuperapp ni ochish',
    'Скопировать и открыть @onesuperapp',
    'Copy and open @onesuperapp'
  ],
  net: [
    'Internet aloqasi yo‘q. Qayta urinib ko‘ring.',
    'Нет соединения. Попробуйте ещё раз.',
    'No connection. Please try again.'
  ],
  failed: [
    'Xabar yuborilmadi. @onesuperapp ga to‘g‘ridan-to‘g‘ri yozing.',
    'Не удалось отправить. Напишите @onesuperapp напрямую.',
    'Could not send. Please message @onesuperapp directly.'
  ],
  bigShot: [
    'Rasm juda katta yoki o‘qib bo‘lmadi.',
    'Изображение слишком большое или повреждено.',
    'Image is too large or unreadable.'
  ]
};
const FAQ = [
  [
    [
      'Nega @onesuperapp kanaliga obuna bo‘lish kerak?',
      'Зачем подписываться на @onesuperapp?',
      'Why do I need to join @onesuperapp?'
    ],
    [
      'Olam’dan foydalanish uchun rasmiy kanalga obuna majburiy. Kanalga obuna bo‘ling, so‘ng «Tekshirish» tugmasini bosing. Qo‘llab-quvvatlash xizmati obunasiz ham ishlaydi.',
      'Подписка на официальный канал обязательна для использования Olam. Подпишитесь и нажмите «Проверить». Поддержка доступна и без подписки.',
      'Joining the official channel is required to use Olam. Join it, then tap “Check”. Support works without joining.'
    ]
  ],
  [
    ['Ismimni qanday o‘zgartiraman?', 'Как изменить имя?', 'How do I change my name?'],
    [
      'Bosh sahifadagi «✏️ Ismni o‘zgartirish» tugmasini bosing va yangi ismni kiriting.',
      'Нажмите «✏️ Изменить имя» на главной странице и введите новое имя.',
      'Tap “✏️ Change name” on the home page and enter a new name.'
    ]
  ],
  [
    ['Tilni qanday almashtiraman?', 'Как сменить язык?', 'How do I switch the language?'],
    [
      'Bosh sahifaning yuqorisidagi UZ / RU / EN tugmalaridan birini tanlang.',
      'Выберите UZ / RU / EN в верхней части главной страницы.',
      'Choose UZ / RU / EN at the top of the home page.'
    ]
  ],
  [
    ['Premium qanday to‘lanadi?', 'Как оплатить Premium?', 'How do I pay for Premium?'],
    [
      'Olam HOME va Olam CV Premium karta orqali to‘lanadi: buyurtma bering, kartaga o‘tkazing, admin to‘lovni tekshirgach bot faollashtirish tugmasini yuboradi. Olam HOME Premium Olam CV’ni ochmaydi — ular alohida.',
      'Olam HOME и Olam CV Premium оплачиваются переводом на карту: оформите заказ, переведите деньги — после проверки админом бот пришлёт кнопку активации. Premium Olam HOME не открывает Olam CV — они отдельные.',
      'Olam HOME and Olam CV Premium are paid by card transfer: place an order, transfer the money, and after an admin checks it the bot sends an activation button. Olam HOME Premium does not unlock Olam CV — they are separate.'
    ]
  ],
  [
    [
      'To‘lov qildim, lekin Premium yoqilmadi',
      'Я оплатил, но Premium не включился',
      'I paid but Premium is not active'
    ],
    [
      'Tekshiruv biroz vaqt olishi mumkin. Agar uzoq cho‘zilsa, buyurtma raqami va chek bilan @onesuperapp ga yozing.',
      'Проверка может занять время. Если долго — напишите @onesuperapp с номером заказа и чеком.',
      'The check can take a while. If it takes too long, message @onesuperapp with the order number and receipt.'
    ]
  ],
  [
    [
      'Sahifa ochilmayapti yoki «Internet aloqasi yo‘q» chiqyapti',
      'Страница не открывается или «Нет соединения»',
      'A page will not open or says “No connection”'
    ],
    [
      'Internetni tekshiring, ilovani yopib qayta oching va Telegram’ni yangilang. Muammo qolsa, shu yerdagi «Xatolik haqida xabar berish» orqali yozing.',
      'Проверьте интернет, закройте и снова откройте приложение, обновите Telegram. Если не помогло — сообщите об ошибке здесь.',
      'Check your internet, close and reopen the app and update Telegram. If it persists, report it here.'
    ]
  ],
  [
    [
      'Olam JOBS’da vakansiya joylash uchun nima kerak?',
      'Что нужно для вакансии в Olam JOBS?',
      'What do I need to post a job in Olam JOBS?'
    ],
    [
      'Telefon raqamingizni Telegram orqali tasdiqlang va kompaniya profilini yarating. Yangi e’lonlar avtomatik tekshiruvdan o‘tadi.',
      'Подтвердите номер телефона через Telegram и создайте профиль компании. Новые объявления проходят автоматическую проверку.',
      'Confirm your phone number via Telegram and create a company profile. New listings go through automatic checks.'
    ]
  ],
  [
    [
      'Telefon raqamim boshqalarga ko‘rinadimi?',
      'Виден ли мой номер другим?',
      'Is my phone number visible to others?'
    ],
    [
      'Olam JOBS’da raqamingiz faqat siz ruxsat bersangiz yoki o‘zingiz ariza yuborgan ish beruvchiga ko‘rinadi.',
      'В Olam JOBS номер виден только с вашего разрешения или работодателю, которому вы отправили отклик.',
      'In Olam JOBS your number is shown only with your permission or to an employer you applied to.'
    ]
  ]
];

const lang = () => ({ ru: 1, en: 2 })[document.documentElement.lang] || 0;
const t = (k, v = {}) => (L[k] ? L[k][lang()] || L[k][0] : k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
const pick = a => a[lang()] || a[0];
const esc = s =>
  String(s ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const tgApp = () => window.Telegram?.WebApp;
const initData = () => tgApp()?.initData || '';
const haptic = k => {
  try {
    tgApp()?.HapticFeedback?.notificationOccurred?.(k);
  } catch {}
};

let css = false;
function style() {
  if (css) return;
  css = true;
  const s = document.createElement('style');
  s.textContent = `
.one-help-bar{display:flex;align-items:center;gap:12px;width:100%;margin:0 0 14px;padding:12px 14px;border:1px solid #dda47559;border-radius:18px;background:linear-gradient(135deg,#2d1f14f0,#1b120cf0);color:#fff;font:inherit;text-align:left;cursor:pointer;box-shadow:0 8px 22px #0006;transition:transform .15s,border-color .15s}
.one-help-bar:active{transform:scale(.985)}.one-help-bar:hover{border-color:#e6bc9aa0}
.one-help-bar .ohb-ic{display:grid;place-items:center;flex:0 0 40px;height:40px;border-radius:13px;background:#dda47530;border:1px solid #e6bc9a55;font-size:21px}
.one-help-bar .ohb-tx{display:grid;gap:2px;min-width:0;flex:1}.one-help-bar b{font-size:15px;font-weight:800;letter-spacing:-.2px}
.one-help-bar small{color:#dfcfc2;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.one-help-bar .ohb-go{color:#e6bc9a;font-size:24px;line-height:1}
.oh-bg{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center;background:#100a06d9;backdrop-filter:blur(6px);animation:ohf .2s ease}
.oh-sheet{width:min(100%,520px);max-height:88vh;overflow:auto;padding:18px 16px calc(18px + env(safe-area-inset-bottom));border:1px solid #d1a58166;border-bottom:0;border-radius:24px 24px 0 0;background:radial-gradient(circle at 90% 0%,#aa6e3d55,transparent 45%),#21170f;color:#fff;box-shadow:0 -20px 60px #000a;animation:ohu .25s ease}
@media(min-width:700px){.oh-bg{align-items:center}.oh-sheet{border-radius:24px;border-bottom:1px solid #d1a58166}}
@keyframes ohf{from{opacity:0}}@keyframes ohu{from{transform:translateY(30px);opacity:.4}}
.oh-head{display:flex;align-items:center;gap:10px;margin-bottom:14px}.oh-head h3{flex:1;margin:0;font-size:19px;letter-spacing:-.3px}
.oh-x{display:grid;place-items:center;width:36px;height:36px;border:1px solid #d1a58155;border-radius:12px;background:#2e2016;color:#f1e2d5;font-size:18px;cursor:pointer}
.oh-item{display:flex;align-items:center;gap:12px;width:100%;margin:0 0 10px;padding:14px;border:1px solid #d1a58140;border-radius:16px;background:#2a1d13;color:#fff;font:inherit;text-align:left;cursor:pointer;text-decoration:none}
.oh-item:active{transform:scale(.985)}.oh-item i{display:grid;place-items:center;flex:0 0 42px;height:42px;border-radius:13px;background:#dda47528;font-style:normal;font-size:21px}
.oh-item span{display:grid;gap:3px;flex:1;min-width:0}.oh-item b{font-size:15px}.oh-item small{color:#cdbbad;font-size:12px}.oh-item em{color:#e6bc9a;font-style:normal;font-size:22px}
.oh-faq details{margin:0 0 8px;border:1px solid #d1a58138;border-radius:14px;background:#291c12;overflow:hidden}
.oh-faq summary{padding:13px 40px 13px 14px;font-weight:700;font-size:14px;cursor:pointer;list-style:none;position:relative}.oh-faq summary::-webkit-details-marker{display:none}
.oh-faq summary::after{content:'+';position:absolute;right:14px;top:10px;color:#e6bc9a;font-size:20px}.oh-faq details[open] summary::after{content:'−'}
.oh-faq p{margin:0;padding:0 14px 14px;color:#dccbbd;font-size:13.5px;line-height:1.55}
.oh-f{display:grid;gap:12px}.oh-f label,.oh-f .oh-lbl{display:grid;gap:7px;font-size:12px;font-weight:800;color:#ebcbb0;letter-spacing:.3px}
.oh-seg{display:flex;gap:6px;flex-wrap:wrap}.oh-seg button{flex:1;min-width:88px;padding:10px 8px;border:1px solid #d1a58150;border-radius:12px;background:#2a1d13;color:#f1e2d5;font:inherit;font-size:13px;font-weight:700;cursor:pointer}
.oh-seg button.on{background:#dda475;border-color:#dda475;color:#24170d}
.oh-f select,.oh-f textarea{width:100%;box-sizing:border-box;border:1px solid #5d4f44;border-radius:12px;background:#140d08;color:#fff;padding:12px;font:inherit;font-size:14px}
.oh-f textarea{min-height:120px;resize:vertical}.oh-count{justify-self:end;color:#a8988b;font-size:11px;font-weight:600}
.oh-shot{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.oh-shot img{width:64px;height:64px;object-fit:cover;border-radius:10px;border:1px solid #d1a58166}
.oh-link{border:1px dashed #d1a58170;border-radius:12px;background:none;color:#f1e2d5;padding:10px 12px;font:inherit;font-size:13px;cursor:pointer}
.oh-note{margin:0;color:#a8988b;font-size:11.5px;line-height:1.5}.oh-err{margin:0;color:#ff9b8a;font-size:13px;font-weight:600}
.oh-send{width:100%;padding:14px;border:0;border-radius:14px;background:linear-gradient(135deg,#dda475,#dfaa7f);color:#24170d;font:inherit;font-size:15px;font-weight:800;cursor:pointer;box-shadow:0 4px 0 #83532b}
.oh-send:disabled{opacity:.6}.oh-ok{display:grid;justify-items:center;gap:10px;padding:16px 4px;text-align:center}.oh-ok div{font-size:46px}.oh-ok h4{margin:0;font-size:18px}.oh-ok p{margin:0;color:#dccbbd;font-size:13.5px}`;
  document.head.appendChild(s);
}

export function helpBar() {
  style();
  return `<button type="button" class="one-help-bar no-tr" data-help><span class="ohb-ic">🛟</span><span class="ohb-tx"><b data-hl="title">${esc(t('title'))}</b><small data-hl="sub">${esc(t('sub'))}</small></span><span class="ohb-go">›</span></button>`;
}

let bg = null,
  view = 'menu',
  form = { kind: 'bug', section: 'Umumiy', text: '', photo: '' };
function openSupport() {
  const url = 'https://t.me/' + SUPPORT_USER;
  try {
    if (tgApp()?.openTelegramLink) return tgApp().openTelegramLink(url);
  } catch {}
  window.open(url, '_blank', 'noopener');
}
function guessSection() {
  const p = location.pathname + location.hash;
  if (/recipes/.test(p)) return 'Retseptlar';
  if (/games/.test(p)) return 'O‘yinlar';
  return 'Umumiy';
}
function draw() {
  if (!bg) return;
  const s = bg.querySelector('.oh-sheet');
  const head = (title, back) =>
    `<div class="oh-head">${back ? `<button class="oh-x" data-oh="menu" aria-label="${esc(t('back'))}">‹</button>` : ''}<h3>${esc(title)}</h3><button class="oh-x" data-oh="close" aria-label="${esc(t('close'))}">✕</button></div>`;
  if (view === 'menu')
    s.innerHTML =
      head('🛟 ' + t('title')) +
      `<button class="oh-item" data-oh="support"><i>💬</i><span><b>${esc(t('support'))}</b><small>${esc(t('supportSub'))}</small></span><em>›</em></button>` +
      `<button class="oh-item" data-oh="faq"><i>❓</i><span><b>${esc(t('faq'))}</b><small>${esc(t('faqSub'))}</small></span><em>›</em></button>` +
      `<button class="oh-item" data-oh="report"><i>🐞</i><span><b>${esc(t('report'))}</b><small>${esc(t('reportSub'))}</small></span><em>›</em></button>`;
  else if (view === 'faq')
    s.innerHTML =
      head(t('faq'), true) +
      `<div class="oh-faq">${FAQ.map(([q, a]) => `<details><summary>${esc(pick(q))}</summary><p>${esc(pick(a))}</p></details>`).join('')}</div>` +
      `<button class="oh-item" data-oh="support" style="margin-top:8px"><i>💬</i><span><b>${esc(t('support'))}</b><small>${esc(t('supportSub'))}</small></span><em>›</em></button>`;
  else if (view === 'report') {
    s.innerHTML =
      head(t('report'), true) +
      `<div class="oh-f">
        <div class="oh-lbl">${esc(t('kind'))}<div class="oh-seg">${['bug', 'idea', 'note'].map(k => `<button type="button" data-kind="${k}" class="${form.kind === k ? 'on' : ''}">${esc(t(k))}</button>`).join('')}</div></div>
        <label>${esc(t('section'))}<select data-f="section">${SECTIONS.map(x => `<option ${x === form.section ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
        <label>${esc(t('text'))}<textarea data-f="text" maxlength="1500" placeholder="${esc(t('textPh'))}">${esc(form.text)}</textarea><span class="oh-count">${form.text.length}/1500</span></label>
        <div class="oh-shot">${form.photo ? `<img src="${form.photo}" alt=""><button type="button" class="oh-link" data-oh="shotdel">${esc(t('shotDel'))}</button>` : `<button type="button" class="oh-link" data-oh="shot">${esc(t('shot'))}</button>`}</div>
        <p class="oh-note">${esc(t('auto'))}</p>
        ${initData() ? '' : `<p class="oh-err">${esc(t('noTg'))}</p>`}
        <p class="oh-err" data-err hidden></p>
        ${initData() ? `<button class="oh-send" data-oh="send">${esc(t('send'))}</button>` : `<button class="oh-send" data-oh="copy">${esc(t('copyOpen'))}</button>`}
      </div>`;
  } else if (view === 'done')
    s.innerHTML =
      head(t('report')) +
      `<div class="oh-ok"><div>✅</div><h4>${esc(t('done'))}</h4><p>${esc(t('doneSub', { id: form.id }))}</p></div><button class="oh-send" data-oh="again">${esc(t('again'))}</button>`;
}
function err(msg) {
  const e = bg?.querySelector('[data-err]');
  if (!e) return;
  e.textContent = msg;
  e.hidden = !msg;
}
function info() {
  const a = tgApp();
  return {
    page: location.pathname + location.hash,
    platform: a?.platform || navigator.platform || '',
    screen: `${screen.width}x${screen.height}@${devicePixelRatio || 1}`,
    lang: document.documentElement.lang || 'uz',
    tgv: a?.version || '',
    ua: navigator.userAgent
  };
}
function shrink(file) {
  return new Promise((ok, no) => {
    if (!/^image\//.test(file.type) || file.size > 20e6) return no();
    const img = new Image(),
      url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 1280 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      const d = c.toDataURL('image/jpeg', 0.72);
      d.length > 3.9e6 ? no() : ok(d);
    };
    img.onerror = () => (URL.revokeObjectURL(url), no());
    img.src = url;
  });
}
async function send(btn) {
  form.text = form.text.trim();
  if (form.text.length < 5) return err(t('short'));
  err('');
  btn.disabled = true;
  btn.textContent = t('sending');
  try {
    const r = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        initData: initData(),
        kind: form.kind,
        section: form.section,
        text: form.text,
        info: info(),
        photo: form.photo || undefined
      })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.message || t('failed'));
    haptic('success');
    form = { kind: 'bug', section: form.section, text: '', photo: '', id: j.id };
    view = 'done';
    draw();
  } catch (e) {
    haptic('error');
    err(e instanceof TypeError ? t('net') : e.message || t('failed'));
    btn.disabled = false;
    btn.textContent = t('send');
  }
}
function onClick(e) {
  if (e.target === bg) return closeHelp();
  const k = e.target.closest('[data-kind]');
  if (k) {
    form.kind = k.dataset.kind;
    bg.querySelectorAll('[data-kind]').forEach(b => b.classList.toggle('on', b === k));
    return;
  }
  const b = e.target.closest('[data-oh]');
  if (!b) return;
  const a = b.dataset.oh;
  if (a === 'close') return closeHelp();
  if (a === 'support') return openSupport();
  if (a === 'send') return send(b);
  if (a === 'copy') {
    const txt = `[${form.kind}] ${form.section}\n${form.text}`;
    navigator.clipboard?.writeText(txt).catch(() => {});
    return openSupport();
  }
  if (a === 'shot') {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = 'image/*';
    i.onchange = () =>
      i.files[0] &&
      shrink(i.files[0]).then(
        d => ((form.photo = d), draw()),
        () => err(t('bigShot'))
      );
    return i.click();
  }
  if (a === 'shotdel') return ((form.photo = ''), draw());
  if (a === 'again') return ((view = 'report'), draw());
  view = a;
  draw();
  bg.querySelector('.oh-sheet').scrollTop = 0;
}
function onInput(e) {
  const f = e.target.dataset.f;
  if (!f) return;
  form[f] = e.target.value;
  if (f === 'text') {
    const c = bg.querySelector('.oh-count');
    if (c) c.textContent = form.text.length + '/1500';
  }
}
function onKey(e) {
  if (e.key === 'Escape') closeHelp();
}
export function openHelp(start = 'menu') {
  style();
  if (bg) return;
  if (form.section === 'Umumiy') form.section = guessSection();
  view = start;
  bg = document.createElement('div');
  bg.className = 'oh-bg no-tr';
  bg.setAttribute('role', 'dialog');
  bg.setAttribute('aria-modal', 'true');
  bg.innerHTML = '<div class="oh-sheet"></div>';
  bg.addEventListener('click', onClick);
  bg.addEventListener('input', onInput);
  bg.addEventListener('change', onInput);
  document.addEventListener('keydown', onKey);
  document.body.appendChild(bg);
  draw();
}
export function closeHelp() {
  if (!bg) return;
  bg.remove();
  bg = null;
  document.removeEventListener('keydown', onKey);
}
// til almashtirilganda yorliqlar va ochiq oyna yangilanadi
document.addEventListener('click', e => {
  if (e.target.closest('[data-help]')) return openHelp();
  if (e.target.closest('[data-support]')) return openSupport();
  if (!e.target.closest('[data-language]')) return;
  setTimeout(() => {
    document.querySelectorAll('[data-hl]').forEach(n => (n.textContent = t(n.dataset.hl)));
    draw();
  }, 0);
});

// tepadagi tugma yorlig‘i sahifa ochilganda tanlangan tilda
document.querySelectorAll('.top-support [data-hl]').forEach(n => (n.textContent = t(n.dataset.hl)));

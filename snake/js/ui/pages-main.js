// Bosh sahifa, Kunlik vazifalar, Sozlamalar, Profil, Qoidalar
import { Store } from '../storage.js';
import { VERSION, STREAK_REWARDS, TOURNAMENTS, levelTitle } from '../config.js';
import { $, fmt, esc, toast, confirmBox, playerName, setAva, coin } from './common.js';
import { register, go } from './router.js';
import { makePage, refreshCoins, bar } from './page.js';
import { level, ensureDaily, missionDef, claimMission, claimBonus, allClaimed, streakState, claimStreak, claimableCount, attemptsLeft, periodBounds, leftText } from '../meta/progress.js';
import { Sfx } from '../audio.js';

export function setupMain(app) {
  // ---------- Bosh sahifa ----------
  register('home', { kind: 'home', render: renderHome });
  function renderHome() {
    const d = Store.get(), L = level(), name = playerName(Store);
    refreshCoins();
    $('homeName').textContent = name;
    setAva($('homeAva'), name);
    $('homeLvl').textContent = L.level;
    $('homeTitle').textContent = levelTitle(L.level);
    $('homeXp').textContent = `${fmt(L.cur)} / ${fmt(L.need)} XP`;
    $('homeXpBar').style.width = (L.pct * 100).toFixed(1) + '%';
    $('homeBest').textContent = fmt(d.best);
    const n = claimableCount(), b = $('missionBadge');
    b.textContent = n; b.classList.toggle('show', n > 0);
    const tl = TOURNAMENTS.filter(t => attemptsLeft(t) > 0).length;
    $('tourSub').textContent = tl ? `${tl} ta faol turnir` : 'Ertaga yangilanadi';
    const inv = Object.values(d.boosters).reduce((a, b) => a + b, 0);
    $('invSub').textContent = d.active.length ? `${d.active.length} ta yoqilgan` : `${inv} ta buyum`;
    app.showcase?.set(d.skin, d.acc);
    if (app.showcase) app.showcase.attach($('heroStage'), 'hero');
  }

  // ---------- Kunlik vazifalar ----------
  makePage('missions', 'Kunlik vazifalar', {
    coins: true,
    render: renderMissions,
    onClick(act, el) {
      if (act === 'streak') { const r = claimStreak(); if (r) { Sfx.buy(); toast(`+${r} Olam Coin — seriya davom etmoqda!`); } }
      if (act === 'claim') { const r = claimMission(+el.dataset.i); if (r) { Sfx.buy(); toast(`+${r.coin} Olam Coin · +${r.xp} XP`); } }
      if (act === 'bonus') { const r = claimBonus(); if (r) { Sfx.buy(); toast(`🎁 Sandiq ochildi: +${r} Olam Coin`); } }
      if (act === 'play') { app.startGame({ mode: el.dataset.mode || 'arena' }); return; }
      renderMissions(document.getElementById('missionsBody')); refreshCoins();
    }
  });
  function renderMissions(body) {
    const daily = ensureDaily(), st = streakState();
    const left = leftText(periodBounds('day').end - Date.now());
    let h = `<div class="card streak"><div class="card-h"><b>🔥 Kirish seriyasi</b><small>${st.count} kun</small></div><div class="days">`;
    STREAK_REWARDS.forEach((r, i) => {
      const got = st.canClaim ? i < st.dayIndex : i <= st.dayIndex;
      const today = st.canClaim && i === st.dayIndex;
      h += `<div class="day ${got ? 'got' : ''} ${today ? 'today' : ''}"><small>${i + 1}-kun</small><span class="coin"></span><b>${r}</b></div>`;
    });
    h += `</div><button class="btn-primary" data-act="streak" data-sfx ${st.canClaim ? '' : 'disabled'}>${st.canClaim ? `Bugungi sovg‘ani olish (+${st.reward})` : 'Ertaga qaytib keling ✓'}</button></div>`;
    h += `<div class="sec-h"><b>Bugungi vazifalar</b><small>⏳ ${left}</small></div>`;
    daily.missions.forEach((m, i) => {
      const def = missionDef(m), goal = def.type === 'rank' ? 1 : def.goal, prog = Math.min(m.prog, goal);
      h += `<div class="card mission ${m.claimed ? 'claimed' : def.done ? 'done' : ''}">
        <div class="m-txt"><b>${esc(def.text)}</b><div class="m-row">${bar(prog / goal)}<small>${def.type === 'rank' ? (def.done ? 'Bajarildi' : 'Hali yo‘q') : `${fmt(prog)}/${fmt(goal)}`}</small></div>
        <small class="m-rew">${coin(def.coin)} · +${def.xp} XP</small></div>
        ${m.claimed ? '<span class="tick">✓</span>' : def.done ? `<button class="btn-mini" data-act="claim" data-i="${i}" data-sfx>Olish</button>` : `<button class="btn-mini ghost" data-act="play" data-mode="${def.id === 'blitz' ? 'blitz' : 'arena'}" data-sfx>O‘ynash</button>`}
      </div>`;
    });
    const all = allClaimed();
    h += `<div class="card chest ${daily.bonus ? 'claimed' : all ? 'done' : ''}"><span class="chest-ic">🎁</span><div class="m-txt"><b>Barcha vazifalar sandig‘i</b><small>4 ta vazifani bajaring: +150 Olam Coin, +60 XP</small></div>
      ${daily.bonus ? '<span class="tick">✓</span>' : `<button class="btn-mini" data-act="bonus" data-sfx ${all ? '' : 'disabled'}>Ochish</button>`}</div>`;
    body.innerHTML = h;
  }

  // ---------- Sozlamalar ----------
  makePage('settings', 'Sozlamalar', {
    render: renderSettings,
    async onClick(act, el) {
      const st = Store.get().settings;
      if (act === 'toggle') { Store.setting(el.dataset.k, !st[el.dataset.k]); }
      if (act === 'seg') Store.setting(el.dataset.k, el.dataset.v);
      if (act === 'reset') {
        if (!(await confirmBox('Ma’lumotlarni tozalash', 'Olam Coin, skinlar, daraja va rekordlar o‘chiriladi.', 'O‘chirish'))) return;
        Store.reset(); toast('Ma’lumotlar tozalandi');
      }
      Sfx.click(); app.applySettings(); renderSettings(document.getElementById('settingsBody'));
    }
  });
  function renderSettings(body) {
    const st = Store.get().settings;
    const sw = (k, label, sub) => `<button class="row" data-act="toggle" data-k="${k}"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><i class="switch ${st[k] ? 'on' : ''}"></i></button>`;
    const seg = (k, label, opts) => `<div class="row col"><span>${label}</span><div class="seg">${opts.map(([v, l]) => `<button data-act="seg" data-k="${k}" data-v="${v}" class="${st[k] === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>`;
    body.innerHTML = sw('sound', 'Ovoz effektlari') + sw('vibro', 'Tebranish', 'Telegram haptik') +
      seg('quality', 'Grafika sifati', [['auto', 'Avto'], ['low', 'Past'], ['medium', 'O‘rta'], ['high', 'Yuqori']]) +
      seg('camera', 'Kamera', [['near', 'Yaqin'], ['far', 'Uzoq']]) +
      seg('control', 'Boshqaruv', [['joystick', 'Joystik'], ['follow', 'Barmoq tomon']]) +
      seg('hand', 'Tezlik tugmasi', [['right', 'O‘ngda'], ['left', 'Chapda']]) +
      `<button class="row link" data-go="profile" data-sfx><span>👤 Profil va ism</span><i class="chev">›</i></button>
       <button class="row link" data-go="help" data-sfx><span>📖 O‘yin qoidalari</span><i class="chev">›</i></button>
       <button class="btn-danger" data-act="reset">Ma’lumotlarni tozalash</button>
       <p class="muted small center">Olam SNAKE v${VERSION} · ${window.Telegram?.WebApp?.initData ? 'Telegram bulutida saqlanadi' : 'Qurilmada saqlanadi'}</p>`;
  }

  // ---------- Profil ----------
  makePage('profile', 'Profil', {
    coins: true,
    render: renderProfile,
    onClick(act) {
      if (act === 'save') {
        const inp = document.getElementById('nameInput');
        const v = inp.value.replace(/[<>&"]/g, '').trim().slice(0, 16);
        if (v.length < 2) { Sfx.error(); toast('Ism kamida 2 ta harf bo‘lsin'); return; }
        Store.set({ name: v }); Sfx.buy(); toast('Saqlandi ✓'); renderProfile(document.getElementById('profileBody'));
      }
    }
  });
  function renderProfile(body) {
    const d = Store.get(), L = level(), name = playerName(Store);
    body.innerHTML = `<div class="prof-top"><span class="ava xl" id="profAva"></span><b class="prof-name">${esc(name)}</b>
      <span class="lvl-chip">${L.level}-daraja · ${levelTitle(L.level)}</span>${bar(L.pct, 'wide')}<small class="muted">${fmt(L.cur)} / ${fmt(L.need)} XP</small></div>
      <label class="field"><small>Ism (arenada ko‘rinadi)</small><input id="nameInput" maxlength="16" autocomplete="off" placeholder="Ismingiz" value="${esc(name)}"></label>
      <button class="btn-primary" data-act="save" data-sfx>Saqlash</button>
      <div class="result-grid">
        <div><small>Rekord</small><b>${fmt(d.best)}</b></div><div><small>Eng uzun</small><b>${fmt(d.bestLen)}</b></div>
        <div><small>O‘yinlar</small><b>${fmt(d.games)}</b></div><div><small>Yengilgan</small><b>${fmt(d.totalKills)}</b></div>
        <div><small>Yeyilgan ovqat</small><b>${fmt(d.totalEaten)}</b></div><div><small>Jami ochko</small><b>${fmt(d.totalScore)}</b></div>
      </div>`;
    setAva(document.getElementById('profAva'), name);
    const inp = document.getElementById('nameInput');
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') body.querySelector('[data-act="save"]').click(); });
  }

  // ---------- Qoidalar ----------
  makePage('help', 'Qoidalar', {
    render(body) {
      const r = (i, t, p) => `<div class="card rule"><i>${i}</i><p><b>${t}</b> — ${p}</p></div>`;
      body.innerHTML = r('🟣', 'Ovqat yeng', 'neon zarralar ilonni uzaytiradi va ochko beradi.') +
        r('⚡', 'Tezlanish', 'tugmani bosib turing (klaviaturada Probel). Uzunlik biroz kamayadi.') +
        r('💥', 'Raqibni to‘sing', 'boshqa ilon sizning tanangizga urilsa, u yutqazadi va katta ovqatga aylanadi.') +
        r('⭕', 'Chegara', 'arenaning neon halqasiga tegmang.') +
        r('🪙', 'Olam Coin va XP', 'har o‘yindan keyin beriladi. Coin — Marketda, XP — darajangizni oshiradi.') +
        r('🏆', 'Turnirlar', 'eng yaxshi natijangiz jadvalga yoziladi. Davr tugaganda o‘rningizga qarab mukofot olasiz.') +
        r('👥', 'Do‘stlar', 'chaqiruv kodi bir xil arenani ochadi — kim ko‘p ochko olsa, o‘sha g‘olib.') +
        r('🎮', 'Boshqaruv', 'ekranni bosib suring (joystik) yoki Sozlamalarda «Barmoq tomon». Kompyuterda: WASD / strelkalar, Esc — pauza.');
    }
  });
}

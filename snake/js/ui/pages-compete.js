// Do‘stlar bilan o‘ynash, Turnirlar, Reyting
import { Store } from '../storage.js';
import { TOURNAMENTS, MODES } from '../config.js';
import { fmt, esc, toast, coin, playerName, share, copy } from './common.js';
import { makePage, tabs } from './page.js';
import { level, tourBoard, tourEntry, tourRank, attemptsLeft, prizeFor, periodBounds, leftText, settleTours,
  globalBoard, encodeChallenge, decodeChallenge, newSeed, weekKey } from '../meta/progress.js';
import { Sfx } from '../audio.js';

export const challengeLink = (code, name) => `${location.origin}${location.pathname}?c=${encodeURIComponent(code)}&n=${encodeURIComponent(name)}`;
export function shareChallenge(code, score) {
  const name = playerName(Store);
  return share(challengeLink(code, name), `🐍 Olam SNAKE: men ${fmt(score)} ochko oldim! Shu arenada meni yenga olasanmi? Kod: ${code}`);
}

export function setupCompete(app) {
  const ui = { rtab: 'global', open: null, settled: [] };

  // ---------- Do‘stlar ----------
  makePage('friends', 'Do‘stlar bilan', {
    coins: true,
    render: renderFriends,
    async onClick(act, el) {
      const d = Store.get();
      if (act === 'create') { app.startGame({ mode: 'arena', seed: newSeed(), ctx: { type: 'challenge', create: true } }); return; }
      if (act === 'join') {
        const c = decodeChallenge(document.getElementById('codeInput').value);
        if (!c) { Sfx.error(); toast('Kod noto‘g‘ri. Masalan: 1A2B3C-K4'); return; }
        app.acceptChallenge({ ...c, from: 'Do‘st' }); return;
      }
      if (act === 'accept' && app.incoming) { app.acceptChallenge(app.incoming); return; }
      if (act === 'retry') { const c = d.challenges[+el.dataset.i]; app.acceptChallenge({ seed: decodeChallenge(c.code).seed, target: c.target, code: c.code, from: c.from }); return; }
      if (act === 'share') {
        const c = d.challenges[+el.dataset.i], mine = c.from === 'Siz';
        if (!mine && c.my == null) { toast('Avval o‘ynab ko‘ring — keyin javob yuborasiz'); return; }
        const sc = mine ? c.target : c.my;
        await shareChallenge(mine ? c.code : encodeChallenge(decodeChallenge(c.code).seed, sc), sc); return;
      }
      if (act === 'copy') { const c = d.challenges[+el.dataset.i]; (await copy(challengeLink(c.code, playerName(Store)))) ? toast('Havola nusxalandi ✓') : toast(c.code); return; }
    }
  });
  function renderFriends(body) {
    const d = Store.get(), inc = app.incoming;
    let h = '';
    if (inc) h += `<div class="card invite"><span class="inv-ic">⚔️</span><div class="m-txt"><b>${esc(inc.from)} sizni chaqirdi!</b><small>Natija: <b>${fmt(inc.target)}</b> ochko · kod ${esc(inc.code)}</small></div>
      <button class="btn-mini" data-act="accept" data-sfx>Qabul</button></div>`;
    h += `<div class="card hero-card"><div class="hc-ic">👥</div><b>Do‘stingizni chaqiring</b>
      <p class="muted">O‘ynang — natijangiz bilan maxsus kod yaratiladi. Do‘stingiz aynan shu arenada (bir xil ovqat va raqiblar) sizdan ko‘p ochko olishga harakat qiladi.</p>
      <button class="btn-primary" data-act="create" data-sfx>⚔️ Chaqiruv yaratish</button></div>
      <div class="card"><div class="card-h"><b>🔑 Kod bilan qo‘shilish</b></div>
      <div class="inline"><label class="field"><input id="codeInput" maxlength="16" placeholder="Masalan: 1A2B3C-K4" autocomplete="off"></label><button class="btn-sec" data-act="join" data-sfx>Kirish</button></div></div>
      <div class="sec-h"><b>Chaqiruvlar</b><small>${d.challenges.length} ta</small></div>`;
    if (!d.challenges.length) h += '<div class="empty-box">Hali chaqiruv yo‘q. Birinchisini yarating va Telegramda ulashing!</div>';
    d.challenges.forEach((c, i) => {
      const mine = c.from === 'Siz';
      const st = mine ? '<span class="tag p">Siz yaratdingiz</span>' : c.win === true ? '<span class="tag ok">G‘alaba</span>' : c.win === false ? '<span class="tag bad">Mag‘lubiyat</span>' : '<span class="tag">Kutilmoqda</span>';
      h += `<div class="card ch-row"><div class="m-txt"><b>${mine ? 'Mening chaqiruvim' : esc(c.from)}</b>${st}
        <small>${mine ? `Natija: ${fmt(c.target)}` : `Raqib: ${fmt(c.target)} · Siz: ${c.my == null ? '–' : fmt(c.my)}`} · ${esc(c.code)}</small></div>
        <div class="ch-btns"><button class="btn-mini ghost" data-act="retry" data-i="${i}" data-sfx>↻</button><button class="btn-mini" data-act="share" data-i="${i}" data-sfx>Ulashish</button></div></div>`;
    });
    h += '<p class="muted small center">Jonli onlayn xonalar multiplayer server ulanganda shu bo‘limga qo‘shiladi.</p>';
    body.innerHTML = h;
    document.getElementById('codeInput').addEventListener('keydown', e => e.stopPropagation());
  }

  // ---------- Turnirlar ----------
  makePage('tournaments', 'Turnirlar', {
    coins: true,
    render: renderTours,
    onClick(act, el) {
      const t = TOURNAMENTS.find(x => x.id === el.dataset.id);
      if (act === 'join') { app.startTournament(t); return; }
      if (act === 'board') { ui.open = ui.open === t.id ? null : t.id; Sfx.click(); }
      renderTours(document.getElementById('tournamentsBody'));
    }
  });
  function renderTours(body) {
    const settled = settleTours();
    if (settled.length) ui.settled = settled;
    const name = playerName(Store);
    let h = '';
    for (const s of ui.settled) h += `<div class="card notice">🏁 <b>${s.t.name}</b> yakunlandi: ${s.rank}-o‘rin${s.prize ? ` · +${fmt(s.prize)} Olam Coin` : ''}</div>`;
    for (const t of TOURNAMENTS) {
      const e = tourEntry(t), board = tourBoard(t), rank = tourRank(t, e.best, board), left = attemptsLeft(t);
      const time = leftText(periodBounds(t.period).end - Date.now());
      h += `<div class="card tour"><div class="tour-h"><span class="t-ic">${t.icon}</span><div class="m-txt"><b>${t.name}</b><small>${t.desc}</small></div><span class="t-time">⏳ ${time}</span></div>
        <div class="prizes"><span>🥇 ${coin(t.prizes[0])}</span><span>🥈 ${coin(t.prizes[1])}</span><span>🥉 ${coin(t.prizes[2])}</span><span>4–10: ${coin(t.prizes[3])}</span></div>
        <div class="tour-me"><div><small>Natijangiz</small><b>${fmt(e.best)}</b></div><div><small>O‘rin</small><b>${rank ? '#' + rank : '–'}</b></div><div><small>Urinish</small><b>${t.attempts ? `${left}/${t.attempts}` : '∞'}</b></div></div>
        <div class="two"><button class="btn-sec" data-act="board" data-id="${t.id}" data-sfx>${ui.open === t.id ? 'Yopish' : 'Jadval'}</button>
        <button class="btn-primary" data-act="join" data-id="${t.id}" data-sfx ${left > 0 ? '' : 'disabled'}>${left > 0 ? 'Qatnashish' : 'Urinish tugadi'}</button></div>`;
      if (ui.open === t.id) {
        const rows = [...board.map(r => ({ ...r })), ...(e.best ? [{ name, score: e.best, me: true }] : [])].sort((a, b) => b.score - a.score || (a.me ? -1 : 1));
        h += `<ol class="lb">${rows.slice(0, 10).map((r, i) => lbRow(i + 1, r.name, r.score, r.me, prizeFor(t, i + 1))).join('')}</ol>`;
        if (rank > 10) h += `<ol class="lb" start="${rank}">${lbRow(rank, name, e.best, true, 0)}</ol>`;
      }
      h += '</div>';
    }
    h += '<p class="muted small center">Turnir raqiblari — Olam botlari. Onlayn turnirlar server ulanganda boshlanadi.</p>';
    body.innerHTML = h;
  }
  const lbRow = (rank, name, score, me, prize) => `<li class="${me ? 'me' : ''}"><span class="r">${rank <= 3 ? ['🥇', '🥈', '🥉'][rank - 1] : rank}</span><span class="n">${esc(name)}${me ? ' (siz)' : ''}</span>${prize ? `<span class="pz">+${fmt(prize)}</span>` : ''}<b>${fmt(score)}</b></li>`;

  // ---------- Reyting ----------
  makePage('rating', 'Reyting', {
    render: renderRating,
    onClick(act, el) { if (act === 'tab') { ui.rtab = el.dataset.tab; Sfx.click(); renderRating(document.getElementById('ratingBody')); } }
  });
  function renderRating(body) {
    const d = Store.get(), name = playerName(Store), L = level();
    let h = `<div class="rate-hero"><div><small>Rekordingiz</small><b>${fmt(d.best)}</b></div><div><small>Daraja</small><b>${L.level}</b></div><div><small>O‘yinlar</small><b>${fmt(d.games)}</b></div></div>`;
    h += tabs([['global', 'Umumiy'], ['week', 'Haftalik'], ['friends', 'Do‘stlar'], ['mine', 'Mening']], ui.rtab);
    if (ui.rtab === 'global' || ui.rtab === 'week') {
      let rows, my;
      if (ui.rtab === 'global') { rows = globalBoard(); my = d.best; }
      else { const t = TOURNAMENTS.find(x => x.id === 'weekly'); rows = tourBoard(t); my = tourEntry(t).best; }
      const all = [...rows, ...(my ? [{ name, score: my, me: true, level: L.level }] : [])].sort((a, b) => b.score - a.score || (a.me ? -1 : 1));
      const myRank = all.findIndex(r => r.me) + 1;
      h += `<ol class="lb big">${all.slice(0, 20).map((r, i) => lbRow(i + 1, r.name, r.score, r.me, 0)).join('')}</ol>`;
      if (myRank > 20) h += `<ol class="lb big">${lbRow(myRank, name, my, true, 0)}</ol>`;
      if (!my) h += `<div class="empty-box">${ui.rtab === 'week' ? 'Haftalik ligada hali natijangiz yo‘q — Turnirlar bo‘limidan qatnashing.' : 'Birinchi o‘yinni o‘ynang — jadvalga kirasiz!'}</div>`;
      h += `<p class="muted small center">${ui.rtab === 'week' ? `Hafta: ${weekKey().slice(1)} dan · ` : ''}Raqiblar — Olam botlari. Onlayn reyting server ulanganda.</p>`;
    } else if (ui.rtab === 'friends') {
      const list = d.challenges.filter(c => c.from !== 'Siz');
      if (!list.length) h += '<div class="empty-box">Do‘stlaringiz chaqiruvlari shu yerda ko‘rinadi. «Do‘stlar bilan o‘ynash» bo‘limidan boshlang.</div><button class="btn-primary" data-go="friends" data-sfx>👥 Do‘stlar bilan o‘ynash</button>';
      else {
        const rows = [{ name, score: d.best, me: true }, ...list.map(c => ({ name: c.from, score: c.target }))].sort((a, b) => b.score - a.score);
        h += `<ol class="lb big">${rows.map((r, i) => lbRow(i + 1, r.name, r.score, r.me, 0)).join('')}</ol>`;
        const w = list.filter(c => c.win === true).length, l = list.filter(c => c.win === false).length;
        h += `<div class="result-grid"><div><small>G‘alaba</small><b>${w}</b></div><div><small>Mag‘lubiyat</small><b>${l}</b></div></div>`;
      }
    } else {
      h += `<div class="result-grid"><div><small>Eng ko‘p yengish</small><b>${fmt(d.bestKills)}</b></div><div><small>Eng uzun</small><b>${fmt(d.bestLen)}</b></div>
        <div><small>Jami ochko</small><b>${fmt(d.totalScore)}</b></div><div><small>Jami yengish</small><b>${fmt(d.totalKills)}</b></div></div><div class="sec-h"><b>Oxirgi o‘yinlar</b></div>`;
      h += d.history.length ? '<ol class="history">' + d.history.map(r => { const t = new Date(r.at); return `<li><span>${t.toLocaleDateString('ru-RU')} ${t.toTimeString().slice(0, 5)}</span><span><b>${fmt(r.score)}</b> · ${r.kills} 💥 · #${r.rank || '–'}</span></li>`; }).join('') + '</ol>'
        : '<div class="empty-box">Hali o‘yin yo‘q.</div>';
    }
    body.innerHTML = h;
  }
  return ui;
}

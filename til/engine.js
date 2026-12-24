// Olam TA’LIM — dars va mashq generatori (DOMsiz, testlanadi)
export const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pick = a => a[Math.random() * a.length | 0];
export const norm = s => String(s).toLowerCase().replace(/[’‘`]/g, "'").replace(/[.,!?;:"«»()]/g, '').replace(/\s+/g, ' ').trim();
export function hash(s) { let h = 0x811c9dc5; for (const ch of new TextEncoder().encode(s)) { h ^= ch; h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); }
// mavzu darslari: har 3–4 ta yangi so‘z — 1 dars (mavzuda 10–15 dars bo‘lishi uchun), oxirida 2 ta takrorlash darsi
export function makeLessons(items) {
  const per = items.length >= 34 ? 4 : 3;
  const ch = []; for (let i = 0; i < items.length; i += per) ch.push(items.slice(i, i + per));
  if (ch.length > 1 && ch.at(-1).length < 3) ch.at(-2).push(...ch.pop());
  return [...ch.map(it => ({ type: 'new', items: it })), { type: 'rev' }, { type: 'rev', final: true }];
}

// ---------------------------------------------------------------- mashqlar generatori
function others(pool, item, n, key, extra = () => true) {
  const seen = new Set([norm(item[key])]), out = [];
  for (const x of shuffle(pool)) { const k = norm(x[key]); if (!k || seen.has(k) || !extra(x)) continue; seen.add(k); out.push(x); if (out.length >= n) break; }
  return out;
}
const blankRe = it => { const w = it.en.replace(/[.?!]$/, ''); if (!/^[\p{L}' .-]+$/u.test(w) || w.length < 2) return null; const r = new RegExp(`(?<![\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'iu'); return r.test(it.ex) ? r : null; };
const tokens = s => s.split(/\s+/).map(w => w.replace(/^[«"(]+|[.,!?;:»")]+$/g, '')).filter(Boolean);
const canBuild = it => { const t = tokens(it.ex); return t.length >= 3 && t.length <= 9; };

export function makeQ(type, it, pool) {
  switch (type) {
    case 'tr_en': { const o = others(pool, it, 3, 'uz'); if (o.length < 2) return null; return { type, it, opts: shuffle([it, ...o]) }; }
    case 'tr_uz': { const o = others(pool, it, 3, 'en'); if (o.length < 2) return null; return { type, it, opts: shuffle([it, ...o]) }; }
    case 'pic': { if (!it.pic || it.say !== it.en) return null; const o = others(pool, it, 3, 'en', x => x.pic && x.pic !== it.pic && x.say === x.en); if (o.length < 2) return null; return { type, it, opts: shuffle([it, ...o]) }; }
    case 'listen': { const o = others(pool, it, 3, 'en', x => norm(x.say) !== norm(it.say)); if (o.length < 2) return null; return { type, it, opts: shuffle([it, ...o]) }; }
    case 'listen_s': { if (!canBuild(it)) return null; const o = others(pool, it, 2, 'ex'); if (o.length < 2) return null; return { type, it, opts: shuffle([it, ...o]) }; }
    case 'blank': { const r = blankRe(it); if (!r) return null; const o = others(pool, it, 3, 'en', x => !!blankRe(x) || x.en.split(' ').length === it.en.split(' ').length); if (o.length < 2) return null; return { type, it, re: r, opts: shuffle([it, ...o]) }; }
    case 'build': { if (!canBuild(it)) return null; const t = tokens(it.ex), low = new Set(t.map(norm)); const extra = shuffle(pool.flatMap(x => x === it ? [] : tokens(x.ex))).filter(w => !low.has(norm(w)) && (low.add(norm(w)) || true)).slice(0, Math.min(3, Math.max(2, 9 - t.length))); return { type, it, ans: t, bank: shuffle([...t, ...extra]) }; }
    case 'pron': { const o = others(pool, it, 2, 'say', x => norm(x.say) !== norm(it.say)); if (o.length < 2) return null; return { type, it, opts: shuffle([it, ...o]) }; }
    default: return null;
  }
}
export function pairsQ(items) { const it = items.slice(0, 5); if (it.length < 3 || new Set(it.map(x => norm(x.uz))).size < it.length || new Set(it.map(x => norm(x.en))).size < it.length) return null; return { type: 'pairs', items: it, left: shuffle(it), right: shuffle(it) }; }

export function buildLesson(L, t, i) {
  const tp = L.topics[t], ls = tp.lessons[i];
  const learnedBefore = tp.lessons.slice(0, i).flatMap(x => x.items || []);
  const pool = tp.items.length >= 8 ? tp.items : L.pool;
  const qs = [], add = q => { if (q) qs.push(q); return !!q; };
  if (ls.type === 'new') {
    const N = ls.items;
    N.forEach(it => add(makeQ('tr_en', it, pool)));
    add(pairsQ(N));
    const typesForNew = shuffle(['listen', 'pic', 'blank', 'build', 'pron', 'tr_uz', 'listen_s']);
    let k = 0;
    for (const ty of typesForNew) { if (qs.length >= 9) break; const cand = shuffle(N); for (const it of cand) { if (add(makeQ(ty, it, pool))) break; } k++; }
    if (learnedBefore.length) { const it = pick(learnedBefore); add(makeQ(pick(['tr_uz', 'listen', 'blank']), it, pool) || makeQ('tr_uz', it, pool)); }
    while (qs.length < 6) { if (!add(makeQ('tr_uz', pick(N), pool))) break; }
    const head = qs.slice(0, N.length), tail = shuffle(qs.slice(N.length));
    return { intro: N, qs: [...head, ...tail].slice(0, 10) };
  }
  // takrorlash: mavzu bo‘yicha aralash 10 ta savol
  const all = shuffle(tp.items), types = ['tr_en', 'tr_uz', 'listen', 'blank', 'build', 'pic', 'pron', 'listen_s'];
  add(pairsQ(all.slice(0, 5)));
  let j = 5;
  for (let guard = 0; qs.length < 10 && guard < 80; guard++) { const it = all[j++ % all.length]; add(makeQ(types[guard % types.length], it, pool)); }
  return { intro: [], qs: shuffle(qs).slice(0, 10) };
}


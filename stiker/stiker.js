(() => {
  'use strict';
  const tg = window.Telegram && window.Telegram.WebApp;
  const initData = (tg && tg.initData) || '';
  if (tg) { try { tg.ready(); tg.expand(); } catch (_) {} }
  const $ = s => document.querySelector(s);
  const LIMIT = { regular: 20, custom_emoji: 40 };
  const EMOJIS = ['😀','😂','😍','🥰','😎','🤔','😢','😡','👍','👏','🙏','❤️','🔥','🎉','😴','🤣','😘','😱','🥳','💯'];
  const maxBytes = () => (type === 'custom_emoji' ? 60 : 150) * 1024; // jami so‘rov 4.5 MB dan oshmasin
  let type = null, items = [], busy = false;
  const optCut = () => $('#opt-cut').checked;
  const optOutline = () => $('#opt-outline').checked;
  const dims = s => ({ w: s.naturalWidth || s.width, h: s.naturalHeight || s.height });

  // ---- Fonni olib tashlash: AI (worker) + oddiy fon uchun zaxira usul ----
  let worker = null, workerDead = false, jobSeq = 0, aiReady = false;
  const jobs = new Map();
  function aiNote(t) { const n = $('#ai-note'); n.textContent = t || ''; n.hidden = !t; }
  function getWorker() {
    if (worker || workerDead) return worker;
    try {
      worker = new Worker('./bg-worker.js?v=2');
      worker.onmessage = e => {
        const m = e.data || {};
        if (m.type === 'progress') { if (!aiReady) aiNote('✂️ Fon olib tashlash tayyorlanmoqda… ' + m.pct + '% (faqat birinchi marta)'); return; }
        if (m.type === 'ready') { aiReady = true; aiNote(''); return; }
        if (m.type === 'error' && !aiReady && worker) { workerDead = true; aiNote(''); try { worker.terminate(); } catch (_) {} worker = null; }
        const j = jobs.get(m.id); if (!j) return; jobs.delete(m.id);
        if (m.type === 'done') j.res(new ImageData(new Uint8ClampedArray(m.buf), m.w, m.h)); else j.rej(new Error(m.msg));
      };
      worker.onerror = () => { workerDead = true; aiNote(''); for (const j of jobs.values()) j.rej(new Error('worker')); jobs.clear(); worker = null; };
    } catch (_) { workerDead = true; worker = null; }
    return worker;
  }
  function aiCut(canvas) {
    const w = getWorker(); if (!w) return Promise.reject(new Error('no worker'));
    const t = document.createElement('canvas'); t.width = t.height = 320;
    const tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(canvas, 0, 0, 320, 320);
    const d = tx.getImageData(0, 0, 320, 320);
    const id = ++jobSeq;
    return new Promise((res, rej) => { jobs.set(id, { res, rej }); w.postMessage({ id, buf: d.data.buffer }, [d.data.buffer]); })
      .then(mask => {
        const mc = document.createElement('canvas'); mc.width = mask.width; mc.height = mask.height; mc.getContext('2d').putImageData(mask, 0, 0);
        const o = document.createElement('canvas'); o.width = canvas.width; o.height = canvas.height;
        const ox = o.getContext('2d'); ox.drawImage(canvas, 0, 0);
        ox.globalCompositeOperation = 'destination-in'; ox.imageSmoothingQuality = 'high'; ox.drawImage(mc, 0, 0, o.width, o.height);
        return o;
      });
  }
  function srcCanvas(img, max) {
    const { w, h } = dims(img); const s = Math.min(1, max / Math.max(w, h));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c;
  }
  // Bir xil rangli fon uchun: chetlardan boshlab o‘xshash rangni o‘chiradi
  function floodCut(c) {
    const W = c.width, H = c.height, ctx = c.getContext('2d'), d = ctx.getImageData(0, 0, W, H), a = d.data;
    const border = []; for (let x = 0; x < W; x++) border.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) border.push(y * W, y * W + W - 1);
    let r = 0, g = 0, b = 0; border.forEach(p => { r += a[p * 4]; g += a[p * 4 + 1]; b += a[p * 4 + 2]; }); r /= border.length; g /= border.length; b /= border.length;
    const dist = p => Math.abs(a[p * 4] - r) + Math.abs(a[p * 4 + 1] - g) + Math.abs(a[p * 4 + 2] - b);
    const similar = border.filter(p => dist(p) < 60).length / border.length;
    if (similar < 0.6) return null;
    const seen = new Uint8Array(W * H), st = []; border.forEach(p => { if (!seen[p] && dist(p) < 60) { seen[p] = 1; st.push(p); } });
    while (st.length) { const p = st.pop(); a[p * 4 + 3] = 0; const x = p % W, y = (p / W) | 0;
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1]) if (q >= 0 && !seen[q]) { seen[q] = 1; if (dist(q) < 60) st.push(q); } }
    ctx.putImageData(d, 0, 0); return c;
  }
  // Shaffof joylarni kesib, rasmni markazga oladi
  function trim(c) {
    const W = c.width, H = c.height, a = c.getContext('2d').getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = -1, y1 = -1, n = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (a[(y * W + x) * 4 + 3] > 24) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (n < W * H * 0.01) return null;
    const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.03);
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
    const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
    o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height); return o;
  }
  let cutQueue = Promise.resolve();
  function queueCut(it) {
    if (!it.img || it.cut || it.cutState === 'pending' || it.cutState === 'fail') return;
    it.cutState = 'pending';
    cutQueue = cutQueue.then(async () => {
      if (!items.includes(it)) return;
      let out = null;
      try {
        const c = srcCanvas(it.img, 1024);
        out = trim(await aiCut(c));
      } catch (_) {
        const f = floodCut(srcCanvas(it.img, 768)); out = f && trim(f);
      }
      it.cut = out; it.cutState = out ? 'done' : 'fail';
      if (it.useCut && out) { it.data = null; try { it.data = await processImage(it); it.error = null; } catch (e) { it.error = e.message; } }
      render();
      if (!out) setStatus('Ba’zi rasmlarda fonni ajratib bo‘lmadi — ular asl holida qoladi.', 'err');
    });
  }
  const pendingCut = () => items.some(it => it.img && it.useCut && it.cutState === 'pending');

  if (!initData) $('#tg-warning').hidden = false;

  const haptic = k => { try { tg && tg.HapticFeedback && tg.HapticFeedback.impactOccurred(k || 'light'); } catch (_) {} };
  const setStatus = (t, cls) => { const el = $('#status'); el.textContent = t || ''; el.className = 'status' + (cls ? ' ' + cls : ''); };

  function chooseType(t) {
    type = t;
    document.querySelectorAll('.type').forEach(b => b.classList.toggle('active', b.dataset.type === t));
    $('#step-form').hidden = false;
    $('#form-title').textContent = t === 'custom_emoji' ? 'Emoji paket ma’lumotlari' : 'Stiker paket ma’lumotlari';
    $('#upload-hint').textContent = t === 'custom_emoji'
      ? 'Istalgan rasm — fon avtomatik olinadi, 100×100 emoji bo‘ladi. ' + LIMIT[t] + ' tagacha.'
      : 'Istalgan rasm — fon avtomatik olinadi, 512 px stiker bo‘ladi. ' + LIMIT[t] + ' tagacha.';
    $('#opt-outline').checked = t !== 'custom_emoji';
    $('#add-text strong').textContent = t === 'custom_emoji' ? 'Matnli emoji qo‘shish' : 'Matnli stiker qo‘shish';
    if (items.length > LIMIT[t]) items = items.slice(0, LIMIT[t]);
    items.forEach(it => it.data = null);
    reprocessAll().then(render);
    $('#step-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.querySelectorAll('.type').forEach(b => b.addEventListener('click', () => {
    haptic();
    if (b.dataset.type === 'custom_emoji') { openPremium(); return; }
    chooseType('regular');
  }));

  function openPremium() { $('#pm-offer').hidden = true; $('#premium-modal').hidden = false; }
  function closePremium() { $('#premium-modal').hidden = true; }
  $('#pm-yes').addEventListener('click', () => { closePremium(); chooseType('custom_emoji'); });
  $('#pm-no').addEventListener('click', () => { $('#pm-offer').hidden = false; });
  $('#pm-continue').addEventListener('click', () => { closePremium(); chooseType('custom_emoji'); });
  $('#premium-modal').addEventListener('click', e => { if (e.target.id === 'premium-modal') closePremium(); });

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file); const img = new Image();
      img.onload = () => { resolve(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Rasmni ochib bo‘lmadi')); };
      img.src = url;
    });
  }
  const toBlob = (c, mime, q) => new Promise(r => c.toBlob(r, mime, q));
  const toDataUrl = b => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); });

  // ---- Matn: shrift, rang, chegara, fon, joy, o‘lcham (avtomatik moslanadi) ----
  const FONTS = [
    { k: 'bold', n: 'Qalin', css: z => `900 ${z}px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif` },
    { k: 'round', n: 'Yumaloq', css: z => `800 ${z}px "Arial Rounded MT Bold","Nunito","Comic Sans MS",casual,system-ui,sans-serif` },
    { k: 'serif', n: 'Klassik', css: z => `700 ${z}px Georgia,"Times New Roman",serif` },
    { k: 'hand', n: 'Qo‘lyozma', css: z => `700 ${z}px "Segoe Script","Brush Script MT","Dancing Script",cursive` },
    { k: 'mono', n: 'Mashinka', css: z => `700 ${z}px "Courier New",Courier,monospace` }
  ];
  const COLORS = ['#ffffff', '#111111', '#ffd23f', '#ff4d4d', '#ff7ac6', '#4da3ff', '#3ddc84', '#ff9a3c', '#b388ff'];
  const defTxt = textOnly => ({ text: '', color: '#ffffff', stroke: 'auto', bg: '', font: 'bold', pos: textOnly ? 'mid' : 'bottom', size: 1, upper: false });
  const lum = hex => { const n = parseInt(String(hex).slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 255000; };
  const strokeOf = t => (t.stroke === 'none' ? '' : t.stroke === 'auto' ? (lum(t.color) > 0.55 ? '#111111' : '#ffffff') : t.stroke);
  const txtOn = it => !!(it.txt && it.txt.text.trim());
  function wrapLines(ctx, str, maxW) {
    const out = [];
    for (const para of str.split(/\n/)) {
      const words = para.split(/\s+/).filter(Boolean); let line = '';
      for (const w of words) { const t = line ? line + ' ' + w : w; if (!line || ctx.measureText(t).width <= maxW) line = t; else { out.push(line); line = w; } }
      if (line) out.push(line);
    }
    return out;
  }
  // Matnni sig‘diradi: avval katta shrift, sig‘maguncha kichraytiradi (qatorlar soni va balandlik chegarasi bilan)
  function layoutText(ctx, t, W, maxH, emoji, solo) {
    const str = (t.upper ? t.text.toUpperCase() : t.text).trim(); if (!str) return null;
    const F = FONTS.find(f => f.k === t.font) || FONTS[0];
    const st = strokeOf(t), padX = t.bg ? 0.08 : 0.03, maxLines = emoji ? (solo ? 3 : 2) : solo ? 4 : 3;
    let z = Math.round(W * (emoji ? (solo ? 0.5 : 0.36) : solo ? 0.34 : 0.2) * (t.size || 1));
    for (; z >= 5; z = Math.floor(z * 0.93)) {
      ctx.font = F.css(z);
      const sw = st ? Math.max(1, z * (emoji ? 0.17 : 0.13)) : 0;
      const maxW = W * (1 - padX * 2) - sw * 2;
      const lines = wrapLines(ctx, str, maxW), lh = z * 1.1;
      const wid = Math.max(...lines.map(l => ctx.measureText(l).width));
      const h = lines.length * lh + sw * 2 + (t.bg ? z * 0.5 : 0);
      if (lines.length <= maxLines && wid <= maxW && h <= maxH) return { lines, z, lh, font: F.css(z), sw, st, h, wid };
    }
    return null;
  }
  function drawText(ctx, t, L, W, cy) {
    ctx.save(); ctx.font = L.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.miterLimit = 2;
    const top = cy - (L.lines.length * L.lh) / 2 + L.lh / 2;
    if (t.bg) {
      const px = L.z * 0.32, py = L.z * 0.22, bw = Math.min(W - 2, L.wid + L.sw * 2 + px * 2), bh = L.lines.length * L.lh + py * 2;
      const x = (W - bw) / 2, y = cy - bh / 2, r = Math.min(bh / 2, L.z * 0.45);
      ctx.fillStyle = t.bg; ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, bw, bh, r); else ctx.rect(x, y, bw, bh);
      ctx.fill();
    }
    L.lines.forEach((ln, i) => {
      const y = top + i * L.lh;
      if (L.st) { ctx.strokeStyle = L.st; ctx.lineWidth = L.sw * 2; ctx.strokeText(ln, W / 2, y); }
      ctx.fillStyle = t.color; ctx.fillText(ln, W / 2, y);
    });
    ctx.restore();
  }
  // Rasm + matnni bitta kanvasga yig‘adi (eksport va jonli ko‘rinish uchun bir xil)
  function compose(it) {
    const emoji = type === 'custom_emoji';
    const cutOn = !!(it.img && it.useCut && it.cut);
    const src = it.img ? (cutOn ? it.cut : it.img) : null;
    const t = it.txt, hasT = txtOn(it);
    if (!src && !hasT) throw new Error('Matn yozing');
    const c = document.createElement('canvas'); const ctx = c.getContext('2d');
    if (emoji) c.width = c.height = 100;
    else if (hasT || !src) c.width = c.height = 512;
    else { const { w: iw, h: ih } = dims(src); const s0 = 512 / Math.max(iw, ih); c.width = iw >= ih ? 512 : Math.max(1, Math.round(iw * s0)); c.height = ih > iw ? 512 : Math.max(1, Math.round(ih * s0)); }
    const W = c.width, H = c.height;
    const L = hasT ? layoutText(ctx, t, W, src ? H * (emoji ? 0.46 : 0.36) : H * 0.94, emoji, !src) : null;
    if (hasT && !L) throw new Error('Matn juda uzun');
    const side = L && src && t.pos !== 'mid';
    const gap = side ? Math.round(H * 0.01) : 0;
    const area = side ? { x: 0, y: t.pos === 'top' ? L.h + gap : 0, w: W, h: H - L.h - gap } : { x: 0, y: 0, w: W, h: H };
    if (src) {
      const { w: iw, h: ih } = dims(src);
      const line = cutOn && optOutline() ? (emoji ? 3 : 10) : 0;
      const s = Math.min((area.w - line * 2) / iw, (area.h - line * 2) / ih);
      const w = Math.max(1, Math.round(iw * s)), h = Math.max(1, Math.round(ih * s));
      const x = Math.round(area.x + (area.w - w) / 2), y = Math.round(area.y + (area.h - h) / 2);
      ctx.imageSmoothingQuality = 'high';
      if (line) {
        const sil = document.createElement('canvas'); sil.width = W; sil.height = H;
        const sx = sil.getContext('2d'); sx.drawImage(src, x, y, w, h); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#fff'; sx.fillRect(0, 0, W, H);
        for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; ctx.drawImage(sil, Math.cos(a) * line, Math.sin(a) * line); }
        ctx.drawImage(sil, 0, 0);
      }
      ctx.drawImage(src, x, y, w, h);
    }
    if (L) {
      const cy = !src || t.pos === 'mid' ? H / 2 : t.pos === 'top' ? L.h / 2 : H - L.h / 2;
      drawText(ctx, t, L, W, cy);
    }
    return c;
  }
  async function processImage(it) {
    const c = compose(it);
    for (const q of [0.92, 0.82, 0.7, 0.55]) {
      const b = await toBlob(c, 'image/webp', q);
      if (b && b.type === 'image/webp' && b.size <= maxBytes()) return toDataUrl(b);
      if (!b || b.type !== 'image/webp') break;
    }
    const png = await toBlob(c, 'image/png');
    if (png && png.size <= maxBytes()) return toDataUrl(png);
    throw new Error('Rasm juda katta. Boshqa rasm tanlang.');
  }

  async function reprocessAll() {
    if (!type) return;
    for (const it of items) {
      if (it.data) continue;
      try { it.data = await processImage(it); it.error = null; } catch (e) { it.error = e.message; }
    }
  }

  $('#files').addEventListener('change', async e => {
    const files = [...e.target.files]; e.target.value = '';
    if (!type) return;
    const room = LIMIT[type] - items.length;
    if (room <= 0) { setStatus('Ko‘pi bilan ' + LIMIT[type] + ' ta rasm.', 'err'); return; }
    setStatus('Rasmlar tayyorlanmoqda…');
    for (const f of files.slice(0, room)) {
      try { const img = await loadImage(f); items.push({ img, emoji: EMOJIS[items.length % EMOJIS.length], data: null, cut: null, cutState: 'none', useCut: optCut(), txt: defTxt(false) }); }
      catch (err) { setStatus(err.message, 'err'); }
    }
    await reprocessAll(); render();
    items.forEach(it => { if (it.useCut) queueCut(it); });
    setStatus(files.length > room ? 'Ko‘pi bilan ' + LIMIT[type] + ' ta rasm qo‘shildi.' : '');
  });

  function render() {
    const g = $('#grid'); g.textContent = '';
    items.forEach((it, i) => {
      const d = document.createElement('div'); d.className = 'item';
      const pic = document.createElement('div'); pic.className = 'pic';
      if (it.data) { const im = document.createElement('img'); im.src = it.data; im.alt = ''; pic.appendChild(im); }
      else { pic.textContent = it.error ? '⚠️' : '…'; }
      const tb = document.createElement('button'); tb.type = 'button'; tb.className = 'txtbtn' + (txtOn(it) ? ' on' : ''); tb.textContent = 'Aa'; tb.setAttribute('aria-label', 'Matn');
      tb.addEventListener('click', () => openText(it)); pic.appendChild(tb);
      if (it.useCut && it.cutState === 'pending') { const sp = document.createElement('span'); sp.className = 'cutting'; sp.textContent = '✂️ Fon olinmoqda…'; pic.appendChild(sp); }
      const cb = document.createElement('button'); cb.type = 'button'; cb.className = 'cutbtn';
      cb.textContent = it.useCut ? (it.cutState === 'fail' ? '⚠️ Asl' : '🖼 Asl') : '✂️ Fonsiz';
      cb.disabled = it.useCut && it.cutState === 'pending';
      cb.addEventListener('click', async () => { it.useCut = !it.useCut; if (it.useCut) queueCut(it); it.data = null; render(); try { it.data = await processImage(it); it.error = null; } catch (e) { it.error = e.message; } render(); });
      if (it.img) pic.appendChild(cb);
      const sel = document.createElement('select'); sel.setAttribute('aria-label', 'Emoji');
      EMOJIS.forEach(em => { const o = document.createElement('option'); o.value = o.textContent = em; if (em === it.emoji) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', () => { it.emoji = sel.value; });
      const rm = document.createElement('button'); rm.className = 'rm'; rm.type = 'button'; rm.textContent = '✕'; rm.setAttribute('aria-label', 'O‘chirish');
      rm.addEventListener('click', () => { items.splice(i, 1); render(); });
      d.append(pic, sel, rm); g.appendChild(d);
    });
    updateButton();
  }

  function updateButton() {
    const ok = !!type && items.length > 0 && items.every(it => it.data) && !pendingCut() && $('#title').value.trim().length > 0 && !busy;
    $('#create').disabled = !ok;
  }
  $('#title').addEventListener('input', updateButton);
  async function reprocessAllNow() { items.forEach(it => it.data = null); render(); await reprocessAll(); render(); }
  $('#opt-cut').addEventListener('change', () => { const on = optCut(); items.forEach(it => { it.useCut = on; if (on) queueCut(it); }); $('#opt-outline-wrap').hidden = !on; reprocessAllNow(); });
  $('#opt-outline').addEventListener('change', reprocessAllNow);

  $('#create').addEventListener('click', async () => {
    if (!initData) { setStatus('Telegram ichida oching: @onesuperapp → Olam.', 'err'); return; }
    busy = true; updateButton(); haptic('medium');
    setStatus('Paket yaratilmoqda… Bu 10–30 soniya olishi mumkin.');
    try {
      const r = await fetch('/api/sticker-pack', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData, type, title: $('#title').value.trim(), images: items.map(it => ({ data: it.data, emoji: it.emoji })) })
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || 'Xatolik yuz berdi. Qayta urinib ko‘ring.');
      $('#step-form').hidden = true; $('#step-type').hidden = true; $('#step-done').hidden = false;
      $('#done-title').textContent = type === 'custom_emoji' ? 'Emoji paketingiz tayyor!' : 'Stiker paketingiz tayyor!';
      $('#done-text').textContent = j.sentToBot ? 'Havolani @onesuperapp boti ham yubordi.' : 'Quyidagi tugma orqali paketni qo‘shing.';
      $('#done-link').href = j.link;
      setStatus('');
      try { tg && tg.HapticFeedback && tg.HapticFeedback.notificationOccurred('success'); } catch (_) {}
      $('#step-done').scrollIntoView({ behavior: 'smooth' });
    } catch (e) {
      setStatus(e.message, 'err');
      try { tg && tg.HapticFeedback && tg.HapticFeedback.notificationOccurred('error'); } catch (_) {}
    } finally { busy = false; updateButton(); }
  });

  $('#done-link').addEventListener('click', e => {
    if (tg && tg.openTelegramLink) { e.preventDefault(); tg.openTelegramLink(e.currentTarget.href); }
  });
  $('#again').addEventListener('click', () => {
    items = []; type = null; render(); $('#title').value = '';
    $('#step-done').hidden = true; $('#step-type').hidden = false; $('#step-form').hidden = true;
    document.querySelectorAll('.type').forEach(b => b.classList.remove('active'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // ---- Matn muharriri (pastki oyna) ----
  let ed = null, edPrev = null, edTimer = 0;
  const sw = (v, cur, label) => `<button type="button" class="sw${v === cur ? ' on' : ''}" data-v="${v}" ${label ? `aria-label="${label}"` : ''} style="${v && v[0] === '#' ? `background:${v}` : ''}">${v === '' || v === 'none' ? '⌀' : v === 'auto' ? 'A' : ''}</button>`;
  function edRows() {
    const t = ed.txt;
    $('#tx-color').innerHTML = COLORS.map(c => sw(c, t.color)).join('') + `<label class="sw pick" style="background:${COLORS.includes(t.color) ? 'conic-gradient(red,yellow,lime,cyan,blue,magenta,red)' : t.color}"><input type="color" id="tx-color-in" value="${t.color}"></label>`;
    $('#tx-stroke').innerHTML = sw('auto', t.stroke, 'Avto') + sw('none', t.stroke, 'Yo‘q') + COLORS.map(c => sw(c, t.stroke)).join('');
    $('#tx-bg').innerHTML = sw('', t.bg, 'Yo‘q') + COLORS.map(c => sw(c, t.bg)).join('');
    $('#tx-font').innerHTML = FONTS.map(f => `<button type="button" class="fbtn${f.k === t.font ? ' on' : ''}" data-v="${f.k}" style="font:${f.css(17)}">Aa<small>${f.n}</small></button>`).join('');
    $('#tx-pos').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === t.pos));
    $('#tx-pos-row').hidden = !ed.img;
    $('#tx-size').value = Math.round(t.size * 100); $('#tx-size-v').textContent = t.size === 1 ? 'Avto' : Math.round(t.size * 100) + '%';
    $('#tx-upper').checked = !!t.upper;
  }
  function edPreview() {
    clearTimeout(edTimer);
    edTimer = setTimeout(() => {
      const im = $('#tx-img'), er = $('#tx-err');
      try { const c = compose(ed); im.src = c.toDataURL('image/png'); im.hidden = false; er.textContent = ''; }
      catch (e) { im.hidden = !ed.img; er.textContent = e.message === 'Matn yozing' ? '' : e.message; if (ed.img) { try { const k = { ...ed, txt: { ...ed.txt, text: '' } }; im.src = compose(k).toDataURL('image/png'); } catch (_) {} } }
    }, 40);
  }
  function openText(it) {
    if (!type) return;
    ed = it; edPrev = JSON.stringify(it.txt);
    $('#tx-title').textContent = it.img ? 'Rasmga matn' : (type === 'custom_emoji' ? 'Matnli emoji' : 'Matnli stiker');
    $('#tx-text').value = it.txt.text;
    $('#tx-kind').textContent = type === 'custom_emoji' ? 'Emoji 100×100 — matn o‘zi kattalashib-kichrayadi' : 'Stiker 512×512 — matn o‘zi sig‘adi';
    edRows(); edPreview();
    $('#txt-modal').hidden = false;
    setTimeout(() => { try { $('#tx-text').focus({ preventScroll: true }); } catch (_) {} }, 60);
  }
  async function closeText(save) {
    if (!ed) return;
    const it = ed; ed = null; $('#txt-modal').hidden = true;
    if (!save) it.txt = JSON.parse(edPrev);
    if (!it.img && !txtOn(it)) { const k = items.indexOf(it); if (k >= 0) items.splice(k, 1); render(); return; }
    if (save || JSON.stringify(it.txt) !== edPrev) { it.data = null; render(); try { it.data = await processImage(it); it.error = null; } catch (e) { it.error = e.message; setStatus(e.message, 'err'); } render(); }
    else render();
  }
  $('#tx-text').addEventListener('input', e => { ed.txt.text = e.target.value.slice(0, 60); edPreview(); });
  $('#txt-modal').addEventListener('click', e => {
    if (e.target.id === 'txt-modal') return closeText(true);
    const b = e.target.closest('button'); if (!b || !ed) return;
    const row = b.closest('[data-row]'); const t = ed.txt;
    if (row) {
      const k = row.dataset.row, v = b.dataset.v;
      if (k === 'size') return;
      t[k] = v; haptic(); edRows(); edPreview(); return;
    }
    if (b.id === 'tx-done') return closeText(true);
    if (b.id === 'tx-cancel') return closeText(false);
    if (b.id === 'tx-all') {
      const st = { ...ed.txt }; delete st.text;
      let n = 0;
      items.forEach(x => { if (x !== ed) { const keepPos = !x.img ? 'mid' : st.pos; x.txt = { ...x.txt, ...st, pos: keepPos }; if (txtOn(x)) { x.data = null; n++; } } });
      haptic('medium'); setStatus(n ? 'Uslub hamma rasmlarga qo‘llandi.' : 'Uslub saqlandi — boshqa rasmlarga matn yozsangiz shu uslub bo‘ladi.', 'ok');
      return closeText(true).then(() => reprocessAll()).then(render);
    }
  });
  $('#txt-modal').addEventListener('input', e => {
    if (!ed) return;
    if (e.target.id === 'tx-color-in') { ed.txt.color = e.target.value; edPreview(); }
    if (e.target.id === 'tx-size') { ed.txt.size = Number(e.target.value) / 100; $('#tx-size-v').textContent = ed.txt.size === 1 ? 'Avto' : e.target.value + '%'; edPreview(); }
    if (e.target.id === 'tx-upper') { ed.txt.upper = e.target.checked; edPreview(); }
  });
  $('#txt-modal').addEventListener('change', e => { if (ed && e.target.id === 'tx-color-in') edRows(); });
  $('#add-text').addEventListener('click', () => {
    if (!type) return;
    if (items.length >= LIMIT[type]) { setStatus('Ko‘pi bilan ' + LIMIT[type] + ' ta.', 'err'); return; }
    const last = [...items].reverse().find(x => x.txt && x.txt.text);
    const it = { img: null, emoji: EMOJIS[items.length % EMOJIS.length], data: null, cut: null, cutState: 'none', useCut: false, txt: last ? { ...last.txt, text: '', pos: 'mid' } : defTxt(true) };
    items.push(it); render(); openText(it);
  });
})();

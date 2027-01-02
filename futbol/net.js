/* =====================================================================
   ONE FUTBOL — ONLAYN KLIENT (WebSocket)
   Vazifalari: ulanish, hello/initData, xona yaratish/kirish, input yuborish,
   server snapshotlarini qabul qilish, qayta ulanish (30 s), ping (RTT).
   ===================================================================== */

/* Doimiy server manzili — deploydan keyin shu yerga yoziladi.
   Bo'sh bo'lsa: ?ws=wss://... yoki localStorage['one_futbol_ws'] ishlatiladi. */
const SERVER_URL = 'wss://one-futbol.timaau90.workers.dev/ws';

export function defaultUrl() {
  const qs = new URLSearchParams(location.search);
  const fromQs = qs.get('ws');
  if (fromQs) { try { localStorage.setItem('one_futbol_ws', fromQs); } catch (e) {} return fromQs; }
  try {
    const saved = localStorage.getItem('one_futbol_ws');
    if (saved) return saved;
  } catch (e) {}
  const h = location.hostname;
  if (h === 'localhost' || h === '127.0.0.1' || /^192\.168\./.test(h)) {
    return 'ws://' + (h === 'localhost' ? '127.0.0.1' : h) + ':8080/ws';
  }
  /* prod: SERVER_URL ga Railway/Fly manzili yoziladi (yoki ?ws=wss://... bilan) */
  return SERVER_URL;
}

const K_TOKEN = 'one_futbol_token_v1';
const K_CODE = 'one_futbol_code_v1';

export class Net {
  constructor(url, handlers) {
    this.url = url || defaultUrl();
    this.h = handlers || {};
    this.ws = null;
    this.state = 'idle';       // idle | connecting | open | closed
    this.rtt = 0;
    this.pingTimer = 0;
    this.lastPing = 0;
    this.retry = 0;
  }

  get connected() { return this.state === 'open'; }

  connect(initData, name) {
    if (this.state === 'connecting' || this.state === 'open') return;
    this.state = 'connecting';
    this._init = { initData: initData || '', name: name || '' };
    let ws;
    try { ws = new WebSocket(this.url); } catch (e) {
      this.state = 'closed';
      this.emit('error', { code: 'noconn' });
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      this.state = 'open';
      this.retry = 0;
      this.send({ t: 'hello', initData: this._init.initData, name: this._init.name });
      /* oldingi sessiya bo'lsa — qayta ulanishga urinamiz */
      const tok = this._token();
      if (tok) this.send({ t: 'resume', token: tok });
      this.pingTimer = setInterval(() => this._ping(), 4000);
      this.emit('open');
    };

    ws.onmessage = (ev) => {
      let m;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      this._onMessage(m);
    };

    ws.onerror = () => { this.emit('error', { code: 'neterr' }); };

    ws.onclose = () => {
      this.state = 'closed';
      clearInterval(this.pingTimer);
      this.emit('close');
    };
  }

  _ping() {
    if (!this.connected) return;
    this.lastPing = performance.now();
    this.send({ t: 'ping', ts: Math.round(this.lastPing) });
  }

  _token() {
    try { return localStorage.getItem(K_TOKEN) || ''; } catch (e) { return ''; }
  }
  setToken(t) {
    try { t ? localStorage.setItem(K_TOKEN, t) : localStorage.removeItem(K_TOKEN); } catch (e) {}
  }
  setCode(c) {
    try { c ? localStorage.setItem(K_CODE, c) : localStorage.removeItem(K_CODE); } catch (e) {}
  }

  _onMessage(m) {
    switch (m.t) {
      case 'welcome':
        this.emit('welcome', m);
        break;
      case 'room':
        if (m.token) this.setToken(m.token);
        if (m.code) this.setCode(m.code);
        this.emit('room', m);
        break;
      case 'start':
        this.emit('start', m);
        break;
      case 'snap':
        if (m.t2 === 'snap') this.emit('snap', m);
        break;
      case 'err':
        this.emit('error', m);
        break;
      case 'oppOff':
        this.emit('oppOff', m);
        break;
      case 'oppBack':
        this.emit('oppBack', m);
        break;
      case 'oppLeft':
        this.emit('oppLeft', m);
        break;
      case 'oppRematch':
        this.emit('oppRematch', m);
        break;
      case 'stop':
        this.emit('stop', m);
        break;
      case 'closed':
        this.setToken(''); this.setCode('');
        this.emit('closed', m);
        break;
      case 'guest':
        this.emit('guest', m);
        break;
      case 'pong':
        if (m.ts) this.rtt = Math.max(0, Math.round(performance.now() - m.ts));
        this.emit('pong', { rtt: this.rtt, serverTime: m.serverTime });
        break;
      default:
        break;
    }
  }

  emit(kind, data) {
    const fn = this.h[kind];
    if (typeof fn === 'function') { try { fn(data); } catch (e) { console.error('[net]', kind, e); } }
  }

  send(obj) {
    if (!this.ws || this.ws.readyState !== 1) return false;
    try { this.ws.send(JSON.stringify(obj)); return true; } catch (e) { return false; }
  }

  create() { return this.send({ t: 'create' }); }
  join(code) { return this.send({ t: 'join', code: String(code || '') }); }
  leave() { this.send({ t: 'leave' }); this.setToken(''); this.setCode(''); }
  rematch() { return this.send({ t: 'rematch' }); }

  input(dir, k, h, j, lag) {
    /* `lag` — klient ko'rgan holat qancha vaqt orqada (kechikish kompensatsiyasi) */
    const m = { t: 'input', dir: dir | 0, k: k ? 1 : 0, h: h ? 1 : 0, j: j ? 1 : 0 };
    if (k || h) m.lag = Math.max(0, Math.min(250, Math.round(lag || this.rtt / 2) || 0));
    return this.send(m);
  }

  close() {
    clearInterval(this.pingTimer);
    if (this.ws) { try { this.ws.close(); } catch (e) {} }
    this.ws = null;
    this.state = 'closed';
  }
}

// Ovoz effektlari WebAudio orqali sintez qilinadi (fayl yuklanmaydi). Tebranish — Telegram HapticFeedback.
let ctx = null, master = null, enabled = true, vibro = true, lastEat = 0;
const tg = window.Telegram?.WebApp;

export const Sfx = {
  configure({ sound, vibro: v }) { enabled = sound; vibro = v; },
  unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.32; master.connect(ctx.destination); } catch {}
  },
  tone(f1, f2, dur, type = 'sine', vol = 0.5, delay = 0) {
    if (!enabled || !ctx) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  },
  eat(v = 1) {
    const now = performance.now(); if (now - lastEat < 45) return; lastEat = now;
    this.tone(520 + Math.random() * 160 + v * 40, 1100 + v * 80, 0.09, 'triangle', 0.22);
  },
  click() { this.tone(660, 880, 0.06, 'square', 0.12); this.haptic('light'); },
  boost() { this.tone(180, 90, 0.18, 'sawtooth', 0.08); },
  kill() { this.tone(400, 1200, 0.18, 'triangle', 0.35); this.tone(800, 1600, 0.2, 'sine', 0.25, 0.08); this.haptic('medium'); },
  death() { this.tone(300, 60, 0.6, 'sawtooth', 0.3); this.haptic('heavy', true); },
  start() { [440, 660, 880].forEach((f, i) => this.tone(f, f * 1.01, 0.12, 'triangle', 0.25, i * 0.09)); },
  buy() { [700, 1050, 1400].forEach((f, i) => this.tone(f, f, 0.1, 'sine', 0.28, i * 0.07)); this.haptic('success', true); },
  error() { this.tone(200, 140, 0.18, 'square', 0.15); this.haptic('error', true); },
  haptic(kind, notif = false) {
    if (!vibro) return;
    try {
      if (tg?.HapticFeedback) { notif && ['success', 'error', 'warning'].includes(kind) ? tg.HapticFeedback.notificationOccurred(kind) : tg.HapticFeedback.impactOccurred(['light', 'medium', 'heavy'].includes(kind) ? kind : 'heavy'); }
      else navigator.vibrate?.(kind === 'heavy' || kind === 'error' ? 60 : 15);
    } catch {}
  }
};

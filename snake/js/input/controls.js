// Boshqaruv: sensorli joystick (yoki "barmoq tomon" rejimi), tezlanish tugmasi, klaviatura, sichqoncha.
// Natija: { angle (dunyo radiani yoki null), boost }.
// Kamera ekranning yuqorisi = dunyo −Z, o‘ngi = +X bo‘lgani uchun burchak = atan2(dy, dx).

export class Controls {
  constructor({ zone, stick, knob, boostBtn, getMode, onFirst }) {
    this.zone = zone; this.stick = stick; this.knob = knob; this.boostBtn = boostBtn;
    this.getMode = getMode; this.onFirst = onFirst;
    this.angle = null; this.boostTouch = false; this.boostKey = false; this.enabled = false;
    this.keys = new Set(); this.pid = null; this.origin = null;
    this.bind();
  }
  get boost() { return this.boostTouch || this.boostKey; }
  enable(on) {
    this.enabled = on;
    if (!on) { this.release(); this.boostTouch = false; this.boostBtn.classList.remove('on'); this.keys.clear(); this.boostKey = false; }
  }
  release() { this.pid = null; this.stick.classList.remove('show'); }

  bind() {
    const z = this.zone;
    z.addEventListener('pointerdown', e => {
      if (!this.enabled || this.pid !== null) return;
      e.preventDefault();
      this.pid = e.pointerId; z.setPointerCapture?.(e.pointerId);
      this.onFirst?.();
      if (this.getMode() === 'joystick') {
        this.origin = { x: e.clientX, y: e.clientY };
        this.stick.style.left = e.clientX + 'px'; this.stick.style.top = e.clientY + 'px';
        this.stick.classList.add('show'); this.knob.style.transform = 'translate(-50%,-50%)';
      } else this.pointTo(e);
    });
    z.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse' && this.pid === null && this.enabled && this.getMode() === 'follow') { this.pointTo(e); return; }
      if (e.pointerId !== this.pid) return;
      if (this.getMode() === 'joystick') {
        const dx = e.clientX - this.origin.x, dy = e.clientY - this.origin.y, d = Math.hypot(dx, dy);
        if (d > 6) this.angle = Math.atan2(dy, dx);
        const m = Math.min(d, 46), k = d ? m / d : 0;
        this.knob.style.transform = `translate(calc(-50% + ${dx * k}px), calc(-50% + ${dy * k}px))`;
      } else this.pointTo(e);
    });
    const up = e => { if (e.pointerId === this.pid) this.release(); };
    z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up);

    const b = this.boostBtn;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!this.enabled) return; this.boostTouch = true; b.classList.add('on'); b.setPointerCapture?.(e.pointerId); });
    const bu = () => { this.boostTouch = false; b.classList.remove('on'); };
    b.addEventListener('pointerup', bu); b.addEventListener('pointercancel', bu); b.addEventListener('lostpointercapture', bu);

    addEventListener('keydown', e => {
      if (!this.enabled) return;
      const k = e.key.toLowerCase();
      if ([' ', 'shift'].includes(k)) { this.boostKey = true; e.preventDefault(); }
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', 'ц', 'ф', 'ы', 'в'].includes(k)) { this.keys.add(k); e.preventDefault(); this.fromKeys(); }
    });
    addEventListener('keyup', e => {
      const k = e.key.toLowerCase();
      if ([' ', 'shift'].includes(k)) this.boostKey = false;
      this.keys.delete(k); this.fromKeys();
    });
    addEventListener('blur', () => { this.keys.clear(); this.boostKey = false; this.boostTouch = false; b.classList.remove('on'); });
  }
  pointTo(e) {
    // "Barmoq tomon": ilon boshi doim ekran markaziga yaqin — markazdan nuqtaga burchak
    const dx = e.clientX - innerWidth / 2, dy = e.clientY - innerHeight * 0.5;
    if (Math.hypot(dx, dy) > 8) this.angle = Math.atan2(dy, dx);
  }
  fromKeys() {
    const K = this.keys;
    const x = (K.has('arrowright') || K.has('d') || K.has('в') ? 1 : 0) - (K.has('arrowleft') || K.has('a') || K.has('ф') ? 1 : 0);
    const y = (K.has('arrowdown') || K.has('s') || K.has('ы') ? 1 : 0) - (K.has('arrowup') || K.has('w') || K.has('ц') ? 1 : 0);
    if (x || y) this.angle = Math.atan2(y, x);
  }
}

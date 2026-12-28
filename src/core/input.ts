import { clamp } from './math';

export type Action = 'interagir' | 'voiture' | 'carte' | 'menu' | 'saut';

/** Clavier, souris et tactile réunis dans un même état. */
export class Input {
  moveX = 0; moveY = 0; run = false; jump = false; brake = false;
  lookX = 0; lookY = 0; zoom = 0;
  sensitivity = 1;
  enabled = false;
  touch = matchMedia('(pointer: coarse)').matches;
  onAction: (a: Action) => void = () => {};
  private keys = new Set<string>();
  private stick = { x: 0, y: 0, id: -1 };
  private lookId = -1;
  private last = { x: 0, y: 0 };
  private touchJump = false;
  /** Pédales tactiles : 1 accélère, -1 freine. */
  pedal = 0;

  constructor(canvas: HTMLElement) {
    addEventListener('keydown', (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') this.onAction('menu');
      if (k === 'm') this.onAction('carte');
      if (!this.enabled) return;
      if (k === 'e') this.onAction('interagir');
      if (k === 'f') this.onAction('voiture');
      if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.release());
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      if (e.pointerType === 'mouse') {
        if (document.pointerLockElement !== canvas) Promise.resolve(canvas.requestPointerLock()).catch(() => {});
      }
      if (this.lookId < 0) { this.lookId = e.pointerId; this.last = { x: e.clientX, y: e.clientY }; }
    });
    addEventListener('pointermove', (e) => {
      if (!this.enabled) return;
      if (document.pointerLockElement === canvas) { this.look(e.movementX, e.movementY, 1); return; }
      if (e.pointerId !== this.lookId) return;
      this.look(e.clientX - this.last.x, e.clientY - this.last.y, 2.1);
      this.last = { x: e.clientX, y: e.clientY };
    });
    const end = (e: PointerEvent) => { if (e.pointerId === this.lookId) this.lookId = -1; };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', (e) => { if (this.enabled) this.zoom += Math.sign(e.deltaY); }, { passive: true });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private look(dx: number, dy: number, k: number) {
    this.lookX += clamp(dx, -250, 250) * 0.0023 * k * this.sensitivity;
    this.lookY += clamp(dy, -250, 250) * 0.0023 * k * this.sensitivity;
  }

  bindTouch(pad: HTMLElement, knob: HTMLElement, buttons: Record<string, HTMLElement>) {
    const set = (e: PointerEvent) => {
      const r = pad.getBoundingClientRect(), R = r.width / 2;
      let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R;
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      this.stick.x = x; this.stick.y = y;
      knob.style.transform = `translate(${x * R * 0.6}px, ${y * R * 0.6}px)`;
    };
    pad.addEventListener('pointerdown', (e) => { this.stick.id = e.pointerId; pad.setPointerCapture(e.pointerId); set(e); });
    pad.addEventListener('pointermove', (e) => { if (e.pointerId === this.stick.id) set(e); });
    const up = () => { this.stick = { x: 0, y: 0, id: -1 }; knob.style.transform = ''; };
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    const hold = (el: HTMLElement, on: () => void, off: () => void) => {
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); on(); });
      for (const t of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(t, off);
    };
    hold(buttons.saut, () => { this.touchJump = true; }, () => { this.touchJump = false; });
    hold(buttons.gaz, () => { this.pedal = 1; }, () => { this.pedal = 0; });
    hold(buttons.frein, () => { this.pedal = -1; }, () => { this.pedal = 0; });
  }

  release() {
    this.keys.clear(); this.pedal = 0; this.touchJump = false;
    this.lookId = -1; this.lookX = this.lookY = this.zoom = 0;
  }

  poll() {
    const k = (...c: string[]) => (c.some((x) => this.keys.has(x)) ? 1 : 0);
    const on = this.enabled ? 1 : 0;
    this.moveX = clamp(k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + this.stick.x, -1, 1) * on;
    this.moveY = clamp(k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') - this.stick.y, -1, 1) * on;
    this.run = !!k('ShiftLeft', 'ShiftRight') || Math.hypot(this.stick.x, this.stick.y) > 0.92;
    this.jump = !!on && (!!k('Space') || this.touchJump);
    this.brake = !!on && !!k('Space');
  }
}

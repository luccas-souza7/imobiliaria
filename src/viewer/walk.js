import * as THREE from 'three';

const EYE = 1.6;
const RADIUS = 0.24;

/**
 * Passeio em 1ª pessoa: WASD/setas + mouse (com pointer lock) no desktop,
 * joystick + arrastar para olhar no celular. Colisão contra AABBs com
 * deslizamento por eixo.
 */
export class WalkController {
  constructor(camera, dom, colliders, { joystick, onLockChange } = {}) {
    this.camera = camera;
    this.dom = dom;
    this.colliders = colliders;
    this.joystick = joystick;
    this.onLockChange = onLockChange;
    this.enabled = false;
    this.yaw = 0;
    this.pitch = 0;
    this.keys = new Set();
    this.move = new THREE.Vector2();
    this.velocity = new THREE.Vector2();
    this.dragging = null;
    this.bob = 0;

    this._onKeyDown = (e) => {
      if (!this.enabled) return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
        this.keys.add(e.code);
        e.preventDefault();
      }
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onMouseMove = (e) => {
      if (!this.enabled) return;
      if (document.pointerLockElement === this.dom) this.look(e.movementX, e.movementY, 0.0022);
    };
    this._onPointerDown = (e) => {
      if (!this.enabled) return;
      if (e.pointerType === 'mouse' && this.dom.requestPointerLock && !this.noLock) {
        this.dom.requestPointerLock()?.catch?.(() => {});
        return;
      }
      this.dragging = { id: e.pointerId, x: e.clientX, y: e.clientY };
    };
    this._onPointerMove = (e) => {
      if (!this.enabled || !this.dragging || e.pointerId !== this.dragging.id) return;
      this.look(e.clientX - this.dragging.x, e.clientY - this.dragging.y, 0.005);
      this.dragging.x = e.clientX;
      this.dragging.y = e.clientY;
    };
    this._onPointerUp = (e) => { if (this.dragging?.id === e.pointerId) this.dragging = null; };
    this._onLock = () => this.onLockChange?.(document.pointerLockElement === this.dom);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    document.addEventListener('mousemove', this._onMouseMove);
    document.addEventListener('pointerlockchange', this._onLock);
    dom.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    this.setupJoystick();
  }

  setupJoystick() {
    const el = this.joystick;
    if (!el) return;
    const knob = el.querySelector('span');
    let active = null;
    const reset = () => {
      active = null;
      this.move.set(0, 0);
      knob.style.transform = '';
    };
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      active = e.pointerId;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== active) return;
      const r = el.getBoundingClientRect();
      let dx = e.clientX - (r.left + r.width / 2);
      let dy = e.clientY - (r.top + r.height / 2);
      const max = r.width / 2 - 10;
      const len = Math.hypot(dx, dy);
      if (len > max) { dx *= max / len; dy *= max / len; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.move.set(dx / max, -dy / max);
    });
    el.addEventListener('pointerup', reset);
    el.addEventListener('pointercancel', reset);
  }

  look(dx, dy, k) {
    this.yaw -= dx * k;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * k, -1.2, 1.2);
  }

  /** Posiciona a câmera em (x, z) olhando para yaw (rad). */
  place(x, z, yaw = 0, pitch = -0.05) {
    const p = this.findFree(x, z);
    this.camera.position.set(p.x, EYE, p.z);
    this.yaw = yaw;
    this.pitch = pitch;
    this.velocity.set(0, 0);
    this.apply();
  }

  findFree(x, z) {
    if (!this.hits(x, z)) return { x, z };
    for (let r = 0.2; r < 3; r += 0.2) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
        const px = x + Math.cos(a) * r;
        const pz = z + Math.sin(a) * r;
        if (!this.hits(px, pz)) return { x: px, z: pz };
      }
    }
    return { x, z };
  }

  hits(x, z) {
    for (const c of this.colliders) {
      if (x + RADIUS > c.x0 && x - RADIUS < c.x1 && z + RADIUS > c.z0 && z - RADIUS < c.z1) return true;
    }
    return false;
  }

  enable(on) {
    this.enabled = on;
    this.keys.clear();
    this.move.set(0, 0);
    if (!on && document.pointerLockElement === this.dom) document.exitPointerLock();
  }

  apply() {
    const e = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(e);
  }

  update(dt) {
    if (!this.enabled) return;
    const k = this.keys;
    let fwd = this.move.y;
    let strafe = this.move.x;
    if (k.has('KeyW') || k.has('ArrowUp')) fwd += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) fwd -= 1;
    if (k.has('KeyD')) strafe += 1;
    if (k.has('KeyA')) strafe -= 1;
    // setas laterais giram quando não há pointer lock (mais confortável sem mouse)
    if (k.has('ArrowLeft')) this.yaw += 1.8 * dt;
    if (k.has('ArrowRight')) this.yaw -= 1.8 * dt;
    const speed = k.has('ShiftLeft') || k.has('ShiftRight') ? 3.6 : 1.9;
    const len = Math.hypot(fwd, strafe);
    if (len > 1) { fwd /= len; strafe /= len; }

    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    const tx = (-sin * fwd + cos * strafe) * speed;
    const tz = (-cos * fwd - sin * strafe) * speed;
    const damp = 1 - Math.exp(-dt * 10);
    this.velocity.x += (tx - this.velocity.x) * damp;
    this.velocity.y += (tz - this.velocity.y) * damp;

    const p = this.camera.position;
    const nx = p.x + this.velocity.x * dt;
    if (!this.hits(nx, p.z)) p.x = nx; else this.velocity.x = 0;
    const nz = p.z + this.velocity.y * dt;
    if (!this.hits(p.x, nz)) p.z = nz; else this.velocity.y = 0;

    const moving = Math.hypot(this.velocity.x, this.velocity.y);
    this.bob += moving * dt * 3.2;
    p.y = EYE + Math.sin(this.bob * 2) * 0.025 * Math.min(1, moving);
    this.apply();
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    document.removeEventListener('mousemove', this._onMouseMove);
    document.removeEventListener('pointerlockchange', this._onLock);
    this.dom.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
  }
}

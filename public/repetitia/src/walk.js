// Walking around the room in first person: keys + mouse on a computer, floating stick + drag on a phone.
const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const R = .22, CIRC = [[1.85, -.7, .36], [.72, -1.5, .36], [-1.95, -.75, .36], [-.84, -2.1, .92], [-.95, -2.75, .5], [1.42, -2.15, .26], [2.7, .45, .4], [3.05, -1.05, .42], [-3.1, 1.0, .2], [2.62, -3.2, .25], [-3.1, -.75, .42], [-3.0, .55, .22]];
const RECT = [[-.62, .72, .62, 1.16], [-1.3, 2.05, .7, 2.9], [2.95, -3.3, 3.6, -1.4], [-.45, -3.7, 2.15, -3.12]];
const MORE = [...CIRC, [0, 1.4, .3]]; // Gion stands at the keys
export class Walk {
  constructor(st, snd) {
    this.st = st; this.snd = snd; this.k = {}; this.v = { x: 0, z: 0 }; this.st2 = null; this.look = null; this.items = []; this.near = null; this.dist = 0; this.fine = matchMedia('(pointer:fine)').matches; const gl = this.gl = $('gl');
    addEventListener('keydown', (e) => { if (!this.on) return; const c = this.key(e.code); if (c) { this.k[c] = 1; e.preventDefault(); } if ((e.code == 'KeyE' || e.code == 'Enter') && !e.repeat && document.activeElement?.tagName != 'BUTTON') this.act(); });
    addEventListener('keyup', (e) => { const c = this.key(e.code); if (c) this.k[c] = 0; }); addEventListener('blur', () => (this.k = {}));
    gl.addEventListener('pointerdown', (e) => {
      if (!this.on) return; if (document.pointerLockElement == gl) return this.act(); gl.setPointerCapture(e.pointerId);
      if (e.pointerType != 'mouse' && e.clientX < innerWidth * .45 && !this.stick) { this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; const j = $('joy'); j.hidden = false; j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; j.firstChild.style.transform = ''; }
      else this.look = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0 };
    });
    gl.addEventListener('pointermove', (e) => {
      if (!this.on) return; if (document.pointerLockElement == gl) return this.turn(e.movementX * .0023, e.movementY * .0021);
      if (this.stick?.id == e.pointerId) { const s = this.stick, dx = e.clientX - s.x, dy = e.clientY - s.y, l = Math.hypot(dx, dy) || 1, m = Math.min(l, 52); s.dx = dx / l * m / 52; s.dy = dy / l * m / 52; $('joy').firstChild.style.transform = `translate(${s.dx * 52}px,${s.dy * 52}px)`; }
      else if (this.look?.id == e.pointerId) { const l = this.look, dx = e.clientX - l.x, dy = e.clientY - l.y; l.x = e.clientX; l.y = e.clientY; l.m += Math.abs(dx) + Math.abs(dy); this.turn(dx * .0052, dy * .0042); }
    });
    const up = (e) => { if (this.stick?.id == e.pointerId) { this.stick = null; $('joy').hidden = true; } if (this.look?.id == e.pointerId) { const l = this.look; this.look = null; if (this.on && e.type == 'pointerup' && l.m < 6 && e.pointerType == 'mouse' && this.fine) this.lock(); } };
    gl.addEventListener('pointerup', up); gl.addEventListener('pointercancel', up); $('act').onclick = () => this.act();
  }
  key(c) { return { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 's', ShiftRight: 's' }[c]; }
  lock() { try { this.gl.requestPointerLock()?.catch?.(() => {}); } catch (e) {} }
  free() { this.freed = performance.now(); if (document.pointerLockElement) document.exitPointerLock(); }
  turn(dx, dy) { this.st.ty -= dx; this.st.tp = clamp(this.st.tp - dy, -1.25, 1.1); }
  enter(x, z, yaw, items) { const s = this.st; this.on = true; s.free = { x, z }; s.ty = s.yaw = yaw; s.tp = s.pitch = -.08; this.items = items; this.k = {}; this.v = { x: 0, z: 0 }; $('todo').hidden = false; }
  leave() { this.on = false; this.near = null; this.stick = this.look = null; $('joy').hidden = true; $('act').hidden = true; $('todo').hidden = true; $('dot').hidden = true; this.free(); }
  act() { const n = this.near; if (n && this.on && !this.busy) { this.snd.tick?.(0); n.fn(); } }
  hit(x, z) { // push the player out of whatever they walked into
    for (let n = 0; n < 3; n++) { for (const [a, b, r] of this.st.who == 'gion' ? CIRC : MORE) { const dx = x - a, dz = z - b, d = Math.hypot(dx, dz), m = r + R; if (d < m) { x = a + (dx / (d || 1)) * m; z = b + (dz / (d || 1)) * m; } } for (const [x0, z0, x1, z1] of RECT) { const px = clamp(x, x0, x1), pz = clamp(z, z0, z1), dx = x - px, dz = z - pz, d = Math.hypot(dx, dz); if (d == 0) { const o = [[x0 - R - x, 0], [x1 + R - x, 0], [0, z0 - R - z], [0, z1 + R - z]].sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]))[0]; x += o[0]; z += o[1]; } else if (d < R) { x = px + dx / d * R; z = pz + dz / d * R; } } x = clamp(x, -3.32, 3.32); z = clamp(z, -3.4, 2.62); } return [x, z];
  }
  tick(dt) {
    if (!this.on) return; const s = this.st, k = this.k, j = this.stick; let r = (k.r || 0) - (k.l || 0) + (j ? j.dx : 0), f = (k.f || 0) - (k.b || 0) - (j ? j.dy : 0); const l = Math.hypot(r, f); if (l > 1) { r /= l; f /= l; } if (this.busy) r = f = 0;
    const sp = k.s ? 2.9 : 1.75, a = s.ty, wx = (r * Math.cos(a) - f * Math.sin(a)) * sp, wz = (-r * Math.sin(a) - f * Math.cos(a)) * sp, q = 1 - Math.exp(-dt * 11); this.v.x += (wx - this.v.x) * q; this.v.z += (wz - this.v.z) * q;
    const [x, z] = this.hit(s.free.x + this.v.x * dt, s.free.z + this.v.z * dt), m = Math.hypot(x - s.free.x, z - s.free.z), o = this.dist; s.free.x = x; s.free.z = z; this.dist += m; s.stride = this.dist; s.moving = m / dt; if (Math.floor(this.dist / .72) != Math.floor(o / .72)) this.snd.step?.();
    let best = null, bd = 0; for (const i of this.items) { if (i.on && !i.on()) continue; const p = i.at(), dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), c = (-dx * Math.sin(s.yaw) - dz * Math.cos(s.yaw)) / (d || 1); if (d > i.r || c < .72) continue; const w = c * 2 - d / i.r; if (!best || w > bd) { best = i; bd = w; } }
    if (this.busy) best = null; const b = $('act'), t = best && (typeof best.t == 'function' ? best.t() : best.t); if (best != this.near || t != this.lt) { b.hidden = !best; if (best) b.innerHTML = (this.fine ? '<kbd>E</kbd>' : '') + t; } this.near = best; this.lt = t; $('dot').hidden = !!this.busy;
  }
}

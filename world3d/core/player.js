'use strict';
/* SANA 3D · player — walker, flyer and camera.
   Desktop: Pointer Lock mouse-look, WASD/arrows, Shift run, Space jump, F fly, V first/third person,
   mouse wheel camera distance, ESC release. Interaction keys (E, M) are handled by the UI.
   Touch: left virtual joystick, drag anywhere else to look, on-screen buttons.
   Input is defensive: held keys are cleared whenever focus, pointer lock or control is lost,
   so the walker never keeps moving on its own. */
(() => {
  const S = window.SANA3D, {T, clamp} = S.kit;
  const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyC', 'KeyQ', 'ControlLeft'];

  class Player {
    constructor(engine, colliders, opt = {}) {
      this.e = engine; this.col = colliders;
      this.pos = new T.Vector3(...(opt.start || [0, 0, 0]));
      this.yaw = opt.yaw || 0; this.pitch = 0;
      this.vy = 0; this.onGround = true; this.eye = 1.62; this.radius = .34; this.height = 1.75;
      this.walk = 4.3; this.run = 8.2; this.speed = 0; this.vel = new T.Vector3();
      this.bounds = opt.bounds || [-1e4, 1e4, -1e4, 1e4];
      this.ceilingAt = opt.ceilingAt || (() => Infinity);
      this.keys = {}; this._enabled = false; this.locked = false; this.camY = this.eye;
      this.phase = 0; this.lastStep = 0; this.onStep = null; this.onLockChange = null; this.onMode = null;
      this.joy = {x: 0, y: 0, id: null}; this.look = {id: null, x: 0, y: 0}; this.touchUp = false; this.touchDown = false;
      this.sens = .0022;
      this.flying = false; this._lastFly = false; this.third = false; this.dist = 4.5; this.camDist = 4.5;
      this.camPos = new T.Vector3(); this.tmp = new T.Vector3(); this.avatar = null;
      this.bind();
    }
    get enabled() { return this._enabled; }
    set enabled(v) { if (v !== this._enabled) this.release(); this._enabled = v; }
    /* forget every held key: called on blur, lock loss, panels, tab switch */
    release() { this.keys = {}; this.joy.x = this.joy.y = 0; this.touchUp = this.touchDown = false; }
    bind() {
      const c = this.e.canvas;
      addEventListener('keydown', e => {
        if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
        if (!this.enabled) return;
        if (MOVE.includes(e.code)) { this.keys[e.code] = true; e.preventDefault(); }
        if (e.repeat) return;
        if (e.code === 'KeyF') this.setFly(!this.flying);
        else if (e.code === 'KeyV') this.setThird(!this.third);
      });
      addEventListener('keyup', e => { this.keys[e.code] = false; });
      addEventListener('blur', () => this.release());
      document.addEventListener('visibilitychange', () => this.release());
      document.addEventListener('mouseleave', () => { if (!this.locked) this.release(); });
      document.addEventListener('pointerlockchange', () => {
        this.locked = document.pointerLockElement === c;
        if (!this.locked) this.release();
        if (this.onLockChange) this.onLockChange(this.locked);
      });
      document.addEventListener('pointerlockerror', () => { this.lockFailed = true; if (this.onLockChange) this.onLockChange(false, true); });
      document.addEventListener('mousemove', e => {
        if (!this.enabled || !this.locked) return;
        /* ignore the occasional huge jump some browsers report right after locking */
        if (Math.abs(e.movementX) > 300 || Math.abs(e.movementY) > 300) return;
        this.turn(e.movementX, e.movementY);
      });
      addEventListener('wheel', e => { if (!this.enabled || !this.third) return; this.dist = clamp(this.dist * (e.deltaY > 0 ? 1.12 : .89), 1.8, 14); }, {passive: true});
      /* drag-to-look: touch, or mouse when pointer lock is unavailable */
      c.addEventListener('pointerdown', e => {
        if (!this.enabled || this.locked) return;
        if (e.pointerType === 'mouse' && !this.lockFailed) return;
        this.look = {id: e.pointerId, x: e.clientX, y: e.clientY}; c.setPointerCapture(e.pointerId);
      });
      c.addEventListener('pointermove', e => {
        if (e.pointerId !== this.look.id) return;
        const dx = e.clientX - this.look.x, dy = e.clientY - this.look.y; this.look.x = e.clientX; this.look.y = e.clientY;
        this.turn(dx * 2.1, dy * 2.1);
      });
      const end = e => { if (e.pointerId === this.look.id) this.look.id = null; };
      c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end); c.addEventListener('lostpointercapture', end);
    }
    turn(dx, dy) {
      this.yaw -= dx * this.sens; this.pitch = clamp(this.pitch - dy * this.sens, -1.45, 1.35);
    }
    lock() { if (this.e.isTouch) return; try { const p = this.e.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { this.lockFailed = true; if (this.onLockChange) this.onLockChange(false, true); }); } catch (e) { this.lockFailed = true; } }
    unlock() { this.release(); if (document.pointerLockElement) document.exitPointerLock(); }
    setFly(on) {
      this.flying = on; this.vy = 0;
      if (on) { this.onGround = false; this.pos.y += .6; }
      if (this.onMode) this.onMode();
    }
    setThird(on) { this.third = on; if (on) this.camDist = .5; if (this.onMode) this.onMode(); }
    /* wire an on-screen joystick element (touch) */
    joystick(el, knob) {
      const upd = e => { const r = el.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.joy.x = x; this.joy.y = y; knob.style.transform = `translate(${x * 34}px,${y * 34}px)`; };
      el.addEventListener('pointerdown', e => { this.joy.id = e.pointerId; el.setPointerCapture(e.pointerId); upd(e); e.stopPropagation(); });
      el.addEventListener('pointermove', e => { if (e.pointerId === this.joy.id) upd(e); });
      const end = e => { if (e.pointerId !== this.joy.id) return; this.joy.id = null; this.joy.x = this.joy.y = 0; knob.style.transform = ''; };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
    }
    jump() { if (this.flying) return; if (this.onGround) { this.vy = 5.2; this.onGround = false; } }
    teleport(x, z, yaw) { this.pos.set(x, this.col.groundAt(x, z, this.col.terrainAt(x, z) + 1.5), z); if (yaw != null) this.yaw = yaw; this.vy = 0; this.vel.set(0, 0, 0); this.camY = this.pos.y + this.eye; }
    update(dt) {
      const k = this.keys, p = this.pos;
      let ix = 0, iz = 0, iy = 0;
      if (this.enabled) {
        if (k.KeyW || k.ArrowUp) iz += 1; if (k.KeyS || k.ArrowDown) iz -= 1;
        if (k.KeyA || k.ArrowLeft) ix -= 1; if (k.KeyD || k.ArrowRight) ix += 1;
        if (this.joy.id !== null) { ix += this.joy.x; iz -= this.joy.y; }
        if (this.flying) { if (k.Space || this.touchUp) iy += 1; if (k.KeyC || k.KeyQ || k.ControlLeft || this.touchDown) iy -= 1; }
        else if (k.Space) { this.jump(); k.Space = false; }
      }
      const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
      const boost = k.ShiftLeft || k.ShiftRight || (this.joy.id !== null && Math.hypot(this.joy.x, this.joy.y) > .95);
      const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
      if (this.flying) this.flyStep(dt, ix, iz, iy, boost, fx, fz, rx, rz);
      else this.walkStep(dt, ix, iz, il, boost, fx, fz, rx, rz);
      this.camera(dt);
      this.e.focus.copy(p);
    }
    walkStep(dt, ix, iz, il, running, fx, fz, rx, rz) {
      const p = this.pos, target = (running ? this.run : this.walk) * Math.min(1, il);
      const wx = (fx * iz + rx * ix), wz = (fz * iz + rz * ix), wl = Math.hypot(wx, wz) || 1;
      const acc = this.onGround ? 14 : 3;
      const tx = il > .02 ? wx / wl * target : 0, tz = il > .02 ? wz / wl * target : 0;
      this.vel.x += (tx - this.vel.x) * Math.min(1, dt * acc); this.vel.z += (tz - this.vel.z) * Math.min(1, dt * acc);
      /* hard stop once input is gone and the walker has nearly halted — no endless creeping */
      if (il < .02 && this.onGround && Math.hypot(this.vel.x, this.vel.z) < .15) this.vel.x = this.vel.z = 0;
      const feet = p.y, head = p.y + this.height;
      const steps = Math.ceil(Math.hypot(this.vel.x, this.vel.z) * dt / .25) || 1;
      for (let i = 0; i < steps; i++) {
        const q = {x: p.x + this.vel.x * dt / steps, z: p.z + this.vel.z * dt / steps};
        this.col.pushOut(q, this.radius, feet, head); if (this.dynamic) this.dynamic(q, this.radius); this.col.pushOut(q, this.radius, feet, head);
        p.x = clamp(q.x, this.bounds[0], this.bounds[1]); p.z = clamp(q.z, this.bounds[2], this.bounds[3]);
      }
      const g = this.col.groundAt(p.x, p.z, p.y);
      this.vy -= 17 * dt; p.y += this.vy * dt;
      if (p.y <= g) { p.y = g; this.vy = 0; this.onGround = true; }
      else if (p.y - g > .05) this.onGround = false;
      if (this.onGround && p.y > g + .05 && this.vy <= 0) p.y = g;
      const sp = Math.hypot(this.vel.x, this.vel.z); this.speed = sp;
      if (this.onGround && sp > .5) {
        this.phase += dt * sp * 1.9;
        const n = Math.floor(this.phase / Math.PI); if (n !== this.lastStep) { this.lastStep = n; if (this.onStep) this.onStep(sp / this.run); }
      }
    }
    flyStep(dt, ix, iz, iy, boost, fx, fz, rx, rz) {
      const p = this.pos, sp = boost ? 42 : 14, cp = Math.cos(this.pitch), sn = Math.sin(this.pitch);
      /* forward follows the view (look down to dive), strafe stays level, Space/C climb and sink */
      const tx = (fx * cp * iz + rx * ix) * sp, tz = (fz * cp * iz + rz * ix) * sp, ty = (sn * iz + iy) * sp * .8;
      const a = Math.min(1, dt * 3.5);
      this.vel.x += (tx - this.vel.x) * a; this.vel.z += (tz - this.vel.z) * a; this.vy += (ty - this.vy) * a;
      const steps = Math.ceil(Math.hypot(this.vel.x, this.vel.z, this.vy) * dt / .4) || 1;
      for (let i = 0; i < steps; i++) {
        const q = {x: p.x + this.vel.x * dt / steps, z: p.z + this.vel.z * dt / steps};
        this.col.pushOut(q, .5, p.y, p.y + 1.6, .05);
        p.x = clamp(q.x, this.bounds[0], this.bounds[1]); p.z = clamp(q.z, this.bounds[2], this.bounds[3]);
        let ny = p.y + this.vy * dt / steps;
        const g = this.col.groundAt(p.x, p.z, Math.max(p.y, ny) + .05, 0);
        if (ny < g) { ny = g; this.vy = Math.max(0, this.vy); }
        const top = Math.min(420, this.ceilingAt(p.x, p.z) - 1.9);
        if (ny > top) { ny = top; this.vy = Math.min(0, this.vy); }
        p.y = ny;
      }
      this.speed = Math.hypot(this.vel.x, this.vel.z); this.onGround = false;
    }
    camera(dt) {
      const cam = this.e.camera, p = this.pos;
      const sp = this.speed, bob = !this.third && this.onGround && !this.flying ? Math.sin(this.phase * 2) * .035 * Math.min(1, sp / 4) : 0;
      this.camY += (p.y + this.eye - this.camY) * Math.min(1, dt * (this.flying ? 20 : 14));
      if (!this.third) {
        cam.position.set(p.x, this.camY + bob, p.z);
        cam.rotation.set(this.pitch, this.yaw, this.flying ? 0 : Math.sin(this.phase) * .004 * Math.min(1, sp / 4), 'YXZ');
        if (this.avatar) this.avatar.root.visible = false;
        return;
      }
      /* third person: orbit behind the shoulder, pulled in front of any wall between camera and head */
      const pitch = clamp(this.pitch, -1.2, 1.1), cp = Math.cos(pitch), sn = Math.sin(pitch);
      const hx = p.x, hy = this.camY + .1, hz = p.z;
      const bx = Math.sin(this.yaw) * cp, by = -sn, bz = Math.cos(this.yaw) * cp; /* backwards along the view */
      const sx = Math.cos(this.yaw) * .55, sz = -Math.sin(this.yaw) * .55;      /* over the right shoulder */
      let d = this.dist; const ceil = this.ceilingAt(p.x, p.z) - .4;
      for (let t = .4; t <= this.dist; t += .2) {
        const x = hx + bx * t + sx * Math.min(1, t / 2), y = hy + by * t, z = hz + bz * t + sz * Math.min(1, t / 2);
        if (y > ceil || y < this.col.groundAt(x, z, y + .2, 0) + .25 || this.col.solidAt(x, y, z, .2)) { d = Math.max(.35, t - .3); break; }
      }
      this.camDist += (d - this.camDist) * Math.min(1, dt * (d < this.camDist ? 20 : 4));
      const t = this.camDist, f = Math.min(1, t / 2);
      cam.position.set(hx + bx * t + sx * f, hy + by * t, hz + bz * t + sz * f);
      cam.rotation.set(pitch, this.yaw, 0, 'YXZ');
      if (this.avatar) {
        const A = this.avatar; A.root.visible = this.camDist > .7;
        A.root.position.set(p.x, p.y, p.z);
        const want = this.flying ? this.yaw + Math.PI : this.speed >= .4 ? Math.atan2(this.vel.x, this.vel.z) : A.root.rotation.y;
        let tr = want - A.root.rotation.y; tr = Math.atan2(Math.sin(tr), Math.cos(tr));
        A.root.rotation.y += tr * Math.min(1, dt * 12);
      }
    }
  }
  S.Player = Player;
})();

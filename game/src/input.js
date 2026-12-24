// 霓虹河谷小镇 · 键盘与鼠标输入
(function (NRT) {
  'use strict';
  const PREVENT = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'];
  const KEY_FALLBACK = {
    up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', ' ': 'Space', w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD',
    f: 'KeyF', e: 'KeyE', m: 'KeyM', n: 'KeyN', q: 'KeyQ', escape: 'Escape', shift: 'ShiftLeft', enter: 'Enter'
  };

  const Input = {
    keys: new Set(),
    pressed: new Set(),
    wheel: 0,
    mouse: { x: 0, y: 0, down: false },
    enabled: true,
    _inited: false,

    init(canvas) {
      if (this._inited) return;
      this._inited = true;
      const self = this;
      window.addEventListener('keydown', function (e) {
        let code = e.code || KEY_FALLBACK[String(e.key || '').toLowerCase()] || '';
        if (!code && e.key && e.key.length === 1) code = 'Key' + e.key.toUpperCase();
        if (!code) return;
        if (!self.keys.has(code)) self.pressed.add(code);
        self.keys.add(code);
        if (PREVENT.indexOf(code) >= 0) e.preventDefault();
      });
      window.addEventListener('keyup', function (e) {
        const code = e.code || KEY_FALLBACK[String(e.key || '').toLowerCase()] || '';
        if (code) self.keys.delete(code);
        if (code === 'ShiftRight') self.keys.delete('ShiftLeft');
      });
      window.addEventListener('blur', function () { self.keys.clear(); self.pressed.clear(); });
      window.addEventListener('wheel', function (e) {
        self.wheel += Math.sign(e.deltaY);
        if (canvas && (e.target === canvas || (e.target && e.target.closest && e.target.closest('#viewport')))) e.preventDefault();
      }, { passive: false });
      window.addEventListener('mousemove', function (e) { self.mouse.x = e.clientX; self.mouse.y = e.clientY; });
      window.addEventListener('mousedown', function (e) { self.mouse.down = true; if (e.button === 0) self.pressed.add('Mouse0'); });
      window.addEventListener('mouseup', function () { self.mouse.down = false; });
      window.addEventListener('contextmenu', function (e) { if (e.target && e.target.id === 'viewport') e.preventDefault(); });
    },

    down(code) { return this.keys.has(code); },
    was(code) { return this.pressed.has(code); },
    axis() {
      let x = 0, y = 0;
      if (this.down('KeyA') || this.down('ArrowLeft')) x -= 1;
      if (this.down('KeyD') || this.down('ArrowRight')) x += 1;
      if (this.down('KeyW') || this.down('ArrowUp')) y -= 1;
      if (this.down('KeyS') || this.down('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) { x *= 0.70710678; y *= 0.70710678; }
      return { x: x, y: y };
    },
    endFrame() { this.pressed.clear(); this.wheel = 0; }
  };
  NRT.Input = Input;
})(window.NRT = window.NRT || {});
// 霓虹河谷小镇 · 程序化音频（WebAudio，无任何外部音频文件）
// 点击「开始黄昏巡游」后才创建 AudioContext；失败时静默降级，不影响游戏。
(function (NRT) {
  'use strict';
  const AudioSys = {
    ctx: null, master: null, musicGain: null, sfxGain: null, engineOsc: null, engineGain: null, engineFilter: null,
    started: false, muted: false, _nextNote: 0, _step: 0,

    init() {
      if (this.started) { this.resume(); return; }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const ctx = new AC();
        this.ctx = ctx;
        this.master = ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.55;
        this.master.connect(ctx.destination);
        this.musicGain = ctx.createGain(); this.musicGain.gain.value = 0.75; this.musicGain.connect(this.master);
        this.sfxGain = ctx.createGain(); this.sfxGain.gain.value = 0.82; this.sfxGain.connect(this.master);
        // 黄昏暖色铺底和弦：D 大调九和弦氛围
        const notes = [73.42, 110.0, 146.83, 185.0, 220.0, 277.18];
        const gains = [0.085, 0.06, 0.052, 0.042, 0.035, 0.022];
        const types = ['sine', 'triangle', 'triangle', 'sine', 'triangle', 'sine'];
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass'; filter.frequency.value = 760; filter.Q.value = 0.4;
        filter.connect(this.musicGain);
        for (let i = 0; i < notes.length; i++) {
          const osc = ctx.createOscillator();
          osc.type = types[i]; osc.frequency.value = notes[i];
          osc.detune.value = (i % 2 === 0 ? 1 : -1) * (3 + i * 1.4);
          const g = ctx.createGain(); g.gain.value = gains[i];
          // 缓慢呼吸
          const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07 + i * 0.023;
          const lg = ctx.createGain(); lg.gain.value = gains[i] * 0.42;
          lfo.connect(lg); lg.connect(g.gain);
          osc.connect(g); g.connect(filter);
          osc.start(); lfo.start();
        }
        // 引擎低鸣（仅驾驶时淡入）
        this.engineFilter = ctx.createBiquadFilter();
        this.engineFilter.type = 'lowpass'; this.engineFilter.frequency.value = 280; this.engineFilter.Q.value = 1.2;
        this.engineOsc = ctx.createOscillator(); this.engineOsc.type = 'sawtooth'; this.engineOsc.frequency.value = 44;
        const osc2 = ctx.createOscillator(); osc2.type = 'triangle'; osc2.frequency.value = 88;
        this.engineGain = ctx.createGain(); this.engineGain.gain.value = 0;
        this.engineOsc.connect(this.engineFilter); osc2.connect(this.engineFilter);
        this.engineFilter.connect(this.engineGain); this.engineGain.connect(this.master);
        this.engineOsc.start(); osc2.start();
        this._nextNote = ctx.currentTime + 0.35;
        this.started = true;
        this.resume();
      } catch (err) {
        this.ctx = null;
      }
    },

    resume() {
      try { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); } catch (err) { /* 忽略 */ }
    },

    setMuted(m) {
      this.muted = !!m;
      try {
        if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.55, this.ctx.currentTime, 0.05);
      } catch (err) { /* 忽略 */ }
    },

    // 五声音阶琶音：D E F# A B
    _penta: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0, 987.77],
    _seq: [0, 2, 4, 3, 5, 4, 2, 1, 3, 5, 7, 6, 4, 2, 1, 0, 2, 4, 6, 5, 4, 3, 2, 0],

    update(dt, driving, speedNorm) {
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      // 引擎
      try {
        const t = ctx.currentTime;
        const target = driving ? 0.035 + 0.07 * speedNorm : 0;
        this.engineGain.gain.setTargetAtTime(target, t, 0.12);
        this.engineOsc.frequency.setTargetAtTime(38 + speedNorm * 88, t, 0.08);
        this.engineFilter.frequency.setTargetAtTime(220 + speedNorm * 620, t, 0.1);
      } catch (err) { /* 忽略 */ }
      // 琶音排程
      try {
        const now = ctx.currentTime;
        if (this._nextNote < now - 0.5) this._nextNote = now + 0.1;
        while (this._nextNote < now + 0.25) {
          const idx = this._seq[this._step % this._seq.length];
          const oct = this._step % 8 === 7 ? 0.5 : 1;
          const freq = this._penta[idx] * (this._step % 16 === 15 ? 2 : 1) * oct;
          this._note(freq, this._nextNote, 0.72, 0.038 + (this._step % 4 === 0 ? 0.012 : 0));
          if (this._step % 4 === 0) this._note(freq * 0.5, this._nextNote, 1.4, 0.018);
          this._nextNote += (this._step % 8 === 7 ? 0.8 : 0.4);
          this._step++;
        }
      } catch (err) { /* 忽略 */ }
    },

    _note(freq, when, dur, vol, type) {
      const ctx = this.ctx;
      if (!ctx) return;
      const osc = ctx.createOscillator();
      osc.type = type || 'triangle'; osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(vol, when + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      let out = g;
      if (ctx.createStereoPanner) {
        const pan = ctx.createStereoPanner(); pan.pan.value = Math.sin(this._step * 1.7) * 0.28;
        g.connect(pan); out = pan;
      }
      osc.connect(g); out.connect(this.musicGain);
      osc.start(when); osc.stop(when + dur + 0.05);
    },

    tone(freq, when, dur, vol, type, slideTo) {
      const ctx = this.ctx;
      if (!ctx || this.muted) return;
      try {
        const osc = ctx.createOscillator();
        osc.type = type || 'sine'; osc.frequency.setValueAtTime(freq, when);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, when + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, when);
        g.gain.exponentialRampToValueAtTime(vol, when + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        osc.connect(g); g.connect(this.sfxGain);
        osc.start(when); osc.stop(when + dur + 0.04);
      } catch (err) { /* 忽略 */ }
    },

    sfx(name) {
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime + 0.01;
      if (name === 'start') {
        [293.66, 369.99, 440, 587.33, 739.99].forEach((f, i) => this.tone(f, t + i * 0.075, 0.55, 0.085, 'triangle'));
        this.tone(146.83, t, 1.2, 0.09, 'sine');
      } else if (name === 'enter') {
        this.tone(330, t, 0.14, 0.09, 'triangle'); this.tone(495, t + 0.09, 0.22, 0.085, 'triangle');
      } else if (name === 'exit') {
        this.tone(440, t, 0.14, 0.08, 'triangle'); this.tone(294, t + 0.08, 0.2, 0.075, 'triangle');
      } else if (name === 'talk') {
        this.tone(520, t, 0.07, 0.055, 'square'); this.tone(640, t + 0.06, 0.09, 0.045, 'triangle');
      } else if (name === 'quest') {
        [440, 554.37, 659.25, 880].forEach((f, i) => this.tone(f, t + i * 0.095, 0.42, 0.09, 'triangle'));
        this.tone(220, t, 0.65, 0.075, 'sine');
      } else if (name === 'finish') {
        [440, 554.37, 659.25, 880, 1108.73, 1318.51].forEach((f, i) => this.tone(f, t + i * 0.11, 0.7, 0.09, 'triangle'));
        this.tone(110, t, 1.6, 0.1, 'sine'); this.tone(220, t, 1.6, 0.06, 'sine');
      } else if (name === 'pickup') {
        this.tone(880, t, 0.12, 0.07, 'sine'); this.tone(1318.5, t + 0.07, 0.22, 0.065, 'sine');
      } else if (name === 'arrive') {
        this.tone(587.33, t, 0.25, 0.07, 'triangle'); this.tone(880, t + 0.12, 0.35, 0.07, 'triangle');
      } else if (name === 'map') {
        this.tone(600, t, 0.07, 0.045, 'sine');
      } else if (name === 'block') {
        this.tone(150, t, 0.12, 0.06, 'square', 110);
      } else if (name === 'horn') {
        this.tone(392, t, 0.35, 0.08, 'sawtooth'); this.tone(523.25, t, 0.35, 0.055, 'square');
      }
    }
  };
  NRT.AudioSys = AudioSys;
})(window.NRT = window.NRT || {});
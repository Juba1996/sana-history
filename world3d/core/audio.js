'use strict';
/* SANA 3D · audio — a fully synthesised soundscape (Web Audio, no files to download):
   wind over the plain, the murmur of the bazaar, a smith's hammer, birds, footsteps and UI chimes.
   Layers are faded by the listener's distance to their sources. */
(() => {
  const S = window.SANA3D;
  class Ambience {
    constructor() { this.ctx = null; this.muted = false; this.sources = {crowd: [], birds: []}; this.lastBird = 0; }
    start() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : .9; this.master.connect(c.destination);
      /* shared noise buffer */
      const len = c.sampleRate * 3, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + .02 * w) / 1.02; d[i] = last * 3.5 * .6 + w * .4; }
      this.noise = buf;
      const loop = (filterType, freq, q, gain) => { const src = c.createBufferSource(); src.buffer = buf; src.loop = true; src.playbackRate.value = .8 + Math.random() * .4; const f = c.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.value = gain; src.connect(f); f.connect(g); g.connect(this.master); src.start(c.currentTime + Math.random()); return {src, f, g}; };
      /* wind: low rumble with slow gusts */
      this.wind = loop('lowpass', 380, .7, .12);
      this.windHi = loop('bandpass', 1400, .5, .015);
      /* crowd murmur: several voice-band noises whose loudness flickers like conversation */
      this.crowd = [loop('bandpass', 320, 2.5, 0), loop('bandpass', 650, 3, 0), loop('bandpass', 1150, 3, 0), loop('bandpass', 2100, 4, 0)];
      this.crowdLevel = 0;
    }
    setMuted(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : .9, this.ctx.currentTime, .1); }
    /* called every frame with the listener position and the city's sound sources */
    update(dt, pos, src) {
      const c = this.ctx; if (!c || c.state !== 'running') return;
      const t = c.currentTime;
      const gust = .1 + .06 * Math.sin(t * .23) + .04 * Math.sin(t * .61 + 1);
      this.wind.g.gain.setTargetAtTime(gust * (src.indoor ? .3 : 1), t, .5);
      this.windHi.g.gain.setTargetAtTime((gust - .06) * .25 * (src.indoor ? .2 : 1), t, .5);
      /* crowd: loudness by distance to the nearest busy place */
      let crowd = 0; for (const s of src.crowd) { const dd = Math.hypot(pos.x - s[0], pos.z - s[1]); crowd = Math.max(crowd, s[2] * Math.max(0, 1 - dd / s[3])); }
      if (src.indoor) crowd *= .25;
      this.crowd.forEach((v, i) => { const flick = Math.random() < .25 ? Math.random() : null; if (flick !== null) v.g.gain.setTargetAtTime(crowd * (.04 + flick * .07) * (i === 3 ? .4 : 1), t, .06); });
      /* birds: occasional chirps, more in gardens and outskirts */
      this.lastBird -= dt;
      if (this.lastBird <= 0 && !src.indoor) { this.lastBird = .6 + Math.random() * 3.5; this.chirp(.03 + Math.random() * .04); }
      /* indoor reverb-ish hum inside the Kazandyk */
      if (src.indoor && !this.hall) { this.hall = loop2(this, 'lowpass', 160, 1, .0); }
      if (this.hall) this.hall.g.gain.setTargetAtTime(src.indoor ? .05 : 0, t, .8);
    }
    chirp(vol) {
      const c = this.ctx, t = c.currentTime, n = 1 + Math.floor(Math.random() * 4), f0 = 2600 + Math.random() * 1800;
      for (let i = 0; i < n; i++) {
        const o = c.createOscillator(), g = c.createGain(), st = t + i * (.09 + Math.random() * .05);
        o.type = 'sine'; o.frequency.setValueAtTime(f0, st); o.frequency.exponentialRampToValueAtTime(f0 * (1.2 + Math.random() * .5), st + .07);
        g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(vol, st + .01); g.gain.exponentialRampToValueAtTime(.0001, st + .1);
        o.connect(g); g.connect(this.master); o.start(st); o.stop(st + .12);
      }
    }
    /* metallic strike of a hammer on an anvil */
    clink(vol = .2) {
      const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime;
      [[1180, .5], [2730, .3], [4150, .18], [6100, .08]].forEach(([f, a]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * (1 + Math.random() * .01); g.gain.setValueAtTime(vol * a, t); g.gain.exponentialRampToValueAtTime(.0001, t + .5 + a); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 1.2); });
      this.burst(vol * .5, 3000, .03);
    }
    burst(vol, freq, dur) {
      const c = this.ctx, t = c.currentTime, s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .9; const g = c.createGain();
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random() * 2, dur + .05);
    }
    step(k, indoor) { if (!this.ctx || this.ctx.state !== 'running') return; this.burst(.05 + k * .05, indoor ? 500 : 750 + Math.random() * 300, .07); }
    /* pentatonic chime: discovery (two notes) or learned (three notes up) */
    chime(kind = 'discover') {
      const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime;
      const notes = kind === 'learn' ? [587.3, 740, 880, 1174.7] : kind === 'wrong' ? [392, 311] : [659.3, 880];
      notes.forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), st = t + i * .11; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(.09, st + .01); g.gain.exponentialRampToValueAtTime(.0001, st + 1.1); o.connect(g); g.connect(this.master); o.start(st); o.stop(st + 1.2); });
    }
  }
  function loop2(self, type, freq, q, gain) { const c = self.ctx, src = c.createBufferSource(); src.buffer = self.noise; src.loop = true; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.value = gain; src.connect(f); f.connect(g); g.connect(self.master); src.start(); return {src, f, g}; }
  S.Ambience = Ambience;
})();

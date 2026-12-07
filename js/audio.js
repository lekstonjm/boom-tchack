/* BOOM TCHACK — boîte à rythmes synthétisée (Web Audio, aucun sample). */
(function (root) {
  'use strict';
  let ctx = null, out = null, noiseBuf = null;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = root.AudioContext || root.webkitAudioContext;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    out = ctx.createGain(); out.gain.value = 0.9;
    out.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function env(g, t, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  function gain(dest) { const g = ctx.createGain(); g.connect(dest || out); return g; }
  function osc(type, f, t, len, dest) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    o.connect(dest); o.start(t); o.stop(t + len + 0.05); return o;
  }
  function noise(t, len, dest, ftype, freq, q) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = ftype; f.frequency.value = freq; f.Q.value = q || 0.7;
    s.connect(f).connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.05); return f;
  }

  const V = {
    kick(t, v, p, d) {
      const g = gain(); const len = 0.32 * d; env(g, t, v, 0.003, len);
      const o = osc('sine', 160 * p, t, len, g); o.frequency.exponentialRampToValueAtTime(42 * p, t + 0.11);
      const c = gain(); env(c, t, v * 0.25, 0.001, 0.02); noise(t, 0.03, c, 'lowpass', 3000);
    },
    tom(t, v, p, d) {
      const g = gain(); const len = 0.25 * d; env(g, t, v * 0.8, 0.003, len);
      const o = osc('sine', 230 * p, t, len, g); o.frequency.exponentialRampToValueAtTime(130 * p, t + len);
    },
    ltom(t, v, p, d) { V.tom(t, v, p * 0.6, d * 1.3); },
    snare(t, v, p, d) {
      const g = gain(); env(g, t, v * 0.9, 0.002, 0.16 * d); noise(t, 0.2 * d, g, 'bandpass', 1900 * p, 0.8);
      const b = gain(); env(b, t, v * 0.35, 0.002, 0.06); osc('triangle', 190 * p, t, 0.08, b);
      const air = gain(); env(air, t + 0.01, v * 0.25, 0.01, 0.12 * d); noise(t, 0.15 * d, air, 'highpass', 5000);
    },
    clap(t, v, p, d) {
      [0, 0.011, 0.022].forEach(o => { const g = gain(); env(g, t + o, v * 0.7, 0.001, 0.03); noise(t + o, 0.05, g, 'bandpass', 1300 * p, 1.4); });
      const g = gain(); env(g, t + 0.03, v * 0.6, 0.002, 0.18 * d); noise(t, 0.25 * d, g, 'bandpass', 1500 * p, 0.9);
    },
    ksnare(t, v, p, d) {
      const g = gain(); env(g, t, v * 0.8, 0.001, 0.07 * d); noise(t, 0.1 * d, g, 'bandpass', 3200 * p, 2.5);
      const b = gain(); env(b, t, v * 0.4, 0.001, 0.04); osc('square', 420 * p, t, 0.05, b);
    },
    inward(t, v, p, d) {
      const g = gain(); const len = 0.14 * d;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * 0.8, t + len * 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      const f = noise(t, len, g, 'bandpass', 2600 * p, 1.5); f.frequency.linearRampToValueAtTime(4200 * p, t + len);
    },
    hat(t, v, p, d, e) {
      const g = gain(); env(g, t, v * 0.45, 0.001, (e && e.tight ? 0.025 : 0.05) * d);
      noise(t, 0.12 * d, g, 'highpass', 7500 * Math.min(p, 1.3));
    },
    ohat(t, v, p, d) {
      const g = gain(); env(g, t, v * 0.4, 0.002, 0.22 * d); noise(t, 0.35 * d, g, 'highpass', 6500 * Math.min(p, 1.3));
    },
    shaker(t, v, p, d) {
      const g = gain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v * 0.3, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08 * d);
      noise(t, 0.12 * d, g, 'highpass', 5500);
    },
    crash(t, v, p, d) {
      const g = gain(); env(g, t, v * 0.5, 0.002, 0.9 * d); noise(t, 1 * d, g, 'highpass', 4500 * p);
    },
    click(t, v, p) {
      const g = gain(); env(g, t, v * 0.7, 0.0005, 0.02); osc('sine', 1800 * p, t, 0.03, g);
    },
    hum(t, v, p, d) {
      const g = gain(); const len = 0.3 * d; env(g, t, v * 0.6, 0.02, len);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.connect(g);
      osc('sawtooth', 55 * p * 1.33, t, len + 0.02, lp);
    },
    scratch(t, v, p, d) {
      const g = gain(); const len = 0.12 * d; env(g, t, v * 0.6, 0.005, len);
      const f = noise(t, len, g, 'bandpass', 800 * p, 6);
      f.frequency.exponentialRampToValueAtTime(3200 * p, t + len * 0.6);
      f.frequency.exponentialRampToValueAtTime(900 * p, t + len);
    },
    breath(t, v, p, d) {
      const g = gain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v * 0.3, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15 * d);
      noise(t, 0.2 * d, g, 'bandpass', 1200 * p, 0.6);
    },
  };

  // Joue un évènement de la grammaire au temps t ; span = durée disponible (s).
  function hit(e, t, span) {
    const fn = V[e.inst]; if (!fn) return;
    const d = e.tail === 'stop' ? e.decay * 0.6 : e.decay;
    if (e.roll) {
      const n = Math.max(3, Math.round(span / 0.028));
      for (let i = 0; i < n; i++) fn(t + i * span / n, e.vel * (0.9 - 0.4 * i / n), e.pitch, 0.5, e);
    } else fn(t, e.vel, e.pitch, d, e);
    if (e.tail === 'nasal' && e.inst !== 'hum') V.hum(t + 0.02, e.vel * 0.5, e.pitch, d * 0.8);
  }

  /* Séquenceur à anticipation : planifie l'audio, rappelle l'UI pile à l'heure. */
  function Player() { this.timer = null; this.visual = []; }
  Player.prototype.stop = function () {
    clearTimeout(this.timer); this.timer = null;
    this.visual.forEach(clearTimeout); this.visual = [];
    if (this.done) { const d = this.done; this.done = null; d(); }
  };
  Player.prototype.play = function (parsed, o) {
    this.stop();
    init();
    let steps = parsed.steps;
    const self = this;
    return new Promise(resolve => {
      if (!steps.length) return resolve();
      self.done = resolve;
      const stepDur = () => 60 / o.bpm() / 2;
      let i = 0, pass = 0, next = ctx.currentTime + 0.08;
      const later = (time, fn) => self.visual.push(setTimeout(fn, Math.max(0, (time - ctx.currentTime) * 1000)));
      (function tick() {
        while (next < ctx.currentTime + 0.12) {
          const sd = stepDur(), s = steps[i], idx = i, at = next;
          s.events.forEach(e => {
            const t = at + e.t * sd;
            hit(e, t, e.dur * sd);
            if (o.onEvent) later(t, () => o.onEvent(e, idx));
          });
          if (o.onStep) later(at, () => o.onStep(idx));
          next += sd; i++;
          if (i >= steps.length) {
            i = 0; pass++;
            if (o.source) { const n = o.source(); if (n && n.steps.length) steps = n.steps; }
            if (!o.loop() && pass >= (o.passes || 1)) {
              later(next, () => { self.timer = null; if (self.done === resolve) { self.done = null; resolve(); } if (o.onStep) o.onStep(-1); });
              return;
            }
          }
        }
        self.timer = setTimeout(tick, 25);
      })();
    });
  };

  root.BTKAudio = { init, hit, Player };
})(this);

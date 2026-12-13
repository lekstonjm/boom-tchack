/* BOOM TCHACK — boîte à rythmes synthétisée (Web Audio, aucun sample). */
(function (root) {
  'use strict';
  let ctx = null, out = null, noiseBuf = null, dist = null, bus = null;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = root.AudioContext || root.webkitAudioContext;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    const lim = ctx.createDynamicsCompressor(); // limiteur : les accents tapent sans écrêter
    lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
    out = ctx.createGain(); out.gain.value = 0.75;
    out.connect(comp).connect(lim).connect(ctx.destination);
    // bus de saturation (brostep) : gain -> waveshaper -> passe-bas -> sortie
    const drive = ctx.createGain(); drive.gain.value = 3;
    const shaper = ctx.createWaveShaper(); shaper.curve = curve(60); shaper.oversample = '4x';
    const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 5200;
    const trim = ctx.createGain(); trim.gain.value = 0.35;
    drive.connect(shaper).connect(tone).connect(trim).connect(out);
    dist = drive; bus = out;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function curve(k) {
    const n = 1025, c = new Float32Array(n); // impair : 0 en entrée donne 0 en sortie
    for (let i = 0; i < n; i++) { const x = i * 2 / (n - 1) - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); }
    return c;
  }
  function env(g, t, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  function gain(dest) { const g = ctx.createGain(); g.connect(dest || bus); return g; }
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
    sub(t, v, p, d) { // 808 : sinus grave qui glisse, saturé doucement par le compresseur
      const g = gain(); const len = 0.45 * d; env(g, t, v * 1.1, 0.005, len);
      const o = osc('sine', 110 * p, t, len, g); o.frequency.exponentialRampToValueAtTime(41 * p, t + 0.09);
      const h = gain(); env(h, t, v * 0.25, 0.005, len * 0.8);
      const o2 = osc('triangle', 82 * p, t, len, h); o2.frequency.exponentialRampToValueAtTime(41 * p, t + 0.09);
      const c = gain(); env(c, t, v * 0.3, 0.001, 0.015); noise(t, 0.02, c, 'lowpass', 2000);
    },
    growl(t, v, p, d, e) { // brostep : scies désaccordées saturées, filtre qui wobble
      const len = 0.35 * d, g = ctx.createGain(); env(g, t, v * 0.7, 0.01, len);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 9;
      lp.connect(g); g.connect(dist);
      const f = 55 * p;
      [osc('sawtooth', f, t, len, lp), osc('square', f * 1.01, t, len, lp), osc('sawtooth', f * 0.5, t, len, lp)]
        .forEach(o => o.frequency.exponentialRampToValueAtTime(f * 0.8, t + len));
      const rate = 4 + 3 * ((e && e.roll) || 1); // plus de r = wobble plus rapide
      const lfo = ctx.createOscillator(), depth = ctx.createGain();
      lfo.frequency.value = rate; depth.gain.value = 900 * p;
      lp.frequency.setValueAtTime(1100 * p, t);
      lfo.connect(depth).connect(lp.frequency); lfo.start(t); lfo.stop(t + len + 0.05);
      if (e && e.tail === 'wah') lp.frequency.linearRampToValueAtTime(250, t + len);
    },
    tak(t, v, p, d) { // caisse claire militaire : timbre + corps + timbre qui frise
      const g = gain(); env(g, t, v, 0.001, 0.14 * d); noise(t, 0.2 * d, g, 'bandpass', 2600 * p, 0.9);
      const b = gain(); env(b, t, v * 0.6, 0.001, 0.07); const o = osc('triangle', 240 * p, t, 0.09, b);
      o.frequency.exponentialRampToValueAtTime(170 * p, t + 0.06);
      const r = gain(); env(r, t + 0.005, v * 0.35, 0.004, 0.2 * d); noise(t, 0.25 * d, r, 'highpass', 4200);
    },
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
    bus = e.sat ? dist : out;
    const d = e.tail === 'stop' ? e.decay * 0.6 : e.decay;
    const vel = e.vel >= 1 ? 1.35 : e.vel; // les MAJUSCULES tapent fort
    e = Object.assign({}, e, { vel });
    if (e.roll && e.inst !== 'growl') {
      const n = Math.max(3, Math.round(span / 0.028));
      for (let i = 0; i < n; i++) fn(t + i * span / n, e.vel * (0.9 - 0.4 * i / n), e.pitch, 0.5, e);
    } else fn(t, e.vel, e.pitch, d, e);
    if (e.tail === 'nasal' && !['hum', 'sub', 'growl'].includes(e.inst)) V.hum(t + 0.02, e.vel * 0.5, e.pitch, d * 0.8);
    if (e.tail === 'wah' && e.inst !== 'growl') V.scratch(t + span * 0.4, e.vel * 0.4, e.pitch * 0.7, d);
    bus = out;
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

  /* Table de mixage façon DJ : plusieurs couches sur une horloge commune (croches).
   * Chaque couche boucle sur sa propre longueur (polymétrie possible).
   * Les changements (superposer, remplacer, retirer) tombent sur la mesure suivante ;
 * « enchaîner » (replace) attend la fin de la boucle en cours, pour ne jamais couper une phrase. */
  // o.bar : taille de la grille en pas (8 = mesure de croches au Studio, 1 = chaque temps en battle)
  function Mixer(o) { this.o = o; this.bar = o.bar || 8; this.layers = []; this.pending = []; this.timer = null; this.visual = new Set(); this.g = 0; this.uid = 0; }
  Mixer.prototype.running = function () { return !!this.timer; };
  Mixer.prototype.queue = function (op) {
    op.id = op.id || ++this.uid;
    if (op.type === 'replace') this.pending = this.pending.filter(p => p.keep); // enchaîner annule ce qui attendait (sauf les couches permanentes)
    this.pending.push(op);
    if (!this.timer) this.start();
    if (this.o.onChange) this.o.onChange();
    return op.id;
  };
  // Une couche : steps en boucle. Options : keep (survit aux « replace »), maxCycles (nombre
  // de boucles avant de s'arrêter), next (op lancée pile quand elle s'arrête), who/tag (libres),
  // onStart / onCycle(n) / onEnd (rappels à l'heure audio), onClosing : quelques croches avant
  // la fin de la dernière boucle (assez tôt pour enchaîner sans trou).
  Mixer.prototype.layer = function (op, g) {
    return Object.assign({}, op, { id: op.id || ++this.uid, steps: op.parsed.steps, start: g, muted: false });
  };
  Mixer.prototype.apply = function () {
    const g = this.g;
    // fin de boucle : toutes les couches calées sur la mesure sont revenues à leur premier temps
    const loopEnd = this.layers.every(l => l.keep || l.steps.length % this.bar || (g - l.start) % l.steps.length === 0);
    const now = this.pending.filter(op => op.type !== 'replace' || loopEnd);
    if (!now.length) return false;
    this.pending = this.pending.filter(op => !now.includes(op));
    now.forEach(op => {
      if (op.type === 'replace') this.layers = this.layers.filter(l => l.keep).concat(this.layer(op, g));
      else if (op.type === 'add') this.layers.push(this.layer(op, g));
      else if (op.type === 'set') { const l = this.layers.find(x => x.id === op.target); if (l) Object.assign(l, { text: op.text, steps: op.parsed.steps, start: g }); }
      else if (op.type === 'remove') this.layers = this.layers.filter(x => x.id !== op.target);
    });
    this.layers = this.layers.filter(l => l.steps.length);
    if (this.o.onChange) this.o.onChange();
    return true;
  };
  Mixer.prototype.mute = function (id) {
    const l = this.layers.find(x => x.id === id); if (l) l.muted = !l.muted;
    if (this.o.onChange) this.o.onChange();
  };
  Mixer.prototype.start = function () {
    init();
    const self = this, o = this.o;
    this.g = 0;
    let next = ctx.currentTime + 0.08;
    const later = (time, fn) => {
      const h = setTimeout(() => { self.visual.delete(h); fn(); }, Math.max(0, (time - ctx.currentTime) * 1000));
      self.visual.add(h);
    };
    // premier tick différé : tout ce qui est mis en file dans le même élan tombe sur le temps 1
    const tick = function () {
      while (next < ctx.currentTime + 0.12) {
        if (self.g % self.bar === 0 && self.pending.length && self.apply() && o.onBar) later(next, o.onBar);
        if (!self.layers.length) { self.stop(); return; }
        const sd = 60 / o.bpm() / 2, at = next;
        let i = 0, changed = false;
        while (i < self.layers.length) {
          const l = self.layers[i], len = l.steps.length, rel = self.g - l.start;
          const idx = rel % len, cyc = Math.floor(rel / len);
          if (rel === 0 && l.onStart) later(at, l.onStart);
          if (l.onClosing && l.maxCycles && cyc === l.maxCycles - 1 && idx === Math.max(0, len - 2)) later(at, l.onClosing);
          if (idx === 0 && cyc > 0) {
            if (l.maxCycles && cyc >= l.maxCycles) { // fin de la couche, la suivante démarre sur le même temps
              self.layers.splice(i, 1); changed = true;
              if (l.onEnd) later(at, l.onEnd);
              if (l.next) self.layers.splice(i, 0, self.layer(l.next, self.g));
              continue;
            }
            if (l.onCycle) later(at, () => l.onCycle(cyc));
          }
          const id = l.id, li = i;
          if (o.onStep) later(at, () => o.onStep(id, idx, l));
          if (!l.muted) l.steps[idx].events.forEach(e => {
            const t = at + e.t * sd;
            hit(e, t, e.dur * sd);
            if (o.onEvent) later(t, () => o.onEvent(e, li, l));
          });
          i++;
        }
        if (changed && o.onChange) later(at, o.onChange);
        next += sd; self.g++;
      }
      self.timer = setTimeout(tick, 25);
    };
    this.timer = setTimeout(tick, 0);
  };
  Mixer.prototype.stop = function () {
    clearTimeout(this.timer); this.timer = null;
    this.visual.forEach(clearTimeout); this.visual.clear();
    this.layers = []; this.pending = [];
    if (this.o.onChange) this.o.onChange();
  };

  root.BTKAudio = { init, hit, Player, Mixer };
})(this);

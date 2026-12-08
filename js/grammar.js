/* BOOM TCHACK — grammaire des onomatopées de batterie.
 *
 * Une ligne = une suite de "pas" séparés par des espaces. Un pas = une croche.
 * Un mot = une suite de syllables ; les syllabes d'un même mot se partagent
 * le pas (contraction => doubles-croches, triolets, chops...).
 *
 * Syllabe = ATTAQUE (consonnes -> instrument) + r* (roulement)
 *           + VOYELLES (hauteur / couleur) + CODA (k,t,p = sec ; m,n = queue de basse)
 * La casse donne la nuance : minuscule = ghost note, Majuscule = normal,
 * MAJUSCULES = accent (comme en BD : plus c'est gros, plus c'est fort).
 * Voir docs/GRAMMAIRE.md pour la spec complète.
 */
(function (root) {
  'use strict';

  const INSTRUMENTS = {
    kick:    { name: 'Grosse caisse', color: '#E8202A' },
    tom:     { name: 'Tom', color: '#FF7A1A' },
    sub:     { name: 'Sub-basse 808', color: '#8B0A3A' },
    growl:   { name: 'Growl brostep', color: '#00B37A' },
    tak:     { name: 'Caisse claire Tak', color: '#0050D0' },
    snare:   { name: 'Caisse claire Pf', color: '#19A7F0' },
    clap:    { name: 'Clap Tchak', color: '#2B5BFF' },
    ksnare:  { name: 'Caisse K', color: '#0FA3A3' },
    inward:  { name: 'Caisse inspirée Kch', color: '#6A3CFF' },
    hat:     { name: 'Charley fermé', color: '#E0A800' },
    ohat:    { name: 'Charley ouvert', color: '#FF9F00' },
    shaker:  { name: 'Shaker', color: '#8DB600' },
    crash:   { name: 'Crash', color: '#D4B000' },
    click:   { name: 'Clic de langue', color: '#6B7280' },
    hum:     { name: 'Basse Mmm', color: '#FF2E88' },
    scratch: { name: 'Scratch', color: '#C02CF0' },
    breath:  { name: 'Souffle', color: '#3AA0D8' },
  };

  // Attaques, de la plus longue à la plus courte (correspondance gloutonne).
  const ONSETS = [
    ['pssh', 'crash'], ['psh', 'crash'], ['tch', 'clap'], ['kch', 'inward'],
    ['pff', 'snare'], ['pf', 'snare'], ['ph', 'snare'], ['ps', 'snare'],
    ['kh', 'inward'], ['kf', 'inward'], ['ts', 'hat'], ['tz', 'hat'],
    ['sh', 'ohat'], ['ch', 'ohat'], ['cl', 'click'], ['kl', 'click'], ['tl', 'click'],
    ['hm', 'hum'], ['wh', 'scratch'], ['bw', 'sub'], ['gw', 'sub'], ['bb', 'kick'], ['qu', 'ksnare'],
    ['b', 'kick'], ['p', 'kick'], ['d', 'tom'], ['g', 'sub'], ['t', 'hat'],
    ['s', 'shaker'], ['f', 'breath'], ['k', 'ksnare'], ['c', 'ksnare'], ['q', 'ksnare'],
    ['x', 'ksnare'], ['l', 'click'], ['m', 'hum'], ['n', 'hum'], ['h', 'breath'],
    ['w', 'scratch'], ['z', 'scratch'], ['v', 'scratch'], ['j', 'scratch'], ['r', 'breath'],
  ];

  // Voyelles -> facteur de hauteur (i brillant ... ou sourd).
  const VOWELS = [
    ['ou', 0.75], ['oo', 0.75], ['eu', 0.95], ['au', 0.88],
    ['i', 1.35], ['y', 1.35], ['î', 1.35], ['ï', 1.35], ['é', 1.2], ['e', 1.08], ['è', 1.1], ['ê', 1.1],
    ['a', 1], ['à', 1], ['â', 1], ['o', 0.88], ['ô', 0.88], ['u', 0.82], ['û', 0.82], ['ù', 0.82],
  ];
  const CODAS = 'kctpmnw';
  const GROWLERS = ['kick', 'sub', 'scratch', 'breath'];
  const SNARES = ['snare', 'clap', 'ksnare', 'inward', 'tak'];

  function startsAt(list, s, i) {
    for (const e of list) if (s.startsWith(e[0], i)) return e;
    return null;
  }

  function caseVelocity(src) {
    const letters = src.replace(/[^A-Za-zÀ-ÿ]/g, '');
    if (!letters) return 0.5;
    if (letters.length > 1 && letters === letters.toUpperCase()) return 1;
    if (letters[0] !== letters[0].toLowerCase()) return 0.82;
    return 0.5;
  }

  // Découpe un mot en unités (syllabes, silences, échos).
  function parseWord(src) {
    const lc = src.toLowerCase();
    const units = [];
    const errors = [];
    let i = 0;
    const lastSyl = () => { for (let j = units.length - 1; j >= 0; j--) if (!units[j].rest) return units[j]; return null; };

    while (i < lc.length) {
      const ch = lc[i];
      if (ch === '.' || ch === '-' || ch === '_') { units.push({ rest: true }); i++; continue; }
      if (ch === "'") {
        const l = lastSyl();
        if (l) units.push(Object.assign({}, l, { vel: Math.max(0.3, l.vel * 0.6), text: l.text.toLowerCase().replace('!', ''), echo: true }));
        else errors.push("écho ' sans syllabe avant");
        i++; continue;
      }
      if (ch === '~') {
        units.forEach(u => { if (!u.rest) u.sat = true; });
        if (!lastSyl()) errors.push('~ sans syllabe avant');
        i++; continue;
      }
      if (ch === '!') {
        const l = lastSyl();
        if (l) { l.vel = 1; l.text += '!'; }
        i++; continue;
      }

      const start = i;
      let inst, onset = '';
      const o = startsAt(ONSETS, lc, i);
      if (o) { onset = o[0]; inst = o[1]; i += onset.length; }
      else if (startsAt(VOWELS, lc, i)) { inst = 'hum'; }
      else { errors.push('« ' + src[i] + ' » inconnu'); i++; continue; }

      let ext = 0, roll = 0, pitch = 1, tail = null;
      if (onset) while (i < lc.length && lc[i] === onset[onset.length - 1]) { ext++; i++; }
      if (onset !== 'r') while (i < lc.length && lc[i] === 'r') { roll++; i++; }
      else roll = 1 + ext;

      let v = startsAt(VOWELS, lc, i);
      if (v) {
        pitch = v[1]; i += v[0].length;
        let w;
        while ((w = startsAt(VOWELS, lc, i))) { if (w[0] === v[0]) ext++; i += w[0].length; }
        // coda : consonne finale qui n'ouvre pas une nouvelle syllabe
        if (i < lc.length && CODAS.includes(lc[i]) && !startsAt(VOWELS, lc, i + 1)) {
          const next = startsAt(ONSETS, lc, i);
          if (lc[i] === 'c' && lc[i + 1] === 'k') { tail = 'stop'; i += 2; }
          else if (!next || next[0].length === 1) {
            tail = lc[i] === 'w' ? 'wah' : 'mn'.includes(lc[i]) ? 'nasal' : 'stop';
            const c = lc[i]; i++;
            while (lc[i] === c) { ext++; i++; }
          }
        }
      }

      if (inst === 'hat' && ext > 0) inst = 'ohat';
      if (onset === 't' && v) inst = 'tak';            // ta, tak, takatak : caisse claire
      if (roll && v && GROWLERS.includes(inst)) inst = 'growl'; // BRoooww : growl brostep
      const text = src.slice(start, i);
      units.push({
        inst, text, onset, pitch, roll, tail,
        vel: caseVelocity(text),
        decay: 1 + 0.5 * ext,
        tight: onset === 't',
      });
    }
    return { units, errors };
  }

  function makeStep(raw, events, meta) { return { raw, events, meta: meta || {} }; }

  function parseToken(tok, errors) {
    if (/^[.\-_]+$/.test(tok)) return Array.from(tok, () => makeStep('.', []));
    const m = tok.match(/^(.*?)(?:\^(\d+))?(?:\*(\d+))?$/);
    const body = m[1];
    const chop = Math.min(8, Math.max(1, +(m[2] || 1)));
    const rep = Math.min(16, Math.max(1, +(m[3] || 1)));
    const parts = body.split('+').filter(Boolean);
    const events = [];
    let subdiv = 1, echo = false, roll = false, fx = false;
    parts.forEach((p, pi) => {
      const r = parseWord(p);
      r.errors.forEach(e => errors.push(tok + ' : ' + e));
      let seq = [];
      for (let c = 0; c < chop; c++) seq = seq.concat(r.units);
      const n = seq.length;
      subdiv = Math.max(subdiv, n);
      seq.forEach((u, k) => {
        if (u.rest) return;
        if (u.echo) echo = true;
        if (u.roll) roll = true;
        if (u.sat || u.inst === 'growl') fx = true;
        events.push(Object.assign({}, u, { t: k / n, dur: 1 / n, part: pi }));
      });
    });
    const meta = { chop: chop > 1, subdiv, chord: parts.length > 1, echo, roll, fx };
    const out = [];
    const raw = rep > 1 ? tok.replace(/\*\d+$/, '') : tok; // ts*4 -> 4 temps « ts »
    for (let r = 0; r < rep; r++) out.push(makeStep(raw, events.map(e => Object.assign({}, e)), meta));
    return out;
  }

  function tokenize(text) {
    return text.match(/\(|\)(?:\*\d+)?|\||[^\s()|]+/g) || [];
  }

  function parseLine(text) {
    const tokens = tokenize(text || '');
    const errors = [];
    const bars = [];
    let pos = 0;
    function seq(depth) {
      let steps = [];
      while (pos < tokens.length) {
        const tok = tokens[pos];
        if (tok === '(') {
          pos++;
          const inner = seq(depth + 1);
          const close = tokens[pos] || ')';
          const rep = Math.min(16, +((close.match(/\*(\d+)/) || [])[1] || 1));
          for (let r = 0; r < rep; r++) steps = steps.concat(inner.map(s => makeStep(s.raw, s.events.map(e => Object.assign({}, e)), s.meta)));
          if (!tokens[pos]) errors.push('parenthèse non fermée');
          pos++;
        } else if (tok[0] === ')') {
          if (depth > 0) return steps;
          errors.push(') en trop'); pos++;
        } else if (tok === '|') {
          bars.push(steps.length); pos++;
        } else {
          steps = steps.concat(parseToken(tok, errors)); pos++;
        }
      }
      return steps;
    }
    const steps = seq(0);
    return { text, steps, errors, bars };
  }

  function flatten(parsed) {
    const out = [];
    parsed.steps.forEach((s, i) => s.events.forEach(e => out.push(Object.assign({}, e, { at: i + e.t }))));
    return out;
  }

  // Empreinte rythmique (pour comparer deux lignes : quiz, plagiat).
  function signature(parsed) {
    return flatten(parsed).map(e => e.inst + '@' + e.at.toFixed(3)).sort().join(',');
  }

  // Empreinte d'un temps : ce qu'on entend (instrument, position, accent), pas l'orthographe.
  // B = Boum = P ; seules les MAJUSCULES (accent) comptent, pas les ghost notes.
  function stepSig(step) {
    if (!step) return '';
    return step.events.map(e => e.inst + '@' + e.t.toFixed(3) + (e.vel >= 1 ? '!' : '')).sort().join(',');
  }
  // Compare une reprise à la phrase cible, temps par temps.
  function compare(target, got) {
    return target.map((t, i) => stepSig(t) === stepSig(got[i]));
  }

  /* ---------------- Les juges ---------------- */
  const clamp = x => Math.max(0, Math.min(1, x));

  function metrics(parsed) {
    const steps = parsed.steps.length;
    const evs = flatten(parsed);
    const insts = new Set(evs.map(e => e.inst));
    let chops = 0, flares = 0, rolls = 0, chords = 0, echoes = 0, effects = 0;
    parsed.steps.forEach(s => {
      if (s.meta.subdiv > 1 || s.meta.chop) chops++;
      if (s.events.length >= 3) flares++;
      if (s.meta.roll) rolls++;
      if (s.meta.chord) chords++;
      if (s.meta.echo) echoes++;
      if (s.meta.fx) effects++;
    });
    const vels = new Set(evs.map(e => e.vel >= 1 ? 'A' : e.vel >= 0.8 ? 'N' : 'G'));
    const offbeat = evs.filter(e => Math.abs(e.at - Math.round(e.at)) > 1e-6 || Math.round(e.at) % 2 === 1).length;
    const nBars = Math.max(1, Math.ceil(steps / 8));
    let groove = 0;
    for (let b = 0; b < nBars; b++) {
      const at = k => parsed.steps[b * 8 + k] ? parsed.steps[b * 8 + k].events : [];
      const kick = at(0).some(e => ['kick', 'hum', 'sub', 'growl'].includes(e.inst));
      const back = at(2).concat(at(6)).some(e => SNARES.includes(e.inst));
      groove += (kick ? 0.5 : 0) + (back ? 0.5 : 0);
    }
    const len = parsed.text ? parsed.text.length : 1;
    return {
      steps, hits: evs.length,
      variety: clamp((insts.size - 1) / 6),
      density: clamp(evs.length / Math.max(1, steps) / 2),
      technique: clamp((chops + flares * 1.5 + rolls * 1.5 + chords + echoes + effects) / Math.max(4, steps * 0.7)),
      dynamics: Math.max(0, (vels.size - 1) / 2),
      syncopation: evs.length ? clamp(offbeat / evs.length * 1.6) : 0,
      groove: groove / nBars,
      length: clamp(steps / 8),
      valid: clamp(1 - parsed.errors.length * 3 / Math.max(6, len)),
      counts: { chops, flares, rolls, chords, echoes, effects, instruments: insts.size },
    };
  }

  const VERDICTS = [[85, 'MONSTRUEUX !'], [70, 'SICK !!'], [55, 'FRESH !'], [40, 'PAS MAL…'], [20, 'BOF.'], [0, 'WACK !']];

  function judge(parsed, opts) {
    opts = opts || {};
    const m = metrics(parsed);
    const len = opts.minLen ? clamp(m.steps / opts.minLen) : m.length;
    const base = len * m.valid;
    const speed = opts.timeLimit ? clamp(1 - opts.timeUsed / opts.timeLimit) : 0.5;
    let copy = 1;
    if (opts.against && parsed.steps.length && signature(parsed) === signature(opts.against)) copy = 0.3;
    const k = base * copy;
    const tech = k * (0.45 * m.technique + 0.3 * m.variety + 0.25 * m.density);
    const flow = k * (0.4 * m.groove + 0.35 * m.syncopation + 0.25 * m.dynamics);
    const rap = k * (0.6 * speed + 0.4 * Math.max(m.technique, m.density));
    const s10 = x => Math.round(x * 100) / 10;
    const cards = [
      { judge: 'DJ Trame', topic: 'Technique', score: s10(tech),
        parts: [['technique', m.technique, 45], ['variété', m.variety, 30], ['densité', m.density, 25]],
        comment: m.counts.flares ? 'Les flares, ça tranche.' : m.counts.chops ? 'Joli chop.' : 'Contracte tes mots, chope des doubles !' },
      { judge: 'Lady Bulle', topic: 'Groove', score: s10(flow),
        parts: [['kick sur le 1, caisse sur 2 et 4', m.groove, 40], ['syncopes', m.syncopation, 35], ['nuances', m.dynamics, 25]],
        comment: m.groove >= 1 ? 'Le boum-tchak est carré.' : m.syncopation > 0.5 ? 'Ça swingue de travers, j\'aime.' : 'Pose le kick sur le 1, la caisse sur le 2.' },
      { judge: 'Grand Tag', topic: 'Vitesse', score: s10(rap),
        parts: [['temps restant au chrono', speed, 60], ['ambition', Math.max(m.technique, m.density), 40]],
        comment: speed > 0.6 ? 'Écrit à la vitesse d\'un graff.' : speed > 0.3 ? 'Dans les temps.' : 'Trop lent, la foule s\'endort.' },
    ];
    if (copy < 1) cards.forEach(c => { c.comment = 'Tu copies ton adversaire ?!'; });
    const total = Math.round(cards.reduce((a, c) => a + c.score, 0) / 3 * 10);
    const verdict = VERDICTS.find(v => total >= v[0])[1];
    return { total, cards, metrics: m, verdict };
  }

  /* ---------------- Contenus ---------------- */
  const CPU_LINES = {
    1: [
      'Boum ts Pf ts Boum Boum Pf ts',
      'B t K t B . K t',
      'Boum . Tchak . Boum Boum Tchak .',
      'B ts Pf ts B ts Pf tsss',
    ],
    2: [
      'Boum ts Pf tk Bts Boum Pf tsss',
      'B tk Pf\' t B B Pf tktk',
      'Boum tss Kch ts . Boum Kch ts',
      'B+Tss t Pf t B ts Pf^2 t',
      'Boum ts Tchak ts^2 bB . Tchak mmm',
    ],
    3: [
      'BOUM tktk Pf\'\' t Bts B.b PF tsss | B ts Kch tk B+Tss bb PF^3 wiki',
      'Brrr ts PF tk BtB . PFF\'\' tsss | Boum+mmm tk Kch tktk Bb wiki PF^2 Pssh',
      'B! tkt Kch\' ts bBt tk KCH tsk | B+Tsss .t Pf\'\' tktk B^2 cl PF wiki^2',
    ],
  };

  const QUIZ_POOL = [
    'Boum ts Pf ts Boum Boum Pf ts', 'B . K t B B K .', 'Boum tk Pf tk . Boum Pf ts',
    'B ts Tchak ts^2 B . Tchak tsss', 'Boum . . Pf Boum Boum Pf .', 'B tktk Kch t B t Kch tktk',
    'Boum ts ts Pf . ts Pf ts', 'B B Pf ts B ts Pf Pf', 'Bts . Pf\' ts B Bts Pf .',
  ];
  const SWAPS = { Boum: 'Pf', B: 'K', Pf: 'Boum', K: 'B', ts: 'B', Tchak: 'Boum', Kch: 'Boum', tk: 'ts', '.': 'ts', tktk: 'ts', tsss: 'Pf' };

  function mutate(line, rnd) {
    rnd = rnd || Math.random;
    const t = line.split(' ');
    const op = Math.floor(rnd() * 3);
    const i = Math.floor(rnd() * t.length);
    if (op === 0) { const j = (i + 1 + Math.floor(rnd() * (t.length - 1))) % t.length; [t[i], t[j]] = [t[j], t[i]]; }
    else if (op === 1) t[i] = SWAPS[t[i]] || '.';
    else t[i] = t[i] === '.' ? 'Boum' : '.';
    return t.join(' ');
  }

  function quiz(rnd) {
    rnd = rnd || Math.random;
    const answer = QUIZ_POOL[Math.floor(rnd() * QUIZ_POOL.length)];
    const sigs = new Set([signature(parseLine(answer))]);
    const choices = [answer];
    let guard = 0;
    while (choices.length < 3 && guard++ < 50) {
      const c = mutate(answer, rnd);
      const s = signature(parseLine(c));
      if (!sigs.has(s)) { sigs.add(s); choices.push(c); }
    }
    for (let i = choices.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [choices[i], choices[j]] = [choices[j], choices[i]]; }
    return { answer, choices };
  }

  /* ---------- Battle « Simon » : MC Krash ---------- */
  const SIMON_POOL = {
    1: ['Boum', 'ts', 'Pf', '.', 'B', 'K', 't', 'Tchak', 'Boum', 'ts'],
    2: ['Boum', 'ts', 'Pf', '.', 'tk', 'Bts', "Pf'", 'tsss', 'Kch', 'tktk', 'B+ts', 'Tak', 'mmm'],
    3: ['B', 'tk', "Pf''", 'tsss', 'Kch', 'tktk', 'B+Tss', 'PF^2', 'Brrr', 'wiki', 'TAkatak', "Kch'", 'bB', 'Gummm', 'BRooow', 'TAK', '.'],
  };
  const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
  // Une réponse de L temps, plus riche selon le niveau.
  function cpuAnswer(L, level, rnd) {
    rnd = rnd || Math.random;
    const pool = SIMON_POOL[level] || SIMON_POOL[1];
    const out = [];
    for (let i = 0; i < L; i++) {
      if (i % 4 === 0 && rnd() < 0.6) out.push(level > 2 ? pick(['B', 'BOUM', 'B+Tss', 'Gummm'], rnd) : 'Boum');
      else if (i % 4 === 2 && rnd() < 0.5) out.push(level > 1 ? pick(['Pf', 'Kch', 'TAK', "Pf'"], rnd) : 'Pf');
      else out.push(pick(pool, rnd));
    }
    return out;
  }
  // MC Krash reprend une phrase : chaque temps a une chance d'être raté.
  function cpuCopy(steps, errRate, level, rnd) {
    rnd = rnd || Math.random;
    const pool = SIMON_POOL[level] || SIMON_POOL[1];
    return steps.map(st => {
      if (rnd() >= errRate) return st.raw;
      let w, guard = 0;
      do { w = pick(pool, rnd); } while (guard++ < 20 && stepSig(parseLine(w).steps[0]) === stepSig(st));
      return w;
    });
  }

  const api = { stepSig, compare, cpuAnswer, cpuCopy, INSTRUMENTS, ONSETS, parseWord, parseLine, flatten, signature, metrics, judge, CPU_LINES, QUIZ_POOL, quiz, mutate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BTK = api;
})(this);

/* BOOM TCHACK — interface : studio, battle solo, versus, oreille (QTE). */
{
  const $ = (s, el) => (el || document).querySelector(s);
  const B = window.BTK, A = window.BTKAudio;
  const player = new A.Player();
  const stage = $('#stage'), fx = $('#fx'), panel = $('#panel'), cap = $('#caption');
  const state = { mode: 'studio', bpm: 92, run: 0, tick: null };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- Les silhouettes ---------- */
  function figure(id, tx, flip, accent) {
    const body = `
      <path d="M62 205Q52 260 48 318L98 320Q100 270 106 238Q112 270 114 320L164 318Q160 260 150 205Z"/>
      <path d="M40 314h62q8 0 8 10v8h-76q-2-18 6-18ZM112 314h56q12 2 12 18h-70v-8q0-10 2-10Z"/>
      <path d="M50 108Q58 96 78 94H136Q156 96 164 110L172 210Q106 222 40 210Z"/>
      <path d="M54 112Q28 150 34 202H56Q52 160 68 130Z"/>
      <path d="M150 112L180 158L132 96" fill="none" stroke="currentColor" stroke-width="24" stroke-linejoin="round" stroke-linecap="round"/>`;
    const head = `<path d="M64 102Q52 26 106 20Q158 24 150 98Q108 114 64 102Z"/>`;
    return `<g class="perf" id="${id}" transform="translate(${tx} 18)${flip ? ' scale(-1 1)' : ''}">
      <g class="body">
        <g color="${accent}" fill="${accent}" transform="translate(7 2)">${body}</g>
        <g color="#141018" fill="#141018">${body}</g>
        <path d="M34 330h76M110 330h70" stroke="#fff" stroke-width="4"/>
        <path d="M80 172Q106 162 132 172L138 202H74Z" fill="none" stroke="#3a3346" stroke-width="3"/>
        <path d="M88 99Q106 132 126 99" fill="none" stroke="#FFD400" stroke-width="3"/>
        <path d="M96 100L93 132M116 100L119 128" stroke="#ddd" stroke-width="2.5"/>
        <g class="head">
          <g fill="${accent}" transform="translate(7 2)">${head}</g>
          <g fill="#141018">${head}</g>
          <ellipse cx="112" cy="64" rx="24" ry="30" fill="#2b2236"/>
          <path d="M128 42Q140 64 126 92" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
          <circle class="mouth" cx="124" cy="80" r="2" fill="none"/>
        </g>
        <circle cx="132" cy="90" r="13" fill="#141018"/>
      </g></g>`;
  }
  $('#perfs').innerHTML = figure('p0', 160, false, '#FFD400') + figure('p1', 840, true, '#FF2E88');
  const perfs = [$('#p0'), $('#p1')];
  const show = both => perfs[1].classList.toggle('off', !both);

  function retrigger(el, cls) { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); }
  function mouth(who) {
    const m = perfs[who].querySelector('.mouth').getBoundingClientRect(), s = stage.getBoundingClientRect();
    return { x: m.left + m.width / 2 - s.left, y: m.top + m.height / 2 - s.top, w: s.width, h: s.height };
  }
  function bubble(e, who) {
    if (fx.childElementCount > 14) fx.firstChild.remove();
    const p = mouth(who), dir = who ? -1 : 1, k = Math.max(0.6, Math.min(1.2, p.w / 900));
    const d = document.createElement('div');
    d.className = 'bubble' + (e.vel >= 1 ? ' acc' : '');
    const acc = e.vel >= 1;
    d.textContent = acc ? e.text.toUpperCase().replace(/!*$/, ' !') : e.text;
    const x = Math.max(40, Math.min(p.w - 40, p.x + dir * rnd(40, p.w * 0.3)));
    const y = Math.max(24, Math.min(p.h - 30, p.y + rnd(-p.h * 0.18, p.h * 0.22)));
    d.style.cssText = `left:${x}px;top:${y}px;--fs:${Math.round((acc ? 62 : 14 + e.vel * 24) * k)}px;--r:${rnd(-14, 14).toFixed(1)}deg;--c:${B.INSTRUMENTS[e.inst].color}`;
    d.addEventListener('animationend', () => d.remove());
    fx.append(d);
  }
  function onHit(e, who) {
    bubble(e, who);
    if (['kick', 'hum', 'tom', 'ltom'].includes(e.inst)) retrigger(perfs[who], 'k');
    if (['snare', 'clap', 'ksnare', 'inward', 'crash'].includes(e.inst)) retrigger(perfs[who], 's');
  }
  function burst(text) {
    const d = document.createElement('div');
    d.className = 'burst'; d.textContent = text;
    d.addEventListener('animationend', () => d.remove());
    fx.append(d);
  }
  const say = t => { cap.textContent = t; };

  /* ---------- Éditeur assisté ---------- */
  const PALETTE = [
    ['Basses', ['Boum', 'B', 'P', 'Doum', 'Gummm', 'Bwammm']],
    ['Caisses', ['Pf', 'Tchak', 'Tak', 'TAkatak', 'K', 'Kch', 'PSH']],
    ['Charleys', ['ts', 't', 'tsss', 's', 'tktk']],
    ['Couleurs', ['mmm', 'wiki', 'cl', 'Pssh', 'Brrr', 'BRoooww']],
    ['Silences', ['.', '...', '|']],
    ['Techniques', [["'", 'écho', 1], ['^2', 'chop', 1], ['^3', 'chop', 1], ['+', 'accord', 1], ['!', 'accent', 1], ['*2', 'répète', 1], ['~', 'satur', 1], ['( )*2', 'groupe']]],
  ];
  function tint(word) {
    const u = B.parseWord(word).units.find(x => !x.rest);
    return u ? B.INSTRUMENTS[u.inst].color + '33' : '#fff';
  }
  function editor(host, opts) {
    host.innerHTML = `
      <div class="edrow">
        <input class="line" id="line" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Ligne de beatbox">
        <button class="btn" type="button" id="clr">Effacer</button>
      </div>
      <p class="errs" aria-live="polite"></p>
      <div class="grid"></div>
      <div class="stats"></div>
      <div class="palette">${PALETTE.map(([g, items]) => `<div class="pg"><b>${g}</b><div>${items.map(it => {
        const [ins, label, glue] = Array.isArray(it) ? it : [it, '', 0];
        return `<button class="chip" type="button" data-ins="${esc(ins)}" data-glue="${glue || ''}" style="--c:${glue || label ? '#fff' : tint(ins)}" title="${esc(label || ins)}">${esc(ins)}${label ? ' <small>' + label + '</small>' : ''}</button>`;
      }).join('')}</div></div>`).join('')}</div>`;
    const input = $('.line', host), errs = $('.errs', host), grid = $('.grid', host), stats = $('.stats', host);
    let parsed = B.parseLine('');
    function render() {
      parsed = B.parseLine(input.value);
      errs.textContent = parsed.errors.length ? '⚠ ' + parsed.errors.slice(0, 3).join(' · ') : '';
      const bars = new Set(parsed.bars);
      grid.innerHTML = parsed.steps.map((s, i) => `<div class="cell${bars.has(i) && i ? ' bar' : ''}"><span class="tk">${esc(s.raw)}</span><div class="ev">${s.events.map(e =>
        `<i style="left:${e.t * 100}%;width:${e.dur * 100}%;height:${30 + e.vel * 70}%;--c:${B.INSTRUMENTS[e.inst].color}"></i>`).join('')}</div></div>`).join('');
      const m = B.metrics(parsed), c = m.counts;
      stats.innerHTML = parsed.steps.length ? [
        `${m.steps} temps`, `${m.hits} sons`, `${c.instruments} instruments`, c.chops && `${c.chops} chops`, c.flares && `${c.flares} flares`,
        c.rolls && `${c.rolls} roulements`, c.chords && `${c.chords} accords`, c.echoes && `${c.echoes} échos`, c.effects && `${c.effects} effets`,
      ].filter(Boolean).map(t => `<span>${t}</span>`).join('') : '<span>Clique les bulles ou tape directement.</span>';
      if (opts.onChange) opts.onChange(parsed);
    }
    function insert(ins, glue) {
      const v = input.value, a = input.selectionStart ?? v.length, b = input.selectionEnd ?? v.length;
      let before = v.slice(0, a), after = v.slice(b);
      let add;
      if (glue) { before = before.replace(/\s+$/, ''); add = ins; }
      else if (ins === '( )*2') { add = (before && !/\s$/.test(before) ? ' ' : '') + '( '; after = ' )*2' + after; }
      else add = (before && !/\s$/.test(before) ? ' ' : '') + ins + ' ';
      input.value = before + add + after;
      const pos = (before + add).length;
      input.focus(); input.setSelectionRange(pos, pos);
      render();
    }
    host.addEventListener('click', ev => {
      const c = ev.target.closest('.chip');
      if (c && !input.disabled) insert(c.dataset.ins, !!c.dataset.glue);
    });
    // Effacer vide la ligne ; juste après, le même bouton la rétablit.
    const clr = $('#clr', host);
    let backup = null;
    const setBackup = v => { backup = v; clr.textContent = v ? 'Rétablir' : 'Effacer'; };
    clr.onclick = () => {
      if (!input.value && backup) { input.value = backup; setBackup(null); }
      else if (input.value) { setBackup(input.value); input.value = ''; }
      render(); input.focus();
    };
    input.addEventListener('input', () => { if (backup && input.value) setBackup(null); render(); });
    input.addEventListener('keydown', ev => { if (ev.key === 'Enter' && opts.onEnter) { ev.preventDefault(); opts.onEnter(); } });
    if (opts.value) input.value = opts.value;
    render();
    return {
      input, get parsed() { return parsed; },
      set(v) { input.value = v; setBackup(null); render(); },
      enable(on) { input.disabled = !on; clr.disabled = !on; host.querySelectorAll('.chip').forEach(c => { c.disabled = !on; }); if (on) input.focus(); },
      highlight(i) { grid.querySelectorAll('.cell.on').forEach(c => c.classList.remove('on')); if (i >= 0 && grid.children[i]) grid.children[i].classList.add('on'); },
    };
  }

  /* ---------- Studio (mode libre) ---------- */
  /* ---------- Bibliothèque de lignes (localStorage) + lien de partage ---------- */
  const STORE = 'boomtchack.lignes';
  const lib = {
    all() { try { return JSON.parse(localStorage.getItem(STORE)) || []; } catch (e) { return []; } },
    put(list) { try { localStorage.setItem(STORE, JSON.stringify(list)); return true; } catch (e) { return false; } },
    add(name, line) {
      const list = lib.all().filter(x => x.name !== name);
      list.unshift({ name, line, at: Date.now() });
      return lib.put(list.slice(0, 200));
    },
    remove(name) { return lib.put(lib.all().filter(x => x.name !== name)); },
  };
  const stamp = () => new Date().toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
  function shareUrl(line) {
    const u = new URL(location.href);
    u.search = '?ligne=' + encodeURIComponent(line); u.hash = 'studio';
    return u.href;
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { return false; }
  }
  const sharedLine = new URLSearchParams(location.search).get('ligne');

  const PRESETS = [
    ['Boom bap', 'Boum ts Pf ts Boum Boum Pf ts'],
    ['Boum tchak', 'BOUM . Tchak . boum Boum Tchak tsss'],
    ['Doubles', 'B tktk Pf tktk B+ts B Pf^2 tktk'],
    ['Flare', "B ts Pf'' ts B Bts PF'' tsss"],
    ['Lip roll', 'Brrr ts Kch ts Brrr B Kch wiki'],
    ['Deux mesures', "(Boum ts Pf ts)*2 | B tk Kch' tk B+Tsss bb PF^3 Pssh"],
    ['Takatak (intro militaire façon U2)', 'B+TAkatak TAK TAK TAK B+TAkatak TAK TAK TAK', 100],
    ['Basse 808', 'Gummmm ts Pf ts Bwammm . Pf tsss | Gummmm ts Pf Gum . Bwammmm Pf+TAK tsss', 80],
    ['Brostep', 'BRoooowww . TAK . Gummm+BRooow wikiwikiwik~ TAK^2 Pssh | BRoooowww tk TAK wikiwik~ Grrraaaw . TAK^3 wikiwikiwik~', 140],
  ];
  function studio() {
    show(false);
    panel.innerHTML = `
      <h2>Studio — compose ta ligne</h2>
      <div class="row">
        <button class="btn go" id="play" type="button">▶ Jouer</button>
        <button class="btn" id="stop" type="button">■ Stop</button>
        <label class="chk"><input type="checkbox" id="loop" checked> Boucle</label>
        <label class="bpm">BPM <input type="range" id="bpm" min="60" max="160" value="${state.bpm}"><span id="bpmv">${state.bpm}</span></label>
        <select id="preset" class="btn y" aria-label="Exemples"><option value="">Exemples…</option>${PRESETS.map((p, i) => `<option value="${i}">${p[0]}</option>`).join('')}</select>
      </div>
      <div id="ed"></div>
      <h3 class="sub">Mes lignes</h3>
      <div class="row">
        <input class="line nm" id="nm" maxlength="40" placeholder="Nom de la ligne" aria-label="Nom de la ligne">
        <button class="btn y" id="save" type="button">Sauver</button>
        <button class="btn alt" id="share" type="button">Copier le lien</button>
      </div>
      <p class="note" id="msg" aria-live="polite"></p>
      <ul class="lib" id="lib"></ul>`;
    const ed = editor($('#ed'), { value: sharedLine || PRESETS[0][1], onEnter: play });
    const msg = t => { $('#msg').textContent = t; };
    function renderLib() {
      const list = lib.all();
      $('#lib').innerHTML = list.length ? list.map((x, i) => `<li>
          <div><b>${esc(x.name)}</b><code>${esc(x.line)}</code></div>
          <span class="row"><button class="btn y" type="button" data-load="${i}">Charger</button>
          <button class="btn" type="button" data-del="${i}" aria-label="Supprimer ${esc(x.name)}">Suppr.</button></span></li>`).join('')
        : '<li class="empty">Aucune ligne sauvée pour l\'instant. Donne un nom à ta ligne et presse « Sauver ».</li>';
    }
    $('#save').onclick = () => {
      const line = ed.input.value.trim();
      if (!line) return msg('Rien à sauver : la ligne est vide.');
      const name = $('#nm').value.trim() || 'Ligne du ' + stamp();
      if (lib.add(name, line)) { msg(`« ${name} » est sauvée dans ce navigateur.`); burst('SAUVÉ !'); $('#nm').value = ''; }
      else msg('Impossible d\'enregistrer ici (stockage bloqué). Utilise « Copier le lien ».');
      renderLib();
    };
    $('#share').onclick = async () => {
      const url = shareUrl(ed.input.value.trim());
      if (await copy(url)) msg('Lien copié : envoie-le, la ligne s\'ouvrira dans le Studio.');
      else { $('#nm').value = url; $('#nm').select(); msg('Copie le lien sélectionné dans le champ du nom.'); }
    };
    $('#lib').onclick = ev => {
      const b = ev.target.closest('button'); if (!b) return;
      const list = lib.all();
      if (b.dataset.load) { const x = list[+b.dataset.load]; if (x) { ed.set(x.line); $('#nm').value = x.name; msg(`« ${x.name} » chargée.`); } }
      if (b.dataset.del) { const x = list[+b.dataset.del]; if (x) { lib.remove(x.name); msg(`« ${x.name} » supprimée.`); renderLib(); } }
    };
    renderLib();
    function play() {
      say('Ça tourne ! Modifie la ligne pendant la boucle.');
      player.play(ed.parsed, {
        bpm: () => state.bpm, loop: () => $('#loop').checked, source: () => ed.parsed,
        onEvent: e => onHit(e, 0), onStep: i => ed.highlight(i),
      });
    }
    $('#play').onclick = play;
    $('#stop').onclick = () => { player.stop(); ed.highlight(-1); };
    $('#bpm').oninput = ev => { state.bpm = +ev.target.value; $('#bpmv').textContent = state.bpm; };
    $('#preset').onchange = ev => {
      const p = PRESETS[ev.target.value]; if (!p) return;
      ed.set(p[1]);
      if (p[2]) { state.bpm = p[2]; $('#bpm').value = p[2]; $('#bpmv').textContent = p[2]; }
    };
    say('Écris une ligne, presse « Jouer ». Entrée relance aussi.');
  }

  /* ---------- Battle (solo contre MC Krash, ou versus à deux) ---------- */
  const LEVELS = { 1: ['Rookie', 30, 88, [0.5, 0.8]], 2: ['Pro', 22, 94, [0.35, 0.65]], 3: ['Légende', 16, 100, [0.2, 0.45]] };
  function battle(kind) {
    show(true);
    const cpu = kind === 'battle';
    panel.innerHTML = `
      <div class="vs">
        <div class="p"><span id="n0">${cpu ? 'Toi' : 'Joueur 1'}</span><span class="dots" id="d0"><i></i><i></i></span></div>
        <div class="x">VS</div>
        <div class="p"><span id="n1">${cpu ? 'MC Krash' : 'Joueur 2'}</span><span class="dots" id="d1"><i></i><i></i></span></div>
      </div>
      <div class="row" id="setup">
        ${cpu ? `<select id="lvl" class="btn y" aria-label="Niveau"><option value="1">Rookie · 30 s</option><option value="2" selected>Pro · 22 s</option><option value="3">Légende · 16 s</option></select>`
              : `<input class="line" id="nm0" value="Joueur 1" aria-label="Nom joueur 1" style="max-width:200px;min-height:44px">
                 <input class="line" id="nm1" value="Joueur 2" aria-label="Nom joueur 2" style="max-width:200px;min-height:44px">
                 <select id="chrono" class="btn y" aria-label="Chrono"><option value="20">Chrono 20 s</option><option value="30">Chrono 30 s</option><option value="0">Sans chrono (libre)</option></select>`}
        <button class="btn go" id="start" type="button">Lancer la battle !</button>
      </div>
      <div class="say"><span class="who" id="who">…</span><span id="said">${cpu ? 'Au meilleur des 3 rounds. MC Krash ouvre, tu réponds.' : 'Au meilleur des 3 rounds, chacun son tour au clavier.'}</span></div>
      <div class="row"><span class="cartouche" id="phase">En attente</span><span id="secs"></span></div>
      <div class="timer"><i id="bar"></i></div>
      <div id="ed"></div>
      <div class="row" style="margin-top:10px"><button class="btn go" id="drop" type="button" disabled>DROP ! (Entrée)</button>
        <button class="btn y" id="keep" type="button" hidden>Sauver ma dernière ligne</button></div>
      <div class="cards" id="cards"></div><div class="total" id="total"></div>`;
    let submit = null;
    const ed = editor($('#ed'), { onEnter: () => submit && submit() });
    ed.enable(false);
    $('#drop').onclick = () => submit && submit();
    $('#start').onclick = () => run(kind, ed, f => { submit = f; });
    say(cpu ? 'Choisis ton niveau, puis lance la battle.' : 'Entrez vos noms et lancez la battle.');
  }

  function human(ed, setSubmit, limit, alive) {
    return new Promise(resolve => {
      ed.set(''); ed.enable(true); $('#drop').disabled = false;
      const t0 = performance.now();
      const done = () => {
        clearInterval(state.tick); setSubmit(null);
        ed.enable(false); $('#drop').disabled = true;
        resolve({ line: ed.input.value.trim(), timeUsed: (performance.now() - t0) / 1000 });
      };
      setSubmit(done);
      clearInterval(state.tick);
      state.tick = setInterval(() => {
        if (!alive()) { clearInterval(state.tick); return; }
        const el = (performance.now() - t0) / 1000;
        if (!limit) { $('#secs').textContent = Math.floor(el) + ' s'; return; }
        $('#bar').style.width = Math.max(0, 100 - el / limit * 100) + '%';
        $('#secs').textContent = Math.max(0, Math.ceil(limit - el)) + ' s';
        if (el >= limit) done();
      }, 100);
    });
  }

  async function run(kind, ed, setSubmit) {
    A.init();
    const id = ++state.run, alive = () => id === state.run && state.mode === kind;
    const cpu = kind === 'battle';
    const lvl = cpu ? LEVELS[$('#lvl').value] : null;
    const limit = cpu ? lvl[1] : +$('#chrono').value;
    const names = cpu ? ['Toi', 'MC Krash'] : [$('#nm0').value.trim() || 'Joueur 1', $('#nm1').value.trim() || 'Joueur 2'];
    $('#n0').textContent = names[0]; $('#n1').textContent = names[1];
    $('#setup').hidden = true;
    const wins = [0, 0];
    const bpm = cpu ? lvl[2] : 92;
    const setDots = () => [0, 1].forEach(p => $('#d' + p).querySelectorAll('i').forEach((d, i) => d.classList.toggle('w', i < wins[p])));
    for (let r = 1; r <= 3 && wins[0] < 2 && wins[1] < 2; r++) {
      const order = cpu || r % 2 === 0 ? [1, 0] : [0, 1];
      const score = [0, 0];
      let prev = null;
      $('#cards').innerHTML = ''; $('#total').textContent = '';
      for (const who of order) {
        $('#phase').textContent = `Round ${r} · ${names[who]} au mic`;
        $('#who').textContent = names[who];
        let line, timeUsed;
        if (cpu && who === 1) {
          $('#said').textContent = '…';
          const pool = B.CPU_LINES[$('#lvl').value];
          line = pool[Math.floor(Math.random() * pool.length)];
          timeUsed = limit * rnd(lvl[3][0], lvl[3][1]);
          say('MC Krash prend le mic…'); await wait(900);
        } else {
          $('#said').textContent = prev ? 'Réponds à : ' + prev.text : 'À toi d\'ouvrir le round !';
          say(`${names[who]} : écris ta ligne et DROP !`);
          ({ line, timeUsed } = await human(ed, setSubmit, limit, alive));
          if (line) {
            const name = `${names[who]} · battle du ${stamp()}`, kept = line;
            $('#keep').hidden = false;
            $('#keep').onclick = () => { if (lib.add(name, kept)) { burst('SAUVÉ !'); say(`Ligne sauvée : retrouve-la dans le Studio, « Mes lignes ».`); } };
          }
        }
        if (!alive()) return;
        const parsed = B.parseLine(line);
        $('#said').textContent = line || '(silence gênant…)';
        say(`Au mic : ${names[who]} !`);
        await player.play(parsed, { bpm: () => bpm, loop: () => false, passes: 2, onEvent: e => onHit(e, who) });
        if (!alive()) return;
        const j = B.judge(parsed, { timeUsed, timeLimit: limit, against: prev });
        score[who] = j.total; prev = parsed;
        $('#cards').innerHTML = j.cards.map(c => `<div class="card"><div class="j">${c.judge} · ${c.topic}</div><div class="n">${c.score.toFixed(1)}</div><small>${esc(c.comment)}</small></div>`).join('');
        $('#total').textContent = `${names[who]} : ${j.total} / 100 — ${j.verdict}`;
        burst(j.verdict);
        await wait(2600);
        if (!alive()) return;
      }
      if (score[0] === score[1]) { burst('ÉGALITÉ !'); say(`Égalité ${score[0]} partout, on rejoue le round.`); r--; }
      else {
        const w = score[0] > score[1] ? 0 : 1;
        wins[w]++; setDots();
        $('#total').textContent = `Round ${r} : ${names[0]} ${score[0]} – ${score[1]} ${names[1]}`;
        burst(`${names[w]} !`); say(`${names[w]} remporte le round ${r}.`);
      }
      await wait(2200);
      if (!alive()) return;
    }
    const w = wins[0] > wins[1] ? 0 : 1;
    const msg = cpu ? (w === 0 ? 'VICTOIRE !' : 'DÉFAITE…') : `${names[w]} GAGNE !`;
    burst(msg); say(msg + ' La rue a parlé.');
    $('#phase').textContent = 'Battle terminée';
    $('#setup').hidden = false; $('#start').textContent = 'Revanche !';
  }

  /* ---------- Oreille (QTE : choisis la bonne écriture) ---------- */
  function oreille() {
    show(false);
    const s = { score: 0, streak: 0, q: null, answered: false };
    panel.innerHTML = `
      <h2>Oreille — quelle ligne tu entends ?</h2>
      <p>Écoute la boucle et choisis la bonne écriture avant la fin du chrono. Les séries rapportent gros.</p>
      <div class="row">
        <button class="btn go" id="next" type="button">▶ Nouvelle boucle</button>
        <button class="btn alt" id="again" type="button" disabled>↺ Réécouter</button>
        <span class="cartouche" id="sc">Score 0</span><span class="cartouche" id="st">Série 0</span>
      </div>
      <div class="timer"><i id="bar"></i></div>
      <div class="choices" id="ch"></div>`;
    const LIMIT = 15;
    const listen = () => player.play(B.parseLine(s.q.answer), { bpm: () => 92, loop: () => false, passes: 2, onEvent: e => onHit(e, 0) });
    function answer(i) {
      if (s.answered) return;
      s.answered = true; clearInterval(state.tick);
      const left = Math.max(0, LIMIT - (performance.now() - s.t0) / 1000);
      const btns = [...$('#ch').children];
      const ok = i >= 0 && s.q.choices[i] === s.q.answer;
      btns.forEach((b, k) => { b.disabled = true; if (s.q.choices[k] === s.q.answer) b.classList.add('ok'); else if (k === i) b.classList.add('ko'); });
      if (ok) { s.streak++; s.score += 10 + Math.round(left) + s.streak * 2; burst(s.streak > 2 ? 'EN FEU !' : 'YEAH !'); }
      else { s.streak = 0; burst(i < 0 ? 'TROP LENT !' : 'RATÉ !'); }
      $('#sc').textContent = 'Score ' + s.score; $('#st').textContent = 'Série ' + s.streak;
      say(ok ? 'Bien vu ! Une autre ?' : 'La bonne réponse est en vert.');
    }
    $('#next').onclick = () => {
      A.init();
      s.q = B.quiz(); s.answered = false; s.t0 = performance.now();
      $('#again').disabled = false;
      $('#ch').innerHTML = s.q.choices.map((c, i) => `<button class="choice" type="button" data-i="${i}">${esc(c)}</button>`).join('');
      listen();
      clearInterval(state.tick);
      state.tick = setInterval(() => {
        const el = (performance.now() - s.t0) / 1000;
        $('#bar').style.width = Math.max(0, 100 - el / LIMIT * 100) + '%';
        if (el >= LIMIT) answer(-1);
      }, 100);
      say('Écoute bien…');
    };
    $('#again').onclick = listen;
    $('#ch').onclick = ev => { const b = ev.target.closest('.choice'); if (b) answer(+b.dataset.i); };
    say('Presse « Nouvelle boucle » pour démarrer le QTE.');
  }

  /* ---------- Navigation ---------- */
  const MODES = { studio, battle: () => battle('battle'), versus: () => battle('versus'), oreille };
  function go(mode) {
    if (!MODES[mode]) mode = 'studio';
    state.run++; clearInterval(state.tick); player.stop(); fx.innerHTML = '';
    state.mode = mode;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
    MODES[mode]();
  }
  $('#tabs').addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (b) { history.replaceState(null, '', '#' + b.dataset.mode); go(b.dataset.mode); }
  });
  window.addEventListener('hashchange', () => go(location.hash.slice(1)));
  go(location.hash.slice(1));
}

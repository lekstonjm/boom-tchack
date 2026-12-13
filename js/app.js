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
  // Vocabulaire par paliers : 0 Bases, 1 Couleurs, 2 Altérations.
  const TIERS = ['Bases', 'Couleurs', 'Altérations'];
  const PALETTE = [
    ['Basses', 0, ['Boum', 'B', 'P']],
    ['Caisses', 0, ['Pf', 'Tchak', 'K', 'Tak']],
    ['Charleys', 0, ['ts', 't', 'tsss']],
    ['Silences', 0, ['.', '...', '|']],
    ['Basses+', 1, ['Doum', 'Gummm', 'Bwammm', 'mmm']],
    ['Caisses+', 1, ['Kch', 'PSH', 'TAkatak']],
    ['Couleurs', 1, ['s', 'tktk', 'wiki', 'cl', 'Pssh']],
    ['Effets', 2, ['Brrr', 'BRoooww', ['~', 'satur', 1]]],
    ['Techniques', 2, [["'", 'écho', 1], ['^2', 'chop', 1], ['^3', 'chop', 1], ['+', 'accord', 1], ['!', 'accent', 1], ['*2', 'répète', 1], ['( )*2', 'groupe']]],
  ];
  function tint(word) {
    const u = B.parseWord(word).units.find(x => !x.rest);
    return u ? B.INSTRUMENTS[u.inst].color + '33' : '#fff';
  }
  function editor(host, opts) {
    host.classList.add('ed-compact');
    host.innerHTML = `
      <div class="edrow">
        <button class="btn kb" type="button" aria-pressed="false">Clavier</button>
        <input class="line" id="line" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Ligne de beatbox">
        <button class="btn" type="button" id="clr">Effacer</button>
      </div>
      <p class="errs" aria-live="polite"></p>
      <div class="grid"></div>
      <p class="legend"></p>
      <div class="stats"></div>
      <div class="tiers row">${TIERS.map((t, i) => `<button class="tier" type="button" data-tier="${i}" aria-pressed="true">${t}</button>`).join('')}
        <button class="chip back" type="button" data-glue="back" title="Retirer le dernier mot">⌫ mot</button></div>
      <div class="palette">${PALETTE.map(([g, tier, items]) => `<div class="pg" data-tier="${tier}"><b>${g}</b><div>${items.map(it => {
        const [ins, label, glue] = Array.isArray(it) ? it : [it, '', 0];
        return `<button class="chip" type="button" data-ins="${esc(ins)}" data-glue="${glue || ''}" style="--c:${glue || label ? '#fff' : tint(ins)}" title="${esc(label || ins)}">${esc(ins)}${label ? ' <small>' + label + '</small>' : ''}</button>`;
      }).join('')}</div></div>`).join('')}</div>`;
    const input = $('.line', host), errs = $('.errs', host), grid = $('.grid', host), stats = $('.stats', host);
    if (opts.strip) host.classList.add('strip-view');
    $('.legend', host).textContent = opts.strip ? (opts.legend || '')
      : 'Chaque case = un temps · couleur = instrument · hauteur de la barre = nuance (ghost, normal, ACCENT) · largeur = place dans le temps';
    function setTiers(list) {
      host.querySelectorAll('.tier').forEach(b => b.setAttribute('aria-pressed', list.includes(+b.dataset.tier)));
      host.querySelectorAll('.pg').forEach(g => { g.hidden = !list.includes(+g.dataset.tier); });
    }
    setTiers(opts.tiers || [0, 1, 2]);
    host.querySelector('.tiers').addEventListener('click', ev => {
      const b = ev.target.closest('.tier'); if (!b) return;
      b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
      setTiers([...host.querySelectorAll('.tier[aria-pressed=true]')].map(x => +x.dataset.tier));
    });
    // Sur téléphone la zone de texte est cachée (on compose aux pastilles) ; « Clavier » la ressort.
    const hidden = () => getComputedStyle(input).display === 'none';
    const kb = $('.kb', host);
    kb.onclick = () => {
      const on = host.classList.toggle('kbd');
      kb.setAttribute('aria-pressed', on); kb.textContent = on ? 'Pastilles' : 'Clavier';
      if (on) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
    };
    let parsed = B.parseLine('');
    function render() {
      parsed = B.parseLine(input.value);
      errs.textContent = parsed.errors.length ? '⚠ ' + parsed.errors.slice(0, 3).join(' · ') : '';
      const bars = new Set(parsed.bars);
      if (opts.strip) {
        grid.innerHTML = parsed.steps.length
          ? parsed.steps.map((s, i) => `<span class="tok ${opts.cellClass ? opts.cellClass(i) : ''}">${esc(s.raw)}</span>`).join('')
          : '<span class="tok empty">Ta ligne s\'affiche ici</span>';
        grid.scrollLeft = grid.scrollWidth;
        if (opts.onChange) opts.onChange(parsed);
        return;
      }
      grid.innerHTML = parsed.steps.map((s, i) => `<div class="cell${bars.has(i) && i ? ' bar' : ''}${opts.cellClass ? ' ' + opts.cellClass(i) : ''}"><span class="tk">${esc(s.raw)}</span><div class="ev">${s.events.map(e =>
        `<i style="left:${e.t * 100}%;width:${e.dur * 100}%;height:${30 + e.vel * 70}%;--c:${B.INSTRUMENTS[e.inst].color}"></i>`).join('')}</div></div>`).join('');
      const m = B.metrics(parsed), c = m.counts;
      stats.innerHTML = parsed.steps.length ? [
        `${m.steps} temps`, `${m.hits} sons`, `${c.instruments} instruments`, c.chops && `${c.chops} chops`, c.flares && `${c.flares} flares`,
        c.rolls && `${c.rolls} roulements`, c.chords && `${c.chords} accords`, c.echoes && `${c.echoes} échos`, c.effects && `${c.effects} effets`,
      ].filter(Boolean).map(t => `<span>${t}</span>`).join('') : '<span>Clique les bulles ou tape directement.</span>';
      grid.scrollLeft = grid.scrollWidth;
      if (opts.onChange) opts.onChange(parsed);
    }
    function insert(ins, glue) {
      const v = input.value, end = hidden() || document.activeElement !== input;
      const a = end ? v.length : input.selectionStart, b = end ? v.length : input.selectionEnd;
      let before = v.slice(0, a), after = v.slice(b);
      let add;
      if (glue) { before = before.replace(/\s+$/, ''); add = ins; }
      else if (ins === '( )*2') { add = (before && !/\s$/.test(before) ? ' ' : '') + '( '; after = ' )*2' + after; }
      else add = (before && !/\s$/.test(before) ? ' ' : '') + ins + ' ';
      input.value = before + add + after;
      const pos = (before + add).length;
      if (!hidden()) { input.focus(); input.setSelectionRange(pos, pos); }
      render();
    }
    host.addEventListener('click', ev => {
      const c = ev.target.closest('.chip');
      if (!c || input.disabled) return;
      if (c.dataset.glue === 'back') { input.value = input.value.replace(/\S+\s*$/, ''); render(); }
      else insert(c.dataset.ins, !!c.dataset.glue);
    });
    // Effacer vide la ligne ; juste après, le même bouton la rétablit.
    const clr = $('#clr', host);
    let backup = null;
    const setBackup = v => { backup = v; clr.textContent = v ? 'Rétablir' : 'Effacer'; };
    clr.onclick = () => {
      if (!input.value && backup) { input.value = backup; setBackup(null); }
      else if (input.value) { setBackup(input.value); input.value = ''; }
      render(); if (!hidden()) input.focus();
    };
    input.addEventListener('input', () => { if (backup && input.value) setBackup(null); render(); });
    input.addEventListener('keydown', ev => { if (ev.key === 'Enter' && opts.onEnter) { ev.preventDefault(); opts.onEnter(ev); } });
    if (opts.value) input.value = opts.value;
    render();
    return {
      input, get parsed() { return parsed; },
      set(v) { input.value = v; setBackup(null); render(); },
      setTiers,
      enable(on) { input.disabled = !on; clr.disabled = !on; host.querySelectorAll('.chip').forEach(c => { c.disabled = !on; }); if (on && !hidden()) input.focus(); },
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
    ['Brrr & growl (beatbox)', 'Brrr ts PF Brrr BRoooowww . Pf tsss | Brrrr Brrr PF ts BRoooooowww~ wikiwik PF^2 Pssh', 96],
    ['Trill (trap, charleys en rafale)', 'Gummmm t^2 t t^3 PF t^2 Gum t^4 | Gummm t^2 t Gum PF t^3 Bwammm Tchak^2', 140],
    ['House (quatre au sol)', 'Boum+s tsss Boum+Tchak tsss Boum+s tsss Boum+Tchak tsss | Boum+s tsss Boum+Tchak tsss Boum+s ts Boum+TCHAK tsss', 124],
    ['Techno (martèlement)', 'BOUM t BOUM+cl t BOUM t BOUM+cl tsss | BOUM t BOUM+K t BOUM t^2 BOUM+K Pssh', 130],
    ['Basse 808', 'Gummmm ts Pf ts Bwammm . Pf tsss | Gummmm ts Pf Gum . Bwammmm Pf+TAK tsss', 80],
    ['Brostep', 'BRoooowww . TAK . Gummm+BRooow wikiwikiwik~ TAK^2 Pssh | BRoooowww tk TAK wikiwik~ Grrraaaw . TAK^3 wikiwikiwik~', 140],
  ];
  function studio() {
    show(false);
    panel.innerHTML = `
      <h2>Studio — compose, enchaîne, superpose</h2>
      <div class="row">
        <button class="btn go" id="play" type="button">▶ Jouer</button>
        <label class="bpm">BPM <input type="range" id="bpm" min="60" max="160" value="${state.bpm}"><span id="bpmv">${state.bpm}</span></label>
        <select id="preset" class="btn y" aria-label="Exemples"><option value="">Exemples…</option>${PRESETS.map((p, i) => `<option value="${i}">${p[0]}</option>`).join('')}</select>
      </div>
      <div id="ed"></div>
      <div class="row dropbar">
        <button class="btn alt" id="chain" type="button" title="Entrée">Enchaîner</button>
        <button class="btn y" id="layer" type="button" title="Maj + Entrée">+ Superposer</button>
        <button class="btn" id="upd" type="button" hidden>Mettre à jour la piste</button>
      </div>
      <p class="note">Prépare la ligne suivante pendant que ça tourne : « Enchaîner » la lance à la fin de la boucle en cours, « Superposer » l'ajoute en couche.</p>
      <h3 class="sub">Sur scène</h3>
      <ul class="deck" id="deck"></ul>
      <h3 class="sub">Mes lignes</h3>
      <div class="row">
        <input class="line nm" id="nm" maxlength="40" placeholder="Nom de la ligne" aria-label="Nom de la ligne">
        <button class="btn y" id="save" type="button">Sauver</button>
        <button class="btn alt" id="share" type="button">Copier le lien</button>
      </div>
      <p class="note" id="msg" aria-live="polite"></p>
      <ul class="lib" id="lib"></ul>`;
    let editing = null;
    const ed = editor($('#ed'), { value: sharedLine || PRESETS[0][1], onEnter: ev => send(ev.shiftKey ? 'add' : 'replace') });
    const COLORS = ['#FFD400', '#FF2E88', '#19C3F0', '#8DE35A'];
    const WHAT = { replace: 'enchaîne', add: 'superpose', set: 'met à jour', remove: 'retire' };
    const mix = state.mixer = new A.Mixer({
      bpm: () => state.bpm,
      onEvent: (e, li) => onHit(e, li % 2),
      onStep: (id, idx) => {
        const li = $(`#deck li[data-id="${id}"]`); if (!li) return;
        const on = li.querySelector('.on'); if (on) on.classList.remove('on');
        const t = li.querySelectorAll('.toks span')[idx]; if (t) t.classList.add('on');
      },
      onChange: renderDeck,
    });
    function renderDeck() {
      const L = mix.layers, P = mix.pending;
      $('#play').textContent = mix.running() ? '■ Stop' : '▶ Jouer';
      show(L.length > 1);
      $('#upd').hidden = !L.some(l => l.id === editing);
      $('#deck').innerHTML = L.map((l, i) => `<li data-id="${l.id}" class="${l.muted ? 'muted' : ''}">
          <i class="dot" style="background:${COLORS[i % COLORS.length]}"></i>
          <div class="toks">${l.steps.map(st => `<span>${esc(st.raw)}</span>`).join('')}</div>
          <span class="row">
            <button class="btn" type="button" data-act="mute" aria-pressed="${l.muted}">${l.muted ? 'Son' : 'Muet'}</button>
            <button class="btn y" type="button" data-act="edit">Éditer</button>
            <button class="btn" type="button" data-act="del">Retirer</button>
          </span></li>`).join('')
        + P.map(p => `<li class="wait">À la prochaine mesure, ${WHAT[p.type]} : <code>${esc(p.text || '')}</code></li>`).join('')
        || '<li class="wait">Rien ne tourne. Écris une ligne et presse « Jouer ».</li>';
    }
    function send(type) {
      const parsed = ed.parsed, text = ed.input.value.trim();
      if (!parsed.steps.length) { say('La ligne est vide.'); return; }
      A.init();
      if (type === 'set') mix.queue({ type, target: editing, text, parsed });
      else { editing = null; mix.queue({ type, text, parsed }); }
      say(type === 'add' ? 'Nouvelle couche à la prochaine mesure !' : type === 'set' ? 'Piste mise à jour à la prochaine mesure.' : 'Ça enchaîne à la prochaine mesure !');
    }
    $('#play').onclick = () => {
      if (mix.running()) { mix.stop(); say('Stop.'); return; }
      send('replace'); say('Ça tourne ! Prépare la suite pendant la boucle.');
    };
    $('#chain').onclick = () => send('replace');
    $('#layer').onclick = () => send('add');
    $('#upd').onclick = () => send('set');
    $('#deck').onclick = ev => {
      const b = ev.target.closest('button'), li = ev.target.closest('li[data-id]'); if (!b || !li) return;
      const id = +li.dataset.id, l = mix.layers.find(x => x.id === id); if (!l) return;
      if (b.dataset.act === 'mute') mix.mute(id);
      if (b.dataset.act === 'edit') { editing = id; ed.set(l.text); renderDeck(); say('Modifie la piste, puis « Mettre à jour la piste ».'); }
      if (b.dataset.act === 'del') mix.queue({ type: 'remove', target: id, text: l.text });
    };
    renderDeck();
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
    $('#bpm').oninput = ev => { state.bpm = +ev.target.value; $('#bpmv').textContent = state.bpm; };
    $('#preset').onchange = ev => {
      const p = PRESETS[ev.target.value]; if (!p) return;
      ed.set(p[1]);
      if (p[2]) { state.bpm = p[2]; $('#bpm').value = p[2]; $('#bpmv').textContent = p[2]; }
    };
    say('Écris une ligne et presse « Jouer ». Entrée enchaîne, Maj + Entrée superpose.');
  }

  /* ---------- Battle en flow continu (solo contre MC Krash, ou versus) ----------
   * Un mot = un temps, et la phrase boucle sur sa propre longueur (2 mots = mesure à 2 temps,
   * 3 mots = 3 temps…) : pas de silence de remplissage. On écrit pendant qu'elle tourne ;
   * le DROP s'enchaîne à la fin de la boucle. Deux règles : question-réponse, ou Simon (chaîne).
   * Le nombre de boucles s'adapte à la longueur : au moins `reps`, et assez pour `sec` secondes
   * par mot à écrire (plus une marge). show : secondes de texte visible ; cpuAt : part des
   * boucles que MC Krash laisse passer avant de répondre. */
  const LEVELS = {
    1: { name: 'Rookie', reps: 5, sec: 2.2, show: 6, bpm: 88, err: 0.1, tiers: [0], cpuAt: 0.45 },
    2: { name: 'Pro', reps: 4, sec: 1.7, show: 3, bpm: 94, err: 0.06, tiers: [0, 1], cpuAt: 0.35 },
    3: { name: 'Légende', reps: 3, sec: 1.3, show: 0, bpm: 100, err: 0.035, tiers: [0, 1, 2], cpuAt: 0.25 },
  };
  const LIVES = 3;
  const RULES_SEEN = 'boomtchack.regles';
  function showRules() { const d = $('#rules'); if (d && !d.open) { try { d.showModal(); } catch (e) { d.setAttribute('open', ''); } } }
  function rulesOnce() {
    let seen = false;
    try { seen = !!localStorage.getItem(RULES_SEEN); localStorage.setItem(RULES_SEEN, '1'); } catch (e) { seen = state.rulesSeen; }
    state.rulesSeen = true;
    if (!seen) showRules();
  }
  const blank = () => ({ raw: '.', events: [], meta: {} });
  const pad = (steps, n) => { const o = steps.slice(0, n); while (o.length < n) o.push(blank()); return o; };

  function battle(kind) {
    show(true);
    const cpu = kind === 'battle';
    const cur = { need: 0, L: 0 };
    panel.innerHTML = `
      <div class="row" id="setup">
        <select id="rule" class="btn y" aria-label="Règle"><option value="qr">Question-réponse</option><option value="simon">Simon (chaîne)</option></select>
        ${cpu ? `<select id="lvl" class="btn y" aria-label="Niveau"><option value="1">Rookie</option><option value="2" selected>Pro</option><option value="3">Légende</option></select>`
              : `<input class="line nm" id="nm0" value="Joueur 1" aria-label="Nom joueur 1">
                 <input class="line nm" id="nm1" value="Joueur 2" aria-label="Nom joueur 2">
                 <select id="chrono" class="btn y" aria-label="Boucles"><option value="4">4 boucles max</option><option value="0">Sans limite</option></select>`}
        <button class="btn go" id="start" type="button">Lancer la battle !</button>
      </div>
      <div id="ed"></div>
      <div class="dropbar">
        <div class="main"><button class="btn go" id="drop" type="button" disabled>DROP !</button>
          <span class="cartouche" id="secs"></span><span class="cartouche alt" id="need"></span></div>
        <div class="tools" id="tools">
          <button class="btn sm" id="rbtn" type="button">Règles</button>
          <button class="btn sm" id="quit" type="button">Abandonner</button>
        </div>
      </div>
      <details class="jd"><summary>Détail des juges (dernière réponse)</summary><div class="cards" id="cards"></div><div class="total" id="total"></div></details>`;
    $('#hud').innerHTML = `
      <div class="hp l"><b id="hn0">${cpu ? 'Toi' : 'Joueur 1'}</b><span class="mics" id="d0"></span></div>
      <div class="hp r"><b id="hn1">${cpu ? 'MC Krash' : 'Joueur 2'}</b><span class="mics" id="d1"></span></div>
      <div class="hmid"><span id="hphase">${cpu ? 'Toi vs MC Krash' : 'Versus'}</span><span class="reps" id="hreps"></span></div>
      <div class="hline" id="hline"></div>
      <div class="hjudges" id="hjudges"></div>`;
    [0, 1].forEach(p => setMics(p, LIVES));
    let submit = null;
    const ed = editor($('#ed'), {
      tiers: cpu ? LEVELS[2].tiers : [0, 1],
      strip: true, legend: 'Bleu = reprise · rose = ajout · barré = en trop',
      onEnter: () => submit && submit(),
      cellClass: i => i < cur.need ? 'rep' : i < cur.need + cur.L ? 'ans' : 'over',
      onChange: p => {
        if (!cur.L) return;
        const n = p.steps.length;
        $('#need').textContent = (cur.need ? `Reprise ${Math.min(n, cur.need)}/${cur.need} · ` : '') + `${cur.need ? 'Ajout' : 'Ouverture'} ${Math.max(0, Math.min(n - cur.need, cur.L))}/${cur.L}`;
      },
    });
    ed.enable(false);
    // les boutons secondaires de l'éditeur (Clavier, Effacer) rejoignent la barre du bas
    $('#tools').prepend($('#ed .kb'), $('#clr'));
    $('#rbtn').onclick = showRules;
    $('#quit').onclick = () => go(kind);
    if (cpu) $('#lvl').onchange = ev => ed.setTiers(LEVELS[ev.target.value].tiers);
    $('#drop').onclick = () => submit && submit();
    $('#start').onclick = () => run(kind, ed, f => { submit = f; }, cur);
    say(cpu ? 'Choisis la règle et le niveau, puis lance la battle.' : 'Choisis la règle, entrez vos noms et lancez.');
    rulesOnce();
  }
  function setMics(p, n) {
    const el = $('#d' + p); if (!el) return;
    el.innerHTML = Array.from({ length: LIVES }, (_, i) => `<i class="${i < n ? 'w' : ''}"></i>`).join('');
    el.setAttribute('aria-label', n + ' micros');
  }
  // La ligne affichée sur l'illustration : vignettes, cachées (?) ou colorées.
  function hudLine(steps, o) {
    o = o || {};
    const el = $('#hline'); if (!el) return;
    el.style.setProperty('--n', Math.max(4, steps.length));
    el.innerHTML = steps.map((s, i) => `<span class="${o.cls ? o.cls(i) : ''}">${o.hide && !(o.keep && o.keep(i)) ? '?' : esc(s.raw)}</span>`).join('');
  }
  function hudReps(c, max) {
    const el = $('#hreps'); if (!el) return;
    el.innerHTML = max ? Array.from({ length: max }, (_, i) => `<i class="${i < c ? 'u' : i === c ? 'c' : ''}"></i>`).join('') : '';
  }
  function hudJudges(j, name) {
    const el = $('#hjudges'); if (!el) return;
    el.innerHTML = `<b>${esc(name)} · style <em>${j.total}</em></b>` + j.cards.map(c => `<span>${c.judge} <em>${c.score.toFixed(1)}</em></span>`).join('');
    el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  }
  function writeTurn(ed, setSubmit, ended) {
    return new Promise(resolve => {
      ed.set(''); ed.enable(true); $('#drop').disabled = false;
      const t0 = performance.now();
      let done = false;
      const finish = () => {
        if (done) return; done = true;
        setSubmit(null); ed.enable(false); $('#drop').disabled = true;
        resolve({ line: ed.input.value.trim(), timeUsed: (performance.now() - t0) / 1000 });
      };
      setSubmit(finish);
      ended.then(finish);
    });
  }
  function deferredOp(op) {
    const d = {};
    d.started = new Promise(r => { d.start = r; });
    d.ended = new Promise(r => { d.end = r; });
    d.closing = new Promise(r => { d.close = r; });
    return Object.assign(op, { d, onStart: () => d.start(), onEnd: () => { d.close(); d.end(); }, onClosing: () => d.close(), onCycle: c => d.cycle && d.cycle(c) });
  }

  async function run(kind, ed, setSubmit, cur) {
    A.init();
    const id = ++state.run, alive = () => id === state.run && state.mode === kind;
    const cpu = kind === 'battle', simon = $('#rule').value === 'simon';
    const lvKey = cpu ? +$('#lvl').value : 2, lv = LEVELS[lvKey];
    const baseReps = cpu ? lv.reps : +$('#chrono').value;
    const names = cpu ? ['Toi', 'MC Krash'] : [$('#nm0').value.trim() || 'Joueur 1', $('#nm1').value.trim() || 'Joueur 2'];
    $('#hn0').textContent = names[0]; $('#hn1').textContent = names[1];
    $('#setup').hidden = true;
    document.body.dataset.playing = '1';
    const lives = [LIVES, LIVES], style = [0, 0];
    const stats = [0, 1].map(() => ({ tries: 0, perfect: 0, longest: 0, lines: [] }));
    [0, 1].forEach(p => setMics(p, LIVES));
    const maxTurns = simon ? 30 : 14;
    const lenAt = turn => simon ? (turn ? 1 : 2) : Math.min(8, 2 + Math.floor(turn / 2));
    const stepDur = 60 / lv.bpm; // un mot = un temps
    // boucles accordées pour écrire `words` mots sur une boucle de `len` temps
    const loopsFor = (len, words) => baseReps && Math.min(16, Math.max(baseReps, Math.ceil((words * lv.sec + 3) / (len * stepDur))));
    let shown = null, perfMarks = null;
    const mix = state.mixer = new A.Mixer({
      bar: 1, // les changements tombent sur n'importe quel temps : la fin de la boucle en cours
      bpm: () => lv.bpm / 2, // le mixeur compte en croches : un pas = un temps à lv.bpm
      onEvent: (e, li, l) => { if (l.who != null) onHit(e, l.who); },
      onStep: (lid, idx, l) => {
        if (!alive() || l.d !== shown) return;
        const spans = $('#hline').children;
        [...spans].forEach(x => x.classList.remove('on'));
        if (spans[idx]) {
          spans[idx].classList.add('on');
          if (perfMarks && idx < perfMarks.length) { spans[idx].classList.add(perfMarks[idx] ? 'ok' : 'ko'); spans[idx].textContent = spans[idx].dataset.t || spans[idx].textContent; }
        }
      },
    });
    // le clic de fond : la musique ne s'arrête jamais entre deux phrases
    const pulse = B.parseLine('cl');
    pulse.steps.forEach(s => s.events.forEach(e => { e.vel = 0.22; }));
    mix.queue({ type: 'add', keep: true, parsed: pulse });

    const question = (steps, need, L, author) => {
      const len = Math.max(1, need || L);
      return deferredOp({ type: 'replace', parsed: { steps: pad(steps, len) }, maxCycles: loopsFor(len, need + L), who: author, tag: 'q' });
    };
    let target = [], who = cpu ? 1 : 0;
    // MC Krash ouvre tout de suite ; le joueur, lui, écrit sur le clic de fond
    let q = cpu ? null : question([], 0, lenAt(0), null);
    if (q) mix.queue(q);

    for (let turn = 0; turn < maxTurns; turn++, who = 1 - who) {
      const L = lenAt(turn), need = target.length;
      const reps = q ? q.maxCycles : 0;
      if (q) await q.d.started;
      if (!alive()) return;
      // --- la phrase à reprendre tourne : on l'affiche, puis on la cache
      shown = q ? q.d : null; perfMarks = null;
      const visible = need && lv.show > 0;
      $('#hphase').textContent = `${names[who]} · ${need ? (simon ? `chaîne de ${need} + 1 mot` : `reprise ${need} + réponse ${L}`) : `ouverture ${L} temps`}`;
      hudLine(target, { hide: !visible, cls: () => 'q' });
      hudReps(0, reps);
      say(need ? `${names[who]} : reprends ${simon ? 'la chaîne' : 'la phrase'}${visible ? '' : ' (de mémoire !)'}, ajoute ${L} ${L > 1 ? 'temps' : 'mot'}, DROP.` : `${names[who]} : ouvre avec ${L} temps, DROP.`);
      let cpuGo = null;
      const cpuWhen = new Promise(r => { cpuGo = r; });
      const cpuAt = Math.min(Math.max(1, Math.round(reps * (lv.cpuAt + Math.random() * 0.15))), Math.max(1, reps - 1));
      const loopSec = Math.max(1, need || L) * stepDur;
      if (q) q.d.cycle = c => {
        if (!alive()) return;
        hudReps(c, reps);
        if (need && c * loopSec >= lv.show) hudLine(target, { hide: true, cls: () => 'q' });
        $('#secs').textContent = reps ? `Boucle ${Math.min(c + 1, reps)}/${reps}` : `Boucle ${c + 1}`;
        if (c >= cpuAt) cpuGo();
      };
      $('#secs').textContent = reps ? `Boucle 1/${reps}` : 'Boucle 1';

      // --- écriture
      let line, timeUsed;
      const t0 = performance.now();
      if (cpu && who === 1) {
        if (q) await Promise.race([cpuWhen, q.d.closing]);
        if (!alive()) return;
        line = (need ? B.cpuCopy(target, lv.err * (1 + need / 8), lvKey) : []).concat(B.cpuAnswer(L, lvKey)).join(' ');
        timeUsed = (performance.now() - t0) / 1000;
      } else {
        cur.need = need; cur.L = L;
        ({ line, timeUsed } = await writeTurn(ed, setSubmit, q.d.closing));
        if (!alive()) return;
        cur.L = 0; $('#need').textContent = '';
        if (line) stats[who].lines.push(line);
      }
      // --- découpe : reprise | ajout
      const parsed = B.parseLine(line);
      const rep = pad(parsed.steps.slice(0, need), need);
      const ans = pad(parsed.steps.slice(need, need + L), L);
      const ok = need ? B.compare(target, rep) : [];
      const perfect = ok.every(Boolean);
      if (!perfect) lives[who]--;
      if (need) { stats[who].tries++; if (perfect) { stats[who].perfect++; stats[who].longest = Math.max(stats[who].longest, need); } }
      const nextTarget = simon ? target.concat(ans) : ans;
      const over = !lives[who] || turn + 1 >= maxTurns;
      const perfSteps = rep.concat(ans);
      const nextQ = over ? null : question(nextTarget, nextTarget.length, lenAt(turn + 1), who);
      const perf = deferredOp({ type: 'replace', parsed: { steps: perfSteps }, maxCycles: 1, who, tag: 'perf', next: nextQ });
      mix.queue(perf);
      say(`DROP ! ${names[who]} enchaîne à la fin de la boucle.`);
      const lim = reps ? reps * Math.max(1, need || L) * stepDur : 0;
      const j = B.judge(simon ? { steps: rep.concat(ans), errors: parsed.errors, text: line } : { steps: ans, errors: parsed.errors, text: line },
        { timeUsed, timeLimit: lim, minLen: simon ? need + L : L });
      style[who] += j.total;

      // --- la performance : on montre la ligne, la reprise se colore temps par temps
      await perf.d.started;
      if (!alive()) return;
      shown = perf.d; perfMarks = need ? ok : null;
      $('#hphase').textContent = `Au mic : ${names[who]}`;
      hudReps(0, 0);
      // en Légende, la réponse ne s'affiche jamais : on ne l'entend (et ne la lit en bulles) qu'une fois jouée
      hudLine(rep.concat(ans), { cls: i => i < need ? 'rep' : 'ans', hide: lv.show === 0, keep: i => i < need });
      [...$('#hline').children].forEach((sp, i) => { sp.dataset.t = (rep.concat(ans))[i].raw; });
      await perf.d.ended;
      if (!alive()) return;
      if (need) { burst(perfect ? 'PARFAIT !' : lives[who] ? 'RATÉ ! −1 MICRO' : 'KO !'); setMics(who, lives[who]); }
      hudJudges(j, names[who]);
      $('#cards').innerHTML = j.cards.map(c => `<div class="card"><div class="j">${c.judge} · ${c.topic}</div><div class="n">${c.score.toFixed(1)}</div>
        <small>${esc(c.comment)}</small><ul class="crit">${c.parts.map(([n, v, w]) => `<li><span>${n} <em>${w} %</em></span><i style="width:${Math.round(v * 100)}%"></i></li>`).join('')}</ul></div>`).join('');
      $('#total').textContent = `Style de ${names[who]} : ${j.total} / 100 (cumul ${style[who]})`;
      if (over) break;
      target = nextTarget; q = nextQ;
    }

    mix.stop();
    shown = null;
    const w = lives[0] !== lives[1] ? (lives[0] > lives[1] ? 0 : 1) : style[0] >= style[1] ? 0 : 1;
    const how = lives[0] !== lives[1] ? `${lives[w]} micro${lives[w] > 1 ? 's' : ''} contre ${lives[1 - w]}` : `égalité de micros, ${style[w]} points de style contre ${style[1 - w]}`;
    const won = !cpu || w === 0;
    const msg = cpu ? (w === 0 ? 'VICTOIRE !' : 'DÉFAITE…') : `${names[w]} GAGNE !`;
    delete document.body.dataset.playing;
    await wait(1000);
    if (!alive()) return;
    burst(msg); say(`${msg} ${how}.`);
    $('#hphase').textContent = msg;
    $('#setup').hidden = false; $('#start').textContent = 'Revanche !';
    await wait(1500);
    if (!alive()) return;
    endScreen({ cpu, won, msg, how, names, lives, style, stats, rule: simon ? 'Simon' : 'Question-réponse', level: cpu ? lv.name : '' });
  }

  // Écran de fin : verdict, bilan des deux joueurs, revanche.
  function endScreen(r) {
    const d = $('#end'); if (!d) return;
    const row = (label, f) => `<tr><th>${label}</th>${[0, 1].map(p => `<td>${f(p)}</td>`).join('')}</tr>`;
    $('#end-body').innerHTML = `
      <div class="end-burst ${r.won ? 'win' : 'lose'}">${esc(r.msg)}</div>
      <p class="end-how">${esc(r.how)} · ${r.rule}${r.level ? ' · ' + r.level : ''}</p>
      <div class="scroll"><table class="end-tab">
        <thead><tr><th></th>${r.names.map(n => `<th>${esc(n)}</th>`).join('')}</tr></thead>
        <tbody>
          ${row('Micros restants', p => `${r.lives[p]} / ${LIVES}`)}
          ${row('Reprises parfaites', p => `${r.stats[p].perfect} / ${r.stats[p].tries}`)}
          ${row(r.rule === 'Simon' ? 'Plus longue chaîne reprise' : 'Plus longue phrase reprise', p => r.stats[p].longest ? r.stats[p].longest + ' temps' : '–')}
          ${row('Style (juges)', p => r.style[p])}
        </tbody></table></div>
      <p class="end-tip">${r.cpu && !r.won ? 'Astuce : écris la reprise pendant que la phrase tourne encore, et garde ta réponse courte en mots mais riche en accents.' : r.cpu && r.level === 'Rookie' ? 'Prêt pour le niveau Pro ? La phrase ne reste visible qu\'une boucle.' : 'La rue a parlé.'}</p>`;
    const mine = r.cpu ? r.stats[0].lines : r.stats[0].lines.concat(r.stats[1].lines);
    $('#end-save').hidden = !mine.length;
    $('#end-save').disabled = false; $('#end-save').textContent = 'Sauver mes lignes';
    $('#end-save').onclick = () => {
      const t = stamp();
      mine.forEach((l, i) => lib.add(`Battle du ${t} · ligne ${i + 1}`, l));
      $('#end-save').textContent = `${mine.length} ligne${mine.length > 1 ? 's' : ''} sauvée${mine.length > 1 ? 's' : ''} (Studio)`;
      $('#end-save').disabled = true;
    };
    $('#end-again').onclick = () => { d.close(); $('#start').click(); };
    $('#end-setup').onclick = () => { d.close(); panel.scrollIntoView({ behavior: 'smooth' }); };
    try { d.showModal(); } catch (e) { d.setAttribute('open', ''); }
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
    state.run++; clearInterval(state.tick); player.stop(); fx.innerHTML = ''; $('#hud').innerHTML = '';
    delete document.body.dataset.playing;
    ['#end', '#rules'].forEach(q => { const d = $(q); if (d && d.open) d.close(); });
    document.body.dataset.mode = mode;
    if (state.mixer) { state.mixer.stop(); state.mixer = null; }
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

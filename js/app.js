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
    ['Silences', ['.', '...', '|', ['⌫', 'mot', 'back']]],
    ['Techniques', [["'", 'écho', 1], ['^2', 'chop', 1], ['^3', 'chop', 1], ['+', 'accord', 1], ['!', 'accent', 1], ['*2', 'répète', 1], ['~', 'satur', 1], ['( )*2', 'groupe']]],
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
      <div class="stats"></div>
      <div class="palette">${PALETTE.map(([g, items]) => `<div class="pg"><b>${g}</b><div>${items.map(it => {
        const [ins, label, glue] = Array.isArray(it) ? it : [it, '', 0];
        return `<button class="chip" type="button" data-ins="${esc(ins)}" data-glue="${glue || ''}" style="--c:${glue || label ? '#fff' : tint(ins)}" title="${esc(label || ins)}">${esc(ins)}${label ? ' <small>' + label + '</small>' : ''}</button>`;
      }).join('')}</div></div>`).join('')}</div>`;
    const input = $('.line', host), errs = $('.errs', host), grid = $('.grid', host), stats = $('.stats', host);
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
      grid.innerHTML = parsed.steps.map((s, i) => `<div class="cell${bars.has(i) && i ? ' bar' : ''}${opts.cellClass ? ' ' + opts.cellClass(i) : ''}"><span class="tk">${esc(s.raw)}</span><div class="ev">${s.events.map(e =>
        `<i style="left:${e.t * 100}%;width:${e.dur * 100}%;height:${30 + e.vel * 70}%;--c:${B.INSTRUMENTS[e.inst].color}"></i>`).join('')}</div></div>`).join('');
      const m = B.metrics(parsed), c = m.counts;
      stats.innerHTML = parsed.steps.length ? [
        `${m.steps} temps`, `${m.hits} sons`, `${c.instruments} instruments`, c.chops && `${c.chops} chops`, c.flares && `${c.flares} flares`,
        c.rolls && `${c.rolls} roulements`, c.chords && `${c.chords} accords`, c.echoes && `${c.echoes} échos`, c.effects && `${c.effects} effets`,
      ].filter(Boolean).map(t => `<span>${t}</span>`).join('') : '<span>Clique les bulles ou tape directement.</span>';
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
    ['Takatak (intro militaire façon U2)', 'B+TAkatak TAK TAK TAK B+TAkatak TAK TAK TAK', 100],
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
      <p class="note">Prépare la ligne suivante pendant que ça tourne : « Enchaîner » la lance à la mesure suivante, « Superposer » l'ajoute en couche.</p>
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

  /* ---------- Battle « Simon » : question-réponse (solo contre MC Krash, ou versus) ----------
   * Chacun reprend de mémoire la phrase de l'autre puis ajoute sa réponse.
   * Une reprise ratée coûte un micro ; la phrase s'allonge tous les deux échanges. */
  // niveau : [nom, base du chrono (s), secondes par temps à écrire, BPM, taux d'erreur de MC Krash par temps]
  const LEVELS = { 1: ['Rookie', 10, 3, 88, 0.1], 2: ['Pro', 8, 2.2, 94, 0.06], 3: ['Légende', 6, 1.6, 100, 0.035] };
  const LIVES = 3, MAX_TURNS = 14;
  const lenAt = turn => Math.min(8, 2 + Math.floor(turn / 2));
  const RULES = `
    <details class="rules" open>
      <summary>Règles : question-réponse façon Simon</summary>
      <ol>
        <li><b>Ouverture</b> : le premier joueur pose une phrase de 2 temps.</li>
        <li><b>Écoute</b> : la phrase de l'adversaire est jouée deux fois, texte affiché. Puis le texte se cache.</li>
        <li><b>Reprise + réponse</b> : tu tapes la phrase <b>de mémoire</b>, à l'identique, puis tu <b>ajoutes ta réponse</b> de même longueur. Ta réponse est ce que l'autre devra reprendre.</li>
        <li><b>Micros</b> : chaque joueur a ${LIVES} micros. Une reprise avec au moins une erreur coûte 1 micro. C'est le <b>son</b> qui compte : <code>B</code> = <code>Boum</code>, <code>t</code> = <code>ts</code>. Seuls les accents (MAJUSCULES) comptent, pas les ghost notes.</li>
        <li><b>Montée</b> : tous les deux échanges, la phrase gagne un temps (2 → 8).</li>
        <li><b>Victoire</b> : sans micro, tu perds. Si personne ne tombe, celui qui a le plus de micros gagne. Égalité : les juges départagent au style.</li>
      </ol>
      <p><b>Stratégie</b> : pose une réponse dure à retenir (contractions, accents, silences placés), mais que tu arrives à écrire avant la fin du chrono. Une réponse plus courte est complétée par des silences, une plus longue est coupée.</p>
      <h3>Les juges (style, pour le départage)</h3>
      <ul>
        <li><b>DJ Trame · Technique</b> : techniques 45 % (chops, flares, roulements, accords, échos, effets), variété d'instruments 30 %, densité de sons 25 %.</li>
        <li><b>Lady Bulle · Groove</b> : kick sur le 1 et caisse sur les temps 2 et 4 (40 %), syncopes 35 %, nuances ghost/normal/accent 25 %.</li>
        <li><b>Grand Tag · Vitesse</b> : temps restant au chrono 60 %, ambition de la ligne 40 %.</li>
      </ul>
      <p>Chaque juge note la réponse sur 10. Une réponse trop courte ou mal orthographiée (syllabes inconnues) fait baisser toutes les notes.</p>
    </details>`;
  function battle(kind) {
    show(true);
    const cpu = kind === 'battle';
    const cur = { need: 0, L: 0 };
    panel.innerHTML = `
      <div class="vs">
        <div class="p"><span id="n0">${cpu ? 'Toi' : 'Joueur 1'}</span><span class="dots mics" id="d0"></span></div>
        <div class="x">VS</div>
        <div class="p"><span id="n1">${cpu ? 'MC Krash' : 'Joueur 2'}</span><span class="dots mics" id="d1"></span></div>
      </div>
      ${RULES}
      <div class="row" id="setup">
        ${cpu ? `<select id="lvl" class="btn y" aria-label="Niveau"><option value="1">Rookie</option><option value="2" selected>Pro</option><option value="3">Légende</option></select>`
              : `<input class="line" id="nm0" value="Joueur 1" aria-label="Nom joueur 1" style="max-width:200px;min-height:44px">
                 <input class="line" id="nm1" value="Joueur 2" aria-label="Nom joueur 2" style="max-width:200px;min-height:44px">
                 <select id="chrono" class="btn y" aria-label="Chrono"><option value="2">Avec chrono</option><option value="0">Sans chrono (libre)</option></select>`}
        <button class="btn go" id="start" type="button">Lancer la battle !</button>
      </div>
      <div class="say"><span class="who" id="who">…</span><span id="said">${cpu ? 'MC Krash ouvre : écoute, reprends, réponds.' : 'Joueur 1 ouvre. Pendant que l\'autre écrit, on détourne les yeux !'}</span></div>
      <div class="row"><span class="cartouche" id="phase">En attente</span><span class="cartouche alt" id="need" hidden></span></div>
      <div class="timer"><i id="bar"></i></div>
      <div id="ed"></div>
      <div class="row dropbar"><button class="btn go" id="drop" type="button" disabled>DROP ! (Entrée)</button>
        <span class="cartouche" id="secs">–</span>
        <button class="btn y" id="keep" type="button" hidden>Sauver ma dernière ligne</button></div>
      <div id="cmp"></div>
      <div class="cards" id="cards"></div><div class="total" id="total"></div>`;
    let submit = null;
    const ed = editor($('#ed'), {
      onEnter: () => submit && submit(),
      cellClass: i => i < cur.need ? 'rep' : i < cur.need + cur.L ? 'ans' : 'over',
      onChange: p => {
        if (!cur.L) return;
        const n = p.steps.length;
        $('#need').textContent = (cur.need ? `Reprise ${Math.min(n, cur.need)}/${cur.need} · ` : '') + `Réponse ${Math.max(0, Math.min(n - cur.need, cur.L))}/${cur.L}`;
      },
    });
    ed.enable(false);
    $('#drop').onclick = () => submit && submit();
    $('#start').onclick = () => run(kind, ed, f => { submit = f; }, cur);
    [0, 1].forEach(p => setMics(p, LIVES));
    say(cpu ? 'Lis les règles, choisis ton niveau et lance la battle.' : 'Entrez vos noms et lancez la battle.');
  }
  function setMics(p, n) {
    $('#d' + p).innerHTML = Array.from({ length: LIVES }, (_, i) => `<i class="${i < n ? 'w' : ''}"></i>`).join('');
    $('#d' + p).setAttribute('aria-label', n + ' micros');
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

  const blank = () => ({ raw: '.', events: [], meta: {} });
  const hideLine = n => Array.from({ length: n }, () => '?').join(' ');
  function showCompare(target, got, ok) {
    const row = (steps, mark) => steps.map((s, i) => `<span class="${mark ? (ok[i] ? 'ok' : 'ko') : ''}">${esc(s ? s.raw : '∅')}</span>`).join('');
    const errs = ok.filter(x => !x).length;
    $('#cmp').innerHTML = `<div class="cmp">
      <div><b>Phrase à reprendre</b><div class="toks">${row(target, false)}</div></div>
      <div><b>Reprise</b><div class="toks">${row(target.map((_, i) => got[i]), true)}</div></div>
      <p class="${errs ? 'bad' : 'good'}">${errs ? `${errs} erreur${errs > 1 ? 's' : ''} : −1 micro` : 'Reprise parfaite !'}</p></div>`;
  }

  async function run(kind, ed, setSubmit, cur) {
    A.init();
    const id = ++state.run, alive = () => id === state.run && state.mode === kind;
    const cpu = kind === 'battle';
    const lvlKey = cpu ? +$('#lvl').value : 2;
    const lvl = LEVELS[lvlKey];
    const timed = cpu || $('#chrono').value !== '0';
    const names = cpu ? ['Toi', 'MC Krash'] : [$('#nm0').value.trim() || 'Joueur 1', $('#nm1').value.trim() || 'Joueur 2'];
    $('#n0').textContent = names[0]; $('#n1').textContent = names[1];
    $('#setup').hidden = true; $('#keep').hidden = true;
    $('.rules').open = false;
    const lives = [LIVES, LIVES], style = [0, 0];
    [0, 1].forEach(p => setMics(p, LIVES));
    const playLine = (steps, who, passes) => player.play({ steps }, { bpm: () => lvl[3], loop: () => false, passes, onEvent: e => onHit(e, who) });
    let target = null; // la réponse que le prochain joueur doit reprendre
    let who = cpu ? 1 : 0;
    for (let turn = 0; turn < MAX_TURNS && lives[0] > 0 && lives[1] > 0; turn++, who = 1 - who) {
      const L = lenAt(turn), need = target ? target.length : 0;
      $('#cmp').innerHTML = ''; $('#cards').innerHTML = ''; $('#total').textContent = '';
      $('#who').textContent = names[who];
      $('#phase').textContent = `Échange ${turn + 1} · ${names[who]} · réponse de ${L} temps`;

      // 1. Écoute de la phrase à reprendre (texte visible), puis on la cache.
      if (target && !(cpu && who === 1)) {
        $('#said').textContent = 'À reprendre : ' + target.map(s => s.raw).join(' ');
        say(`${names[who]}, écoute bien…`);
        await playLine(target, 1 - who, 2);
        if (!alive()) return;
        $('#said').textContent = 'À reprendre : ' + hideLine(need) + `  — puis ta réponse de ${L} temps`;
      }

      // 2. Écriture : reprise + réponse.
      let line, timeUsed;
      const limit = timed ? Math.round(lvl[1] + (need + L) * lvl[2]) : 0;
      if (cpu && who === 1) {
        $('#said').textContent = '…';
        say('MC Krash réfléchit…'); await wait(900);
        if (!alive()) return;
        const err = lvl[4] * (1 + need / 8);
        line = (target ? B.cpuCopy(target, err, lvlKey) : []).concat(B.cpuAnswer(L, lvlKey)).join(' ');
        timeUsed = limit * rnd(0.3, 0.8);
      } else {
        cur.need = need; cur.L = L; $('#need').hidden = false;
        ed.set('');
        say(need ? `${names[who]} : reprends les ${need} temps puis ajoute ${L} temps. DROP !` : `${names[who]} : ouvre avec ${L} temps. DROP !`);
        ({ line, timeUsed } = await human(ed, setSubmit, limit, alive));
        if (!alive()) return;
        cur.L = 0; $('#need').hidden = true;
        if (line) {
          const name = `${names[who]} · battle du ${stamp()}`, kept = line;
          $('#keep').hidden = false;
          $('#keep').onclick = () => { if (lib.add(name, kept)) { burst('SAUVÉ !'); say('Ligne sauvée : retrouve-la dans le Studio, « Mes lignes ».'); } };
        }
      }

      // 3. On découpe : reprise | réponse (complétée de silences ou coupée à L temps).
      const parsed = B.parseLine(line);
      const rep = parsed.steps.slice(0, need);
      const ans = parsed.steps.slice(need, need + L);
      while (ans.length < L) ans.push(blank());
      $('#said').textContent = line || '(silence gênant…)';
      say(`Au mic : ${names[who]} !`);
      await playLine(rep.concat(ans), who, 1);
      if (!alive()) return;

      // 4. Verdict de la reprise : le cœur de la battle.
      if (target) {
        const ok = B.compare(target, rep);
        showCompare(target, rep, ok);
        if (ok.every(Boolean)) burst('PARFAIT !');
        else { lives[who]--; setMics(who, lives[who]); burst(lives[who] ? 'RATÉ ! −1 MICRO' : 'KO !'); }
        await wait(1600);
        if (!alive()) return;
      }

      // 5. Les juges notent le style de la réponse (décor + départage).
      const j = B.judge({ steps: ans, errors: parsed.errors, text: line }, { timeUsed, timeLimit: limit, minLen: L });
      style[who] += j.total;
      $('#cards').innerHTML = j.cards.map(c => `<div class="card"><div class="j">${c.judge} · ${c.topic}</div><div class="n">${c.score.toFixed(1)}</div>
        <small>${esc(c.comment)}</small><ul class="crit">${c.parts.map(([n, v, w]) => `<li><span>${n} <em>${w} %</em></span><i style="width:${Math.round(v * 100)}%"></i></li>`).join('')}</ul></div>`).join('');
      $('#total').textContent = `Style de ${names[who]} : ${j.total} / 100 (cumul ${style[who]})`;
      target = ans;
      await wait(2400);
      if (!alive()) return;
    }

    const w = lives[0] !== lives[1] ? (lives[0] > lives[1] ? 0 : 1) : style[0] >= style[1] ? 0 : 1;
    const how = lives[0] !== lives[1] ? `${lives[w]} micro${lives[w] > 1 ? 's' : ''} contre ${lives[1 - w]}` : `égalité de micros, ${style[w]} points de style contre ${style[1 - w]}`;
    const msg = cpu ? (w === 0 ? 'VICTOIRE !' : 'DÉFAITE…') : `${names[w]} GAGNE !`;
    burst(msg); say(`${msg} ${how}.`);
    $('#phase').textContent = 'Battle terminée : ' + how;
    $('#said').textContent = `${names[w]} remporte la battle (${how}).`;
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

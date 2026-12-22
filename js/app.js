/* Ludothèque Arc-en-ciel — catalogue, navigation, réglages, installation hors ligne */
(function () {
  'use strict';
  var ui = LUDO.ui, S = LUDO.sound, store = LUDO.store;
  var catalog = document.getElementById('catalog'), gameScreen = document.getElementById('game-screen'), gameRoot = document.getElementById('game-root');
  var current = null;

  /* Titre arc-en-ciel lettre par lettre */
  var title = 'La Ludothèque Arc-en-ciel', colors = ['#ff5d5d', '#ff9f1c', '#ffd23f', '#3ecf6e', '#3fa9f5', '#9b5de5', '#f15bb5'];
  var h1 = document.querySelector('.title'), ci = 0;
  title.split('').forEach(function (ch, i) {
    var s = document.createElement('span');
    s.textContent = ch === ' ' ? '\u00a0' : ch;
    if (ch !== ' ') { s.style.color = colors[ci % colors.length]; ci++; }
    s.style.animationDelay = (i * 0.06) + 's';
    s.setAttribute('aria-hidden', 'true');
    h1.appendChild(s);
  });

  /* Décor : étincelles et bulles */
  var sp = document.querySelector('.sparkles'), bb = document.querySelector('.bubbles');
  for (var i = 0; i < 18; i++) { var e = document.createElement('i'); e.textContent = ['✦', '★', '✧', '❤'][i % 4]; e.style.left = (Math.random() * 100) + '%'; e.style.top = (Math.random() * 90) + '%'; e.style.color = colors[i % colors.length]; e.style.animationDelay = (Math.random() * 3) + 's'; e.style.fontSize = (10 + Math.random() * 16) + 'px'; sp.appendChild(e); }
  for (i = 0; i < 12; i++) { var b = document.createElement('i'); b.style.left = (Math.random() * 100) + '%'; var sz = 12 + Math.random() * 34; b.style.width = b.style.height = sz + 'px'; b.style.animationDuration = (9 + Math.random() * 10) + 's'; b.style.animationDelay = (-Math.random() * 15) + 's'; bb.appendChild(b); }

  /* Illustrations des cartes (SVG originaux) */
  var ART = {
    'tranche-fruits': '<svg viewBox="0 0 120 90"><g class="wobble"><path d="M20 50 A40 40 0 0 0 100 50 Z" fill="#35a548"/><path d="M25 50 A35 35 0 0 0 95 50 Z" fill="#fff3d6"/><path d="M29 50 A31 31 0 0 0 91 50 Z" fill="#ff4d5e"/><g fill="#2b1a12"><ellipse cx="45" cy="60" rx="2" ry="3.5"/><ellipse cx="60" cy="68" rx="2" ry="3.5"/><ellipse cx="75" cy="60" rx="2" ry="3.5"/><ellipse cx="52" cy="57" rx="2" ry="3.5"/><ellipse cx="68" cy="57" rx="2" ry="3.5"/></g></g><path class="blade" d="M8 78 L112 14" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="96" cy="72" r="9" fill="#ff9a1f"/><circle cx="20" cy="22" r="8" fill="#ee3a44"/></svg>',
    'croque-corde': '<svg viewBox="0 0 120 90"><circle cx="60" cy="6" r="5" fill="#e0a420"/><path class="swing" d="M60 6 L60 34" stroke="#8a5a2b" stroke-width="4"/><g class="swing"><circle cx="60" cy="40" r="9" fill="#ff4f81" stroke="#c2185b" stroke-width="2"/><path d="M51 40 l-8 -6 v12 z M69 40 l8 -6 v12 z" fill="#ff5d8f"/></g><g class="bob"><path d="M42 62 l-6 -14 l12 8 z M78 62 l6 -14 l-12 8 z" fill="#ffd23f"/><ellipse cx="60" cy="72" rx="24" ry="17" fill="#ff7a3d"/><circle cx="52" cy="66" r="5" fill="#fff"/><circle cx="68" cy="66" r="5" fill="#fff"/><circle cx="53" cy="65" r="2.4" fill="#2b1640"/><circle cx="67" cy="65" r="2.4" fill="#2b1640"/><ellipse cx="60" cy="77" rx="8" ry="5" fill="#8a1538"/></g></svg>',
    'glou-glou': '<svg viewBox="0 0 120 90"><rect x="0" y="0" width="120" height="90" rx="12" fill="#a86b3c"/><path d="M30 0 v30 q0 18 18 18 h30 q14 0 14 14 v28 h-16 v-26 h-30 q-30 0 -30 -30 v-34 z" fill="#4a2c5e"/><g class="drip"><circle cx="38" cy="16" r="6" fill="#3fa9f5"/><circle cx="44" cy="30" r="6" fill="#3fa9f5"/><circle cx="56" cy="40" r="6" fill="#3fa9f5"/><circle cx="70" cy="42" r="6" fill="#3fa9f5"/><circle cx="82" cy="56" r="6" fill="#3fa9f5"/></g><g class="bob"><ellipse cx="96" cy="22" rx="11" ry="7" fill="#ffd43b"/><circle cx="102" cy="14" r="6" fill="#ffd43b"/><path d="M107 14 l6 2 l-6 2z" fill="#ff922b"/><circle cx="104" cy="12" r="1.3" fill="#222"/></g></svg>'
  };

  function renderCards() {
    var wrap = document.getElementById('cards'); wrap.innerHTML = '';
    LUDO.games.forEach(function (g, i) {
      var card = document.createElement('button');
      card.type = 'button'; card.className = 'card';
      card.style.setProperty('--c1', g.colors[0]); card.style.setProperty('--c2', g.colors[1]); card.style.setProperty('--d', (0.15 + i * 0.12) + 's');
      card.innerHTML = '<span class="card-art">' + (ART[g.id] || '') + '</span><span class="card-name">' + g.name + '</span><span class="card-tag">' + g.tagline + '</span><span class="card-prog">' + (g.progress ? g.progress(store.game(g.id)) : '') + '</span>';
      card.addEventListener('click', function () { S.play('click'); openGame(g); });
      wrap.appendChild(card);
    });
    var soon = document.createElement('div');
    soon.className = 'card soon'; soon.style.setProperty('--d', (0.15 + LUDO.games.length * 0.12) + 's');
    soon.innerHTML = '<span class="card-art soon-art">🎁</span><span class="card-name">Bientôt…</span><span class="card-tag">D\'autres jeux arrivent dans la ludothèque !</span>';
    wrap.appendChild(soon);
  }

  /* Blocage en portrait (téléphones) et quand l'appli est en arrière-plan */
  var portraitMQ = window.matchMedia('(orientation: portrait) and (pointer: coarse)');
  function updateBlocked() {
    var portrait = portraitMQ.matches;
    LUDO.blocked = !!current && (portrait || document.hidden);
    gameScreen.classList.toggle('need-rotate', !!current && portrait);
  }
  if (portraitMQ.addEventListener) portraitMQ.addEventListener('change', updateBlocked); else if (portraitMQ.addListener) portraitMQ.addListener(updateBlocked);
  document.addEventListener('visibilitychange', updateBlocked);
  window.addEventListener('resize', updateBlocked);

  function openGame(g) {
    catalog.classList.remove('active'); gameScreen.classList.add('active');
    gameRoot.innerHTML = ''; gameRoot.className = 'game-' + g.id;
    tryLandscape();
    var api = {
      store: store.game(g.id),
      save: function () { store.save(); },
      exit: closeGame
    };
    current = g.start(gameRoot, api);
    updateBlocked();
    history.pushState({ game: g.id }, '');
  }
  function closeGame(fromPop) {
    if (current && current.destroy) current.destroy();
    current = null; gameRoot.innerHTML = '';
    gameScreen.classList.remove('active', 'need-rotate'); catalog.classList.add('active');
    LUDO.blocked = false;
    renderCards();
    if (fromPop !== true && history.state && history.state.game) history.back();
  }
  window.addEventListener('popstate', function () { if (current) closeGame(true); });

  function tryLandscape() {
    // Android : passe en plein écran et verrouille le paysage quand c'est possible (iPhone : message « tourne ton téléphone »)
    try {
      var standalone = window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches;
      var el = document.documentElement;
      if (!standalone && el.requestFullscreen && window.matchMedia('(pointer: coarse)').matches && !/iPhone|iPad|iPod/.test(navigator.userAgent)) {
        el.requestFullscreen({ navigationUI: 'hide' }).then(lock).catch(function () {});
      } else lock();
    } catch (e) {}
    function lock() { try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {}); } catch (e) {} }
  }

  /* Son */
  var soundBtn = document.getElementById('btn-sound');
  function refreshSound() { soundBtn.textContent = S.isOn() ? '🔊' : '🔇'; soundBtn.setAttribute('aria-label', S.isOn() ? 'Couper le son' : 'Activer le son'); }
  soundBtn.addEventListener('click', function () { S.set(!S.isOn()); refreshSound(); });
  refreshSound();

  /* Réglages et sauvegarde */
  var fileInput = document.getElementById('import-file');
  document.getElementById('btn-settings').addEventListener('click', function () {
    S.play('click');
    var body = ui.el('div', 'settings');
    var saved = store.data.savedAt ? new Date(store.data.savedAt).toLocaleString('fr-FR') : 'pas encore';
    body.innerHTML = '<p>La progression est enregistrée automatiquement sur cet appareil (dernière sauvegarde : <b>' + saved + '</b>).</p>' +
      '<p>Pour la garder en lieu sûr ou la transférer sur un autre téléphone, exporte-la dans un fichier, puis importe ce fichier sur l\'autre appareil.</p>';
    var row = ui.el('div', 'settings-row');
    row.appendChild(ui.button('💾 Exporter la sauvegarde', 'primary', function () { store.exportFile(); }));
    row.appendChild(ui.button('📂 Importer une sauvegarde', 'secondary', function () { fileInput.value = ''; fileInput.click(); }));
    body.appendChild(row);
    var row2 = ui.el('div', 'settings-row');
    row2.appendChild(ui.button('🗑️ Tout effacer', 'danger', function () {
      if (confirm('Effacer toute la progression de tous les jeux ?')) { store.reset(); renderCards(); p.close(); ui.toast(document.body, 'Progression effacée'); }
    }));
    body.appendChild(row2);
    body.appendChild(ui.el('p', 'small', 'Astuce : ajoute la ludothèque à l\'écran d\'accueil pour jouer même sans connexion.'));
    var p = ui.panel(document.body, { title: '⚙️ Réglages', body: body, cls: 'theme-settings', buttons: [{ label: 'Fermer', cls: 'primary' }] });
  });
  fileInput.addEventListener('change', function () {
    var f = fileInput.files && fileInput.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try { store.importText(String(r.result)); refreshSound(); renderCards(); document.querySelectorAll('.overlay').forEach(function (o) { o.remove(); }); ui.toast(document.body, '✅ Sauvegarde importée !'); }
      catch (e) { ui.toast(document.body, '❌ Ce fichier n\'est pas une sauvegarde de la ludothèque.'); }
    };
    r.readAsText(f);
  });

  /* Empêche le zoom par pincement / double appui sur iOS */
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  var lastTouch = 0;
  document.addEventListener('touchend', function (e) { var n = Date.now(); if (n - lastTouch < 300 && e.target.tagName !== 'BUTTON') e.preventDefault(); lastTouch = n; }, { passive: false });

  /* Mode hors ligne */
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }

  renderCards();
})();

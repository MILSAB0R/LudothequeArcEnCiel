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
  for (var i = 0; i < 8; i++) { var e = document.createElement('i'); e.textContent = ['✦', '★', '✧', '❤'][i % 4]; e.style.left = (Math.random() * 100) + '%'; e.style.top = (Math.random() * 90) + '%'; e.style.color = colors[i % colors.length]; e.style.animationDelay = (Math.random() * 3) + 's'; e.style.fontSize = (10 + Math.random() * 16) + 'px'; sp.appendChild(e); }
  for (i = 0; i < 5; i++) { var b = document.createElement('i'); b.style.left = (Math.random() * 100) + '%'; var sz = 12 + Math.random() * 34; b.style.width = b.style.height = sz + 'px'; b.style.animationDuration = (9 + Math.random() * 10) + 's'; b.style.animationDelay = (-Math.random() * 15) + 's'; bb.appendChild(b); }

  /* Illustrations des cartes (SVG originaux) */
  var ART = {
    'tranche-fruits': '<svg viewBox="0 0 120 90"><g class="wobble"><path d="M20 50 A40 40 0 0 0 100 50 Z" fill="#35a548"/><path d="M25 50 A35 35 0 0 0 95 50 Z" fill="#fff3d6"/><path d="M29 50 A31 31 0 0 0 91 50 Z" fill="#ff4d5e"/><g fill="#2b1a12"><ellipse cx="45" cy="60" rx="2" ry="3.5"/><ellipse cx="60" cy="68" rx="2" ry="3.5"/><ellipse cx="75" cy="60" rx="2" ry="3.5"/><ellipse cx="52" cy="57" rx="2" ry="3.5"/><ellipse cx="68" cy="57" rx="2" ry="3.5"/></g></g><path class="blade" d="M8 78 L112 14" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="96" cy="72" r="9" fill="#ff9a1f"/><circle cx="20" cy="22" r="8" fill="#ee3a44"/></svg>',
    'croque-corde': '<svg viewBox="0 0 120 90"><circle cx="60" cy="6" r="5" fill="#e0a420"/><path class="swing" d="M60 6 L60 34" stroke="#8a5a2b" stroke-width="4"/><g class="swing"><circle cx="60" cy="40" r="9" fill="#ff4f81" stroke="#c2185b" stroke-width="2"/><path d="M51 40 l-8 -6 v12 z M69 40 l8 -6 v12 z" fill="#ff5d8f"/></g><g class="bob"><path d="M42 62 l-6 -14 l12 8 z M78 62 l6 -14 l-12 8 z" fill="#ffd23f"/><ellipse cx="60" cy="72" rx="24" ry="17" fill="#ff7a3d"/><circle cx="52" cy="66" r="5" fill="#fff"/><circle cx="68" cy="66" r="5" fill="#fff"/><circle cx="53" cy="65" r="2.4" fill="#2b1640"/><circle cx="67" cy="65" r="2.4" fill="#2b1640"/><ellipse cx="60" cy="77" rx="8" ry="5" fill="#8a1538"/></g></svg>',
    'glou-glou': '<svg viewBox="0 0 120 90"><rect x="0" y="0" width="120" height="90" rx="12" fill="#a86b3c"/><path d="M30 0 v30 q0 18 18 18 h30 q14 0 14 14 v28 h-16 v-26 h-30 q-30 0 -30 -30 v-34 z" fill="#4a2c5e"/><g class="drip"><circle cx="38" cy="16" r="6" fill="#3fa9f5"/><circle cx="44" cy="30" r="6" fill="#3fa9f5"/><circle cx="56" cy="40" r="6" fill="#3fa9f5"/><circle cx="70" cy="42" r="6" fill="#3fa9f5"/><circle cx="82" cy="56" r="6" fill="#3fa9f5"/></g><g class="bob"><ellipse cx="96" cy="22" rx="11" ry="7" fill="#ffd43b"/><circle cx="102" cy="14" r="6" fill="#ffd43b"/><path d="M107 14 l6 2 l-6 2z" fill="#ff922b"/><circle cx="104" cy="12" r="1.3" fill="#222"/></g></svg>',
      'cuisine-folle': '<svg viewBox="0 0 120 90"><rect x="0" y="62" width="120" height="28" fill="#ffd8a8"/><rect x="0" y="58" width="120" height="6" fill="#e8590c"/><g class="steam" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M42 30 q-6 -8 0 -16 q6 -8 0 -14"/><path d="M60 28 q-6 -8 0 -16 q6 -8 0 -14"/><path d="M78 30 q-6 -8 0 -16 q6 -8 0 -14"/></g><path d="M28 40 h64 v18 q0 12 -12 12 h-40 q-12 0 -12 -12 z" fill="#4dabf7" stroke="#1864ab" stroke-width="3"/><rect x="22" y="36" width="76" height="8" rx="4" fill="#74c0fc" stroke="#1864ab" stroke-width="3"/><g class="hopper"><circle cx="60" cy="26" r="9" fill="#ff6b6b" stroke="#c92a2a" stroke-width="2"/><path d="M56 18 l4 -5 l4 5" fill="#51cf66"/></g></svg>',
      'traverse-tout': '<svg viewBox="0 0 120 90"><rect width="120" height="30" fill="#8ce99a"/><rect y="30" width="120" height="30" fill="#5c5f66"/><rect y="43" width="120" height="4" fill="#fff" stroke-dasharray="10 8" /><rect y="60" width="120" height="30" fill="#74c0fc"/><g class="car"><rect x="0" y="34" width="34" height="16" rx="3" fill="#ff6b6b"/><rect x="6" y="28" width="20" height="10" rx="2" fill="#ffc9c9"/></g><g class="log"><rect x="0" y="68" width="46" height="14" rx="5" fill="#a0673a"/></g><g class="hopper"><rect x="52" y="8" width="18" height="16" rx="2" fill="#fff" stroke="#adb5bd" stroke-width="1.5"/><rect x="54" y="-2" width="4" height="12" rx="1" fill="#fff" stroke="#adb5bd" stroke-width="1"/><rect x="63" y="-2" width="4" height="12" rx="1" fill="#fff" stroke="#adb5bd" stroke-width="1"/><rect x="56" y="13" width="3" height="3" fill="#222"/><rect x="63" y="13" width="3" height="3" fill="#222"/></g></svg>',
      'village-pastel': '<svg viewBox="0 0 120 90"><rect width="120" height="90" fill="#74c0fc"/><g class="waves" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"><path d="M6 80 q6 -4 12 0 t12 0"/><path d="M80 76 q6 -4 12 0 t12 0"/><path d="M40 86 q6 -4 12 0 t12 0"/></g><path d="M14 70 L60 46 L106 70 L60 94 Z" fill="#ced4da"/><g stroke="#495057" stroke-width="1.5" stroke-linejoin="round"><path d="M30 64 v-24 l14 -7 v24 z" fill="#ffc9de"/><path d="M44 57 v-24 l14 7 v24 z" fill="#f783ac"/><path d="M28 41 l16 -18 l16 18 l-16 -8 z" fill="#e8590c"/><path d="M60 70 v-30 l14 -7 v30 z" fill="#d0ebff"/><path d="M74 63 v-30 l14 7 v30 z" fill="#74c0fc"/><path d="M58 41 l16 -20 l16 20 l-16 -8 z" fill="#c92a2a"/><path d="M46 78 v-14 l12 -6 v14 z" fill="#fff3bf"/><path d="M58 72 v-14 l12 6 v14 z" fill="#ffd43b"/><path d="M44 60 l14 -12 l14 12 l-14 -6 z" fill="#e8590c"/></g><g fill="#ffe066"><rect x="34" y="46" width="4" height="6"/><rect x="64" y="48" width="4" height="6"/><rect x="79" y="48" width="4" height="6"/></g></svg>'
    };

  /* Personnages qui font coucou au-dessus des cartes */
  var PEEK = {
    'tranche-fruits': '<svg viewBox="0 0 100 70"><g stroke="#2b1a12" stroke-width="3" stroke-linejoin="round"><path d="M14 64 A36 36 0 0 1 86 64 Z" fill="#35a548"/><path d="M20 64 A30 30 0 0 1 80 64 Z" fill="#fff3d6"/><path d="M25 64 A25 25 0 0 1 75 64 Z" fill="#ff4d5e"/></g><g fill="#2b1a12"><circle cx="42" cy="50" r="3.2"/><path d="M54 50 q4 -4 8 0" stroke="#2b1a12" stroke-width="3" fill="none"/><path d="M44 57 q6 5 12 0" stroke="#2b1a12" stroke-width="3" fill="none"/><ellipse cx="36" cy="60" rx="1.6" ry="2.6"/><ellipse cx="66" cy="60" rx="1.6" ry="2.6"/></g><circle cx="35" cy="55" r="3.5" fill="#ff9aa2"/><circle cx="66" cy="54" r="3.5" fill="#ff9aa2"/><g class="wave"><path d="M84 60 q8 -10 10 -22" stroke="#35a548" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="94" cy="36" r="6" fill="#35a548" stroke="#2b1a12" stroke-width="2.5"/></g><circle cx="10" cy="64" r="6" fill="#35a548" stroke="#2b1a12" stroke-width="2.5"/></svg>',
    'croque-corde': '<svg viewBox="0 0 100 70"><g stroke="#7a2f0c" stroke-width="3" stroke-linejoin="round"><path d="M30 26 l-8 -22 l16 12 z M70 26 l8 -22 l-16 12 z" fill="#ffd23f"/><ellipse cx="50" cy="52" rx="36" ry="32" fill="#ff7a3d"/></g><circle cx="38" cy="42" r="9" fill="#fff"/><circle cx="62" cy="42" r="9" fill="#fff"/><circle cx="40" cy="43" r="4.5" fill="#2b1640" class="blink"/><circle cx="60" cy="43" r="4.5" fill="#2b1640" class="blink"/><path d="M38 56 q12 12 24 0" fill="#8a1538"/><circle cx="26" cy="54" r="5" fill="#ff5d8f" opacity=".6"/><circle cx="74" cy="54" r="5" fill="#ff5d8f" opacity=".6"/><g class="wave"><path d="M84 58 q10 -8 10 -24" stroke="#ff7a3d" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="94" cy="32" r="7" fill="#ff7a3d" stroke="#7a2f0c" stroke-width="2.5"/></g><circle cx="12" cy="64" r="7" fill="#ff7a3d" stroke="#7a2f0c" stroke-width="2.5"/></svg>',
    'glou-glou': '<svg viewBox="0 0 100 70"><g fill="#ff8fc8" stroke="#c2255c" stroke-width="2"><ellipse cx="16" cy="34" rx="12" ry="5" transform="rotate(-30 16 34)"/><ellipse cx="13" cy="46" rx="12" ry="5"/><ellipse cx="17" cy="58" rx="12" ry="5" transform="rotate(25 17 58)"/><ellipse cx="84" cy="34" rx="12" ry="5" transform="rotate(30 84 34)"/><ellipse cx="87" cy="46" rx="12" ry="5"/></g><ellipse cx="50" cy="52" rx="32" ry="25" fill="#ffc2e2" stroke="#c2255c" stroke-width="3"/><circle cx="38" cy="46" r="4.5" fill="#2b1640" class="blink"/><circle cx="62" cy="46" r="4.5" fill="#2b1640" class="blink"/><path d="M42 56 q8 8 16 0" stroke="#c2255c" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="30" cy="56" r="4" fill="#ff5d8f" opacity=".5"/><circle cx="70" cy="56" r="4" fill="#ff5d8f" opacity=".5"/><g class="wave"><path d="M80 62 q8 -6 8 -18" stroke="#ffc2e2" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="88" cy="42" r="5.5" fill="#ffc2e2" stroke="#c2255c" stroke-width="2.5"/></g></svg>',
    'cuisine-folle': '<svg viewBox="0 0 100 70"><path d="M30 20 q-10 -16 6 -18 q6 -10 14 -2 q8 -8 14 2 q16 2 6 18 z" fill="#fff" stroke="#495057" stroke-width="3"/><rect x="30" y="18" width="40" height="8" fill="#fff" stroke="#495057" stroke-width="3"/><g stroke="#495057" stroke-width="3" stroke-linejoin="round"><path d="M24 40 l-6 -16 l16 8 z M76 40 l6 -16 l-16 8 z" fill="#adb5bd"/><ellipse cx="50" cy="50" rx="30" ry="24" fill="#ced4da"/></g><ellipse cx="50" cy="56" rx="14" ry="10" fill="#fff"/><circle cx="40" cy="44" r="4" fill="#2b1640" class="blink"/><circle cx="60" cy="44" r="4" fill="#2b1640" class="blink"/><path d="M47 52 l3 3 l3 -3 z" fill="#ff8fab"/><path d="M44 58 q6 5 12 0" stroke="#495057" stroke-width="2.5" fill="none"/><g stroke="#495057" stroke-width="1.5"><line x1="30" y1="54" x2="14" y2="52"/><line x1="30" y1="58" x2="15" y2="60"/><line x1="70" y1="54" x2="86" y2="52"/><line x1="70" y1="58" x2="85" y2="60"/></g><g class="wave"><path d="M80 66 q8 -8 8 -20" stroke="#ced4da" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="88" cy="44" r="6.5" fill="#fff" stroke="#495057" stroke-width="2.5"/></g></svg>',
    'traverse-tout': '<svg viewBox="0 0 100 70"><g stroke="#868e96" stroke-width="2.5"><rect class="ear" x="34" y="0" width="10" height="30" rx="3" fill="#fff"/><rect class="ear" x="56" y="0" width="10" height="30" rx="3" fill="#fff" style="animation-delay:-1s"/></g><rect x="37" y="6" width="4" height="20" fill="#ffc9de"/><rect x="59" y="6" width="4" height="20" fill="#ffc9de"/><rect x="22" y="26" width="56" height="44" rx="6" fill="#fff" stroke="#868e96" stroke-width="3"/><rect x="34" y="40" width="7" height="8" fill="#2b1640"/><rect x="59" y="40" width="7" height="8" fill="#2b1640"/><rect x="46" y="50" width="8" height="5" fill="#ff8fab"/><rect x="28" y="52" width="8" height="5" fill="#ffc9de"/><rect x="64" y="52" width="8" height="5" fill="#ffc9de"/><g class="wave"><rect x="82" y="34" width="9" height="26" rx="3" fill="#fff" stroke="#868e96" stroke-width="2.5"/></g></svg>',
    'village-pastel': '<svg viewBox="0 0 100 70"><path d="M26 20 q14 -10 30 -4" fill="#1c7ed6" stroke="#0b3d91" stroke-width="2"/><rect x="30" y="14" width="28" height="7" rx="3" fill="#fff" stroke="#0b3d91" stroke-width="2"/><ellipse cx="46" cy="44" rx="26" ry="24" fill="#fff" stroke="#495057" stroke-width="3"/><path d="M68 44 l18 6 l-18 6 z" fill="#ffa94d" stroke="#d9480f" stroke-width="2"/><circle cx="56" cy="38" r="4" fill="#2b1640" class="blink"/><circle cx="62" cy="48" r="3.5" fill="#ff8fab" opacity=".6"/><g class="wave"><path d="M20 52 q-16 -8 -16 -26 q10 6 20 18 z" fill="#dee2e6" stroke="#495057" stroke-width="2.5"/></g></svg>'
  };
  var HELLO = ['Coucou !', 'Viens jouer !', 'Salut !', 'Youpi !', 'On joue ?'];

  function renderCards() {
    var wrap = document.getElementById('cards'); wrap.innerHTML = '';
    LUDO.games.forEach(function (g, i) {
      var card = document.createElement('button');
      card.type = 'button'; card.className = 'card';
      card.style.setProperty('--c1', g.colors[0]); card.style.setProperty('--c2', g.colors[1]); card.style.setProperty('--d', (0.15 + i * 0.12) + 's');
      card.style.setProperty('--pd', (-i * 0.7) + 's');
      card.innerHTML = (PEEK[g.id] ? '<span class="peek">' + PEEK[g.id] + '</span><span class="say">' + HELLO[i % HELLO.length] + '</span>' : '') + '<span class="card-art">' + (ART[g.id] || '') + '</span><span class="card-name">' + g.name + '</span><span class="card-tag">' + g.tagline + '</span><span class="card-prog">' + (g.progress ? g.progress(store.game(g.id)) : '') + '</span>';
      card.addEventListener('click', function () { S.play('click'); openGame(g); });
      wrap.appendChild(card);
    });
    var soon = document.createElement('div');
    soon.className = 'card soon'; soon.style.setProperty('--d', (0.15 + LUDO.games.length * 0.12) + 's');
    soon.innerHTML = '<span class="card-art soon-art">🎁</span><span class="card-name">Bientôt…</span><span class="card-tag">D\'autres jeux arrivent dans la ludothèque !</span>';
    wrap.appendChild(soon);
  }


  /* ---------- V4 : défilement des cartes au doigt (même appli tournée) + flèches ---------- */
  var cardsEl = document.getElementById('cards');
  var arrowL = document.createElement('button'), arrowR = document.createElement('button');
  arrowL.type = arrowR.type = 'button';
  arrowL.className = 'scroll-btn left'; arrowR.className = 'scroll-btn right';
  arrowL.textContent = '◀'; arrowR.textContent = '▶';
  arrowL.setAttribute('aria-label', 'Jeux précédents'); arrowR.setAttribute('aria-label', 'Jeux suivants');
  catalog.appendChild(arrowL); catalog.appendChild(arrowR);
  var anim = 0;
  function maxScroll() { return Math.max(0, cardsEl.scrollWidth - cardsEl.clientWidth); }
  function updateArrows() {
    var m = maxScroll(), x = cardsEl.scrollLeft;
    var top = cardsEl.offsetTop + cardsEl.offsetHeight / 2 + 22;
    arrowL.style.top = arrowR.style.top = top + 'px';
    arrowL.classList.toggle('show', m > 4 && x > 4);
    arrowR.classList.toggle('show', m > 4 && x < m - 4);
  }
  function stopAnim() { if (anim) { cancelAnimationFrame(anim); anim = 0; } }
  function scrollToX(target) {
    stopAnim();
    var from = cardsEl.scrollLeft, to = Math.max(0, Math.min(maxScroll(), target)), t0 = performance.now(), dur = 380;
    function step(now) {
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      cardsEl.scrollLeft = from + (to - from) * e; updateArrows();
      anim = k < 1 ? requestAnimationFrame(step) : 0;
    }
    anim = requestAnimationFrame(step);
  }
  arrowL.addEventListener('click', function (e) { e.stopPropagation(); S.play('swoosh'); scrollToX(cardsEl.scrollLeft - cardsEl.clientWidth * 0.75); });
  arrowR.addEventListener('click', function (e) { e.stopPropagation(); S.play('swoosh'); scrollToX(cardsEl.scrollLeft + cardsEl.clientWidth * 0.75); });
  cardsEl.addEventListener('scroll', updateArrows, { passive: true });
  window.addEventListener('resize', function () { setTimeout(updateArrows, 60); });

  // Glissement géré par l'application : coordonnées converties si l'appli est tournée
  var drag = null, swallowClick = false;
  function useCustomDrag(e) { return e.pointerType === 'mouse' || LUDO.rotated; }
  cardsEl.addEventListener('pointerdown', function (e) {
    if (!useCustomDrag(e) || maxScroll() <= 0) return;
    stopAnim();
    var p = LUDO.toLocal(e.clientX, e.clientY);
    drag = { id: e.pointerId, x0: p.x, s0: cardsEl.scrollLeft, lastX: p.x, lastT: performance.now(), v: 0, moved: false };
  });
  cardsEl.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var p = LUDO.toLocal(e.clientX, e.clientY), now = performance.now();
    var dx = p.x - drag.x0;
    if (!drag.moved && Math.abs(dx) > 8) { drag.moved = true; try { cardsEl.setPointerCapture(e.pointerId); } catch (er) {} }
    if (!drag.moved) return;
    e.preventDefault();
    cardsEl.scrollLeft = drag.s0 - dx;
    var dt = Math.max(1, now - drag.lastT);
    drag.v = 0.7 * drag.v + 0.3 * ((p.x - drag.lastX) / dt);
    drag.lastX = p.x; drag.lastT = now;
    updateArrows();
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag; drag = null;
    if (!d.moved) return;
    swallowClick = true; setTimeout(function () { swallowClick = false; }, 60);
    var v = -d.v * 16; // pixels par image
    stopAnim();
    (function glide() {
      if (Math.abs(v) < 0.4) { anim = 0; return; }
      cardsEl.scrollLeft += v; v *= 0.94; updateArrows();
      var x = cardsEl.scrollLeft; if (x <= 0 || x >= maxScroll()) { anim = 0; return; }
      anim = requestAnimationFrame(glide);
    })();
  }
  cardsEl.addEventListener('pointerup', endDrag);
  cardsEl.addEventListener('pointercancel', endDrag);
  cardsEl.addEventListener('click', function (e) { if (swallowClick) { e.stopPropagation(); e.preventDefault(); } }, true);
  var renderCardsBase = renderCards;
  renderCards = function () { renderCardsBase(); setTimeout(updateArrows, 30); setTimeout(updateArrows, 900); };

  /* Blocage en portrait (téléphones) et quand l'appli est en arrière-plan */
  var portraitMQ = window.matchMedia('(orientation: portrait) and (pointer: coarse)');
  function updateBlocked() {
    var portrait = portraitMQ.matches && !LUDO.forceLandscape; // V3 : l'appli se tourne toute seule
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

  /* De temps en temps, un personnage dit coucou */
  setInterval(function () {
    if (!catalog.classList.contains('active')) return;
    var cards = document.querySelectorAll('.card:not(.soon)'); if (!cards.length) return;
    var c = cards[Math.floor(Math.random() * cards.length)], say = c.querySelector('.say');
    if (say) say.textContent = HELLO[Math.floor(Math.random() * HELLO.length)];
    c.classList.add('talk'); setTimeout(function () { c.classList.remove('talk'); }, 1800);
  }, 2600);

  renderCards();
})();

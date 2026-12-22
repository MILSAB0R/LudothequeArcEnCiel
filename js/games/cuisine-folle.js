/* Cuisine Folle — prépare des plats rigolos pour des clients gourmands (inspiré de Toca Kitchen 2) */
(function () {
  'use strict';
  var ui = LUDO.ui, D = LUDO.draw, S = LUDO.sound;
  var W = 960, H = 540;

  /* ---------- Ingrédients ---------- */
  var ING = {
    tomate: { nom: 'Tomate', c: '#ff4b3e', c2: '#c92a2a' }, carotte: { nom: 'Carotte', c: '#ff922b', c2: '#d9480f' },
    salade: { nom: 'Salade', c: '#8ce99a', c2: '#2b8a3e' }, brocoli: { nom: 'Brocoli', c: '#40c057', c2: '#2b8a3e' },
    champignon: { nom: 'Champignon', c: '#e9d8c4', c2: '#a0785a' }, oeuf: { nom: 'Œuf', c: '#fff9ec', c2: '#ffd43b' },
    fromage: { nom: 'Fromage', c: '#ffd43b', c2: '#f08c00' }, pain: { nom: 'Pain', c: '#e8a85c', c2: '#a0612b' },
    poisson: { nom: 'Poisson', c: '#74c0fc', c2: '#1c7ed6' }, steak: { nom: 'Steak', c: '#e8596b', c2: '#a61e4d' },
    banane: { nom: 'Banane', c: '#ffe066', c2: '#f59f00' }, fraise: { nom: 'Fraise', c: '#ff2d55', c2: '#c2185b' }
  };
  var FRIDGE = ['tomate', 'carotte', 'salade', 'brocoli', 'champignon', 'oeuf', 'fromage', 'pain', 'poisson', 'steak', 'banane', 'fraise'];

  /* ---------- Clients ---------- */
  var CUSTOMERS = [
    { id: 'bruno', nom: 'Bruno l\'ours', kind: 'ours', fur: '#a5703f', fur2: '#7a4b23', shirt: '#4dabf7', bg: '#d0ebff',
      likes: { fraise: 1, banane: 1, poisson: 1, pain: 1, steak: 1, brocoli: -2, champignon: -1 },
      favs: [['fraise-mixé', 'Fraise mixée', 'Un fruit rouge… tout liquide !'], ['poisson-bouilli', 'Poisson bouilli', 'Il nage, puis il plonge dans la casserole.'], ['pain-frit', 'Pain frit', 'Du pain tout doré à la poêle.']] },
    { id: 'mimi', nom: 'Mimi la chatte', kind: 'chat', fur: '#ced4da', fur2: '#868e96', shirt: '#f783ac', bg: '#ffdeeb',
      likes: { poisson: 2, oeuf: 1, fromage: 1, steak: 1, salade: -2, carotte: -1, banane: -1 },
      favs: [['poisson-frit', 'Poisson frit', 'Ce qui nage… à la poêle !'], ['oeuf-bouilli', 'Œuf dur', 'Un œuf qui prend un bain chaud.'], ['fromage-coupé', 'Fromage en morceaux', 'Du jaune coupé en petits bouts.']] },
    { id: 'rex', nom: 'Rex le dino', kind: 'dino', fur: '#69db7c', fur2: '#2b8a3e', shirt: '#ffd43b', bg: '#d3f9d8',
      likes: { salade: 1, brocoli: 1, carotte: 1, tomate: 1, champignon: 1, steak: -2, poisson: -2 },
      favs: [['salade-coupé', 'Salade coupée', 'Des feuilles vertes coupées en morceaux.'], ['brocoli-bouilli', 'Brocoli bouilli', 'Un petit arbre dans la casserole.'], ['carotte-frit', 'Frites de carotte', 'Une carotte toute dorée à la poêle.']] },
    { id: 'lola', nom: 'Lola la lapine', kind: 'lapin', fur: '#fff0f6', fur2: '#e599b4', shirt: '#9775fa', bg: '#e5dbff',
      likes: { carotte: 2, salade: 1, fraise: 1, banane: 1, poisson: -2, steak: -2, oeuf: -1 },
      favs: [['carotte', 'Carotte croquante', 'Toute simple, sans rien faire !'], ['carotte-mixé', 'Jus de carotte', 'Une carotte… dans le mixeur !'], ['banane-coupé', 'Rondelles de banane', 'Un fruit jaune coupé.']] }
  ];
  var COOK_NAME = { bouilli: 'bouilli', frit: 'frit', micro: 'au micro-ondes' };

  function sig(it) {
    var s = it.ing;
    if (it.burnt) return s + '-brûlé';
    if (it.cut) s += '-coupé';
    if (it.cook) s += '-' + it.cook;
    if (it.mix) s += '-mixé';
    return s;
  }
  /* V3 : les goûts dépendent de l'ingrédient ET de sa préparation.
     « J'adore !!! » est réservé aux 3 plats préférés exacts de chaque client. */
  var PROTEINES = { poisson: 1, steak: 1, oeuf: 1 };
  var FRUITS = { fraise: 1, banane: 1 };
  var PREP = {
    bruno: { frit: 1, mix: 1, micro: -1 },
    mimi: { bouilli: 1, frit: 1, mix: -2, micro: -1 },
    rex: { cru: 1, cut: 1, frit: -1, micro: -1 },
    lola: { cru: 1, mix: 1, bouilli: -1, frit: -2, micro: -1 }
  };
  function judge(cust, it) {
    var key = sig(it);
    for (var i = 0; i < cust.favs.length; i++) if (cust.favs[i][0] === key) return { r: 'adore', fav: i };
    if (it.burnt) return cust.kind === 'dino' ? { r: 'aime', why: 'Croustillant !' } : { r: 'beurk', why: 'C\'est brûlé !' };
    var cru = !it.cook;
    if (cru && PROTEINES[it.ing]) {
      if (cust.id === 'bruno' && it.ing === 'poisson') return { r: 'bof', why: 'Comme à la rivière…' };
      return { r: 'beurk', why: 'C\'est tout cru !' };
    }
    var base = cust.likes[it.ing] || 0;
    if (base <= -2) return { r: 'beurk', why: 'Je n\'en mange pas !' };
    var pr = PREP[cust.id] || {}, sc = base, why = null;
    if (cru) sc += pr.cru || 0; else sc += pr[it.cook] || 0;
    if (it.mix) sc += pr.mix || 0;
    if (it.cut) sc += pr.cut || 0;
    if (!cru && (FRUITS[it.ing] || it.ing === 'salade')) { sc -= 2; why = it.ing === 'salade' ? 'Salade cuite ?!' : 'Un fruit cuit ?!'; }
    if (it.cook === 'micro' && !why) why = 'Tout mou…';
    if (sc >= 1) return { r: 'aime' };
    if (sc > -1) return { r: 'bof', why: why };
    return { r: 'beurk', why: why };
  }

  /* ---------- Dessin des ingrédients (mis en cache par état) ---------- */
  var cache = {};
  function rawIng(c, ing, s) {
    var d = ING[ing];
    c.lineWidth = 2.5 * s; c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineJoin = 'round';
    switch (ing) {
      case 'tomate': c.fillStyle = d.c; c.beginPath(); c.ellipse(0, 4 * s, 24 * s, 21 * s, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#2f9e44'; c.beginPath(); for (var i = 0; i < 5; i++) { var a = i * 1.256 - 1.57; c.lineTo(Math.cos(a) * 10 * s, -14 * s + Math.sin(a) * 5 * s); c.lineTo(Math.cos(a + 0.6) * 3 * s, -14 * s + Math.sin(a + 0.6) * 2 * s); } c.fill(); break;
      case 'carotte': c.fillStyle = d.c; c.beginPath(); c.moveTo(-10 * s, -12 * s); c.quadraticCurveTo(0, -18 * s, 10 * s, -12 * s); c.lineTo(2 * s, 26 * s); c.quadraticCurveTo(0, 30 * s, -2 * s, 26 * s); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#d9480f'; c.beginPath(); c.moveTo(-5 * s, 0); c.lineTo(2 * s, 0); c.moveTo(-3 * s, 10 * s); c.lineTo(3 * s, 10 * s); c.stroke(); c.fillStyle = '#40c057'; c.beginPath(); c.ellipse(-5 * s, -22 * s, 4 * s, 10 * s, -0.4, 0, 7); c.ellipse(5 * s, -22 * s, 4 * s, 10 * s, 0.4, 0, 7); c.fill(); break;
      case 'salade': for (i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#8ce99a' : '#b2f2bb'; c.beginPath(); c.ellipse(Math.cos(i) * 9 * s, Math.sin(i * 1.7) * 6 * s, 16 * s, 12 * s, i, 0, 7); c.fill(); c.stroke(); } c.strokeStyle = '#2b8a3e'; c.beginPath(); c.moveTo(0, 10 * s); c.lineTo(0, -8 * s); c.stroke(); break;
      case 'brocoli': c.fillStyle = '#69db7c'; c.fillRect(-5 * s, 2 * s, 10 * s, 20 * s); c.strokeRect(-5 * s, 2 * s, 10 * s, 20 * s); c.fillStyle = d.c; [[-12, -4, 10], [12, -4, 10], [0, -12, 12], [-4, 2, 9], [6, 2, 9]].forEach(function (b) { c.beginPath(); c.arc(b[0] * s, b[1] * s, b[2] * s, 0, 7); c.fill(); c.stroke(); }); break;
      case 'champignon': c.fillStyle = '#fff4e6'; c.fillRect(-6 * s, -2 * s, 12 * s, 22 * s); c.strokeRect(-6 * s, -2 * s, 12 * s, 22 * s); c.fillStyle = d.c2; c.beginPath(); c.ellipse(0, -4 * s, 24 * s, 16 * s, 0, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-8 * s, -10 * s, 3 * s, 0, 7); c.arc(7 * s, -12 * s, 2.5 * s, 0, 7); c.fill(); break;
      case 'oeuf': c.fillStyle = d.c; c.beginPath(); c.ellipse(0, 2 * s, 17 * s, 22 * s, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(-6 * s, -6 * s, 4 * s, 7 * s, -0.4, 0, 7); c.fill(); break;
      case 'fromage': c.fillStyle = d.c; c.beginPath(); c.moveTo(-24 * s, 14 * s); c.lineTo(22 * s, 14 * s); c.lineTo(22 * s, -2 * s); c.lineTo(-24 * s, -14 * s); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#f08c00'; [[-8, 6, 4], [8, 4, 3], [0, -2, 2.5], [14, 9, 2]].forEach(function (b) { c.beginPath(); c.arc(b[0] * s, b[1] * s, b[2] * s, 0, 7); c.fill(); }); break;
      case 'pain': c.fillStyle = d.c; c.beginPath(); c.ellipse(0, 0, 28 * s, 15 * s, 0, 0, 7); c.fill(); c.stroke(); c.strokeStyle = '#a0612b'; c.lineWidth = 3 * s; for (i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 10 * s - 4 * s, -8 * s); c.lineTo(i * 10 * s + 4 * s, 6 * s); c.stroke(); } break;
      case 'poisson': c.fillStyle = d.c; c.beginPath(); c.ellipse(-2 * s, 0, 22 * s, 13 * s, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(16 * s, 0); c.lineTo(30 * s, -12 * s); c.lineTo(30 * s, 12 * s); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-12 * s, -3 * s, 4 * s, 0, 7); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(-12 * s, -3 * s, 2 * s, 0, 7); c.fill(); break;
      case 'steak': c.fillStyle = d.c; c.beginPath(); c.moveTo(-24 * s, -6 * s); c.bezierCurveTo(-20 * s, -20 * s, 20 * s, -20 * s, 24 * s, -4 * s); c.bezierCurveTo(28 * s, 14 * s, -10 * s, 20 * s, -24 * s, 8 * s); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#ffc9c9'; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(-14 * s, -4 * s); c.quadraticCurveTo(0, -12 * s, 14 * s, -2 * s); c.stroke(); break;
      case 'banane': c.fillStyle = d.c; c.beginPath(); c.arc(0, -16 * s, 30 * s, 0.5, Math.PI - 0.5); c.arc(0, -30 * s, 30 * s, Math.PI - 0.62, 0.62, true); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#5c3d1e'; c.beginPath(); c.arc(-26 * s, -2 * s, 3 * s, 0, 7); c.fill(); break;
      case 'fraise': c.fillStyle = d.c; c.beginPath(); c.moveTo(0, 22 * s); c.bezierCurveTo(-28 * s, 4 * s, -20 * s, -16 * s, 0, -12 * s); c.bezierCurveTo(20 * s, -16 * s, 28 * s, 4 * s, 0, 22 * s); c.fill(); c.stroke(); c.fillStyle = '#ffe9a0'; for (i = 0; i < 8; i++) { c.beginPath(); c.arc(Math.cos(i * 2.4) * 9 * s, Math.sin(i * 2.4) * 7 * s + 2 * s, 1.6 * s, 0, 7); c.fill(); } c.fillStyle = '#2f9e44'; c.beginPath(); c.ellipse(-6 * s, -14 * s, 8 * s, 3.5 * s, -0.3, 0, 7); c.ellipse(6 * s, -14 * s, 8 * s, 3.5 * s, 0.3, 0, 7); c.fill(); break;
    }
  }
  function itemCanvas(it) {
    var key = sig(it) + (it.burnt ? '' : '');
    if (cache[key]) return cache[key];
    var cv = document.createElement('canvas'); cv.width = cv.height = 140;
    var c = cv.getContext('2d'); c.translate(70, 70);
    if (it.mix) {
      // verre de jus
      c.fillStyle = 'rgba(255,255,255,.7)'; c.strokeStyle = '#868e96'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(-20, -28); c.lineTo(20, -28); c.lineTo(15, 30); c.lineTo(-15, 30); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = it.burnt ? '#3b2a20' : ING[it.ing].c; c.beginPath(); c.moveTo(-18, -14); c.lineTo(18, -14); c.lineTo(15, 28); c.lineTo(-15, 28); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-13, -10, 5, 34);
      c.strokeStyle = '#ff6b6b'; c.lineWidth = 5; c.beginPath(); c.moveTo(6, -14); c.lineTo(14, -44); c.lineTo(22, -44); c.stroke();
    } else if (it.cut) {
      [[-16, 8, 0.55, -0.3], [14, 10, 0.55, 0.4], [0, -12, 0.55, 0.1]].forEach(function (p) {
        c.save(); c.translate(p[0], p[1]); c.rotate(p[3]); c.beginPath(); c.rect(-40, -40, 80, 40); c.clip(); rawIng(c, it.ing, p[2] * 1.4); c.restore();
        c.save(); c.translate(p[0], p[1]); c.rotate(p[3]); c.fillStyle = ING[it.ing].c2; c.globalAlpha = 0.25; c.fillRect(-14, -2, 28, 3); c.restore();
      });
    } else rawIng(c, it.ing, 1.05);
    // teintes de cuisson
    var tint = null;
    if (it.burnt) tint = 'rgba(40,25,15,.82)';
    else if (it.cook === 'frit') tint = 'rgba(190,110,20,.45)';
    else if (it.cook === 'bouilli') tint = 'rgba(255,255,255,.28)';
    else if (it.cook === 'micro') tint = 'rgba(255,230,80,.3)';
    if (tint && !it.mix) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = tint; c.fillRect(-70, -70, 140, 140); c.globalCompositeOperation = 'source-over'; }
    if (it.cook === 'frit' && !it.burnt && !it.mix) { c.fillStyle = 'rgba(255,240,180,.8)'; for (var i = 0; i < 6; i++) { c.beginPath(); c.arc(Math.cos(i * 2.3) * 16, Math.sin(i * 1.9) * 12, 2, 0, 7); c.fill(); } }
    if (it.cook === 'micro' && !it.mix) { c.strokeStyle = 'rgba(255,212,59,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 34, 0, 7); c.stroke(); }
    cache[key] = cv;
    return cv;
  }
  function drawItem(ctx, it, x, y, sc) {
    var cv = itemCanvas(it); sc = sc || 1;
    ctx.drawImage(cv, x - 70 * sc * 0.62, y - 70 * sc * 0.62, 140 * sc * 0.62, 140 * sc * 0.62);
    if (it.burnt) { ctx.fillStyle = 'rgba(120,120,120,.4)'; ctx.beginPath(); ctx.arc(x + 8, y - 30 - (Date.now() / 30 % 20), 7, 0, 7); ctx.fill(); }
  }
  function itemName(it) {
    var n = ING[it.ing].nom;
    if (it.burnt) return n + ' brûlé(e)';
    if (it.mix) return 'Jus de ' + n.toLowerCase();
    var p = [];
    if (it.cut) p.push('coupé(e)'); if (it.cook) p.push(COOK_NAME[it.cook]);
    return n + (p.length ? ' ' + p.join(' et ') : '');
  }

  /* ---------- Postes de cuisine ---------- */
  function makeStations() {
    return [
      { id: 'planche', nom: 'Planche', x: 262, y: 448, w: 118, h: 56, item: null, t: 0, dur: 1.1 },
      { id: 'casserole', nom: 'Casserole', x: 398, y: 432, w: 104, h: 74, item: null, t: 0, dur: 1.6 },
      { id: 'poele', nom: 'Poêle', x: 526, y: 448, w: 104, h: 56, item: null, t: 0, dur: 1.4 },
      { id: 'mixeur', nom: 'Mixeur', x: 300, y: 236, w: 76, h: 110, item: null, t: 0, dur: 1.2 },
      { id: 'micro', nom: 'Micro-ondes', x: 462, y: 244, w: 128, h: 88, item: null, t: 0, dur: 1.4 }
    ];
  }
  function process(st, it) {
    var o = { ing: it.ing, cut: it.cut, cook: it.cook, mix: it.mix, burnt: it.burnt };
    if (o.burnt) return o;
    if (st.id === 'planche') { if (!o.mix) o.cut = true; }
    else if (st.id === 'mixeur') { o.mix = true; }
    else {
      var c = st.id === 'casserole' ? 'bouilli' : st.id === 'poele' ? 'frit' : 'micro';
      if (o.cook) o.burnt = true; else o.cook = c;
    }
    return o;
  }

  function start(root, api) {
    var store = api.store;
    store.found = store.found || {}; store.served = store.served || 0;
    var custIdx = Math.min(CUSTOMERS.length - 1, store.customer || 0);
    var stations = makeStations(), plate = [], drag = null, parts = [], bubbles = [], t = 0;
    var cust = { state: 'idle', st: 0, queue: [], open: 0, blink: 0, reaction: null, bounce: 0 };
    var stage = LUDO.createStage(root, { update: update, render: render, onDown: onDown, onMove: onMove, onUp: onUp });
    var hud = ui.hud(root, [
      { id: 'home', icon: '🏠', label: 'Retour au catalogue', onClick: function () { api.exit(); } },
      { id: 'book', icon: '📖', label: 'Plats préférés', side: 'right', onClick: openBook },
      { id: 'sound', icon: S.isOn() ? '🔊' : '🔇', label: 'Son', side: 'right', onClick: function () { S.set(!S.isOn()); hud.btn.sound.textContent = S.isOn() ? '🔊' : '🔇'; } }
    ]);
    ui.toast(root, '👨‍🍳 Glisse les aliments du frigo vers la cuisine, puis vers le client !');

    function foundCount() { var n = 0; for (var k in store.found) if (store.found[k]) n++; return n; }
    function openBook() {
      var body = ui.el('div', 'cf-book');
      var html = '<p class="menu-sub">💖 ' + foundCount() + ' / 12 plats préférés trouvés</p><div class="cf-grid">';
      CUSTOMERS.forEach(function (c) {
        html += '<div class="cf-cust" style="background:' + c.bg + '"><b>' + c.nom + '</b>';
        c.favs.forEach(function (f) {
          var ok = store.found[c.id + ':' + f[0]];
          html += '<div class="cf-fav ' + (ok ? 'ok' : '') + '">' + (ok ? '💖 ' + f[1] : '❓ <i>' + f[2] + '</i>') + '</div>';
        });
        html += '</div>';
      });
      body.innerHTML = html + '</div>';
      ui.panel(root, { title: '📖 Les plats préférés', body: body, cls: 'theme-cuisine', buttons: [{ label: 'Fermer', cls: 'primary' }] });
    }

    /* ---------- Géométrie ---------- */
    var MOUTH = { x: 790, y: 262 }, PLATE = { x: 790, y: 448, r: 62 }, BIN = { x: 590, y: 316 };
    function fridgeSlot(i) { return { x: 52 + (i % 3) * 52, y: 112 + Math.floor(i / 3) * 98 }; }
    function inRect(p, s, pad) { pad = pad || 0; return p.x > s.x - s.w / 2 - pad && p.x < s.x + s.w / 2 + pad && p.y > s.y - s.h / 2 - pad && p.y < s.y + s.h / 2 + pad; }
    function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

    function onDown(p) {
      if (drag) return;
      if (Math.hypot(p.x - 664, p.y - 518) < 30) { switchCustomer(-1); return; }
      if (Math.hypot(p.x - 916, p.y - 518) < 30) { switchCustomer(1); return; }
      for (var i = 0; i < FRIDGE.length; i++) {
        var f = fridgeSlot(i);
        if (Math.abs(p.x - f.x) < 26 && Math.abs(p.y - f.y) < 34) { drag = { items: [{ ing: FRIDGE[i] }], x: p.x, y: p.y, from: 'fridge' }; S.play('pop'); return; }
      }
      for (i = 0; i < stations.length; i++) {
        var st = stations[i];
        if (st.item && st.t >= st.dur && inRect(p, st, 18)) { drag = { items: [st.item], x: p.x, y: p.y, from: st }; st.item = null; st.t = 0; S.play('pop'); return; }
      }
      if (plate.length && dist(p, PLATE) < PLATE.r + 10) { drag = { items: plate, plateDrag: true, x: p.x, y: p.y }; plate = []; S.play('pop'); return; }
      if (cust.state === 'idle' && Math.hypot(p.x - 790, p.y - 230) < 110) { cust.state = 'tickle'; cust.st = 0; say('Hi hi hi !', '#fff'); S.play('combo'); }
    }
    function onMove(p) { if (drag) { drag.x = p.x; drag.y = p.y; } }
    function onUp(p) {
      if (!drag) return;
      var d = drag; drag = null;
      // client
      if (dist(p, MOUTH) < 95 && cust.state !== 'eating') { feed(d.items); return; }
      // assiette
      if (dist(p, PLATE) < PLATE.r + 26 && !d.plateDrag) {
        if (plate.length + d.items.length <= 4) { plate = plate.concat(d.items); S.play('click'); return; }
        toast('L\'assiette est pleine !');
      }
      if (d.plateDrag && dist(p, PLATE) < PLATE.r + 40) { plate = d.items; return; }
      // postes de cuisine
      if (d.items.length === 1) for (var i = 0; i < stations.length; i++) {
        var st = stations[i];
        if (inRect(p, st, 22)) {
          if (st.item) { toast('Ce poste est occupé'); break; }
          st.item = d.items[0]; st.t = 0; S.play(st.id === 'planche' ? 'cut' : st.id === 'casserole' ? 'bubble' : st.id === 'poele' ? 'splash' : 'click');
          return;
        }
      }
      // poubelle ou ailleurs : l'aliment disparaît en pouf
      poof(p.x, p.y, d.items.length ? ING[d.items[0].ing].c : '#fff');
      if (d.plateDrag && dist(p, BIN) > 60) { plate = d.items; return; }
    }
    var lastToast = 0;
    function toast(t2) { if (Date.now() - lastToast > 1500) { lastToast = Date.now(); ui.toast(root, t2); } }
    function poof(x, y, c) { for (var i = 0; i < 12; i++) { var a = Math.random() * 6.28, v = 40 + Math.random() * 120; parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6, c: i % 2 ? '#fff' : c, r: 4 + Math.random() * 5 }); } S.play('pop'); }
    function say(text, color) { bubbles.push({ text: text, life: 1.6, color: color || '#fff' }); if (bubbles.length > 2) bubbles.shift(); }

    function feed(items) {
      cust.queue = items.slice(); cust.state = 'eating'; cust.st = 0; S.play('eat');
      store.served += items.length;
    }
    function react(it) {
      var c = CUSTOMERS[custIdx], j = judge(c, it);
      cust.reaction = j.r; cust.state = 'react'; cust.st = 0;
      var txt = { adore: 'J\'adore !!!', aime: 'C\'est bon !', bof: 'Bof…', beurk: 'Beurk !' }[j.r];
      say(txt); if (j.why) say(j.why, '#fff');
      if (j.r === 'adore') {
        S.play('win');
        for (var i = 0; i < 16; i++) parts.push({ x: 790 + (Math.random() - 0.5) * 120, y: 230, vx: (Math.random() - 0.5) * 120, vy: -60 - Math.random() * 140, life: 1.4, c: '#ff5d8f', r: 8, heart: true });
        if (j.fav != null) {
          var k = c.id + ':' + c.favs[j.fav][0];
          if (!store.found[k]) { store.found[k] = true; setTimeout(function () { ui.toast(root, '💖 Nouveau plat préféré : ' + c.favs[j.fav][1] + ' !'); }, 400); }
        }
      } else if (j.r === 'beurk') { S.play('lose'); for (i = 0; i < 8; i++) parts.push({ x: MOUTH.x, y: MOUTH.y, vx: (Math.random() - 0.5) * 200, vy: -Math.random() * 120, life: 0.8, c: '#94d82d', r: 4 }); }
      else if (j.r === 'aime') S.play('star');
      api.save();
    }
    function switchCustomer(dir) {
      custIdx = (custIdx + dir + CUSTOMERS.length) % CUSTOMERS.length; store.customer = custIdx; api.save();
      cust.state = 'arrive'; cust.st = 0; S.play('swoosh');
      say('Bonjour !');
    }

    /* ---------- Mise à jour ---------- */
    function update(dt) {
      t += dt;
      stations.forEach(function (st) {
        if (st.item && st.t < st.dur) {
          st.t += dt;
          if (st.id === 'poele' && Math.random() < 0.3) parts.push({ x: st.x + (Math.random() - 0.5) * 50, y: st.y - 10, vx: (Math.random() - 0.5) * 60, vy: -80 - Math.random() * 60, life: 0.4, c: '#ffd43b', r: 2.5 });
          if (st.id === 'casserole' && Math.random() < 0.25) parts.push({ x: st.x + (Math.random() - 0.5) * 60, y: st.y - 36, vx: 0, vy: -40, life: 0.8, c: 'rgba(255,255,255,.8)', r: 6 });
          if (st.t >= st.dur) { st.item = process(st, st.item); S.play(st.item.burnt ? 'lose' : 'star'); if (st.item.burnt) for (var i = 0; i < 8; i++) parts.push({ x: st.x, y: st.y - 20, vx: (Math.random() - 0.5) * 40, vy: -60, life: 1.2, c: 'rgba(80,80,80,.6)', r: 9 }); }
        }
      });
      for (var i = parts.length - 1; i >= 0; i--) { var q = parts[i]; q.life -= dt; if (!q.heart) q.vy += 300 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.life <= 0) parts.splice(i, 1); }
      for (i = bubbles.length - 1; i >= 0; i--) { bubbles[i].life -= dt; if (bubbles[i].life <= 0) bubbles.splice(i, 1); }
      cust.st += dt;
      var near = drag && dist(drag, MOUTH) < 160 && cust.state === 'idle';
      cust.open += ((near ? 1 : cust.state === 'eating' ? 0.5 + 0.5 * Math.abs(Math.sin(t * 12)) : 0) - cust.open) * 0.25;
      if (cust.state === 'eating' && cust.st > 0.9) { var it = cust.queue.shift(); react(it); }
      else if (cust.state === 'react' && cust.st > 1.3) { if (cust.queue.length) { cust.state = 'eating'; cust.st = 0; S.play('eat'); } else { cust.state = 'idle'; cust.reaction = null; } }
      else if (cust.state === 'tickle' && cust.st > 1.0) cust.state = 'idle';
      else if (cust.state === 'arrive' && cust.st > 0.5) cust.state = 'idle';
      cust.blink = (t % 3.7) < 0.12 ? 1 : 0;
    }

    /* ---------- Dessin ---------- */
    function kitchenBg(ctx, st) {
      var v = st.view;
      ctx.fillStyle = '#fff3bf'; ctx.fillRect(v.x, v.y, 620 - v.x, v.h);
      ctx.strokeStyle = 'rgba(255,169,77,.35)'; ctx.lineWidth = 2;
      for (var y = 0; y < 400; y += 40) for (var x = 200; x < 620; x += 40) ctx.strokeRect(x, y, 40, 40);
      var c = CUSTOMERS[custIdx];
      ctx.fillStyle = c.bg; ctx.fillRect(620, v.y, v.x + v.w - 620, v.h);
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      for (y = 20; y < 380; y += 46) for (x = 640 + ((y / 46) % 2) * 23; x < v.x + v.w; x += 46) { ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); }
      // fenêtre
      ctx.fillStyle = '#a5d8ff'; D.roundRect(ctx, 650, 96, 70, 90, 10); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(685, 96); ctx.lineTo(685, 186); ctx.moveTo(650, 141); ctx.lineTo(720, 141); ctx.stroke();
      // étagère murale
      ctx.fillStyle = '#c08552'; ctx.fillRect(250, 300, 390, 12); ctx.fillStyle = '#9c6644'; ctx.fillRect(250, 312, 390, 5);
      // plan de travail
      var g = ctx.createLinearGradient(0, 470, 0, 540); g.addColorStop(0, '#ffc9de'); g.addColorStop(1, '#f783ac');
      ctx.fillStyle = g; ctx.fillRect(v.x, 470, 620 - v.x, v.y + v.h - 470);
      ctx.fillStyle = '#fff0f6'; ctx.fillRect(196, 462, 424, 14);
      // pieds de la cuisine (portes de placard)
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3;
      for (x = 210; x < 600; x += 100) { D.roundRect(ctx, x, 486, 88, 60, 8); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 44, 500, 4, 0, 7); ctx.fill(); }
    }
    function drawFridge(ctx) {
      ctx.fillStyle = '#d0ebff'; D.roundRect(ctx, 14, 40, 180, 486, 18); ctx.fill(); ctx.strokeStyle = '#74c0fc'; ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = '#f1f8ff'; D.roundRect(ctx, 26, 56, 156, 454, 10); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,200,.5)'; ctx.beginPath(); ctx.arc(104, 70, 70, 0, Math.PI); ctx.fill();
      for (var r = 0; r < 4; r++) { ctx.fillStyle = '#a5d8ff'; ctx.fillRect(28, 152 + r * 98, 152, 6); }
      for (var i = 0; i < FRIDGE.length; i++) { var f = fridgeSlot(i); drawItem(ctx, { ing: FRIDGE[i] }, f.x, f.y + Math.sin(t * 2 + i) * 1.5, 1.0); }
      // porte ouverte
      ctx.fillStyle = '#e7f5ff'; ctx.beginPath(); ctx.moveTo(14, 40); ctx.lineTo(-30, 70); ctx.lineTo(-30, 500); ctx.lineTo(14, 526); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#74c0fc'; ctx.lineWidth = 4; ctx.stroke();
    }
    function drawStation(ctx, st) {
      var x = st.x, y = st.y, busy = st.item && st.t < st.dur, k = busy ? st.t / st.dur : 0;
      ctx.save();
      if (st.id === 'planche') {
        ctx.fillStyle = '#d9a066'; D.roundRect(ctx, x - 59, y - 20, 118, 44, 12); ctx.fill(); ctx.strokeStyle = '#9c6644'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = '#9c6644'; ctx.beginPath(); ctx.arc(x + 48, y + 2, 5, 0, 7); ctx.fill();
        if (st.item) drawItem(ctx, st.item, x - 6, y - 8, 0.85);
        var ky = busy ? Math.abs(Math.sin(st.t * 18)) * -26 : -24;
        ctx.translate(x + 22, y - 30 + ky); ctx.rotate(-0.4);
        ctx.fillStyle = '#dee2e6'; ctx.fillRect(-4, -26, 12, 34); ctx.strokeStyle = '#868e96'; ctx.lineWidth = 2; ctx.strokeRect(-4, -26, 12, 34);
        ctx.fillStyle = '#e8590c'; ctx.fillRect(-3, 8, 10, 18);
      } else if (st.id === 'casserole') {
        ctx.fillStyle = '#343a40'; ctx.fillRect(x - 60, y + 26, 120, 12);
        ctx.fillStyle = busy ? '#ff6b6b' : '#495057'; ctx.beginPath(); ctx.ellipse(x, y + 26, 46, 6, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#4dabf7'; D.roundRect(ctx, x - 46, y - 24, 92, 50, 10); ctx.fill(); ctx.strokeStyle = '#1864ab'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillRect(x - 64, y - 20, 18, 8); ctx.fillRect(x + 46, y - 20, 18, 8);
        ctx.fillStyle = busy ? '#a5d8ff' : '#74c0fc'; ctx.beginPath(); ctx.ellipse(x, y - 24, 44, 9, 0, 0, 7); ctx.fill();
        if (st.item) drawItem(ctx, st.item, x, y - 34 + (busy ? Math.sin(st.t * 10) * 3 : 0), 0.7);
      } else if (st.id === 'poele') {
        ctx.fillStyle = '#343a40'; ctx.fillRect(x - 56, y + 18, 112, 12);
        if (busy) { ctx.fillStyle = '#ff922b'; for (var i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * 16 - 6, y + 18); ctx.lineTo(x + i * 16, y + 4 - Math.random() * 8); ctx.lineTo(x + i * 16 + 6, y + 18); ctx.fill(); } }
        ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.ellipse(x, y + 4, 50, 14, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#495057'; ctx.beginPath(); ctx.ellipse(x, y, 44, 11, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#212529'; ctx.fillRect(x + 46, y - 4, 44, 9);
        if (st.item) drawItem(ctx, st.item, x, y - 14 + (busy ? -Math.abs(Math.sin(st.t * 8)) * 10 : 0), 0.75);
      } else if (st.id === 'mixeur') {
        ctx.fillStyle = '#e8590c'; D.roundRect(ctx, x - 30, y + 20, 60, 34, 8); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y + 37, 7, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(208,235,255,.75)'; ctx.strokeStyle = '#74c0fc'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x - 28, y - 54); ctx.lineTo(x + 28, y - 54); ctx.lineTo(x + 22, y + 20); ctx.lineTo(x - 22, y + 20); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e8590c'; ctx.fillRect(x - 30, y - 62, 60, 10);
        if (st.item) {
          if (busy) { ctx.save(); ctx.translate(x, y - 16); ctx.rotate(st.t * 20); ctx.fillStyle = ING[st.item.ing].c; for (i = 0; i < 4; i++) { ctx.rotate(1.57); ctx.beginPath(); ctx.arc(10, 0, 9, 0, 7); ctx.fill(); } ctx.restore(); }
          else drawItem(ctx, st.item, x, y - 16, 0.7);
        }
      } else if (st.id === 'micro') {
        ctx.fillStyle = '#ced4da'; D.roundRect(ctx, x - 64, y - 44, 128, 88, 10); ctx.fill(); ctx.strokeStyle = '#868e96'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = busy ? '#fff3bf' : '#495057'; D.roundRect(ctx, x - 54, y - 34, 84, 68, 6); ctx.fill();
        ctx.fillStyle = '#212529'; ctx.fillRect(x + 36, y - 34, 20, 68);
        ctx.fillStyle = busy ? '#51cf66' : '#ff6b6b'; ctx.fillRect(x + 40, y - 28, 12, 6);
        ctx.fillStyle = '#adb5bd'; ctx.beginPath(); ctx.arc(x + 46, y + 10, 5, 0, 7); ctx.arc(x + 46, y + 24, 5, 0, 7); ctx.fill();
        if (st.item) { ctx.save(); ctx.translate(x - 12, y + 2); if (busy) ctx.scale(Math.cos(st.t * 6), 1); drawItem(ctx, st.item, 0, 0, 0.66); ctx.restore(); }
      }
      ctx.restore();
      if (busy) { ctx.fillStyle = 'rgba(255,255,255,.9)'; D.roundRect(ctx, st.x - 30, st.y + st.h / 2 + 4, 60, 8, 4); ctx.fill(); ctx.fillStyle = '#51cf66'; D.roundRect(ctx, st.x - 30, st.y + st.h / 2 + 4, 60 * k, 8, 4); ctx.fill(); }
      else if (st.item) { var b = 1 + Math.sin(t * 6) * 0.15; D.star(ctx, st.x + st.w / 2 - 4, st.y - st.h / 2 - 4, 9 * b, t); ctx.fillStyle = '#ffd43b'; ctx.fill(); }
    }
    function drawCustomer(ctx) {
      var c = CUSTOMERS[custIdx], x = 790, y = 232, s = cust;
      if (s.state === 'arrive') { x += (1 - s.st / 0.5) * 300; }
      var bob = Math.sin(t * 2.2) * 3;
      if (s.state === 'react' && s.reaction === 'adore') bob = -Math.abs(Math.sin(s.st * 10)) * 18;
      if (s.state === 'react' && s.reaction === 'beurk') x += Math.sin(s.st * 30) * 6;
      if (s.state === 'tickle') { bob = Math.sin(s.st * 30) * 5; }
      y += bob;
      // corps + bras
      ctx.fillStyle = c.shirt; D.roundRect(ctx, x - 84, y + 72, 168, 120, 40); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(x, y + 110, 10, 0, 7); ctx.arc(x, y + 140, 10, 0, 7); ctx.fill();
      ctx.fillStyle = c.fur; var arm = s.state === 'react' && s.reaction === 'adore' ? -50 : 0;
      ctx.beginPath(); ctx.ellipse(x - 92, y + 140 + arm, 22, 20, 0, 0, 7); ctx.ellipse(x + 92, y + 140 + arm, 22, 20, 0, 0, 7); ctx.fill();
      // oreilles
      ctx.fillStyle = c.fur; ctx.strokeStyle = c.fur2; ctx.lineWidth = 4;
      if (c.kind === 'ours') { [-1, 1].forEach(function (k) { ctx.beginPath(); ctx.arc(x + k * 62, y - 62, 26, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = c.fur2; ctx.beginPath(); ctx.arc(x + k * 62, y - 62, 12, 0, 7); ctx.fill(); ctx.fillStyle = c.fur; }); }
      if (c.kind === 'chat') { [-1, 1].forEach(function (k) { ctx.beginPath(); ctx.moveTo(x + k * 30, y - 70); ctx.lineTo(x + k * 70, y - 104); ctx.lineTo(x + k * 76, y - 40); ctx.closePath(); ctx.fill(); ctx.stroke(); }); }
      if (c.kind === 'lapin') { [-1, 1].forEach(function (k) { ctx.save(); ctx.translate(x + k * 30, y - 70); ctx.rotate(k * 0.2 + (s.state === 'tickle' ? Math.sin(t * 20) * 0.2 : 0)); ctx.beginPath(); ctx.ellipse(0, -46, 18, 52, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffc9de'; ctx.beginPath(); ctx.ellipse(0, -46, 8, 38, 0, 0, 7); ctx.fill(); ctx.restore(); ctx.fillStyle = c.fur; }); }
      if (c.kind === 'dino') { ctx.fillStyle = '#ffd43b'; for (var i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * 22 - 12, y - 76 + Math.abs(i) * 6); ctx.lineTo(x + i * 22, y - 104 + Math.abs(i) * 8); ctx.lineTo(x + i * 22 + 12, y - 76 + Math.abs(i) * 6); ctx.fill(); } ctx.fillStyle = c.fur; }
      // tête
      var green = s.state === 'react' && s.reaction === 'beurk';
      ctx.fillStyle = c.fur; ctx.beginPath(); ctx.ellipse(x, y, 92, 84, 0, 0, 7); ctx.fill(); ctx.stroke();
      if (green) { ctx.fillStyle = 'rgba(148,216,45,.35)'; ctx.beginPath(); ctx.ellipse(x, y, 92, 84, 0, 0, 7); ctx.fill(); }
      if (c.kind !== 'dino') { ctx.fillStyle = c.kind === 'ours' ? '#d8b48a' : '#fff'; ctx.beginPath(); ctx.ellipse(x, y + 36, 46, 34, 0, 0, 7); ctx.fill(); }
      // yeux
      var happy = s.state === 'tickle' || (s.state === 'react' && (s.reaction === 'adore' || s.reaction === 'aime'));
      [-1, 1].forEach(function (k) {
        var ex = x + k * 34, ey = y - 14;
        if (happy || cust.blink) { ctx.strokeStyle = '#2b1640'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(ex, ey + 6, 11, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
        else if (green) { ctx.strokeStyle = '#2b1640'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(ex - 10, ey - 8); ctx.lineTo(ex + 10, ey + 4); ctx.moveTo(ex + 10, ey - 8); ctx.lineTo(ex - 10, ey + 4); ctx.stroke(); }
        else {
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, 15, 0, 7); ctx.fill();
          var lx = drag ? Math.max(-5, Math.min(5, (drag.x - ex) / 40)) : 0, ly = drag ? Math.max(-5, Math.min(5, (drag.y - ey) / 40)) : 0;
          ctx.fillStyle = '#2b1640'; ctx.beginPath(); ctx.arc(ex + lx, ey + ly, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + lx - 3, ey + ly - 3, 3, 0, 7); ctx.fill();
        }
      });
      if (s.state === 'react' && s.reaction === 'adore') { ctx.fillStyle = '#ff5d8f'; [-1, 1].forEach(function (k) { heart(ctx, x + k * 34, y - 16, 14 + Math.sin(t * 10) * 3); }); }
      // joues
      ctx.fillStyle = 'rgba(255,107,157,.45)'; ctx.beginPath(); ctx.arc(x - 60, y + 22, 12, 0, 7); ctx.arc(x + 60, y + 22, 12, 0, 7); ctx.fill();
      // nez
      ctx.fillStyle = c.kind === 'dino' ? c.fur2 : '#5c3d2e';
      if (c.kind === 'dino') { ctx.beginPath(); ctx.arc(x - 12, y + 14, 4, 0, 7); ctx.arc(x + 12, y + 14, 4, 0, 7); ctx.fill(); }
      else { ctx.beginPath(); ctx.ellipse(x, y + 20, 11, 8, 0, 0, 7); ctx.fill(); }
      if (c.kind === 'chat') { ctx.strokeStyle = c.fur2; ctx.lineWidth = 2; [-1, 1].forEach(function (k) { ctx.beginPath(); ctx.moveTo(x + k * 30, y + 30); ctx.lineTo(x + k * 74, y + 22); ctx.moveTo(x + k * 30, y + 38); ctx.lineTo(x + k * 72, y + 42); ctx.stroke(); }); }
      // bouche
      var my = y + 46, open = cust.open;
      ctx.fillStyle = '#8a1538'; ctx.strokeStyle = '#5c0e26'; ctx.lineWidth = 4;
      if (green) { ctx.beginPath(); ctx.moveTo(x - 24, my + 6); ctx.quadraticCurveTo(x, my - 12, x + 24, my + 6); ctx.stroke(); ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.ellipse(x + 6, my + 10, 9, 12, 0.3, 0, 7); ctx.fill(); }
      else if (open > 0.08) { ctx.beginPath(); ctx.ellipse(x, my, 18 + open * 14, 4 + open * 26, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.ellipse(x, my + open * 16, 12 + open * 6, 4 + open * 6, 0, 0, 7); ctx.fill(); }
      else if (happy) { ctx.beginPath(); ctx.arc(x, my - 6, 22, 0.15, Math.PI - 0.15); ctx.closePath(); ctx.fill(); }
      else if (s.state === 'react' && s.reaction === 'bof') { ctx.beginPath(); ctx.moveTo(x - 16, my); ctx.lineTo(x + 16, my - 3); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(x, my - 8, 16, 0.3, Math.PI - 0.3); ctx.stroke(); }
      if (s.state === 'eating' && cust.queue.length >= 0) { var cur = cust.queue[0]; if (cur && s.st < 0.3) drawItem(ctx, cur, x, my - 10 + s.st * 30, 0.6 * (1 - s.st)); }
    }
    function heart(ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x, y + r * 0.9); ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.4, x, y - r * 0.4); ctx.bezierCurveTo(x + r * 0.6, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); ctx.fill(); }
    function drawTable(ctx, st) {
      var v = st.view;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(620, 392, v.x + v.w - 620, v.y + v.h - 392);
      ctx.fillStyle = 'rgba(255,107,107,.35)';
      for (var y = 392; y < v.y + v.h; y += 28) for (var x = 620 + (((y - 392) / 28) % 2) * 28; x < v.x + v.w; x += 56) ctx.fillRect(x, y, 28, 28);
      ctx.fillStyle = '#e03131'; ctx.fillRect(620, 386, v.x + v.w - 620, 10);
      // assiette
      ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.beginPath(); ctx.ellipse(PLATE.x + 4, PLATE.y + 8, PLATE.r, PLATE.r * 0.55, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#ced4da'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(PLATE.x, PLATE.y, PLATE.r, PLATE.r * 0.55, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#a5d8ff'; ctx.beginPath(); ctx.ellipse(PLATE.x, PLATE.y, PLATE.r * 0.7, PLATE.r * 0.38, 0, 0, 7); ctx.stroke();
      plate.forEach(function (it, i) { drawItem(ctx, it, PLATE.x - 30 + (i % 2) * 60 - (i > 1 ? 0 : 0), PLATE.y - 16 - Math.floor(i / 2) * 18 + (i > 1 ? 10 : 0), 0.62); });
      // couverts
      ctx.fillStyle = '#adb5bd'; ctx.fillRect(PLATE.x - 96, PLATE.y - 28, 7, 60); ctx.fillRect(PLATE.x + 90, PLATE.y - 28, 7, 60);
    }
    function render(ctx, st) {
      kitchenBg(ctx, st);
      stations.forEach(function (s2) { drawStation(ctx, s2); });
      drawFridge(ctx);
      // poubelle
      ctx.fillStyle = '#8ce99a'; D.roundRect(ctx, BIN.x - 20, BIN.y - 28, 40, 44, 6); ctx.fill(); ctx.fillStyle = '#40c057'; ctx.fillRect(BIN.x - 24, BIN.y - 34, 48, 8);
      ctx.strokeStyle = '#2b8a3e'; ctx.lineWidth = 2; for (var i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(BIN.x + i * 10, BIN.y - 20); ctx.lineTo(BIN.x + i * 10, BIN.y + 8); ctx.stroke(); }
      drawCustomer(ctx);
      drawTable(ctx, st);
      // nom du client et flèches
      var c = CUSTOMERS[custIdx];
      ctx.fillStyle = 'rgba(255,255,255,.95)'; D.roundRect(ctx, 700, 504, 180, 32, 16); ctx.fill(); ctx.strokeStyle = '#3b1d5e'; ctx.lineWidth = 2; ctx.stroke();
      D.text(ctx, c.nom, 790, 521, 17, '#3b1d5e', 'center', '#fff');
      [[664, '◀'], [916, '▶']].forEach(function (a) { ctx.fillStyle = '#7c4dff'; ctx.beginPath(); ctx.arc(a[0], 518, 22, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); D.text(ctx, a[1], a[0] + (a[1] === '▶' ? 2 : -2), 519, 20, '#fff', 'center', '#5f3dc4'); });
      parts.forEach(function (q) { ctx.globalAlpha = Math.max(0, Math.min(1, q.life * 2)); ctx.fillStyle = q.c; if (q.heart) heart(ctx, q.x, q.y, q.r); else { ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 7); ctx.fill(); } });
      ctx.globalAlpha = 1;
      bubbles.forEach(function (b, k) {
        var a = Math.min(1, b.life * 3), bx = 790 + 96, by = 120 - k * 46;
        ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#3b1d5e'; ctx.lineWidth = 3;
        ctx.font = '900 20px system-ui'; var w = ctx.measureText(b.text).width + 26;
        D.roundRect(ctx, bx - w / 2, by - 20, w, 40, 18); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bx - 20, by + 18); ctx.lineTo(bx - 34, by + 36); ctx.lineTo(bx - 6, by + 19); ctx.fill();
        D.text(ctx, b.text, bx, by + 1, 20, '#3b1d5e', 'center', '#fff');
        ctx.globalAlpha = 1;
      });
      if (drag) {
        ctx.save(); ctx.globalAlpha = 0.95;
        if (drag.plateDrag) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(drag.x, drag.y + 10, 50, 26, 0, 0, 7); ctx.fill(); }
        drag.items.forEach(function (it, k) { drawItem(ctx, it, drag.x + (k - (drag.items.length - 1) / 2) * 30, drag.y - 6, 0.9); });
        ctx.restore();
        if (drag.items.length === 1) D.text(ctx, itemName(drag.items[0]), drag.x, drag.y - 54, 16, '#fff', 'center', '#3b1d5e');
      }
    }
    return { destroy: function () { stage.destroy(); } };
  }

  LUDO.registerGame({
    id: 'cuisine-folle', name: 'Cuisine Folle', inspiredBy: 'Toca Kitchen 2',
    tagline: 'Cuisine des plats rigolos pour tes clients !',
    colors: ['#ffa94d', '#f06595'],
    progress: function (s) { var n = 0; for (var k in (s.found || {})) if (s.found[k]) n++; return '💖 ' + n + ' / 12'; },
    start: start
  });
})();

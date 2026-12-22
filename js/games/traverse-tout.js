/* Traverse-Tout — saute de ligne en ligne sans te faire attraper (inspiré de Crossy Road) */
(function () {
  'use strict';
  var ui = LUDO.ui, D = LUDO.draw, S = LUDO.sound;
  var W = 960, H = 540, CELL = 60, COLS = 16, HOP = 0.13, IDLE_MAX = 11;
  var HEROES = [
    { id: 'lapin', nom: 'Lapinou', emoji: '🐰', prix: 0 },
    { id: 'poussin', nom: 'Piou', emoji: '🐥', prix: 25 },
    { id: 'grenouille', nom: 'Rainette', emoji: '🐸', prix: 50 },
    { id: 'chaton', nom: 'Moustache', emoji: '🐱', prix: 75 },
    { id: 'pingouin', nom: 'Pingo', emoji: '🐧', prix: 100 },
    { id: 'licorne', nom: 'Étoile', emoji: '🦄', prix: 150 }
  ];
  var CAR_COLORS = ['#ff6b6b', '#4dabf7', '#ffd43b', '#b197fc', '#63e6be', '#ff922b', '#f783ac'];

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function shade(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; r = Math.round(r * k); g = Math.round(g * k); b = Math.round(b * k); return 'rgb(' + Math.min(255, r) + ',' + Math.min(255, g) + ',' + Math.min(255, b) + ')'; }
  /* boîte « voxel » : face avant + dessus */
  function box(ctx, x, yb, w, h, color, depth) {
    depth = depth == null ? 20 : depth;
    ctx.fillStyle = shade(color, 0.78); ctx.fillRect(x, yb - h, w, h);
    ctx.fillStyle = color; ctx.fillRect(x, yb - h - depth, w, depth);
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x, yb - h - depth, w, 3);
  }

  function start(root, api) {
    var store = api.store;
    store.best = store.best || 0; store.coins = store.coins || 0; store.owned = store.owned || ['lapin']; store.hero = store.hero || 'lapin';
    var rows, player, cam, maxRow, score, idleT, state = 'menu', parts, t = 0, queued = null, downP = null, gotCoins, owl, panel = null;
    var stage = LUDO.createStage(root, { update: update, render: render, onDown: onDown, onUp: onUp, onMove: function () {} });
    var hud = ui.hud(root, [
      { id: 'home', icon: '🏠', label: 'Retour au catalogue', onClick: function () { api.exit(); } },
      { id: 'heroes', icon: '🐾', label: 'Personnages', onClick: function () { if (state !== 'play') openShop(); } },
      { id: 'sound', icon: S.isOn() ? '🔊' : '🔇', label: 'Son', side: 'right', onClick: function () { S.set(!S.isOn()); hud.btn.sound.textContent = S.isOn() ? '🔊' : '🔇'; } }
    ]);
    function keyH(e) {
      if (state !== 'play') { if (e.key === ' ' || e.key === 'Enter') { if (!panel) begin(); } return; }
      var k = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (k) { e.preventDefault(); move(k[0], k[1]); }
    }
    window.addEventListener('keydown', keyH);

    function heroDef(id) { for (var i = 0; i < HEROES.length; i++) if (HEROES[i].id === id) return HEROES[i]; return HEROES[0]; }

    /* ---------- Génération des lignes ---------- */
    function genRow(r) {
      var prev = rows[r - 1], type;
      if (r < 4) type = 'grass';
      else {
        var x = Math.random(), lvl = Math.min(1, r / 90);
        if (prev && prev.type === 'grass' && x < 0.25) type = 'grass';
        else if (x < 0.22) type = 'grass';
        else if (x < 0.62) type = 'road';
        else if (x < 0.86 || r < 18) type = 'river';
        else type = 'rail';
        if (type === 'rail' && prev && prev.type === 'rail') type = 'grass';
        void lvl;
      }
      var row = { type: type, trees: [], coins: [], lily: [], cars: [], logs: [], dir: Math.random() < 0.5 ? 1 : -1, speed: 0 };
      var diff = 1 + Math.min(1.1, r / 70);
      for (var c = 0; c < COLS; c++) { row.trees[c] = false; row.coins[c] = false; row.lily[c] = false; }
      if (type === 'grass') {
        var dens = r < 4 ? 0 : rnd(0.08, 0.26);
        for (c = 0; c < COLS; c++) {
          if (r === 0 && c >= 6 && c <= 9) continue;
          if (c === 0 || c === COLS - 1) row.trees[c] = r > 0 || true;
          else if (Math.random() < dens) row.trees[c] = true;
          else if (r > 3 && Math.random() < 0.06) row.coins[c] = true;
        }
        if (r < 4) for (c = 1; c < COLS - 1; c++) row.trees[c] = (r === 0 && (c < 4 || c > 11)) ? true : row.trees[c];
      } else if (type === 'road') {
        if (prev && prev.type === 'road') row.dir = -prev.dir;
        row.speed = rnd(70, 120) * diff;
        var xx = rnd(0, 200);
        while (xx < 1320) { var truck = Math.random() < 0.25; var w = truck ? 110 : 64; row.cars.push({ x: xx - 180, w: w, color: CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)], truck: truck }); xx += w + rnd(170, 330) / Math.sqrt(diff); }
        if (Math.random() < 0.3) row.coins[1 + Math.floor(Math.random() * 14)] = true;
      } else if (type === 'river') {
        if (prev && prev.type === 'river') row.dir = -prev.dir;
        if (Math.random() < 0.3 || (prev && prev.type === 'river' && prev.lilyRow)) {
          row.lilyRow = !(prev && prev.lilyRow);
        }
        if (row.lilyRow) {
          var n = 0; for (c = 1; c < COLS - 1; c++) { row.lily[c] = Math.random() < 0.5; if (row.lily[c]) n++; }
          if (n < 4) for (c = 2; c < COLS - 1; c += 3) row.lily[c] = true;
          if (prev && prev.type === 'river' && prev.lilyRow) row.lilyRow = false;
        }
        if (!row.lilyRow) {
          row.speed = rnd(45, 85) * Math.min(1.5, diff);
          xx = rnd(0, 120);
          while (xx < 1320) { var lw = CELL * (2 + Math.floor(Math.random() * 3)); row.logs.push({ x: xx - 180, w: lw }); xx += lw + rnd(90, 170); }
        }
      } else if (type === 'rail') {
        row.train = { state: 'idle', t: rnd(1.5, 5), x: 0 }; row.dir = Math.random() < 0.5 ? 1 : -1;
      }
      rows[r] = row;
    }
    function ensure(r) { for (var i = 0; i <= r; i++) if (!rows[i]) genRow(i); }

    /* ---------- Partie ---------- */
    function openMenu() {
      state = 'menu'; closePanel(); reset(); hud.show(true);
      var h = heroDef(store.hero);
      panel = ui.panel(root, { title: h.emoji + ' Traverse-Tout', cls: 'theme-traverse',
        body: '<p>Touche l\'écran pour avancer, glisse ton doigt pour aller à gauche, à droite ou en arrière.</p><p>🏆 Record : <b>' + store.best + '</b> · 🪙 <b>' + store.coins + '</b></p>',
        buttons: [{ label: '🐾 Personnages', cls: 'secondary', onClick: function () { panel = null; openShop(); } }, { label: '▶ Jouer', cls: 'primary', onClick: function () { panel = null; begin(); } }] });
    }
    function closePanel() { if (panel) { panel.close(); panel = null; } }
    function reset() {
      rows = {}; ensure(16);
      player = { x: 7 * CELL + 30, r: 0, hop: null, dead: null, log: null };
      cam = -1.5; maxRow = 0; score = 0; idleT = 0; parts = []; queued = null; gotCoins = 0; owl = null;
    }
    function begin() { closePanel(); reset(); state = 'play'; hud.show(true); S.play('click'); }
    function openShop() {
      closePanel();
      var body = ui.el('div', 'tt-shop');
      var head = ui.el('p', 'menu-sub', '🪙 ' + store.coins + ' pièces'); body.appendChild(head);
      var grid = ui.el('div', 'tt-grid');
      HEROES.forEach(function (h) {
        var own = store.owned.indexOf(h.id) >= 0, sel = store.hero === h.id;
        var b = ui.button('<span class="tt-emo">' + h.emoji + '</span><b>' + h.nom + '</b><small>' + (sel ? '✅ Choisi' : own ? 'Choisir' : '🪙 ' + h.prix) + '</small>', 'tt-hero' + (sel ? ' sel' : '') + (!own && store.coins < h.prix ? ' locked' : ''), function () {
          if (own) { store.hero = h.id; api.save(); openShop(); }
          else if (store.coins >= h.prix) { store.coins -= h.prix; store.owned.push(h.id); store.hero = h.id; api.save(); S.play('win'); openShop(); ui.toast(root, h.emoji + ' ' + h.nom + ' rejoint l\'aventure !'); }
          else { ui.toast(root, 'Il te manque ' + (h.prix - store.coins) + ' pièces. Ramasse-les en jouant !'); }
        });
        grid.appendChild(b);
      });
      body.appendChild(grid);
      panel = ui.panel(root, { title: '🐾 Personnages', body: body, cls: 'theme-traverse', buttons: [{ label: '▶ Jouer', cls: 'primary', onClick: function () { panel = null; begin(); } }] });
    }

    function curCol() { return Math.max(0, Math.min(COLS - 1, Math.round((player.x - 30) / CELL))); }
    function move(dc, dr) {
      if (state !== 'play' || player.dead) return;
      if (player.hop) { queued = [dc, dr]; return; }
      var c = curCol(), nc = c + dc, nr = player.r + dr;
      if (nc < 0 || nc >= COLS) return;
      if (nr < 0 || nr < maxRow - 4) return;
      ensure(nr + 14);
      var row = rows[nr];
      if (row.type === 'grass' && row.trees[nc]) { player.bump = 0.15; S.play('click'); return; }
      var tx = player.log && dr === 0 ? player.x + dc * CELL : nc * CELL + 30;
      player.hop = { t: 0, fx: player.x, fr: player.r, tx: tx, tr: nr };
      player.log = null;
      S.play('swoosh');
    }
    function land() {
      var hp = player.hop; player.x = hp.tx; player.r = hp.tr; player.hop = null;
      var row = rows[player.r], c = curCol();
      if (row.type === 'river') {
        var ok = false;
        if (row.lilyRow) { if (row.lily[c]) { ok = true; player.x = c * CELL + 30; } }
        else for (var i = 0; i < row.logs.length; i++) { var L = row.logs[i]; if (player.x > L.x + 4 && player.x < L.x + L.w - 4) { ok = true; player.log = L; break; } }
        if (!ok) { die('splash'); return; }
      }
      if (row.coins[c]) { row.coins[c] = false; gotCoins++; store.coins++; S.play('star'); for (i = 0; i < 10; i++) parts.push({ x: player.x, r: player.r, y: -40, vx: rnd(-80, 80), vy: rnd(-180, -60), life: 0.6, c: '#ffd43b' }); }
      if (player.r > maxRow) { maxRow = player.r; score = maxRow; idleT = 0; }
      if (queued) { var q = queued; queued = null; move(q[0], q[1]); }
    }
    function die(kind) {
      if (player.dead) return;
      player.dead = { kind: kind, t: 0 }; player.hop = null;
      S.play(kind === 'splash' ? 'splash' : kind === 'hibou' ? 'lose' : 'bomb');
      if (kind === 'splash') for (var i = 0; i < 16; i++) parts.push({ x: player.x, r: player.r, y: -10, vx: rnd(-120, 120), vy: rnd(-220, -80), life: 0.7, c: '#a5d8ff' });
      api.save();
      setTimeout(gameOver, 1300);
    }
    function gameOver() {
      if (state !== 'play') return;
      state = 'over';
      var rec = score > store.best; if (rec) store.best = score; api.save();
      var msg = player.dead.kind === 'hibou' ? 'Le grand hibou t\'a emmené faire un tour !' : player.dead.kind === 'splash' ? 'Plouf ! Tu es tombé à l\'eau.' : player.dead.kind === 'drift' ? 'Le tronc t\'a emporté trop loin !' : 'Aïe ! Attention aux véhicules.';
      panel = ui.panel(root, { title: rec ? '🏆 Nouveau record !' : 'Fin de la partie', cls: 'theme-traverse',
        body: '<div class="score-big">' + score + '</div><p>' + msg + '</p><p>Record : <b>' + store.best + '</b> · 🪙 +' + gotCoins + ' (total ' + store.coins + ')</p>',
        buttons: [{ label: '🐾 Personnages', cls: 'secondary', onClick: function () { panel = null; openShop(); } }, { label: '🔄 Rejouer', cls: 'primary', onClick: function () { panel = null; begin(); } }] });
    }

    function onDown(p) { downP = { x: p.x, y: p.y }; }
    function onUp(p) {
      if (!downP) return; var dx = p.x - downP.x, dy = p.y - downP.y; downP = null;
      if (state !== 'play') return;
      if (Math.abs(dx) < 28 && Math.abs(dy) < 28) { move(0, 1); return; }
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1, 0); else move(0, dy < 0 ? 1 : -1);
    }

    /* ---------- Mise à jour ---------- */
    function update(dt) {
      t += dt;
      for (var i = parts.length - 1; i >= 0; i--) { var q = parts[i]; q.life -= dt; q.vy += 500 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.life <= 0) parts.splice(i, 1); }
      if (!rows || state === 'menu' && !rows) return;
      var lo = Math.floor(cam) - 2, hi = Math.ceil(cam) + 11;
      ensure(hi + 2);
      for (var r = Math.max(0, lo); r <= hi; r++) {
        var row = rows[r]; if (!row) continue;
        var span = 1320;
        row.cars.forEach(function (c) { c.x += row.dir * row.speed * dt; if (c.x > 1140) c.x -= span; if (c.x < -180) c.x += span; });
        row.logs.forEach(function (L) { L.x += row.dir * row.speed * dt; if (L.x > 1140) L.x -= span; if (L.x < -180) L.x += span; });
        if (row.train) {
          var tr = row.train; tr.t -= dt;
          if (tr.state === 'idle' && tr.t <= 0) { tr.state = 'warn'; tr.t = 1.3; }
          else if (tr.state === 'warn' && tr.t <= 0) { tr.state = 'pass'; tr.x = row.dir > 0 ? -900 : 960 + 900; if (Math.abs(r - player.r) < 6) S.play('swoosh'); }
          else if (tr.state === 'pass') { tr.x += row.dir * 1100 * dt; if ((row.dir > 0 && tr.x > 960 + 60) || (row.dir < 0 && tr.x < -60)) { tr.state = 'idle'; tr.t = rnd(3, 7); } }
        }
      }
      if (state !== 'play') { cam += ((player ? player.r - 1.5 : 0) - cam) * 0.08; return; }
      if (player.bump) player.bump = Math.max(0, player.bump - dt);
      if (player.dead) {
        player.dead.t += dt;
        if (owl) { owl.t += dt; }
        return;
      }
      if (player.hop) { player.hop.t += dt; if (player.hop.t >= HOP) land(); }
      if (player.dead) return;
      var rr = player.hop && player.hop.t > HOP * 0.5 ? player.hop.tr : player.r, prow = rows[rr];
      var px = player.hop ? player.hop.fx + (player.hop.tx - player.hop.fx) * Math.min(1, player.hop.t / HOP) : player.x;
      if (player.log && !player.hop) {
        player.x += rows[player.r].dir * rows[player.r].speed * dt;
        if (player.x < 6 || player.x > 954) { die('drift'); return; }
      }
      if (prow.type === 'road') prow.cars.forEach(function (c) { if (px > c.x - 14 && px < c.x + c.w + 14) die('squash'); });
      if (prow.type === 'rail' && prow.train.state === 'pass') { var tx0 = prow.train.x, len = 840; var a = prow.dir > 0 ? tx0 - len : tx0, b = prow.dir > 0 ? tx0 : tx0 + len; if (px > a - 14 && px < b + 14) die('squash'); }
      if (player.dead) return;
      idleT += dt;
      if (idleT > IDLE_MAX) { owl = { t: 0 }; die('hibou'); }
      cam += ((player.r - 1.6) - cam) * Math.min(1, dt * 5);
    }

    /* ---------- Dessin ---------- */
    function yb(r) { return H - 64 - (r - cam) * CELL; }
    function drawRow(ctx, st, r, row) {
      var y = yb(r), v = st.view;
      if (row.type === 'grass') {
        ctx.fillStyle = r % 2 ? '#a9e34b' : '#94d82d'; ctx.fillRect(v.x, y - CELL, v.w, CELL);
        ctx.fillStyle = 'rgba(255,255,255,.18)'; for (var c = 0; c < COLS; c += 3) ctx.fillRect(c * CELL + ((r * 37) % 40), y - 30, 6, 3);
      } else if (row.type === 'road') {
        ctx.fillStyle = '#5c5f66'; ctx.fillRect(v.x, y - CELL, v.w, CELL);
        var nb = rows[r + 1];
        if (nb && nb.type === 'road') { ctx.fillStyle = '#fff'; for (var x = -40; x < 1000; x += 80) ctx.fillRect(x, y - CELL - 2, 40, 4); }
        ctx.fillStyle = '#495057'; ctx.fillRect(v.x, y - 4, v.w, 4);
      } else if (row.type === 'river') {
        ctx.fillStyle = '#4dabf7'; ctx.fillRect(v.x, y - CELL, v.w, CELL);
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3;
        for (x = -60; x < 1020; x += 120) { var ox = ((t * 30 * (row.dir || 1)) % 120 + 120) % 120; ctx.beginPath(); ctx.moveTo(x + ox, y - 30 + (x % 240 ? 8 : -8)); ctx.quadraticCurveTo(x + ox + 12, y - 36 + (x % 240 ? 8 : -8), x + ox + 24, y - 30 + (x % 240 ? 8 : -8)); ctx.stroke(); }
      } else {
        ctx.fillStyle = '#868e96'; ctx.fillRect(v.x, y - CELL, v.w, CELL);
        ctx.fillStyle = '#8d5524'; for (x = 0; x < 960; x += 30) ctx.fillRect(x + 4, y - 50, 12, 40);
        ctx.fillStyle = '#ced4da'; ctx.fillRect(v.x, y - 44, v.w, 5); ctx.fillRect(v.x, y - 20, v.w, 5);
      }
    }
    function drawRowObjects(ctx, r, row) {
      var y = yb(r) - 8, c, i;
      if (row.type === 'grass') {
        for (c = 0; c < COLS; c++) {
          if (row.trees[c]) {
            var x = c * CELL;
            box(ctx, x + 22, y, 16, 14, '#8d5524', 8);
            var tall = ((c * 7 + r * 13) % 3) === 0;
            box(ctx, x + 8, y - 14, 44, tall ? 44 : 30, (c + r) % 2 ? '#2f9e44' : '#37b24d', 22);
            if (tall) box(ctx, x + 14, y - 58 - 4, 32, 12, '#51cf66', 14);
          }
        }
      }
      if (row.type === 'river') {
        if (row.lilyRow) for (c = 0; c < COLS; c++) if (row.lily[c]) {
          ctx.fillStyle = '#2b8a3e'; ctx.beginPath(); ctx.ellipse(c * CELL + 30, y - 16, 26, 15, 0, 0.3, Math.PI * 2 - 0.1); ctx.lineTo(c * CELL + 30, y - 16); ctx.fill();
          ctx.fillStyle = '#51cf66'; ctx.beginPath(); ctx.ellipse(c * CELL + 30, y - 20, 24, 13, 0, 0.3, Math.PI * 2 - 0.1); ctx.lineTo(c * CELL + 30, y - 20); ctx.fill();
          if ((c + r) % 4 === 0) { ctx.fillStyle = '#f783ac'; ctx.beginPath(); ctx.arc(c * CELL + 20, y - 24, 5, 0, 7); ctx.fill(); }
        }
        row.logs.forEach(function (L) {
          box(ctx, L.x, y - 6, L.w, 12, '#a0673a', 20);
          ctx.fillStyle = '#d9a066'; ctx.beginPath(); ctx.ellipse(L.x + L.w - 6, y - 24, 6, 10, 0, 0, 7); ctx.fill();
          ctx.strokeStyle = '#8d5524'; ctx.lineWidth = 2; for (var k = 30; k < L.w - 20; k += 50) { ctx.beginPath(); ctx.moveTo(L.x + k, y - 36); ctx.lineTo(L.x + k + 14, y - 36); ctx.stroke(); }
        });
      }
      if (row.type === 'road') row.cars.forEach(function (car) {
        var x = car.x;
        ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(x + 4, y - 4, car.w, 6);
        if (car.truck) { box(ctx, x, y - 6, car.w, 34, '#f1f3f5', 20); box(ctx, row.dir > 0 ? x + car.w - 30 : x, y - 6, 30, 26, car.color, 20); }
        else { box(ctx, x, y - 6, car.w, 20, car.color, 22); box(ctx, x + 12, y - 26, car.w - 26, 14, '#e7f5ff', 14); }
        ctx.fillStyle = '#212529'; ctx.fillRect(x + 8, y - 8, 14, 8); ctx.fillRect(x + car.w - 22, y - 8, 14, 8);
        ctx.fillStyle = '#fff3bf'; ctx.fillRect(row.dir > 0 ? x + car.w - 6 : x, y - 22, 6, 6);
      });
      if (row.type === 'rail') {
        var tr = row.train, blink = tr.state === 'warn' && Math.floor(t * 8) % 2 === 0;
        ctx.fillStyle = '#495057'; ctx.fillRect(930, y - 70, 6, 60);
        ctx.fillStyle = blink ? '#ff3b30' : '#5c2121'; ctx.beginPath(); ctx.arc(933, y - 74, 9, 0, 7); ctx.fill();
        if (blink) { ctx.fillStyle = 'rgba(255,59,48,.25)'; ctx.beginPath(); ctx.arc(933, y - 74, 22, 0, 7); ctx.fill(); }
        if (tr.state === 'pass') {
          var len = 840, x0 = row.dir > 0 ? tr.x - len : tr.x;
          for (var w = 0; w < 6; w++) {
            var cx = x0 + w * 140;
            box(ctx, cx, y - 6, 134, 40, w === (row.dir > 0 ? 5 : 0) ? '#e03131' : '#4c6ef5', 22);
            ctx.fillStyle = '#e7f5ff'; for (i = 0; i < 4; i++) ctx.fillRect(cx + 12 + i * 30, y - 38, 18, 12);
          }
        }
      }
      for (c = 0; c < COLS; c++) if (row.coins[c]) {
        var sx = Math.abs(Math.cos(t * 4 + c)), cxp = c * CELL + 30;
        ctx.fillStyle = '#f59f00'; ctx.fillRect(cxp - 12 * sx, y - 40, 24 * sx, 24);
        ctx.fillStyle = '#ffd43b'; ctx.fillRect(cxp - 9 * sx, y - 37, 18 * sx, 18);
      }
    }
    function drawHero(ctx, kind, x, y, lift, squash) {
      ctx.save(); ctx.translate(x, y - lift);
      if (squash) ctx.scale(1.5, 0.3);
      var bw = 36, bx = -18, by = 0;
      var body = { lapin: '#ffffff', poussin: '#ffd43b', grenouille: '#69db7c', chaton: '#ffa94d', pingouin: '#343a40', licorne: '#ffffff' }[kind];
      if (kind === 'lapin') { box(ctx, bx + 6, by - 30, 7, 26, '#ffffff', 8); box(ctx, bx + 23, by - 30, 7, 26, '#ffffff', 8); ctx.fillStyle = '#ffc9de'; ctx.fillRect(bx + 8, by - 54, 3, 20); ctx.fillRect(bx + 25, by - 54, 3, 20); }
      if (kind === 'chaton') { ctx.fillStyle = '#ffa94d'; ctx.beginPath(); ctx.moveTo(bx + 2, by - 48); ctx.lineTo(bx + 8, by - 62); ctx.lineTo(bx + 14, by - 48); ctx.moveTo(bx + 22, by - 48); ctx.lineTo(bx + 28, by - 62); ctx.lineTo(bx + 34, by - 48); ctx.fill(); }
      if (kind === 'licorne') { ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.moveTo(bx + 14, by - 48); ctx.lineTo(bx + 18, by - 72); ctx.lineTo(bx + 22, by - 48); ctx.fill(); ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc'].forEach(function (c, i) { ctx.fillStyle = c; ctx.fillRect(bx + 30, by - 50 + i * 7, 9, 7); }); }
      box(ctx, bx, by, bw, 30, body, 20);
      if (kind === 'pingouin') { ctx.fillStyle = '#fff'; ctx.fillRect(bx + 6, by - 26, 24, 24); }
      if (kind === 'grenouille') { box(ctx, bx + 2, by - 30, 11, 10, '#fff', 6); box(ctx, bx + 23, by - 30, 11, 10, '#fff', 6); ctx.fillStyle = '#222'; ctx.fillRect(bx + 5, by - 46, 5, 5); ctx.fillRect(bx + 26, by - 46, 5, 5); ctx.fillStyle = '#e03131'; ctx.fillRect(bx + 10, by - 10, 16, 3); }
      else { ctx.fillStyle = kind === 'pingouin' ? '#212529' : '#2b1640'; ctx.fillRect(bx + 8, by - 22, 5, 6); ctx.fillRect(bx + 23, by - 22, 5, 6); }
      if (kind === 'lapin' || kind === 'licorne') { ctx.fillStyle = '#ff8fab'; ctx.fillRect(bx + 15, by - 14, 6, 4); }
      if (kind === 'poussin' || kind === 'pingouin') { ctx.fillStyle = '#ff922b'; ctx.fillRect(bx + 13, by - 14, 10, 6); if (kind === 'poussin') { ctx.fillStyle = '#ff6b6b'; ctx.fillRect(bx + 14, by - 56, 8, 6); } }
      if (kind === 'chaton') { ctx.strokeStyle = '#7a4b1e'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(bx - 4, by - 12); ctx.lineTo(bx + 8, by - 11); ctx.moveTo(bx + 28, by - 11); ctx.lineTo(bx + 40, by - 12); ctx.stroke(); ctx.fillStyle = '#ff8fab'; ctx.fillRect(bx + 16, by - 14, 4, 3); }
      ctx.restore();
    }
    function render(ctx, st) {
      ctx.fillStyle = '#94d82d'; ctx.fillRect(st.view.x, st.view.y, st.view.w, st.view.h);
      if (!rows) return;
      var lo = Math.max(0, Math.floor(cam) - 2), hi = Math.ceil(cam) + 11, r;
      for (r = hi; r >= lo; r--) if (rows[r]) drawRow(ctx, st, r, rows[r]);
      for (r = hi; r >= lo; r--) {
        if (!rows[r]) continue;
        drawRowObjects(ctx, r, rows[r]);
        var pr = player.hop ? (player.hop.t > HOP * 0.5 ? player.hop.tr : player.hop.fr) : player.r;
        if (pr === r && !(player.dead && (player.dead.kind === 'splash' || player.dead.kind === 'hibou' && player.dead.t > 0.6))) {
          var k = player.hop ? Math.min(1, player.hop.t / HOP) : 0;
          var x = player.hop ? player.hop.fx + (player.hop.tx - player.hop.fx) * k : player.x;
          var y = player.hop ? yb(player.hop.fr) + (yb(player.hop.tr) - yb(player.hop.fr)) * k : yb(player.r);
          var lift = player.hop ? Math.sin(k * Math.PI) * 22 : 0;
          if (player.bump) x += Math.sin(player.bump * 60) * 3;
          ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y - 12, 20, 6, 0, 0, 7); ctx.fill();
          drawHero(ctx, store.hero, x, y - 12, lift, player.dead && player.dead.kind === 'squash');
        }
      }
      parts.forEach(function (q) { ctx.globalAlpha = Math.max(0, q.life * 2); ctx.fillStyle = q.c; ctx.fillRect(q.x - 4, yb(q.r) + q.y - 4, 8, 8); });
      ctx.globalAlpha = 1;
      // hibou
      if (player.dead && player.dead.kind === 'hibou') {
        var tt = player.dead.t, hx = player.x, hy = tt < 0.6 ? -80 + (yb(player.r) + 40) * (tt / 0.6) : yb(player.r) - 40 - (tt - 0.6) * 700;
        ctx.save(); ctx.translate(hx, hy);
        ctx.fillStyle = '#8d5524'; ctx.beginPath(); ctx.ellipse(0, 0, 40, 46, 0, 0, 7); ctx.fill();
        var wf = Math.sin(t * 25) * 20; ctx.beginPath(); ctx.ellipse(-50, -10 + wf, 30, 14, -0.4, 0, 7); ctx.ellipse(50, -10 + wf, 30, 14, 0.4, 0, 7); ctx.fill();
        ctx.fillStyle = '#f1d6b0'; ctx.beginPath(); ctx.ellipse(0, 14, 24, 26, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-14, -14, 13, 0, 7); ctx.arc(14, -14, 13, 0, 7); ctx.fill();
        ctx.fillStyle = '#2b1640'; ctx.beginPath(); ctx.arc(-14, -12, 6, 0, 7); ctx.arc(14, -12, 6, 0, 7); ctx.fill();
        ctx.fillStyle = '#ff922b'; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.lineTo(0, 10); ctx.fill();
        if (tt > 0.6) drawHero(ctx, store.hero, 0, 70, 0, false);
        ctx.restore();
      }
      // bandeau du score
      if (state === 'play' || state === 'over') {
        D.text(ctx, String(score), 480, 40, 46, '#fff', 'center', '#3b1d5e');
        ctx.fillStyle = '#f59f00'; ctx.beginPath(); ctx.arc(560, 40, 13, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(560, 40, 9, 0, 7); ctx.fill();
        D.text(ctx, String(store.coins), 580, 41, 22, '#ffe066', 'left', '#3b1d5e');
        if (idleT > IDLE_MAX - 4 && !player.dead) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 10); D.text(ctx, '🦉 Avance vite !', 480, 86, 22, '#fff', 'center', '#c92a2a'); ctx.globalAlpha = 1; }
      }
    }

    openMenu();
    return { destroy: function () { window.removeEventListener('keydown', keyH); stage.destroy(); } };
  }

  LUDO.registerGame({
    id: 'traverse-tout', name: 'Traverse-Tout', inspiredBy: 'Crossy Road',
    tagline: 'Traverse les routes et les rivières sans te faire attraper !',
    colors: ['#51cf66', '#339af0'],
    progress: function (s) { return '🏆 ' + (s.best || 0) + ' · 🪙 ' + (s.coins || 0); },
    start: start
  });
})();

/* Glou-Glou — creuse la terre pour guider l'eau jusqu'au bain de Plouf (inspiré de Where's My Water? 2) */
(function () {
  'use strict';
  var P = window.GlouGlouPhysics, LEVELS = window.GLOU_GLOU_LEVELS;
  var ui = LUDO.ui, D = LUDO.draw, S = LUDO.sound;
  var W = 960, H = 580, TOP = 40, BRUSH = 22;

  function hash(x, y) { var h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }

  function start(root, api) {
    var store = api.store;
    store.levels = store.levels || {}; store.skipped = store.skipped || {};
    var world = null, levelIdx = 0, mode = 'menu', terrain = document.createElement('canvas'), tctx, dirty = true;
    var lastPt = {}, crumbs = [], fx = [], showHint = false, fails = 0, endTimer = 0, dug = 0, calmWarned = false, t = 0, menuPanel = null, endPanel = null, winT = 0;
    terrain.width = 960; terrain.height = 540; tctx = terrain.getContext('2d');

    var stage = LUDO.createStage(root, { W: W, H: H, update: update, render: render, onDown: onDown, onMove: onMove, onUp: onUp });
    var hud = ui.hud(root, [
      { id: 'home', icon: '🏠', label: 'Retour au catalogue', onClick: function () { api.exit(); } },
      { id: 'levels', icon: '🗂️', label: 'Choisir un niveau', onClick: function () { openMenu(); } },
      { id: 'hint', icon: '💡', label: 'Indice', side: 'right', onClick: function () { if (mode === 'play') { showHint = !showHint; if (showHint) ui.toast(root, '💡 ' + LEVELS[levelIdx].hint); } } },
      { id: 'restart', icon: '🔄', label: 'Recommencer', side: 'right', onClick: function () { loadLevel(levelIdx); } },
      { id: 'sound', icon: S.isOn() ? '🔊' : '🔇', label: 'Son', side: 'right', onClick: function () { S.set(!S.isOn()); hud.btn.sound.textContent = S.isOn() ? '🔊' : '🔇'; } }
    ]);

    function isUnlocked(i) { return i === 0 || store.levels[i - 1] != null || !!store.skipped[i - 1]; }
    function totalDucks() { var n = 0; for (var k in store.levels) n += store.levels[k] || 0; return n; }
    function closePanels() { if (menuPanel) { menuPanel.close(); menuPanel = null; } if (endPanel) { endPanel.close(); endPanel = null; } }

    function duckIcons(n, total) { var s = ''; for (var i = 0; i < total; i++) s += '<span class="dk ' + (i < n ? 'on' : '') + '">🦆</span>'; return '<span class="ducks">' + s + '</span>'; }
    function openMenu() {
      mode = 'menu'; closePanels(); hud.show(false);
      var body = ui.el('div', 'level-menu');
      var maxD = 0; LEVELS.forEach(function (L) { maxD += countDucks(L); });
      body.appendChild(ui.el('p', 'menu-sub', '🦆 ' + totalDucks() + ' / ' + maxD + ' canards'));
      var grid = ui.el('div', 'level-grid');
      LEVELS.forEach(function (L, i) {
        var ok = isUnlocked(i), st = store.levels[i], nd = countDucks(L);
        var b = ui.button('<b>' + (i + 1) + '</b>' + (ok ? (st != null ? duckIcons(st, nd) : (store.skipped[i] ? '<span class="skip">passé</span>' : duckIcons(0, nd))) : '<span class="lock">🔒</span>'), 'level-btn' + (ok ? '' : ' locked'), function () { if (ok) { menuPanel.close(); menuPanel = null; loadLevel(i); } });
        b.style.setProperty('--d', (i * 0.03) + 's');
        grid.appendChild(b);
      });
      body.appendChild(grid);
      menuPanel = ui.panel(root, { title: '💧 Glou-Glou', body: body, cls: 'theme-glou', buttons: [{ label: '🏠 Catalogue', cls: 'secondary', onClick: function () { api.exit(); } }] });
    }
    function countDucks(L) { var n = 0; L.map.forEach(function (r) { for (var i = 0; i < r.length; i++) if (r[i] === 'D') n++; }); return n; }

    function loadLevel(i) {
      closePanels();
      if (i !== levelIdx) fails = 0;
      levelIdx = i; world = new P.World(LEVELS[i]); mode = 'play'; dirty = true; crumbs = []; fx = []; showHint = false; dug = 0; calmWarned = false; winT = 0; hud.show(true);
      ui.toast(root, 'Niveau ' + (i + 1) + ' · ' + LEVELS[i].name);
    }

    function toMap(p) { return { x: p.x, y: p.y - TOP }; }
    function onDown(p, id) { if (mode !== 'play' && mode !== 'won') return; lastPt[id] = toMap(p); digAt(lastPt[id], lastPt[id]); }
    function onMove(p, id) { if (!lastPt[id] || (mode !== 'play' && mode !== 'won')) return; var q = toMap(p); digAt(lastPt[id], q); lastPt[id] = q; }
    function onUp(p, id) { delete lastPt[id]; }
    function digAt(a, b) {
      var n = world.digLine(a, b, BRUSH);
      if (n) {
        dirty = true; dug += n; calmWarned = false; S.play('dig');
        for (var i = 0; i < Math.min(4, n); i++) crumbs.push({ x: b.x + (Math.random() - 0.5) * 30, y: b.y + (Math.random() - 0.5) * 30, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 120, life: 0.6 });
      }
    }

    function update(dt) {
      t += dt;
      for (var i = crumbs.length - 1; i >= 0; i--) { var c = crumbs[i]; c.life -= dt; c.vy += 600 * dt; c.x += c.vx * dt; c.y += c.vy * dt; if (c.life <= 0) crumbs.splice(i, 1); }
      for (i = fx.length - 1; i >= 0; i--) { fx[i].life -= dt; if (fx[i].life <= 0) fx.splice(i, 1); }
      if (!world || mode === 'menu' || mode === 'end') return;
      world.step();
      world.events.forEach(function (e) {
        if (e === 'duck') { S.play('duck'); world.ducks.forEach(function (d) { if (d.got && !d.fx) { d.fx = 1; fx.push({ type: 'duck', x: d.x, y: d.y, life: 1 }); } }); }
        else if (e === 'glou') S.play('splash');
        else if (e === 'algae') { if (Math.random() < 0.1) S.play('pop'); }
      });
      world.events.length = 0;
      if (mode === 'play') {
        if (world.won()) { mode = 'won'; winT = 0; S.play('win'); fx.push({ type: 'text', text: 'Glou-glou !', x: 480, y: 250, life: 1.6 }); }
        else if (world.lost()) { mode = 'ending'; endTimer = 0.8; }
        else if (dug > 0 && world.calm > 200 && !calmWarned) { calmWarned = true; ui.toast(root, '💧 L\'eau est bloquée : creuse encore, ou appuie sur 🔄'); }
      }
      if (mode === 'won') { winT += dt; if (winT > 1.8) { mode = 'end'; onWin(); } }
      if (mode === 'ending') { endTimer -= dt; if (endTimer <= 0) { mode = 'end'; onFail(); } }
    }
    function onWin() {
      var got = world.ducksGot(), nd = world.ducks.length, prev = store.levels[levelIdx];
      if (prev == null || got > prev) store.levels[levelIdx] = got;
      api.save(); fails = 0;
      var next = levelIdx + 1 < LEVELS.length;
      endPanel = ui.panel(root, {
        title: 'Plouf a pris son bain !', cls: 'theme-glou',
        body: '<div class="big-ducks">' + duckIcons(got, nd) + '</div><p>' + (got === nd ? 'Tous les canards sont là, génial !' : 'Bravo ! Fais passer l\'eau sur tous les canards pour les récupérer.') + '</p>',
        buttons: [
          { label: '🔄 Rejouer', cls: 'secondary', onClick: function () { loadLevel(levelIdx); } },
          next ? { label: '▶ Niveau suivant', cls: 'primary', onClick: function () { loadLevel(levelIdx + 1); } } : { label: '🏆 Tous les niveaux', cls: 'primary', onClick: openMenu }
        ]
      });
      if (!next) ui.toast(root, '🏆 Tu as terminé Glou-Glou !');
    }
    function onFail() {
      fails++; S.play('lose');
      endPanel = ui.panel(root, {
        title: 'Il n\'y a plus assez d\'eau…', cls: 'theme-glou',
        body: '<p>' + (fails >= 3 ? 'Ce niveau est difficile. Regarde l\'indice ou passe au suivant.' : 'L\'eau s\'est perdue en chemin. On réessaie ?') + '</p>',
        buttons: [
          { label: '💡 Indice', cls: 'secondary', onClick: function () { loadLevel(levelIdx); showHint = true; ui.toast(root, '💡 ' + LEVELS[levelIdx].hint); } },
          fails >= 3 && levelIdx + 1 < LEVELS.length ? { label: '⏭ Passer', cls: 'secondary', onClick: function () { store.skipped[levelIdx] = true; api.save(); loadLevel(levelIdx + 1); } } : null,
          { label: '🔄 Recommencer', cls: 'primary', onClick: function () { loadLevel(levelIdx); } }
        ]
      });
    }

    /* ---------------- Dessin ---------------- */
    function redrawTerrain() {
      var g = world.grid, GW = P.GW, GH = P.GH, c = tctx;
      c.clearRect(0, 0, 960, 540);
      for (var y = 0; y < GH; y++) for (var x = 0; x < GW; x++) {
        var v = g[y * GW + x]; if (!v) continue;
        var h = hash(x, y);
        if (v === 1) { var blob = Math.sin(x * 0.35) * Math.cos(y * 0.42) + Math.sin((x + y) * 0.21); var l = 40 + blob * 2.2 + h * 2.5; c.fillStyle = 'hsl(28,55%,' + l + '%)'; }
        else if (v === 2) { c.fillStyle = 'hsl(225,14%,' + (55 + h * 3 + ((x >> 1) + (y >> 1)) % 2 * 3) + '%)'; }
        else { c.fillStyle = 'hsl(' + (110 + h * 20) + ',60%,' + (38 + h * 8) + '%)'; }
        c.fillRect(x * 10, y * 10, 10, 10);
        if (v === 1 && h > 0.9) { c.fillStyle = 'rgba(90,45,15,.35)'; c.beginPath(); c.arc(x * 10 + 5, y * 10 + 5, 2.2, 0, 7); c.fill(); }
        if (v === 1 && h < 0.04) { c.fillStyle = 'rgba(255,225,180,.45)'; c.beginPath(); c.arc(x * 10 + 5, y * 10 + 5, 1.8, 0, 7); c.fill(); }
        if (v === 3 && h > 0.5) { c.fillStyle = 'rgba(200,255,150,.6)'; c.beginPath(); c.arc(x * 10 + 5, y * 10 + 5, 2.5, 0, 7); c.fill(); }
      }
      // bordures claires/sombres au contact des galeries
      for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) {
        v = g[y * GW + x]; if (!v) continue;
        var up = y > 0 ? g[(y - 1) * GW + x] : 1, dn = y < GH - 1 ? g[(y + 1) * GW + x] : 1, lf = x > 0 ? g[y * GW + x - 1] : 1, rt = x < GW - 1 ? g[y * GW + x + 1] : 1;
        var col = v === 1 ? '#e0a066' : v === 2 ? '#c9d0e0' : '#9be07a', dark = v === 1 ? '#5c3214' : v === 2 ? '#4a5266' : '#2e6b2a';
        if (!up) { c.fillStyle = col; c.fillRect(x * 10, y * 10, 10, 3); }
        if (!dn) { c.fillStyle = dark; c.fillRect(x * 10, y * 10 + 7, 10, 3); }
        if (!lf) { c.fillStyle = dark; c.fillRect(x * 10, y * 10, 2, 10); }
        if (!rt) { c.fillStyle = dark; c.fillRect(x * 10 + 8, y * 10, 2, 10); }
      }
      dirty = false;
    }
    function caveBg(ctx, st) {
      var v = st.view;
      ctx.fillStyle = '#2d1b3d'; ctx.fillRect(v.x, v.y, v.w, v.h);
      var g = ctx.createLinearGradient(0, TOP, 0, H); g.addColorStop(0, '#4a2c5e'); g.addColorStop(1, '#2a1838');
      ctx.fillStyle = g; ctx.fillRect(0, TOP, W, 540);
      ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 2;
      for (var y = TOP; y < H; y += 30) { for (var x = (((y - TOP) / 30) % 2) * 30; x < W; x += 60) { ctx.strokeRect(x + 1, y + 1, 58, 28); } }
      // bandeau supérieur arc-en-ciel
      var cols = ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'];
      var bw = v.w / cols.length;
      for (var i = 0; i < cols.length; i++) { ctx.fillStyle = cols[i]; ctx.fillRect(v.x + i * bw, v.y, bw + 1, TOP - v.y); }
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(v.x, TOP - 6, v.w, 6);
    }
    function drawDuck(ctx, x, y, s, alpha) {
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.scale(s, s);
      ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.ellipse(0, 4, 13, 9, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(7, -6, 7, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff922b'; ctx.beginPath(); ctx.moveTo(13, -6); ctx.lineTo(20, -4); ctx.lineTo(13, -2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(9, -8, 1.6, 0, 7); ctx.fill();
      ctx.fillStyle = '#fab005'; ctx.beginPath(); ctx.ellipse(-3, 4, 6, 4, -0.3, 0, 7); ctx.fill();
      ctx.restore();
    }
    function drawPlouf(ctx, x, y, joy) {
      // Plouf, l'axolotl rose
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = '#ff8fc8';
      [-1, 1].forEach(function (s) { for (var k = 0; k < 3; k++) { ctx.save(); ctx.rotate(s * (0.5 + k * 0.45)); ctx.beginPath(); ctx.ellipse(s * 18, -6, 9, 3.5, 0, 0, 7); ctx.fill(); ctx.restore(); } });
      ctx.fillStyle = '#ffc2e2'; ctx.beginPath(); ctx.ellipse(0, 0, 17, 13, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#2b1640'; ctx.beginPath(); ctx.arc(-7, -3, 2.6, 0, 7); ctx.arc(7, -3, 2.6, 0, 7); ctx.fill();
      ctx.strokeStyle = '#c2255c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 2, joy ? 6 : 4, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,80,150,.5)'; ctx.beginPath(); ctx.arc(-11, 4, 3, 0, 7); ctx.arc(11, 4, 3, 0, 7); ctx.fill();
      ctx.restore();
    }
    function drawPipe(ctx) {
      var p = world.pipe;
      ctx.fillStyle = '#2b8a3e'; ctx.fillRect(p.x - 6, p.y - 4, p.w + 12, 10);
      ctx.fillStyle = '#51cf66'; ctx.fillRect(p.x - 6, p.y - 4, p.w + 12, 4);
      ctx.fillStyle = '#1b5e20'; ctx.fillRect(p.x + 4, p.y + 6, p.w - 8, p.h);
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
      for (var i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(p.x + i * p.w / 4, p.y + 6); ctx.lineTo(p.x + i * p.w / 4, p.y + p.h); ctx.stroke(); }
      var a = 0.6 + Math.sin(t * 5) * 0.4;
      ctx.fillStyle = 'rgba(255,255,255,' + a + ')'; ctx.beginPath(); ctx.moveTo(p.x + p.w / 2, p.y - 30); ctx.lineTo(p.x + p.w / 2 - 10, p.y - 44); ctx.lineTo(p.x + p.w / 2 + 10, p.y - 44); ctx.closePath(); ctx.fill();
    }
    function drawHint(ctx) {
      var segs = LEVELS[levelIdx].path || [];
      ctx.save(); ctx.setLineDash([8, 10]); ctx.lineDashOffset = -t * 30; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      segs.forEach(function (s) { ctx.beginPath(); s.forEach(function (c, i) { var x = c[0] * 30 + 15, y = c[1] * 30 + 15; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke(); });
      ctx.restore();
    }

    function render(ctx, st) {
      caveBg(ctx, st);
      if (!world) return;
      if (dirty) redrawTerrain();
      ctx.save(); ctx.translate(0, TOP);
      world.ducks.forEach(function (d) { if (!d.got) drawDuck(ctx, d.x, d.y + Math.sin(t * 3 + d.x) * 2, 1, 1); });
      // eau
      var ps = world.particles;
      ctx.fillStyle = '#3fa9f5';
      ctx.beginPath(); for (var i = 0; i < ps.length; i++) { ctx.moveTo(ps[i].x + 7.5, ps[i].y); ctx.arc(ps[i].x, ps[i].y, 7.5, 0, 6.283); } ctx.fill();
      ctx.fillStyle = '#8fd8ff';
      ctx.beginPath(); for (i = 0; i < ps.length; i++) { ctx.moveTo(ps[i].x + 2.5, ps[i].y - 2); ctx.arc(ps[i].x, ps[i].y - 2, 3.6, 0, 6.283); } ctx.fill();
      ctx.drawImage(terrain, 0, 0);
      drawPipe(ctx);
      crumbs.forEach(function (c) { ctx.globalAlpha = Math.max(0, c.life / 0.6); ctx.fillStyle = '#8a5a2b'; ctx.fillRect(c.x - 3, c.y - 3, 6, 6); });
      ctx.globalAlpha = 1;
      if (showHint && mode === 'play') drawHint(ctx);
      fx.forEach(function (f) {
        if (f.type === 'duck') { var k = 1 - f.life; drawDuck(ctx, f.x, f.y - k * 60, 1 + k * 0.8, f.life); }
        else if (f.type === 'text') { ctx.globalAlpha = Math.min(1, f.life); D.text(ctx, f.text, f.x, f.y - (1.6 - f.life) * 20, 56, '#8fd8ff', 'center', '#0b3d91'); ctx.globalAlpha = 1; }
      });
      ctx.restore();
      // bandeau : baignoire de Plouf + canards
      var frac = Math.min(1, world.delivered / world.need);
      var bx = 330, by = 8, bw = 220;
      ctx.fillStyle = 'rgba(255,255,255,.9)'; D.roundRect(ctx, bx - 50, by - 2, bw + 170, 30, 15); ctx.fill();
      ctx.fillStyle = '#e7f5ff'; D.roundRect(ctx, bx, by + 4, bw, 18, 9); ctx.fill();
      if (frac > 0) { var gr = ctx.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, '#74c0fc'); gr.addColorStop(1, '#1c7ed6'); ctx.fillStyle = gr; D.roundRect(ctx, bx, by + 4, Math.max(18, bw * frac), 18, 9); ctx.fill(); }
      ctx.strokeStyle = '#1c7ed6'; ctx.lineWidth = 2; D.roundRect(ctx, bx, by + 4, bw, 18, 9); ctx.stroke();
      drawPlouf(ctx, bx - 26, by + 13, frac >= 1);
      for (i = 0; i < world.ducks.length; i++) drawDuck(ctx, bx + bw + 30 + i * 36, by + 15, 0.85, world.ducks[i].got ? 1 : 0.25);
    }

    openMenu();
    return { destroy: function () { stage.destroy(); } };
  }

  LUDO.registerGame({
    id: 'glou-glou', name: 'Glou-Glou', inspiredBy: 'Where\'s My Water? 2',
    tagline: 'Creuse pour guider l\'eau jusqu\'au bain de Plouf !',
    colors: ['#3fa9f5', '#7c4dff'],
    progress: function (s) { var n = 0; for (var k in (s.levels || {})) n += s.levels[k] || 0; var tot = 0; (window.GLOU_GLOU_LEVELS || []).forEach(function (L) { L.map.forEach(function (r) { tot += (r.match(/D/g) || []).length; }); }); return '🦆 ' + n + ' / ' + tot; },
    start: start
  });
})();

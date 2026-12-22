/* Croque-Corde — coupe les cordes pour nourrir Croquinou (inspiré de Cut the Rope 2) */
(function () {
  'use strict';
  var P = window.CroqueCordePhysics, LEVELS = window.CROQUE_CORDE_LEVELS;
  var ui = LUDO.ui, D = LUDO.draw, S = LUDO.sound;
  var W = 960, H = 540;

  function start(root, api) {
    var store = api.store;
    store.levels = store.levels || {}; store.skipped = store.skipped || {};
    var sim = null, levelIdx = 0, mode = 'menu', trail = [], lastPt = {}, parts = [], showHint = false;
    var fails = 0, endTimer = 0, monsterAnim = { open: 0, chew: 0, sad: 0, blink: 0 }, candyRot = 0, menuPanel = null, endPanel = null, t = 0;

    var stage = LUDO.createStage(root, { update: update, render: render, onDown: onDown, onMove: onMove, onUp: onUp });
    var hud = ui.hud(root, [
      { id: 'home', icon: '🏠', label: 'Retour au catalogue', onClick: function () { api.exit(); } },
      { id: 'levels', icon: '🗂️', label: 'Choisir un niveau', onClick: function () { openMenu(); } },
      { id: 'hint', icon: '💡', label: 'Indice', side: 'right', onClick: function () { toggleHint(); } },
      { id: 'restart', icon: '🔄', label: 'Recommencer', side: 'right', onClick: function () { loadLevel(levelIdx); } },
      { id: 'sound', icon: S.isOn() ? '🔊' : '🔇', label: 'Son', side: 'right', onClick: function () { S.set(!S.isOn()); hud.btn.sound.textContent = S.isOn() ? '🔊' : '🔇'; } }
    ]);

    function isUnlocked(i) { return i === 0 || store.levels[i - 1] != null || !!store.skipped[i - 1]; }
    function totalStars() { var n = 0; for (var k in store.levels) n += store.levels[k] || 0; return n; }

    function openMenu() {
      mode = 'menu'; closePanels(); hud.show(false);
      var body = ui.el('div', 'level-menu');
      body.appendChild(ui.el('p', 'menu-sub', '⭐ ' + totalStars() + ' / ' + (LEVELS.length * 3) + ' étoiles'));
      var grid = ui.el('div', 'level-grid');
      LEVELS.forEach(function (L, i) {
        var ok = isUnlocked(i), st = store.levels[i];
        var b = ui.button('<b>' + (i + 1) + '</b>' + (ok ? (st != null ? ui.starsHTML(st) : (store.skipped[i] ? '<span class="skip">passé</span>' : '<span class="stars"><span class="st">★</span><span class="st">★</span><span class="st">★</span></span>')) : '<span class="lock">🔒</span>'), 'level-btn' + (ok ? '' : ' locked'), function () { if (ok) { menuPanel.close(); menuPanel = null; loadLevel(i); } });
        b.style.setProperty('--d', (i * 0.03) + 's');
        grid.appendChild(b);
      });
      body.appendChild(grid);
      menuPanel = ui.panel(root, { title: '🍬 Croque-Corde', body: body, cls: 'theme-croque', buttons: [{ label: '🏠 Catalogue', cls: 'secondary', onClick: function () { api.exit(); } }] });
    }
    function closePanels() {
      if (menuPanel) { menuPanel.close(); menuPanel = null; }
      if (endPanel) { endPanel.close(); endPanel = null; }
    }
    function loadLevel(i) {
      closePanels();
      if (i !== levelIdx) fails = 0;
      levelIdx = i; sim = new P.Sim(LEVELS[i]); mode = 'play'; trail = []; parts = []; showHint = false; endTimer = 0;
      monsterAnim.chew = 0; monsterAnim.sad = 0; hud.show(true);
    }
    function toggleHint() { if (mode === 'play') { showHint = !showHint; if (showHint) ui.toast(root, '💡 ' + LEVELS[levelIdx].hint); } }

    function onDown(p, id) {
      if (mode !== 'play') return;
      lastPt[id] = p; trail.push({ x: p.x, y: p.y, t: t, id: id, start: true });
      if (sim.popAt(p.x, p.y)) burst(sim.candy.x, sim.candy.y, '#bfe8ff', 14);
    }
    function onMove(p, id) {
      if (mode !== 'play' || !lastPt[id]) return;
      var a = lastPt[id];
      if (Math.abs(a.x - p.x) + Math.abs(a.y - p.y) < 2) return;
      var n = sim.cutSegment(a, p);
      if (n) S.play('cut');
      trail.push({ x: p.x, y: p.y, t: t, id: id });
      lastPt[id] = p;
    }
    function onUp(p, id) { delete lastPt[id]; }

    function burst(x, y, color, n) {
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 200;
        parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6 + Math.random() * 0.4, max: 1, c: color, r: 3 + Math.random() * 4 });
      }
    }

    function update(dt) {
      t += dt;
      for (var i = parts.length - 1; i >= 0; i--) { var q = parts[i]; q.life -= dt; q.vy += 400 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.life <= 0) parts.splice(i, 1); }
      while (trail.length && t - trail[0].t > 0.18) trail.shift();
      monsterAnim.blink = (Math.sin(t * 1.3) > 0.985) ? 1 : 0;
      if (!sim) return;
      var c = sim.candy;
      var prevState = sim.state;
      sim.step();
      candyRot += (c.x - c.px) * 0.02;
      var dm = P.dist(c.x, c.y, sim.monster.x, sim.monster.y);
      var target = (sim.state === 'play' && dm < 210) ? 1 - dm / 210 : 0;
      monsterAnim.open += (target - monsterAnim.open) * 0.2;
      sim.events.forEach(function (e) {
        if (e === 'star') { S.play('star'); var s = sim.stars.filter(function (z) { return z.got && !z.fx; })[0]; if (s) { s.fx = 1; burst(s.x, s.y, '#ffd23f', 16); } }
        else if (e === 'bubble') S.play('bubble');
        else if (e === 'pop') S.play('pop');
        else if (e === 'pin') S.play('click');
        else if (e === 'win') { S.play('eat'); monsterAnim.chew = 1; burst(sim.monster.x, sim.monster.y - 20, '#ff7eb6', 20); }
        else if (e === 'fail') { S.play('lose'); monsterAnim.sad = 1; burst(c.x, c.y, '#ff5d8f', 18); }
      });
      sim.events.length = 0;
      if (mode === 'play' && prevState === 'play' && sim.state !== 'play') { endTimer = sim.state === 'win' ? 1.2 : 0.8; mode = 'ending'; }
      if (mode === 'ending') { endTimer -= dt; if (endTimer <= 0) { mode = 'end'; sim.state === 'win' ? onWin() : onFail(); } }
      if (monsterAnim.chew > 0) monsterAnim.chew = Math.max(0, monsterAnim.chew - dt * 0.8);
    }

    function onWin() {
      var got = sim.collected, prev = store.levels[levelIdx];
      var better = prev == null || got > prev;
      if (better) store.levels[levelIdx] = got;
      api.save(); fails = 0; S.play('win');
      var next = levelIdx + 1 < LEVELS.length;
      var body = '<div class="big-stars">' + [0, 1, 2].map(function (i) { return '<span class="bs ' + (i < got ? 'on' : '') + '" style="--d:' + (0.2 + i * 0.25) + 's">★</span>'; }).join('') + '</div>' +
        '<p>' + (got === 3 ? 'Parfait, toutes les étoiles !' : got === 0 ? 'Bravo ! Essaie d\'attraper les étoiles en passant.' : 'Bravo ! Tu peux encore attraper ' + (3 - got) + ' étoile' + (3 - got > 1 ? 's' : '') + '.') + '</p>';
      endPanel = ui.panel(root, {
        title: 'Miam ! Niveau ' + (levelIdx + 1) + ' réussi', body: body, cls: 'theme-croque',
        buttons: [
          { label: '🔄 Rejouer', cls: 'secondary', onClick: function () { loadLevel(levelIdx); } },
          next ? { label: '▶ Niveau suivant', cls: 'primary', onClick: function () { loadLevel(levelIdx + 1); } } : { label: '🏆 Tous les niveaux', cls: 'primary', onClick: openMenu }
        ]
      });
      if (!next) ui.toast(root, '🏆 Tu as terminé Croque-Corde !');
    }
    function onFail() {
      fails++;
      var why = sim.failWhy === 'spikes' ? 'Aïe, les piquants !' : 'Oups, le bonbon s\'est échappé !';
      endPanel = ui.panel(root, {
        title: why, body: '<p>' + (fails >= 3 ? 'Ce niveau est coriace. Tu peux regarder l\'indice ou passer au suivant.' : 'Croquinou a encore faim. On réessaie ?') + '</p>', cls: 'theme-croque',
        buttons: [
          { label: '💡 Indice', cls: 'secondary', onClick: function () { loadLevel(levelIdx); showHint = true; ui.toast(root, '💡 ' + LEVELS[levelIdx].hint); } },
          fails >= 3 && levelIdx + 1 < LEVELS.length ? { label: '⏭ Passer', cls: 'secondary', onClick: function () { store.skipped[levelIdx] = true; api.save(); loadLevel(levelIdx + 1); } } : null,
          { label: '🔄 Recommencer', cls: 'primary', onClick: function () { loadLevel(levelIdx); } }
        ]
      });
    }

    /* ---------------- Dessin ---------------- */
    function bg(ctx, st) {
      var v = st.view;
      var g = ctx.createLinearGradient(0, v.y, 0, v.y + v.h);
      g.addColorStop(0, '#fff1f8'); g.addColorStop(1, '#e6f3ff');
      ctx.fillStyle = g; ctx.fillRect(v.x, v.y, v.w, v.h);
      ctx.fillStyle = 'rgba(255,170,210,.22)';
      for (var y = Math.floor(v.y / 60) * 60; y < v.y + v.h; y += 60) for (var x = Math.floor(v.x / 60) * 60; x < v.x + v.w; x += 60) {
        ctx.beginPath(); ctx.arc(x + ((y / 60) % 2 ? 30 : 0), y, 7, 0, 7); ctx.fill();
      }
      // bandes arc-en-ciel discrètes en bas
      var cols = ['#ffb3c7', '#ffd59e', '#fff3a3', '#c3f0b8', '#b8e2ff', '#d9c2ff'];
      for (var i = 0; i < cols.length; i++) { ctx.fillStyle = cols[i]; ctx.globalAlpha = 0.55; ctx.fillRect(v.x, H - 12 + i * 4, v.w, 4); }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#f7d9a8'; ctx.fillRect(v.x, H + 12, v.w, v.y + v.h - H);
    }
    function drawRope(ctx, r, alpha) {
      ctx.globalAlpha = alpha;
      for (var pass = 0; pass < 2; pass++) {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.lineWidth = pass ? 5 : 9; ctx.strokeStyle = pass ? '#e8b27a' : '#8a5a2b';
        ctx.beginPath(); var on = false;
        for (var j = 0; j < r.links.length; j++) {
          var l = r.links[j];
          if (!l.alive) { on = false; continue; }
          if (!on) { ctx.moveTo(l.a.x, l.a.y); on = true; }
          ctx.lineTo(l.b.x, l.b.y);
        }
        ctx.stroke();
      }
      // petites torsades
      ctx.strokeStyle = '#b97b40'; ctx.lineWidth = 2;
      for (j = 0; j < r.links.length; j += 1) {
        l = r.links[j]; if (!l.alive) continue;
        var mx = (l.a.x + l.b.x) / 2, my = (l.a.y + l.b.y) / 2, dx = l.b.x - l.a.x, dy = l.b.y - l.a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        ctx.beginPath(); ctx.moveTo(mx - dy / d * 3 - dx / d * 2, my + dx / d * 3 - dy / d * 2); ctx.lineTo(mx + dy / d * 3 + dx / d * 2, my - dx / d * 3 + dy / d * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    function drawAnchor(ctx, x, y) {
      ctx.fillStyle = '#7a4b1e'; ctx.beginPath(); ctx.arc(x, y + 2, 13, 0, 7); ctx.fill();
      var g = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, 12); g.addColorStop(0, '#fff2b0'); g.addColorStop(1, '#e0a420');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill();
      ctx.strokeStyle = '#9a6a10'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y); ctx.stroke();
    }
    function drawCandy(ctx, c) {
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(candyRot);
      // papillotes
      ctx.fillStyle = '#ff5d8f';
      [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.moveTo(s * 18, 0); ctx.lineTo(s * 36, -13); ctx.lineTo(s * 32, 0); ctx.lineTo(s * 36, 13); ctx.closePath(); ctx.fill(); });
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, P.CANDY_R, 0, 7); ctx.fill();
      for (var i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 ? '#ffd23f' : '#ff4f81';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, P.CANDY_R, i * Math.PI / 3, i * Math.PI / 3 + Math.PI / 6); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(-7, -8, 7, 0, 7); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#c2185b'; ctx.beginPath(); ctx.arc(0, 0, P.CANDY_R, 0, 7); ctx.stroke();
      ctx.restore();
    }
    function drawBubble(ctx, x, y, r) {
      ctx.fillStyle = 'rgba(160,220,255,.28)'; ctx.strokeStyle = 'rgba(80,160,230,.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.ellipse(x - r * 0.4, y - r * 0.45, r * 0.22, r * 0.12, -0.6, 0, 7); ctx.fill();
    }
    function drawMonster(ctx, m, c) {
      var x = m.x, y = m.y, bounce = Math.sin(t * 3) * 2, sad = monsterAnim.sad, chew = monsterAnim.chew;
      // nuage-coussin
      ctx.fillStyle = '#ffffff';
      [[-46, 40, 24], [-18, 46, 28], [18, 46, 28], [46, 40, 24], [0, 36, 30]].forEach(function (b) { ctx.beginPath(); ctx.arc(x + b[0], y + b[1], b[2], 0, 7); ctx.fill(); });
      ctx.strokeStyle = 'rgba(150,170,220,.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x - 46, y + 40, 24, 1.6, 3.6); ctx.stroke();
      y += bounce;
      // cornes
      ctx.fillStyle = '#ffd23f';
      [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.moveTo(x + s * 18, y - 36); ctx.lineTo(x + s * 30, y - 60); ctx.lineTo(x + s * 36, y - 30); ctx.closePath(); ctx.fill(); });
      // corps
      var g = ctx.createRadialGradient(x - 14, y - 18, 8, x, y, 52);
      g.addColorStop(0, '#ffb27a'); g.addColorStop(1, '#ff6a2b');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 50, 46 - chew * 4 * Math.abs(Math.sin(t * 20)), 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd8b8'; ctx.beginPath(); ctx.ellipse(x, y + 20, 30, 20, 0, 0, 7); ctx.fill();
      // yeux
      var lx = c ? c.x - x : 0, ly = c ? c.y - y : 0, ld = Math.sqrt(lx * lx + ly * ly) || 1;
      [-1, 1].forEach(function (s) {
        var ex = x + s * 17, ey = y - 18;
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, 12, 0, 7); ctx.fill();
        if (monsterAnim.blink || chew > 0.5) { ctx.strokeStyle = '#3b1d0e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ex - 8, ey); ctx.lineTo(ex + 8, ey); ctx.stroke(); }
        else { ctx.fillStyle = '#2b1640'; ctx.beginPath(); ctx.arc(ex + lx / ld * 5, ey + ly / ld * 5, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + lx / ld * 5 - 2, ey + ly / ld * 5 - 2, 2, 0, 7); ctx.fill(); }
        if (sad) { ctx.strokeStyle = '#7a2f0c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ex - 10, ey - 16 + s * 4); ctx.lineTo(ex + 10, ey - 16 - s * 4); ctx.stroke(); }
      });
      // bouche
      var open = Math.max(monsterAnim.open, chew ? Math.abs(Math.sin(t * 14)) * 0.6 : 0);
      ctx.fillStyle = '#8a1538';
      if (sad) { ctx.strokeStyle = '#8a1538'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y + 16, 12, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
      else if (open > 0.05) {
        ctx.beginPath(); ctx.ellipse(x, y + 6, 14 + open * 14, 4 + open * 20, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#ff7eb6'; ctx.beginPath(); ctx.ellipse(x, y + 8 + open * 12, 10 + open * 6, 4 + open * 5, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 9, y + 6 - (4 + open * 20) + 1, 6, 6); ctx.fillRect(x + 3, y + 6 - (4 + open * 20) + 1, 6, 6);
      } else { ctx.strokeStyle = '#8a1538'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y + 2, 12, 0.2, Math.PI - 0.2); ctx.stroke(); }
      // joues
      ctx.fillStyle = 'rgba(255,90,140,.45)'; ctx.beginPath(); ctx.arc(x - 34, y + 4, 7, 0, 7); ctx.arc(x + 34, y + 4, 7, 0, 7); ctx.fill();
    }
    function drawSpikes(ctx, k) {
      var dx = k.x2 - k.x1, dy = k.y2 - k.y1, len = Math.sqrt(dx * dx + dy * dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
      var n = Math.max(2, Math.floor(len / 16));
      ctx.fillStyle = '#cfd6e6'; ctx.strokeStyle = '#59627a'; ctx.lineWidth = 2;
      for (var s = -1; s <= 1; s += 2) for (var i = 0; i < n; i++) {
        var bx = k.x1 + ux * (i + 0.5) * len / n, by = k.y1 + uy * (i + 0.5) * len / n;
        ctx.beginPath(); ctx.moveTo(bx - ux * 8, by - uy * 8); ctx.lineTo(bx + nx * s * 16, by + ny * s * 16); ctx.lineTo(bx + ux * 8, by + uy * 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.lineCap = 'round'; ctx.strokeStyle = '#59627a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(k.x1, k.y1); ctx.lineTo(k.x2, k.y2); ctx.stroke();
      ctx.strokeStyle = '#9aa3bb'; ctx.lineWidth = 4; ctx.stroke();
    }
    function hintMarkers(ctx) {
      var sol = LEVELS[levelIdx].solution || [];
      sol.forEach(function (a, i) {
        var x, y;
        if (a.a === 'pop') { x = sim.candy.x + 30; y = sim.candy.y - 40; }
        else {
          var r = sim.ropes[a.r];
          if (r && !r.cut) { var l = r.links[Math.floor(r.links.length / 2)]; x = l.a.x; y = l.a.y; }
          else if (!r) { var pinIdx = a.r - LEVELS[levelIdx].ropes.length, p = sim.pins[pinIdx]; if (!p) return; x = p.x + 18; y = p.y - 18; }
          else return;
        }
        var pulse = 1 + Math.sin(t * 6) * 0.08;
        ctx.fillStyle = '#7c4dff'; ctx.beginPath(); ctx.arc(x, y, 17 * pulse, 0, 7); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
        D.text(ctx, a.a === 'pop' ? '👆' : String(i + 1), x, y + 1, 18, '#fff', 'center', '#4a148c');
      });
    }

    function render(ctx, st) {
      bg(ctx, st);
      if (!sim) return;
      var i;
      sim.pins.forEach(function (p) {
        if (!p.used) {
          ctx.save(); ctx.setLineDash([10, 10]); ctx.lineDashOffset = -t * 20; ctx.strokeStyle = 'rgba(124,77,255,.6)'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.stroke(); ctx.restore();
        }
        drawAnchor(ctx, p.x, p.y);
      });
      sim.spikes.forEach(function (k) { drawSpikes(ctx, k); });
      sim.stars.forEach(function (s, k) {
        if (s.got) return;
        var sc = 1 + Math.sin(t * 4 + k) * 0.1;
        ctx.fillStyle = 'rgba(255,210,63,.3)'; ctx.beginPath(); ctx.arc(s.x, s.y, 26 * sc, 0, 7); ctx.fill();
        D.star(ctx, s.x, s.y, 19 * sc, Math.sin(t * 2 + k) * 0.3); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.strokeStyle = '#e09b00'; ctx.lineWidth = 3; ctx.stroke();
      });
      sim.bubbles.forEach(function (b) { if (!b.taken) drawBubble(ctx, b.x, b.y + Math.sin(t * 2) * 4, P.BUBBLE_R); });
      drawMonster(ctx, sim.monster, sim.state === 'win' ? null : sim.candy);
      for (i = 0; i < sim.ropes.length; i++) {
        var r = sim.ropes[i]; if (r.gone && sim.frame - r.cutFrame > 110) continue;
        var alpha = r.cut ? Math.max(0, 1 - (sim.frame - r.cutFrame) / 110) : 1;
        drawRope(ctx, r, alpha);
      }
      sim.ropes.forEach(function (r) { drawAnchor(ctx, r.pts[0].x, r.pts[0].y); });
      if (sim.state !== 'win' && !(sim.state === 'fail' && sim.failWhy === 'spikes')) {
        drawCandy(ctx, sim.candy);
        if (sim.candy.bubble) drawBubble(ctx, sim.candy.x, sim.candy.y, 36);
      }
      parts.forEach(function (q) { ctx.globalAlpha = Math.max(0, q.life); ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 7); ctx.fill(); });
      ctx.globalAlpha = 1;
      if (showHint && mode === 'play') hintMarkers(ctx);
      // tracé du doigt
      if (trail.length > 1) {
        ctx.lineCap = 'round';
        for (i = 1; i < trail.length; i++) {
          var a = trail[i - 1], b = trail[i]; if (b.start || a.id !== b.id) continue;
          var k2 = 1 - (t - b.t) / 0.18;
          ctx.strokeStyle = 'rgba(124,77,255,' + (0.35 * k2) + ')'; ctx.lineWidth = 14 * k2;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,' + k2 + ')'; ctx.lineWidth = 5 * k2; ctx.stroke();
        }
      }
      // compteur d'étoiles
      for (i = 0; i < 3; i++) {
        D.star(ctx, 450 + i * 30, 28, 13, 0);
        ctx.fillStyle = i < sim.collected ? '#ffd23f' : 'rgba(255,255,255,.7)'; ctx.fill();
        ctx.strokeStyle = i < sim.collected ? '#e09b00' : '#c9b3e6'; ctx.lineWidth = 2.5; ctx.stroke();
      }
      D.text(ctx, (levelIdx + 1) + ' · ' + LEVELS[levelIdx].name, 480, 58, 17, '#fff', 'center', '#b0417a');
    }

    openMenu();
    return { destroy: function () { stage.destroy(); } };
  }

  LUDO.registerGame({
    id: 'croque-corde', name: 'Croque-Corde', inspiredBy: 'Cut the Rope 2',
    tagline: 'Coupe les cordes pour nourrir Croquinou !',
    colors: ['#ff8a3d', '#ff4f81'],
    progress: function (s) { var n = 0, L = (window.CROQUE_CORDE_LEVELS || []).length; for (var k in (s.levels || {})) n += s.levels[k] || 0; return '⭐ ' + n + ' / ' + (L * 3); },
    start: start
  });
})();

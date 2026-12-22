/* Tranche-Fruits — tranche les fruits d'un geste, évite les bombes (inspiré de Fruit Ninja) */
(function () {
  'use strict';
  var ui = LUDO.ui, D = LUDO.draw, S = LUDO.sound;
  var W = 960, H = 540, G = 900;
  var FRUITS = {
    pasteque: { r: 57, skin: '#35a548', skin2: '#1f6e2c', flesh: '#ff4d5e', inner: '#ffe0e4', seeds: '#2b1a12', juice: '#ff3355' },
    orange: { r: 40, skin: '#ff9a1f', skin2: '#e06f00', flesh: '#ffb347', inner: '#fff3d6', juice: '#ffa41b', segs: true },
    pomme: { r: 38, skin: '#ee3a44', skin2: '#a3121c', flesh: '#fff1cc', inner: '#fffbe9', seeds: '#5a3412', juice: '#fff3c4' },
    citron: { r: 35, skin: '#ffe14a', skin2: '#e6b800', flesh: '#fff27a', inner: '#fffde0', juice: '#fff06a', segs: true },
    kiwi: { r: 34, skin: '#93622f', skin2: '#5e3b17', flesh: '#86c84a', inner: '#f2fbd8', seeds: '#1d1d1d', juice: '#9be05a' },
    prune: { r: 32, skin: '#8446c4', skin2: '#4e1f80', flesh: '#f6c445', inner: '#ffeeb8', juice: '#b067e8' },
    fraise: { r: 32, skin: '#ff2d55', skin2: '#c4002c', flesh: '#ff8fa6', inner: '#ffe6ec', juice: '#ff2d55' },
    coco: { r: 39, skin: '#7b4a26', skin2: '#4a2a12', flesh: '#ffffff', inner: '#fffaf0', juice: '#f4f4f4' }
  };
  var TYPES = Object.keys(FRUITS);
  var MODES = {
    classique: { name: 'Classique', icon: '🍉', desc: '3 fruits ratés et c\'est fini. Gare aux bombes !' },
    zen: { name: 'Zen', icon: '🌸', desc: '90 secondes, pas de bombe. Tranquille !' },
    arcade: { name: 'Arcade', icon: '⚡', desc: '60 secondes, bananes magiques et bombes qui coûtent des points.' }
  };

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function segCircle(ax, ay, bx, by, cx, cy, r) {
    var vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy, tt = l2 ? ((cx - ax) * vx + (cy - ay) * vy) / l2 : 0;
    tt = Math.max(0, Math.min(1, tt));
    var dx = ax + vx * tt - cx, dy = ay + vy * tt - cy;
    return dx * dx + dy * dy < r * r;
  }

  function drawSkin(ctx, f, type) {
    var r = f.r;
    var g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    g.addColorStop(0, lighten(f.skin)); g.addColorStop(0.6, f.skin); g.addColorStop(1, f.skin2);
    ctx.fillStyle = g;
    ctx.beginPath();
    if (type === 'citron') ctx.ellipse(0, 0, r * 1.12, r * 0.9, 0, 0, 7);
    else if (type === 'fraise') { ctx.moveTo(0, r); ctx.bezierCurveTo(-r * 1.3, r * 0.1, -r * 0.9, -r, 0, -r * 0.8); ctx.bezierCurveTo(r * 0.9, -r, r * 1.3, r * 0.1, 0, r); }
    else ctx.arc(0, 0, r, 0, 7);
    ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.stroke();
    if (type === 'pasteque') { ctx.strokeStyle = f.skin2; ctx.lineWidth = 5; for (var i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(0, 0, Math.abs(i) * r * 0.22 + 3, r * 0.98, 0, -1.4, 1.4); ctx.stroke(); } }
    if (type === 'fraise') { ctx.fillStyle = '#ffe9a0'; for (i = 0; i < 10; i++) { ctx.beginPath(); ctx.ellipse(Math.cos(i * 2.4) * r * 0.5, Math.sin(i * 2.4) * r * 0.45 + 4, 1.6, 2.6, 0, 0, 7); ctx.fill(); } ctx.fillStyle = '#2fa84f'; for (i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(Math.cos(i * 1.26 - 1.57) * 8, -r * 0.78 + Math.sin(i * 1.26 - 1.57) * 4, 8, 3.5, i * 1.26 - 1.57, 0, 7); ctx.fill(); } }
    if (type === 'pomme') { ctx.strokeStyle = '#6b3a12'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -r * 0.8); ctx.quadraticCurveTo(3, -r * 1.15, 6, -r * 1.25); ctx.stroke(); ctx.fillStyle = '#3cb54a'; ctx.beginPath(); ctx.ellipse(12, -r * 1.05, 10, 5, -0.5, 0, 7); ctx.fill(); }
    if (type === 'orange' || type === 'citron') { ctx.fillStyle = 'rgba(0,0,0,.08)'; for (i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * 2.1) * r * 0.6, Math.sin(i * 2.1) * r * 0.55, 1.5, 0, 7); ctx.fill(); } }
    if (type === 'kiwi' || type === 'coco') { ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1; for (i = 0; i < 18; i++) { var a = i * 0.35; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3); ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9); ctx.stroke(); } }
    if (type !== 'fraise') { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 0.4, r * 0.28, r * 0.16, -0.6, 0, 7); ctx.fill(); }
  }
  function drawFlesh(ctx, f, type) {
    var r = f.r * 0.86;
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, f.inner); g.addColorStop(0.55, f.flesh); g.addColorStop(1, f.flesh);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    var i;
    if (f.segs) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; for (i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(i * 0.785) * r * 0.9, Math.sin(i * 0.785) * r * 0.9); ctx.stroke(); } }
    if (f.seeds) { ctx.fillStyle = f.seeds; var n = type === 'kiwi' ? 16 : type === 'pasteque' ? 12 : 5; for (i = 0; i < n; i++) { var a = i * 6.283 / n, rr = type === 'kiwi' ? r * 0.45 : r * 0.55; ctx.beginPath(); ctx.ellipse(Math.cos(a) * rr, Math.sin(a) * rr, 2, 3.5, a, 0, 7); ctx.fill(); } }
    if (type === 'prune') { ctx.fillStyle = '#9b5a2a'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.35, r * 0.5, 0, 0, 7); ctx.fill(); }
  }
  function lighten(hex) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    r = Math.min(255, r + 70); g = Math.min(255, g + 70); b = Math.min(255, b + 70);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function drawBomb(ctx, o, t) {
    var r = o.r;
    ctx.fillStyle = '#ff3b30'; ctx.globalAlpha = 0.25 + 0.15 * Math.sin(t * 12); ctx.beginPath(); ctx.arc(0, 0, r + 10, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    var g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r); g.addColorStop(0, '#6b6b7a'); g.addColorStop(1, '#151520');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#3a3a48'; ctx.fillRect(-8, -r - 8, 16, 10);
    ctx.strokeStyle = '#c9a26b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -r - 8); ctx.quadraticCurveTo(10, -r - 20, 4, -r - 28); ctx.stroke();
    ctx.fillStyle = Math.sin(t * 30) > 0 ? '#ffe14a' : '#ff8a00'; ctx.beginPath(); D.star(ctx, 4, -r - 30, 8, t * 5); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 18px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✕', 0, 2);
  }
  var SPECIALS = {
    gel: { color: '#5ec8ff', label: 'Gel ! Tout ralentit' },
    frenesie: { color: '#ffcf33', label: 'Frénésie de fruits !' },
    double: { color: '#ff6fb1', label: 'Points doublés !' }
  };
  function drawBanana(ctx, o) {
    var c = SPECIALS[o.special].color;
    ctx.shadowColor = c; ctx.shadowBlur = 18;
    ctx.fillStyle = c; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, -16, 34, 0.35, Math.PI - 0.35); ctx.arc(0, -30, 30, Math.PI - 0.45, 0.45, true); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#5a3a1a'; ctx.beginPath(); ctx.arc(-30, -4, 4, 0, 7); ctx.arc(30, -4, 4, 0, 7); ctx.fill();
  }

  function start(root, api) {
    var store = api.store; store.best = store.best || {};
    var mode = null, state = 'menu', objs = [], halves = [], parts = [], splats = [], pops = [], strokes = {}, t = 0;
    var score = 0, lives = 3, timeLeft = 0, waveTimer = 0, queue = [], flash = 0, slow = 0, frenzy = 0, dbl = 0, overTimer = 0, gameT = 0, menuPanel = null;
    var stage = LUDO.createStage(root, { update: update, render: render, onDown: onDown, onMove: onMove, onUp: onUp });
    var hud = ui.hud(root, [
      { id: 'home', icon: '🏠', label: 'Retour au catalogue', onClick: function () { api.exit(); } },
      { id: 'pause', icon: '⏸️', label: 'Pause', onClick: pause },
      { id: 'sound', icon: S.isOn() ? '🔊' : '🔇', label: 'Son', side: 'right', onClick: function () { S.set(!S.isOn()); hud.btn.sound.textContent = S.isOn() ? '🔊' : '🔇'; } }
    ]);
    hud.el.classList.add('hud-bottom-right');

    function openMenu() {
      state = 'menu'; stage.paused = false; objs = []; halves = []; hud.show(false);
      var body = ui.el('div', 'mode-list');
      Object.keys(MODES).forEach(function (k, i) {
        var m = MODES[k];
        var b = ui.button('<span class="mi">' + m.icon + '</span><span class="mt"><b>' + m.name + '</b><small>' + m.desc + '</small></span><span class="mb">🏆 ' + (store.best[k] || 0) + '</span>', 'mode-btn', function () { menuPanel.close(); begin(k); });
        b.style.setProperty('--d', (i * 0.08) + 's');
        body.appendChild(b);
      });
      menuPanel = ui.panel(root, { title: '🍉 Tranche-Fruits', body: body, cls: 'theme-fruits', buttons: [{ label: '🏠 Catalogue', cls: 'secondary', onClick: function () { api.exit(); } }] });
    }
    function begin(k) {
      mode = k; state = 'play'; score = 0; lives = 3; objs = []; halves = []; parts = []; splats = []; pops = []; queue = []; strokes = {};
      timeLeft = k === 'zen' ? 90 : k === 'arcade' ? 60 : 0; waveTimer = 0.8; slow = frenzy = dbl = 0; flash = 0; gameT = 0; stage.paused = false; hud.show(true);
      store.played = (store.played || 0) + 1; api.save();
    }
    function pause() {
      if (state !== 'play') return;
      stage.paused = true;
      ui.panel(root, { title: '⏸️ Pause', cls: 'theme-fruits', body: '<p>Score : <b>' + score + '</b></p>', buttons: [
        { label: '🍉 Modes', cls: 'secondary', onClick: function () { stage.paused = false; openMenu(); } },
        { label: '▶ Reprendre', cls: 'primary', onClick: function () { stage.paused = false; } }
      ] });
    }
    function launch(kind, opts) {
      opts = opts || {};
      var x = opts.x != null ? opts.x : rnd(160, 800), y = H + 50;
      var apex = rnd(70, 220), vy = -Math.sqrt(2 * G * (y - apex)), tUp = -vy / G;
      var tx = rnd(220, 740), vx = (tx - x) / (tUp * 2) + rnd(-30, 30);
      if (opts.side) { x = opts.side < 0 ? -40 : W + 40; y = rnd(260, 420); vy = -rnd(380, 560); vx = opts.side < 0 ? rnd(260, 380) : -rnd(260, 380); }
      var o = { kind: kind, x: x, y: y, vx: vx, vy: vy, rot: rnd(0, 6), vr: rnd(-3, 3), launched: true };
      if (kind === 'fruit') { o.type = TYPES[Math.floor(Math.random() * TYPES.length)]; o.f = FRUITS[o.type]; o.r = o.f.r; }
      else if (kind === 'bomb') { o.r = 34; o.vr *= 0.4; }
      else { o.special = kind; o.kind = 'special'; o.r = 34; }
      objs.push(o);
    }
    function spawnWave() {
      var n, bombP = 0, interval;
      if (mode === 'classique') {
        var lvl = Math.min(1, score / 120);
        n = 1 + Math.floor(Math.random() * (1.6 + lvl * 3.6)); interval = 2.1 - lvl * 1.0;
        bombP = score < 6 ? 0 : 0.08 + lvl * 0.14;
      } else if (mode === 'zen') { n = 2 + Math.floor(Math.random() * 4); interval = 1.35; }
      else { n = 2 + Math.floor(Math.random() * 4); interval = 1.25; bombP = 0.14; }
      var delay = 0;
      for (var i = 0; i < n; i++) {
        var kind = Math.random() < bombP && i > 0 ? 'bomb' : 'fruit';
        queue.push({ at: gameT + delay, kind: kind }); delay += rnd(0.05, 0.35);
      }
      if (mode === 'arcade' && Math.random() < 0.22) { var sp = ['gel', 'frenesie', 'double'][Math.floor(Math.random() * 3)]; queue.push({ at: gameT + delay + 0.2, kind: sp }); }
      if (mode === 'classique' && bombP > 0 && Math.random() < bombP * 0.8 && n === 1) queue.push({ at: gameT + 0.3, kind: 'bomb' });
      waveTimer = interval + delay;
    }
    function addPop(text, x, y, color, size) { pops.push({ text: text, x: x, y: y, life: 1, color: color || '#fff', size: size || 30 }); }
    function sliceObj(o, ax, ay, bx, by, sid) {
      var ang = Math.atan2(by - ay, bx - ax);
      if (o.kind === 'bomb') {
        S.play('bomb'); flash = 1;
        for (var i = 0; i < 30; i++) { var a = rnd(0, 6.28), v = rnd(100, 500); parts.push({ x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.4, 0.9), c: i % 2 ? '#ffb020' : '#555', r: rnd(3, 8) }); }
        if (mode === 'classique') { state = 'over'; overTimer = 1.1; addPop('BOUM !', o.x, o.y, '#ff5a3c', 48); }
        else { score = Math.max(0, score - 10); addPop('−10', o.x, o.y, '#ff5a3c', 38); }
        return;
      }
      if (o.kind === 'special') {
        S.play('combo'); var sp = SPECIALS[o.special];
        if (o.special === 'gel') slow = 5; else if (o.special === 'frenesie') frenzy = 4.5; else dbl = 7;
        addPop(sp.label, o.x, o.y - 30, sp.color, 28);
        for (i = 0; i < 18; i++) { a = rnd(0, 6.28); v = rnd(80, 300); parts.push({ x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.4, 0.8), c: sp.color, r: rnd(3, 6) }); }
        score += 1; return;
      }
      S.play('slice');
      var nx = -Math.sin(ang), ny = Math.cos(ang);
      [-1, 1].forEach(function (s) {
        halves.push({ f: o.f, type: o.type, x: o.x + nx * s * 4, y: o.y + ny * s * 4, vx: o.vx * 0.6 + nx * s * 90, vy: Math.min(o.vy, 0) * 0.3 + ny * s * 90 - 60, rot: ang, vr: s * rnd(1, 3), side: s, life: 3 });
      });
      for (i = 0; i < 14; i++) { a = rnd(0, 6.28); v = rnd(60, 340); parts.push({ x: o.x, y: o.y, vx: Math.cos(a) * v + o.vx * 0.3, vy: Math.sin(a) * v - 80, life: rnd(0.35, 0.8), c: o.f.juice, r: rnd(2.5, 6) }); }
      splats.push({ x: o.x, y: o.y, r: o.r * rnd(1.1, 1.5), c: o.f.juice, life: 3, seed: Math.random() * 10 });
      if (splats.length > 14) splats.shift();
      var pts = dbl > 0 ? 2 : 1; score += pts;
      var st = strokes[sid];
      if (st) { if (t - st.lastHit < 0.28) st.combo++; else st.combo = 1; st.lastHit = t; st.cx = o.x; st.cy = o.y; }
    }

    function onDown(p, id) {
      if (state !== 'play') return;
      strokes[id] = { pts: [{ x: p.x, y: p.y, t: t }], last: p, combo: 0, lastHit: -9, swooshT: 0 };
    }
    function onMove(p, id) {
      var st = strokes[id]; if (!st || state !== 'play') return;
      var a = st.last, dx = p.x - a.x, dy = p.y - a.y;
      if (dx * dx + dy * dy < 9) return;
      st.pts.push({ x: p.x, y: p.y, t: t });
      if (dx * dx + dy * dy > 400 && t - st.swooshT > 0.25) { st.swooshT = t; S.play('swoosh'); }
      for (var i = objs.length - 1; i >= 0; i--) {
        var o = objs[i];
        if (segCircle(a.x, a.y, p.x, p.y, o.x, o.y, o.r + 6)) { objs.splice(i, 1); sliceObj(o, a.x, a.y, p.x, p.y, id); if (state !== 'play') break; }
      }
      st.last = p;
    }
    function onUp(p, id) { var st = strokes[id]; if (st) st.ended = true; }

    function endGame() {
      state = 'end'; hud.show(false);
      var best = store.best[mode] || 0, rec = score > best;
      if (rec) store.best[mode] = score;
      api.save(); S.play(rec ? 'win' : 'lose');
      ui.panel(root, {
        title: rec ? '🏆 Nouveau record !' : 'Partie terminée', cls: 'theme-fruits',
        body: '<div class="score-big">' + score + '</div><p>' + MODES[mode].icon + ' Mode ' + MODES[mode].name + ' · Record : <b>' + Math.max(best, score) + '</b></p>',
        buttons: [
          { label: '🍉 Modes', cls: 'secondary', onClick: openMenu },
          { label: '🔄 Rejouer', cls: 'primary', onClick: function () { begin(mode); } }
        ]
      });
    }

    function update(dt) {
      t += dt;
      var k = slow > 0 ? 0.5 : 1, gdt = dt * k, i;
      flash = Math.max(0, flash - dt * 1.5);
      for (i = pops.length - 1; i >= 0; i--) { pops[i].life -= dt * 0.9; pops[i].y -= 30 * dt; if (pops[i].life <= 0) pops.splice(i, 1); }
      for (i = parts.length - 1; i >= 0; i--) { var q = parts[i]; q.life -= dt; q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.life <= 0) parts.splice(i, 1); }
      for (i = splats.length - 1; i >= 0; i--) { splats[i].life -= dt * 0.5; if (splats[i].life <= 0) splats.splice(i, 1); }
      for (i = halves.length - 1; i >= 0; i--) { var h = halves[i]; h.vy += G * gdt; h.x += h.vx * gdt; h.y += h.vy * gdt; h.rot += h.vr * gdt; if (h.y > H + 120) halves.splice(i, 1); }
      for (var id in strokes) { var st = strokes[id]; while (st.pts.length && t - st.pts[0].t > 0.14) st.pts.shift();
        if (st.combo >= 3 && t - st.lastHit > 0.28) { var bonus = st.combo; score += bonus; addPop('Combo ×' + st.combo + ' ! +' + bonus, st.cx, st.cy - 40, '#ffe14a', 34); S.play('combo'); st.combo = 0; }
        if (st.ended && !st.pts.length && st.combo < 3) delete strokes[id]; }
      if (state === 'over') { overTimer -= dt; for (i = 0; i < objs.length; i++) { objs[i].vy += G * dt * 0.3; objs[i].y += objs[i].vy * dt * 0.3; } if (overTimer <= 0) endGame(); return; }
      if (state !== 'play') return;
      gameT += gdt;
      slow = Math.max(0, slow - dt); dbl = Math.max(0, dbl - dt);
      if (frenzy > 0) { frenzy -= dt; if (Math.random() < dt * 9) launch('fruit', { side: Math.random() < 0.5 ? -1 : 1 }); }
      if (timeLeft > 0) { timeLeft -= dt; if (timeLeft <= 0) { timeLeft = 0; state = 'over'; overTimer = 0.6; addPop('Temps écoulé !', 480, 260, '#fff', 44); return; } }
      waveTimer -= gdt;
      if (waveTimer <= 0 && !objs.length && !queue.length) spawnWave();
      else if (waveTimer <= -1.2) spawnWave();
      for (i = queue.length - 1; i >= 0; i--) if (queue[i].at <= gameT) { launch(queue[i].kind); queue.splice(i, 1); }
      for (i = objs.length - 1; i >= 0; i--) {
        var o = objs[i];
        o.vy += G * gdt; o.x += o.vx * gdt; o.y += o.vy * gdt; o.rot += o.vr * gdt;
        if (o.vy > 0 && o.y > H + 70) {
          objs.splice(i, 1);
          if (o.kind === 'fruit' && mode === 'classique') {
            lives--; addPop('✖', Math.max(40, Math.min(920, o.x)), H - 40, '#ff3b30', 44); S.play('lose');
            if (lives <= 0) { state = 'over'; overTimer = 0.8; return; }
          }
        }
      }
    }

    function drawWood(ctx, st) {
      var v = st.view;
      ctx.fillStyle = '#8b5a2b'; ctx.fillRect(v.x, v.y, v.w, v.h);
      var pw = 120, x0 = Math.floor(v.x / pw) * pw;
      for (var x = x0, i = 0; x < v.x + v.w; x += pw, i++) {
        var g = ctx.createLinearGradient(x, 0, x + pw, 0);
        var base = ['#b97a3e', '#c4864a', '#ad6f35', '#bf8145'][((x / pw) % 4 + 4) % 4];
        g.addColorStop(0, base); g.addColorStop(0.5, lighten2(base)); g.addColorStop(1, base);
        ctx.fillStyle = g; ctx.fillRect(x + 2, v.y, pw - 4, v.h);
        ctx.strokeStyle = 'rgba(90,50,20,.25)'; ctx.lineWidth = 2;
        for (var k = 0; k < 4; k++) { var gx = x + 18 + k * 26 + Math.sin(x + k) * 6; ctx.beginPath(); ctx.moveTo(gx, v.y); ctx.bezierCurveTo(gx + 8, v.y + v.h * 0.3, gx - 8, v.y + v.h * 0.6, gx + 4, v.y + v.h); ctx.stroke(); }
        ctx.fillStyle = 'rgba(70,35,10,.35)'; ctx.beginPath(); ctx.ellipse(x + 60, 140 + ((x / pw) % 3) * 110, 9, 14, 0, 0, 7); ctx.fill();
      }
      // guirlande arc-en-ciel
      var cols = ['#ff5d5d', '#ffa53b', '#ffe14a', '#5fd068', '#4fb3ff', '#a46bff'];
      for (i = 0; i < 16; i++) { var fx = v.x + (i + 0.5) * v.w / 16, fy = v.y + 10 + Math.sin(i * 0.9) * 4; ctx.fillStyle = cols[i % 6]; ctx.beginPath(); ctx.moveTo(fx - 16, fy); ctx.lineTo(fx + 16, fy); ctx.lineTo(fx, fy + 26); ctx.closePath(); ctx.fill(); }
    }
    function lighten2(hex) { var n = parseInt(hex.slice(1), 16); return 'rgb(' + Math.min(255, (n >> 16) + 25) + ',' + Math.min(255, ((n >> 8) & 255) + 25) + ',' + Math.min(255, (n & 255) + 25) + ')'; }

    function render(ctx, st) {
      drawWood(ctx, st);
      var i;
      splats.forEach(function (s) {
        ctx.globalAlpha = Math.min(0.55, s.life * 0.3); ctx.fillStyle = s.c;
        ctx.beginPath(); for (var k = 0; k < 9; k++) { var a = k * 0.698, rr = s.r * (0.7 + 0.3 * Math.sin(s.seed + k * 2.3)); ctx.lineTo(s.x + Math.cos(a) * rr, s.y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill();
        for (k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(s.x + Math.cos(s.seed + k) * s.r * 1.4, s.y + Math.sin(s.seed + k * 1.7) * s.r * 1.4, 4 + k, 0, 7); ctx.fill(); }
      });
      ctx.globalAlpha = 1;
      halves.forEach(function (h) {
        ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.rot);
        ctx.beginPath(); ctx.rect(-100, h.side < 0 ? -100 : 0, 200, 100); ctx.clip();
        drawSkin(ctx, h.f, h.type); drawFlesh(ctx, h.f, h.type);
        ctx.restore();
      });
      objs.forEach(function (o) {
        ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot);
        if (o.kind === 'fruit') drawSkin(ctx, o.f, o.type); else if (o.kind === 'bomb') drawBomb(ctx, o, t); else drawBanana(ctx, o);
        ctx.restore();
      });
      parts.forEach(function (q) { ctx.globalAlpha = Math.max(0, Math.min(1, q.life * 2)); ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 7); ctx.fill(); });
      ctx.globalAlpha = 1;
      // lame
      for (var id in strokes) {
        var pts = strokes[id].pts; if (pts.length < 2) continue;
        ctx.lineCap = 'round';
        for (i = 1; i < pts.length; i++) {
          var k2 = i / pts.length;
          ctx.strokeStyle = 'rgba(120,220,255,' + (0.45 * k2) + ')'; ctx.lineWidth = 16 * k2;
          ctx.beginPath(); ctx.moveTo(pts[i - 1].x, pts[i - 1].y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,' + k2 + ')'; ctx.lineWidth = 6 * k2; ctx.stroke();
        }
      }
      pops.forEach(function (p) { ctx.globalAlpha = Math.min(1, p.life * 2); D.text(ctx, p.text, p.x, p.y, p.size, p.color, 'center'); });
      ctx.globalAlpha = 1;
      if (slow > 0) { ctx.fillStyle = 'rgba(120,200,255,.18)'; ctx.fillRect(st.view.x, st.view.y, st.view.w, st.view.h); }
      if (flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + flash + ')'; ctx.fillRect(st.view.x, st.view.y, st.view.w, st.view.h); }
      if (state === 'play' || state === 'over') {
        // score
        var sx = 150;
        ctx.save(); ctx.translate(sx - 22, 42); ctx.scale(0.42, 0.42); drawSkin(ctx, FRUITS.pasteque, 'pasteque'); ctx.restore();
        D.text(ctx, String(score), sx + 6, 42, 42, '#ffe14a', 'left');
        D.text(ctx, 'Record : ' + (store.best[mode] || 0), sx - 40, 82, 18, '#fff', 'left');
        if (dbl > 0) D.text(ctx, '×2', sx + 120, 42, 30, '#ff6fb1', 'left');
        if (mode === 'classique') {
          for (i = 0; i < 3; i++) D.text(ctx, '✖', 840 + i * 40, 40, 36 - (i < 3 - lives ? 0 : 6), i < 3 - lives ? '#ff3b30' : 'rgba(255,255,255,.55)', 'center');
        } else {
          var s = Math.ceil(timeLeft), mm = Math.floor(s / 60), ss = s % 60;
          D.text(ctx, '⏱ ' + mm + ':' + (ss < 10 ? '0' : '') + ss, 900, 40, 32, timeLeft < 10 ? '#ff7a7a' : '#fff', 'right');
        }
      }
    }

    openMenu();
    return { destroy: function () { stage.destroy(); } };
  }

  LUDO.registerGame({
    id: 'tranche-fruits', name: 'Tranche-Fruits', inspiredBy: 'Fruit Ninja',
    tagline: 'Tranche les fruits d\'un seul geste !',
    colors: ['#ff5d5d', '#ffb02e'],
    progress: function (s) { var b = s.best || {}; var m = Math.max(b.classique || 0, b.zen || 0, b.arcade || 0); return '🏆 ' + m; },
    start: start
  });
})();

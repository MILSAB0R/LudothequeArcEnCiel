/* Village Pastel — construis un village coloré sur l'eau, bloc après bloc (inspiré de Townscaper) */
(function () {
  'use strict';
  var ui = LUDO.ui, D = LUDO.draw, S = LUDO.sound;
  var W = 960, H = 540, N = 10, MAXH = 5, TW = 64, TH = 32, FH = 30, OX = 480, OY = 196;
  var COLORS = [
    { wall: '#ffc9de', roof: '#e8590c' }, { wall: '#ffd8a8', roof: '#c92a2a' }, { wall: '#fff3bf', roof: '#d6336c' },
    { wall: '#c3fae8', roof: '#1971c2' }, { wall: '#d0ebff', roof: '#5f3dc4' }, { wall: '#e5dbff', roof: '#2b8a3e' },
    { wall: '#ffffff', roof: '#e03131' }, { wall: '#ffa8a8', roof: '#495057' }
  ];
  var GARDEN = 99;

  function shade(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return 'rgb(' + Math.round(r * k) + ',' + Math.round(g * k) + ',' + Math.round(b * k) + ')'; }
  function hash(a, b, c) { var h = (a * 73856093) ^ (b * 19349663) ^ ((c || 0) * 83492791); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  /* V3 : trois formes d'île (grille 10 × 10 conservée pour les sauvegardes) */
  function makeMask(fn) { var m = []; for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) m.push(fn(x, y) ? 1 : 0); return m; }
  function disc(x, y, cx, cy, r) { return (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r; }
  var SHAPES = [
    { nom: 'Île ronde', mask: makeMask(function (x, y) { return disc(x, y, 4.5, 4.5, 4.75); }) },
    { nom: 'Grande île', mask: makeMask(function () { return true; }) },
    { nom: 'Archipel', mask: makeMask(function (x, y) { return disc(x, y, 2, 2.2, 2.1) || disc(x, y, 7.2, 2.6, 1.85) || disc(x, y, 4.6, 7.3, 2.3); }) }
  ];
  function shapeSvg(k) {
    var m = SHAPES[k].mask, tw = 9, th = 4.5, out = '';
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) if (m[y * N + x]) {
      var cx = 45 + (x - y) * tw / 2, cy = 4 + (x + y) * th / 2;
      out += '<path d="M' + cx + ' ' + cy + 'l' + tw / 2 + ' ' + th / 2 + 'l' + (-tw / 2) + ' ' + th / 2 + 'l' + (-tw / 2) + ' ' + (-th / 2) + 'z"/>';
    }
    return '<svg class="vp-mini" viewBox="0 0 90 54" aria-hidden="true"><rect x="0" y="0" width="90" height="54" rx="10" fill="#74c0fc"/><g fill="#fff3bf" stroke="#fff3bf" stroke-width=".6">' + out + '</g></svg>';
  }
  function emptyIsland() { var h = [], c = []; for (var i = 0; i < N * N; i++) { h.push(0); c.push([]); } return { h: h, c: c }; }

  function start(root, api) {
    var store = api.store;
    store.islands = store.islands || [emptyIsland(), emptyIsland(), emptyIsland()];
    var slot = 0, isl = null, mask = SHAPES[0].mask, lastWarn = 0, tool = 0, rot = 0, night = !!store.night, undo = [], pops = {}, t = 0, boat = { a: 0 }, gulls = [], panel = null, active = false;
    for (var gi = 0; gi < 3; gi++) gulls.push({ x: Math.random() * 960, y: 40 + Math.random() * 120, v: 30 + Math.random() * 30, ph: Math.random() * 6 });
    var stage = LUDO.createStage(root, { update: update, render: render, onDown: onDown, onMove: function () {}, onUp: function () {} });
    var hud = ui.hud(root, [
      { id: 'home', icon: '🏠', label: 'Retour au catalogue', onClick: function () { api.exit(); } },
      { id: 'isl', icon: '🏝️', label: 'Mes îles', onClick: openMenu },
      { id: 'undo', icon: '↩️', label: 'Annuler', onClick: doUndo },
      { id: 'rot', icon: '🔄', label: 'Tourner', side: 'right', onClick: function () { rot = (rot + 1) % 4; S.play('swoosh'); } },
      { id: 'night', icon: night ? '☀️' : '🌙', label: 'Jour / nuit', side: 'right', onClick: function () { night = !night; store.night = night; api.save(); hud.btn.night.textContent = night ? '☀️' : '🌙'; S.play('star'); } },
      { id: 'sound', icon: S.isOn() ? '🔊' : '🔇', label: 'Son', side: 'right', onClick: function () { S.set(!S.isOn()); hud.btn.sound.textContent = S.isOn() ? '🔊' : '🔇'; } }
    ]);
    // palette
    var pal = ui.el('div', 'vp-palette');
    COLORS.forEach(function (c, i) { var b = ui.button('', 'vp-col', function () { setTool(i); }); b.style.background = c.wall; b.style.setProperty('--roof', c.roof); b.setAttribute('aria-label', 'Couleur ' + (i + 1)); pal.appendChild(b); });
    var gb = ui.button('🌳', 'vp-col vp-tool', function () { setTool(GARDEN); }); gb.setAttribute('aria-label', 'Jardin'); pal.appendChild(gb);
    var eb = ui.button('🧽', 'vp-col vp-tool', function () { setTool(-1); }); eb.setAttribute('aria-label', 'Gomme'); pal.appendChild(eb);
    root.appendChild(pal);
    function setTool(k) { tool = k; [].forEach.call(pal.children, function (b, i) { var v = i < COLORS.length ? i : i === COLORS.length ? GARDEN : -1; b.classList.toggle('on', v === k); }); }
    setTool(0);

    function count(isl2) { var n = 0; isl2.h.forEach(function (v) { n += v; }); return n; }
    function openMenu() {
      if (panel) { panel.close(); panel = null; }
      active = false; pal.style.display = 'none';
      var body = ui.el('div', 'vp-menu');
      body.innerHTML = '<p>Touche le sable pour poser une maison, touche une maison pour la faire grandir. Choisis tes couleurs en bas de l\'écran.</p>';
      var row = ui.el('div', 'vp-slots');
      store.islands.forEach(function (I, k) {
        var n = count(I);
        row.appendChild(ui.button(shapeSvg(k) + '<b>' + SHAPES[k].nom + '</b><small>' + (n ? n + ' bloc' + (n > 1 ? 's' : '') : 'vide') + '</small>', 'vp-slot', function () { panel.close(); panel = null; openIsland(k); }));
      });
      body.appendChild(row);
      panel = ui.panel(root, { title: '🏘️ Village Pastel', body: body, cls: 'theme-village', buttons: [{ label: '🏠 Catalogue', cls: 'secondary', onClick: function () { api.exit(); } }] });
    }
    function openIsland(k) {
      slot = k; isl = store.islands[k]; mask = SHAPES[k].mask; store.slot = k; undo = []; active = true; pal.style.display = ''; api.save();
      if (!count(isl)) ui.toast(root, '👆 Touche le sable pour poser ta première maison !');
    }
    function clearIsland() {
      if (!confirm('Effacer toute cette île ?')) return;
      store.islands[slot] = emptyIsland(); isl = store.islands[slot]; undo = []; api.save();
    }
    void clearIsland;

    /* ---------- Coordonnées (avec rotation de la vue) ---------- */
    function toWorld(vx, vy) { switch (rot) { case 0: return [vx, vy]; case 1: return [vy, N - 1 - vx]; case 2: return [N - 1 - vx, N - 1 - vy]; default: return [N - 1 - vy, vx]; } }
    function idx(vx, vy) { if (vx < 0 || vy < 0 || vx >= N || vy >= N) return -1; var w = toWorld(vx, vy); return w[1] * N + w[0]; }
    function hAt(vx, vy) { var i = idx(vx, vy); return i < 0 ? 0 : isl.h[i]; }
    function P(vx, vy, z) { return { x: OX + (vx - vy) * TW / 2, y: OY + (vx + vy) * TH / 2 - z * FH }; }

    /* ---------- Actions ---------- */
    function snapshot() { undo.push(JSON.stringify(isl)); if (undo.length > 40) undo.shift(); }
    function doUndo() { if (!active || !undo.length) return; var s = JSON.parse(undo.pop()); isl.h = s.h; isl.c = s.c; api.save(); S.play('pop'); }
    function add(i) {
      if (!isl.h[i] && !mask[i]) { warnSea(); return; }
      if (isl.h[i] >= MAXH) { S.play('click'); return; }
      if (tool === GARDEN && isl.h[i] > 0) { if (isl.h[i] === 1) { snapshot(); isl.c[i][0] = GARDEN; api.save(); S.play('pop'); } return; }
      if (isl.h[i] > 0 && isl.c[i][0] === GARDEN) { snapshot(); isl.c[i][0] = tool === GARDEN ? GARDEN : tool; api.save(); S.play('pop'); return; }
      snapshot();
      isl.c[i][isl.h[i]] = tool; isl.h[i]++; pops[i] = 1; api.save(); S.play('pop');
    }
    function warnSea() { S.play('click'); var n = Date.now(); if (n - lastWarn > 2500) { lastWarn = n; ui.toast(root, '\uD83C\uDF0A Ici, c\'est la mer : construis sur le sable !'); } }
    function remove(i) { if (!isl.h[i]) return; snapshot(); isl.h[i]--; isl.c[i].length = isl.h[i]; api.save(); S.play('cut'); }

    function inPoly(pt, poly) { var c = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) { if (((poly[i].y > pt.y) !== (poly[j].y > pt.y)) && (pt.x < (poly[j].x - poly[i].x) * (pt.y - poly[i].y) / (poly[j].y - poly[i].y) + poly[i].x)) c = !c; } return c; }
    function onDown(p) {
      if (!active) return;
      // colonnes, de la plus proche à la plus lointaine
      for (var s = 2 * (N - 1); s >= 0; s--) for (var vx = Math.min(N - 1, s); vx >= Math.max(0, s - N + 1); vx--) {
        var vy = s - vx, h = hAt(vx, vy); if (!h) continue;
        var i = idx(vx, vy);
        var roofUp = isl.c[i][0] === GARDEN && h === 1 ? 0 : 0.7;
        var top = [P(vx, vy, h + roofUp), P(vx + 1, vy, h), P(vx + 1, vy + 1, h), P(vx, vy + 1, h)];
        var top2 = [P(vx, vy, h), P(vx + 1, vy, h), P(vx + 1, vy + 1, h), P(vx, vy + 1, h)];
        if (inPoly(p, top) || inPoly(p, top2)) { tool === -1 ? remove(i) : add(i); return; }
        var left = [P(vx, vy + 1, 0), P(vx + 1, vy + 1, 0), P(vx + 1, vy + 1, h), P(vx, vy + 1, h)];
        var right = [P(vx + 1, vy, 0), P(vx + 1, vy + 1, 0), P(vx + 1, vy + 1, h), P(vx + 1, vy, h)];
        var hitL = inPoly(p, left), hitR = inPoly(p, right);
        if (hitL || hitR) {
          if (tool === -1) { remove(i); return; }
          var lvl = Math.floor((P(vx, vy, 0).y + (hitL ? TH : TH / 2) - p.y) / FH);
          var j = hitL ? idx(vx, vy + 1) : idx(vx + 1, vy);
          if (j < 0) { add(i); return; }
          if (isl.h[j] <= lvl) add(j); else add(i);
          return;
        }
      }
      // sinon : l'eau
      var dx = (p.x - OX) / (TW / 2), dy = (p.y - OY) / (TH / 2);
      var gx = Math.floor((dx + dy) / 2), gy = Math.floor((dy - dx) / 2);
      if (gx >= 0 && gy >= 0 && gx < N && gy < N && tool !== -1) add(idx(gx, gy));
    }

    function update(dt) {
      t += dt; boat.a += dt * 0.12;
      for (var k in pops) { pops[k] -= dt * 4; if (pops[k] <= 0) delete pops[k]; }
      gulls.forEach(function (g) { g.x += g.v * dt; if (g.x > 1060) { g.x = -100; g.y = 40 + Math.random() * 120; } });
    }

    /* ---------- Dessin ---------- */
    function poly(ctx, pts, fill, stroke) { ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); } }
    function sky(ctx, st) {
      var v = st.view, g = ctx.createLinearGradient(0, v.y, 0, v.y + v.h);
      if (night) { g.addColorStop(0, '#1b1f4b'); g.addColorStop(1, '#3b3f8f'); } else { g.addColorStop(0, '#a5d8ff'); g.addColorStop(1, '#e7f5ff'); }
      ctx.fillStyle = g; ctx.fillRect(v.x, v.y, v.w, v.h);
      if (night) { ctx.fillStyle = '#fff'; for (var i = 0; i < 40; i++) { var a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i)); ctx.globalAlpha = a; ctx.fillRect(hash(i, 1) * 960, hash(i, 2) * 190, 2.5, 2.5); } ctx.globalAlpha = 1; ctx.fillStyle = '#fff3bf'; ctx.beginPath(); ctx.arc(820, 80, 30, 0, 7); ctx.fill(); ctx.fillStyle = '#1b1f4b'; ctx.beginPath(); ctx.arc(806, 72, 26, 0, 7); ctx.fill(); }
      // mer
      var sea = ctx.createLinearGradient(0, 200, 0, v.y + v.h);
      sea.addColorStop(0, night ? '#2c3e8f' : '#74c0fc'); sea.addColorStop(1, night ? '#1c2a6b' : '#4dabf7');
      ctx.fillStyle = sea; ctx.fillRect(v.x, 150, v.w, v.y + v.h - 150);
      ctx.strokeStyle = night ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.5)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      for (var y = 170; y < v.y + v.h; y += 34) for (var x = -40 + ((y / 34) % 2) * 60; x < 1000; x += 120) {
        var o = Math.sin(t * 1.5 + x * 0.05 + y) * 8;
        ctx.beginPath(); ctx.moveTo(x + o, y); ctx.quadraticCurveTo(x + o + 10, y - 6, x + o + 20, y); ctx.stroke();
      }
      // V3 : l'île (cases de sable selon la forme choisie)
      if (!isl) return;
      var vx, vy, i;
      ctx.fillStyle = night ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.55)';
      for (vy = 0; vy < N; vy++) for (vx = 0; vx < N; vx++) { i = idx(vx, vy); if (mask[i]) { var c = P(vx + 0.5, vy + 0.5, 0); ctx.beginPath(); ctx.moveTo(c.x, c.y - TH / 2 - 7); ctx.lineTo(c.x + TW / 2 + 12, c.y); ctx.lineTo(c.x, c.y + TH / 2 + 7); ctx.lineTo(c.x - TW / 2 - 12, c.y); ctx.closePath(); ctx.fill(); } }
      var sand = night ? '#8f8a6a' : '#ffe8a3';
      ctx.fillStyle = sand; ctx.strokeStyle = sand; ctx.lineWidth = 1.5;
      for (vy = 0; vy < N; vy++) for (vx = 0; vx < N; vx++) { i = idx(vx, vy); if (mask[i]) { var q = [P(vx, vy, 0), P(vx + 1, vy, 0), P(vx + 1, vy + 1, 0), P(vx, vy + 1, 0)]; ctx.beginPath(); ctx.moveTo(q[0].x, q[0].y); ctx.lineTo(q[1].x, q[1].y); ctx.lineTo(q[2].x, q[2].y); ctx.lineTo(q[3].x, q[3].y); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
    }
    function windowAt(ctx, a, b, z, side, lit, door) {
      // a,b : coins bas de la face ; z : étage
      var cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2 - z * FH, slope = (b.y - a.y) / (b.x - a.x);
      var w = 12, h = door ? 20 : 13, base = door ? 0 : 8;
      var pts = [{ x: cx - w / 2, y: cy - base - slope * w / 2 }, { x: cx + w / 2, y: cy - base + slope * w / 2 }, { x: cx + w / 2, y: cy - base - h + slope * w / 2 }, { x: cx - w / 2, y: cy - base - h - slope * w / 2 }];
      poly(ctx, pts, door ? (lit ? '#ffd43b' : '#8d5524') : lit ? '#ffe066' : (side ? '#5b7db1' : '#74a3d9'));
      if (!door) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (var i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y); ctx.closePath(); ctx.stroke(); }
      if (lit) { ctx.fillStyle = 'rgba(255,224,102,.18)'; ctx.beginPath(); ctx.arc(cx, cy - base - h / 2, 18, 0, 7); ctx.fill(); }
    }
    function drawColumn(ctx, vx, vy) {
      var i = idx(vx, vy), h = isl.h[i]; if (!h) return;
      var pop = pops[i] || 0, garden = isl.c[i][0] === GARDEN;
      ctx.save();
      if (pop > 0) { var c = P(vx + 0.5, vy + 0.5, 0); ctx.translate(c.x, c.y); ctx.scale(1 + pop * 0.15, 1 + pop * 0.15); ctx.translate(-c.x, -c.y); }
      // quai
      var q0 = [P(vx, vy + 1, -0.35), P(vx + 1, vy + 1, -0.35), P(vx + 1, vy + 1, 0), P(vx, vy + 1, 0)];
      var q1 = [P(vx + 1, vy, -0.35), P(vx + 1, vy + 1, -0.35), P(vx + 1, vy + 1, 0), P(vx + 1, vy, 0)];
      if (!hAt(vx, vy + 1)) poly(ctx, q0, night ? '#6c7a96' : '#adb5bd');
      if (!hAt(vx + 1, vy)) poly(ctx, q1, night ? '#56627c' : '#868e96');
      for (var z = 0; z < h; z++) {
        var col = garden ? { wall: '#8ce99a', roof: '#2b8a3e' } : COLORS[isl.c[i][z] == null ? 0 : isl.c[i][z]] || COLORS[0];
        var k = night ? 0.62 : 1;
        var Lf = [P(vx, vy + 1, z), P(vx + 1, vy + 1, z), P(vx + 1, vy + 1, z + 1), P(vx, vy + 1, z + 1)];
        var Rf = [P(vx + 1, vy, z), P(vx + 1, vy + 1, z), P(vx + 1, vy + 1, z + 1), P(vx + 1, vy, z + 1)];
        var gz = garden ? 0.35 : 1;
        if (garden) { Lf[2] = P(vx + 1, vy + 1, gz); Lf[3] = P(vx, vy + 1, gz); Rf[2] = P(vx + 1, vy + 1, gz); Rf[3] = P(vx + 1, vy, gz); }
        var showL = hAt(vx, vy + 1) <= z, showR = hAt(vx + 1, vy) <= z;
        if (showL) poly(ctx, Lf, shade(col.wall, 0.9 * k), 'rgba(0,0,0,.12)');
        if (showR) poly(ctx, Rf, shade(col.wall, 0.75 * k), 'rgba(0,0,0,.12)');
        if (!garden) {
          var lit = night && hash(i, z, 1) > 0.3;
          var door = z === 0 && hash(i, 5) > 0.35;
          if (showL) windowAt(ctx, P(vx, vy + 1, 0), P(vx + 1, vy + 1, 0), z, 0, lit, door && hash(i, 7) > 0.5);
          if (showR) windowAt(ctx, P(vx + 1, vy, 0), P(vx + 1, vy + 1, 0), z, 1, night && hash(i, z, 2) > 0.3, door && hash(i, 7) <= 0.5);
        }
      }
      // dessus
      if (garden) {
        var gt = [P(vx, vy, 0.35), P(vx + 1, vy, 0.35), P(vx + 1, vy + 1, 0.35), P(vx, vy + 1, 0.35)];
        poly(ctx, gt, night ? '#2f7a3d' : '#69db7c');
        var c2 = P(vx + 0.5, vy + 0.5, 0.35);
        if (hash(i, 3) > 0.45) { ctx.fillStyle = '#8d5524'; ctx.fillRect(c2.x - 2, c2.y - 18, 4, 16); ctx.fillStyle = night ? '#2b8a3e' : '#40c057'; ctx.beginPath(); ctx.arc(c2.x, c2.y - 24, 13, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(c2.x - 4, c2.y - 28, 5, 0, 7); ctx.fill(); }
        ['#ff8fab', '#ffd43b', '#fff', '#b197fc'].forEach(function (fc, n) { if (hash(i, n, 9) > 0.4) { ctx.fillStyle = fc; ctx.beginPath(); ctx.arc(c2.x + (hash(i, n, 4) - 0.5) * 36, c2.y + (hash(i, n, 5) - 0.5) * 14, 3, 0, 7); ctx.fill(); } });
      } else {
        var top = COLORS[isl.c[i][h - 1]] || COLORS[0], rk = night ? 0.6 : 1;
        var a = P(vx, vy, h), b = P(vx + 1, vy, h), cc = P(vx + 1, vy + 1, h), d = P(vx, vy + 1, h), apex = P(vx + 0.5, vy + 0.5, h + 0.85);
        var flat = hash(i, 11) > 0.82 && h >= 2;
        if (flat) {
          poly(ctx, [a, b, cc, d], shade(top.wall, 0.95 * rk));
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(d.x, d.y - 6); ctx.lineTo(cc.x, cc.y - 6); ctx.lineTo(b.x, b.y - 6); ctx.stroke();
          ctx.fillStyle = '#40c057'; ctx.beginPath(); ctx.arc((a.x + cc.x) / 2, (a.y + cc.y) / 2 - 5, 6, 0, 7); ctx.fill();
        } else {
          poly(ctx, [d, cc, apex], shade(top.roof, 0.95 * rk), 'rgba(0,0,0,.15)');
          poly(ctx, [cc, b, apex], shade(top.roof, 0.75 * rk), 'rgba(0,0,0,.15)');
          poly(ctx, [a, d, apex], shade(top.roof, 1.1 * rk));
          if (hash(i, 12) > 0.6) { var ch = P(vx + 0.7, vy + 0.4, h + 0.5); ctx.fillStyle = shade('#868e96', rk); ctx.fillRect(ch.x - 3, ch.y - 12, 7, 14); if (!night) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(ch.x + 2 + Math.sin(t * 2 + i) * 3, ch.y - 20 - (t * 10 + i * 7) % 16, 4, 0, 7); ctx.fill(); } }
        }
      }
      ctx.restore();
    }
    function render(ctx, st) {
      sky(ctx, st);
      if (!isl) return;
      // bateau
      var bx = 480 + Math.cos(boat.a) * 390, by = 330 + Math.sin(boat.a) * 200;
      if (by < 330) drawBoat(ctx, bx, by);
      for (var s = 0; s <= 2 * (N - 1); s++) for (var vx = Math.max(0, s - N + 1); vx <= Math.min(N - 1, s); vx++) drawColumn(ctx, vx, s - vx);
      if (by >= 330) drawBoat(ctx, bx, by);
      gulls.forEach(function (g) { var f = Math.sin(t * 8 + g.ph) * 6; ctx.strokeStyle = night ? '#dee2e6' : '#495057'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(g.x - 12, g.y - f); ctx.quadraticCurveTo(g.x - 5, g.y - 6, g.x, g.y); ctx.quadraticCurveTo(g.x + 5, g.y - 6, g.x + 12, g.y - f); ctx.stroke(); });
    }
    function drawBoat(ctx, x, y) {
      ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(x, y + 6, 30, 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#e03131'; ctx.beginPath(); ctx.moveTo(x - 26, y - 6); ctx.lineTo(x + 26, y - 6); ctx.lineTo(x + 18, y + 4); ctx.lineTo(x - 18, y + 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x, y - 46); ctx.lineTo(x, y - 8); ctx.lineTo(x + 22, y - 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8d5524'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 48); ctx.lineTo(x, y - 6); ctx.stroke();
    }

    if (store.slot != null && count(store.islands[store.slot])) openIsland(store.slot); else openMenu();
    return { destroy: function () { stage.destroy(); } };
  }

  LUDO.registerGame({
    id: 'village-pastel', name: 'Village Pastel', inspiredBy: 'Townscaper',
    tagline: 'Construis un village tout en couleurs sur la mer !',
    colors: ['#63e6be', '#b197fc'],
    progress: function (s) { var n = 0; (s.islands || []).forEach(function (I) { I.h.forEach(function (v) { n += v; }); }); return '🏠 ' + n + ' blocs'; },
    start: start
  });
})();

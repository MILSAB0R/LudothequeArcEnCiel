/* Ludothèque Arc-en-ciel — noyau commun : sauvegarde, son, scène tactile, interface */
(function () {
  'use strict';
  var KEY = 'ludotheque-arc-en-ciel-v1';
  var APP_ID = 'ludotheque-arc-en-ciel';
  var LUDO = window.LUDO = { games: [], blocked: false };

  LUDO.registerGame = function (def) { LUDO.games.push(def); };

  /* ---------------- Sauvegarde ---------------- */
  var Store = LUDO.store = {
    data: null,
    normalize: function (d) {
      if (!d || typeof d !== 'object') d = {};
      if (!d.games || typeof d.games !== 'object') d.games = {};
      if (!d.settings || typeof d.settings !== 'object') d.settings = {};
      d.settings.sound = !!d.settings.sound;
      d.app = APP_ID; d.version = 1;
      return d;
    },
    load: function () {
      var d = null;
      try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
      this.data = this.normalize(d);
    },
    save: function () {
      this.data.savedAt = new Date().toISOString();
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* stockage plein ou privé */ }
    },
    game: function (id) {
      var g = this.data.games[id];
      if (!g || typeof g !== 'object') { g = this.data.games[id] = {}; }
      return g;
    },
    fileName: function () {
      return 'sauvegarde-ludotheque-' + new Date().toISOString().slice(0, 10) + '.json';
    },
    exportFile: function () {
      var txt = JSON.stringify(this.data, null, 2);
      var name = this.fileName();
      try {
        var file = new File([txt], name, { type: 'application/json' });
        if (navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|iPod/.test(navigator.userAgent)) {
          return navigator.share({ files: [file], title: 'Sauvegarde Ludothèque' }).catch(function () {});
        }
      } catch (e) { /* on passe au téléchargement classique */ }
      var blob = new Blob([txt], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    },
    importText: function (txt) {
      var d = JSON.parse(txt);
      if (!d || d.app !== APP_ID || typeof d.games !== 'object') throw new Error('format');
      this.data = this.normalize(d); this.save();
    },
    reset: function () {
      var s = this.data.settings;
      this.data = this.normalize({ settings: s }); this.save();
    }
  };
  Store.load();

  /* ---------------- Son (coupé par défaut, synthétisé) ---------------- */
  var Sound = LUDO.sound = {
    ctx: null, lastDig: 0,
    isOn: function () { return Store.data.settings.sound; },
    set: function (on) { Store.data.settings.sound = !!on; Store.save(); if (on) { this.unlock(); this.play('star'); } },
    unlock: function () {
      if (!this.isOn()) return;
      try {
        if (!this.ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this.ctx = new AC(); }
        if (this.ctx.state === 'suspended') this.ctx.resume();
      } catch (e) {}
    },
    tone: function (f, d, type, vol, f2, delay) {
      if (!this.isOn() || !this.ctx) return;
      var c = this.ctx, t = c.currentTime + (delay || 0);
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(vol || 0.15, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.03);
    },
    noise: function (d, vol, freq, delay) {
      if (!this.isOn() || !this.ctx) return;
      var c = this.ctx, t = c.currentTime + (delay || 0);
      var n = Math.max(1, Math.floor(c.sampleRate * d)), buf = c.createBuffer(1, n, c.sampleRate), ch = buf.getChannelData(0);
      for (var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var s = c.createBufferSource(); s.buffer = buf;
      var f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1500; f.Q.value = 0.8;
      var g = c.createGain(); g.gain.setValueAtTime(vol || 0.2, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
      s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
    },
    play: function (name) {
      if (!this.isOn()) return;
      this.unlock(); if (!this.ctx) return;
      switch (name) {
        case 'click': this.tone(880, 0.05, 'triangle', 0.1); break;
        case 'swoosh': this.noise(0.13, 0.12, 3200); break;
        case 'slice': this.noise(0.09, 0.22, 1800); this.tone(420, 0.1, 'triangle', 0.08, 140); break;
        case 'bomb': this.noise(0.6, 0.45, 300); this.tone(120, 0.5, 'sawtooth', 0.12, 40); break;
        case 'pop': this.tone(500, 0.09, 'sine', 0.2, 1300); break;
        case 'cut': this.tone(1400, 0.08, 'triangle', 0.12, 500); break;
        case 'star': this.tone(988, 0.1, 'sine', 0.15); this.tone(1480, 0.18, 'sine', 0.13, null, 0.08); break;
        case 'eat': this.tone(220, 0.12, 'square', 0.07, 520); this.tone(260, 0.12, 'square', 0.07, 600, 0.14); break;
        case 'win': [523, 659, 784, 1047].forEach(function (f, i) { Sound.tone(f, 0.22, 'triangle', 0.13, null, i * 0.11); }); break;
        case 'lose': this.tone(330, 0.45, 'sawtooth', 0.07, 130); break;
        case 'splash': this.noise(0.25, 0.15, 900); break;
        case 'dig': var now = Date.now(); if (now - this.lastDig > 90) { this.lastDig = now; this.noise(0.06, 0.07, 450); } break;
        case 'duck': this.tone(700, 0.08, 'square', 0.06, 500); this.tone(760, 0.1, 'square', 0.06, 520, 0.1); break;
        case 'combo': [660, 880, 1100].forEach(function (f, i) { Sound.tone(f, 0.12, 'triangle', 0.1, null, i * 0.06); }); break;
        case 'bubble': this.tone(300, 0.2, 'sine', 0.12, 700); break;
      }
    }
  };
  document.addEventListener('pointerdown', function () { Sound.unlock(); }, true);

  /* ---------------- V3 : paysage forcé sur téléphone ----------------
     Si le téléphone est tenu en portrait, toute l'application est tournée de 90°
     (une seule rotation CSS, très peu coûteuse). Les coordonnées tactiles sont converties. */
  var htmlEl = document.documentElement;
  var coarse = window.matchMedia ? window.matchMedia('(pointer: coarse)') : { matches: false };
  LUDO.forceLandscape = true;
  LUDO.rotated = false;
  function applyOrientation() {
    var sw = window.innerWidth, sh = window.innerHeight;
    var rot = coarse.matches && sh > sw;
    LUDO.rotated = rot;
    htmlEl.classList.toggle('rot', rot);
    var b = document.body;
    if (rot) {
      if (b) { b.style.width = sh + 'px'; b.style.height = sw + 'px'; }
      htmlEl.style.setProperty('--lw', sh + 'px'); htmlEl.style.setProperty('--lh', sw + 'px');
    } else {
      if (b) { b.style.width = ''; b.style.height = ''; }
      htmlEl.style.setProperty('--lw', sw + 'px'); htmlEl.style.setProperty('--lh', sh + 'px');
    }
  }
  /* écran -> repère de l'application (non tourné) */
  LUDO.toLocal = function (cx, cy) {
    if (!LUDO.rotated) return { x: cx, y: cy };
    return { x: cy, y: window.innerWidth - cx };
  };
  /* rectangle d'un élément dans le repère de l'application */
  LUDO.rect = function (el) {
    var r = el.getBoundingClientRect();
    if (!LUDO.rotated) return { left: r.left, top: r.top, width: r.width, height: r.height };
    return { left: r.top, top: window.innerWidth - r.right, width: r.bottom - r.top, height: r.right - r.left };
  };
  applyOrientation();
  if (!document.body) document.addEventListener('DOMContentLoaded', applyOrientation);
  window.addEventListener('resize', applyOrientation);
  window.addEventListener('orientationchange', function () { applyOrientation(); setTimeout(applyOrientation, 250); });

  /* ---------------- Scène de jeu tactile (monde 960×540 mis à l'échelle) ---------------- */
  LUDO.createStage = function (root, opt) {
    var W = opt.W || 960, H = opt.H || 540;
    var canvas = document.createElement('canvas');
    canvas.className = 'stage';
    root.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var st = { canvas: canvas, ctx: ctx, W: W, H: H, scale: 1, ox: 0, oy: 0, dpr: 1, cw: W, ch: H, time: 0, paused: false, view: { x: 0, y: 0, w: W, h: H } };
    function resize() {
      var r = LUDO.rect(root);
      var w = Math.max(1, r.width), h = Math.max(1, r.height);
      st.dpr = Math.min(window.devicePixelRatio || 1, coarse.matches ? 1.5 : 2); // V4 : moins de pixels sur téléphone
      canvas.width = Math.round(w * st.dpr); canvas.height = Math.round(h * st.dpr);
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      st.cw = w; st.ch = h;
      st.scale = Math.min(w / W, h / H);
      st.ox = (w - W * st.scale) / 2; st.oy = (h - H * st.scale) / 2;
      st.view = { x: -st.ox / st.scale, y: -st.oy / st.scale, w: w / st.scale, h: h / st.scale };
    }
    resize();
    var onResize = function () { resize(); setTimeout(resize, 250); };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    st.toWorld = function (cx, cy) {
      var r = LUDO.rect(canvas), p = LUDO.toLocal(cx, cy);
      return { x: (p.x - r.left - st.ox) / st.scale, y: (p.y - r.top - st.oy) / st.scale };
    };
    canvas.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
      if (opt.onDown && !LUDO.blocked && !st.paused) opt.onDown(st.toWorld(e.clientX, e.clientY), e.pointerId);
    });
    canvas.addEventListener('pointermove', function (e) {
      e.preventDefault();
      if (!opt.onMove || LUDO.blocked || st.paused) return;
      var list = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
      if (!list.length) list = [e];
      for (var i = 0; i < list.length; i++) opt.onMove(st.toWorld(list[i].clientX, list[i].clientY), e.pointerId);
    });
    var up = function (e) { if (opt.onUp) opt.onUp(st.toWorld(e.clientX, e.clientY), e.pointerId); };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    var last = performance.now(), acc = 0, raf = 0, STEP = 1 / 60;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      var dt = (now - last) / 1000; last = now;
      if (dt > 0.1) dt = 0.1;
      if (!LUDO.blocked && !st.paused) {
        acc += dt; var n = 0;
        while (acc >= STEP && n < 3) { opt.update(STEP); st.time += STEP; acc -= STEP; n++; }
        if (n >= 3) acc = 0; // V4 : pas d'effet boule de neige
      } else acc = 0;
      ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
      ctx.clearRect(0, 0, st.cw, st.ch);
      ctx.setTransform(st.dpr * st.scale, 0, 0, st.dpr * st.scale, st.dpr * st.ox, st.dpr * st.oy);
      opt.render(ctx, st);
    }
    raf = requestAnimationFrame(frame);
    st.destroy = function () {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      canvas.remove();
    };
    return st;
  };

  /* ---------------- Petits outils d'interface ---------------- */
  var ui = LUDO.ui = {
    el: function (tag, cls, html) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (html != null) e.innerHTML = html;
      return e;
    },
    button: function (label, cls, onClick) {
      var b = ui.el('button', 'btn ' + (cls || ''), label);
      b.type = 'button';
      b.addEventListener('click', function (e) { e.stopPropagation(); Sound.play('click'); onClick && onClick(e); });
      return b;
    },
    /* barre d'icônes en haut de l'écran de jeu */
    hud: function (root, items) {
      var bar = ui.el('div', 'hud');
      var left = ui.el('div', 'hud-left'), right = ui.el('div', 'hud-right');
      bar.appendChild(left); bar.appendChild(right);
      var map = {};
      items.forEach(function (it) {
        var b = ui.button(it.icon, 'hud-btn', it.onClick);
        b.setAttribute('aria-label', it.label); b.title = it.label;
        (it.side === 'right' ? right : left).appendChild(b);
        map[it.id] = b;
      });
      root.appendChild(bar);
      return { el: bar, btn: map, show: function (v) { bar.style.display = v ? '' : 'none'; } };
    },
    /* panneau modal (menus, victoire, pause…) */
    panel: function (root, o) {
      var ov = ui.el('div', 'overlay ' + (o.cls || ''));
      var card = ui.el('div', 'panel');
      if (o.title) card.appendChild(ui.el('h2', 'panel-title', o.title));
      if (o.body) { var b = ui.el('div', 'panel-body'); if (typeof o.body === 'string') b.innerHTML = o.body; else b.appendChild(o.body); card.appendChild(b); }
      if (o.buttons && o.buttons.length) {
        var row = ui.el('div', 'panel-buttons');
        o.buttons.forEach(function (bt) { if (bt) row.appendChild(ui.button(bt.label, bt.cls || '', function () { if (!bt.keep) close(); bt.onClick && bt.onClick(); })); });
        card.appendChild(row);
      }
      ov.appendChild(card);
      root.appendChild(ov);
      function close() { ov.classList.add('closing'); setTimeout(function () { ov.remove(); }, 180); }
      return { el: ov, card: card, close: close };
    },
    toast: function (root, text) {
      var t = ui.el('div', 'toast', text);
      root.appendChild(t);
      setTimeout(function () { t.remove(); }, 1700);
    },
    starsHTML: function (n, total) {
      var s = ''; for (var i = 0; i < (total || 3); i++) s += '<span class="st ' + (i < n ? 'on' : '') + '">★</span>';
      return '<span class="stars">' + s + '</span>';
    }
  };

  /* ---------------- Aides de dessin ---------------- */
  LUDO.draw = {
    roundRect: function (ctx, x, y, w, h, r) {
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    },
    star: function (ctx, x, y, r, rot) {
      ctx.beginPath();
      for (var i = 0; i < 10; i++) {
        var a = (rot || 0) - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.closePath();
    },
    text: function (ctx, txt, x, y, size, fill, align, stroke) {
      ctx.font = '900 ' + size + 'px "Baloo 2", "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';
      ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, size / 6); ctx.strokeStyle = stroke || 'rgba(40,20,60,.85)';
      ctx.strokeText(txt, x, y); ctx.fillStyle = fill || '#fff'; ctx.fillText(txt, x, y);
    }
  };
})();

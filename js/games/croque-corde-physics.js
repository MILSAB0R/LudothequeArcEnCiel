/* Croque-Corde — moteur physique déterministe (pas fixe 1/60 s), partagé par le jeu et l'outil de vérification des niveaux */
(function (root) {
  'use strict';
  var W = 960, H = 540, DT = 1 / 60, G = 1000, SEG = 16, ITER = 26, DAMP = 0.996;
  var CANDY_R = 22, MOUTH_R = 46, STAR_R = 30, BUBBLE_R = 40, CANDY_INV = 0.015;

  function dist(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
  function segDist(px, py, ax, ay, bx, by) {
    var vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy, t = l2 ? ((px - ax) * vx + (py - ay) * vy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    return dist(px, py, ax + vx * t, ay + vy * t);
  }
  function segInter(a, b, c, d) {
    function o(p, q, r) { return (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); }
    var d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d);
    return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
  }

  function Sim(L) {
    this.L = L; this.frame = 0; this.state = 'play'; this.events = [];
    var c = this.candy = { x: L.candy[0], y: L.candy[1], px: L.candy[0], py: L.candy[1], inv: CANDY_INV, bubble: false };
    this.ropes = [];
    var self = this;
    (L.ropes || []).forEach(function (r) { self.addRope(r[0], r[1], r[2]); });
    this.bubbles = (L.bubbles || []).map(function (b) { return { x: b[0], y: b[1], taken: false }; });
    this.pins = (L.pins || []).map(function (p) { return { x: p[0], y: p[1], r: p[2], used: false }; });
    this.spikes = (L.spikes || []).map(function (s) { return { x1: s[0], y1: s[1], x2: s[2], y2: s[3] }; });
    this.stars = (L.stars || []).map(function (s) { return { x: s[0], y: s[1], got: false }; });
    this.monster = { x: L.monster[0], y: L.monster[1] };
    this.collected = 0;
    void c;
  }
  Sim.prototype.addRope = function (ax, ay, len) {
    var c = this.candy, d = dist(ax, ay, c.x, c.y);
    len = len || d;
    var n = Math.max(2, Math.round(len / SEG)), sl = len / n;
    var pts = [{ x: ax, y: ay, px: ax, py: ay, inv: 0 }];
    for (var i = 1; i < n; i++) {
      var t = i / n, x = ax + (c.x - ax) * t, y = ay + (c.y - ay) * t;
      pts.push({ x: x, y: y, px: x, py: y, inv: 1 });
    }
    pts.push(c);
    var links = [];
    for (i = 0; i < n; i++) links.push({ a: pts[i], b: pts[i + 1], len: sl, alive: true });
    var rope = { pts: pts, links: links, cut: false, cutFrame: 0, gone: false, born: this.frame };
    this.ropes.push(rope);
    return rope;
  };
  Sim.prototype.step = function () {
    if (this.state !== 'play') { this.frame++; this.stepRopesOnly(); return; }
    this.frame++;
    var c = this.candy, i, j, r, p;
    // intégration de Verlet
    var g = G * DT * DT;
    for (i = 0; i < this.ropes.length; i++) {
      r = this.ropes[i]; if (r.gone) continue;
      for (j = 1; j < r.pts.length; j++) { p = r.pts[j]; if (p === c) continue; this.integrate(p, g * 0.5, DAMP); }
    }
    if (c.bubble) this.integrate(c, -G * 0.25 * DT * DT, 0.965); else this.integrate(c, g, DAMP);
    // contraintes de distance
    for (var it = 0; it < ITER; it++) {
      for (i = 0; i < this.ropes.length; i++) {
        r = this.ropes[i]; if (r.gone) continue;
        for (j = 0; j < r.links.length; j++) {
          var l = r.links[j]; if (!l.alive) continue;
          var a = l.a, b = l.b, dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 0.0001;
          var ai = a.inv, bi = b.inv;
          if (r.cut) { if (a === c) ai = 0; if (b === c) bi = 0; }
          var w = ai + bi; if (!w) continue;
          var diff = (d - l.len) / (d * w);
          a.x += dx * diff * ai; a.y += dy * diff * ai;
          b.x -= dx * diff * bi; b.y -= dy * diff * bi;
        }
      }
    }
    // cordes coupées : disparaissent après 1,2 s
    for (i = 0; i < this.ropes.length; i++) { r = this.ropes[i]; if (r.cut && !r.gone && this.frame - r.cutFrame > 72) this.detach(r); }
    this.interact();
  };
  Sim.prototype.stepRopesOnly = function () {
    var g = G * DT * DT, c = this.candy;
    for (var i = 0; i < this.ropes.length; i++) {
      var r = this.ropes[i]; if (r.gone) continue;
      for (var j = 1; j < r.pts.length; j++) if (r.pts[j] !== c) this.integrate(r.pts[j], g, DAMP);
      for (var it = 0; it < 8; it++) for (j = 0; j < r.links.length; j++) {
        var l = r.links[j]; if (!l.alive || l.b === c || l.a === c) continue;
        var a = l.a, b = l.b, dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 0.0001, w = a.inv + b.inv; if (!w) continue;
        var diff = (d - l.len) / (d * w);
        a.x += dx * diff * a.inv; a.y += dy * diff * a.inv; b.x -= dx * diff * b.inv; b.y -= dy * diff * b.inv;
      }
    }
  };
  Sim.prototype.integrate = function (p, g, damp) {
    var vx = (p.x - p.px) * damp, vy = (p.y - p.py) * damp;
    p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + g;
  };
  Sim.prototype.detach = function (r) {
    r.gone = true;
    for (var j = 0; j < r.links.length; j++) r.links[j].alive = false;
  };
  Sim.prototype.interact = function () {
    var c = this.candy, i, self = this;
    for (i = 0; i < this.bubbles.length; i++) {
      var b = this.bubbles[i];
      if (!b.taken && !c.bubble && dist(c.x, c.y, b.x, b.y) < BUBBLE_R + 4) { b.taken = true; c.bubble = true; c.px = c.x - (c.x - c.px) * 0.2; c.py = c.y - (c.y - c.py) * 0.2; this.events.push('bubble'); }
    }
    for (i = 0; i < this.pins.length; i++) {
      var p = this.pins[i];
      if (!p.used && dist(c.x, c.y, p.x, p.y) < p.r) { p.used = true; this.addRope(p.x, p.y); this.events.push('pin'); }
    }
    for (i = 0; i < this.stars.length; i++) {
      var s = this.stars[i];
      if (!s.got && dist(c.x, c.y, s.x, s.y) < STAR_R) { s.got = true; this.collected++; this.events.push('star'); }
    }
    for (i = 0; i < this.spikes.length; i++) {
      var k = this.spikes[i];
      if (segDist(c.x, c.y, k.x1, k.y1, k.x2, k.y2) < CANDY_R + 7) { this.fail('spikes'); return; }
    }
    if (dist(c.x, c.y, this.monster.x, this.monster.y - 6) < MOUTH_R) {
      this.state = 'win'; this.events.push('win');
      this.ropes.forEach(function (r) { if (!r.gone) { r.cut = true; self.detach(r); } });
      return;
    }
    if (c.y > H + 70 || c.y < -90 || c.x < -90 || c.x > W + 90) this.fail('out');
  };
  Sim.prototype.fail = function (why) {
    this.state = 'fail'; this.failWhy = why; this.events.push('fail');
  };
  /* coupe les cordes traversées par un geste (segment a→b) */
  Sim.prototype.cutSegment = function (a, b) {
    var n = 0;
    for (var i = 0; i < this.ropes.length; i++) {
      var r = this.ropes[i]; if (r.cut || r.gone) continue;
      for (var j = 0; j < r.links.length; j++) {
        var l = r.links[j];
        if (l.alive && segInter(a, b, l.a, l.b)) { this.cutRope(i, j); n++; break; }
      }
    }
    return n;
  };
  Sim.prototype.cutRope = function (i, j) {
    var r = this.ropes[i]; if (!r || r.cut || r.gone) return false;
    if (j == null) j = Math.floor(r.links.length / 2);
    j = Math.max(0, Math.min(r.links.length - 1, j));
    r.links[j].alive = false; r.cut = true; r.cutFrame = this.frame;
    this.events.push('cut');
    return true;
  };
  Sim.prototype.popAt = function (x, y) {
    var c = this.candy;
    if (c.bubble && dist(x, y, c.x, c.y) < 60) { c.bubble = false; this.events.push('pop'); return true; }
    return false;
  };
  Sim.prototype.pop = function () { if (this.candy.bubble) { this.candy.bubble = false; this.events.push('pop'); return true; } return false; };

  var API = { Sim: Sim, W: W, H: H, CANDY_R: CANDY_R, MOUTH_R: MOUTH_R, STAR_R: STAR_R, BUBBLE_R: BUBBLE_R, dist: dist };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.CroqueCordePhysics = API;
})(this);

/* Glou-Glou — moteur de terrain et d'eau déterministe, partagé par le jeu et l'outil de vérification */
(function (root) {
  'use strict';
  var W = 960, H = 540, MC = 30, FC = 10, GW = 96, GH = 54; // cases de carte 30 px, cases fines 10 px
  var EMPTY = 0, DIRT = 1, ROCK = 2, ALGAE = 3;
  var R = 4.5, DIAM = 9, GRAV = 0.32, VMAX = 7;

  function World(level) {
    this.level = level;
    this.grid = new Uint8Array(GW * GH);
    this.particles = []; this.ducks = []; this.pipe = null;
    this.delivered = 0; this.absorbed = 0; this.frame = 0; this.calm = 0; this.events = [];
    var rows = level.map, px0 = 1e9, py0 = 1e9, px1 = -1, py1 = -1, self = this;
    for (var my = 0; my < 18; my++) for (var mx = 0; mx < 32; mx++) {
      var ch = rows[my][mx], t = EMPTY;
      if (ch === '.') t = DIRT; else if (ch === '#') t = ROCK; else if (ch === 'A') t = ALGAE;
      for (var fy = 0; fy < 3; fy++) for (var fx = 0; fx < 3; fx++) this.grid[(my * 3 + fy) * GW + mx * 3 + fx] = t;
      if (ch === '~') for (var a = 0; a < 3; a++) for (var b = 0; b < 3; b++) this.particles.push({ x: mx * MC + 5 + b * 10 + (a % 2) * 2, y: my * MC + 5 + a * 10, vx: 0, vy: 0, dir: ((mx * 7 + my * 3 + a + b) % 2) ? 1 : -1 });
      if (ch === 'P') { px0 = Math.min(px0, mx); py0 = Math.min(py0, my); px1 = Math.max(px1, mx); py1 = Math.max(py1, my); }
      if (ch === 'D') this.ducks.push({ x: mx * MC + 15, y: my * MC + 15, got: false });
    }
    this.pipe = { x: px0 * MC, y: py0 * MC, w: (px1 - px0 + 1) * MC, h: (py1 - py0 + 1) * MC };
    this.total = this.particles.length;
    this.need = Math.ceil(this.total * (level.need || 0.45));
    void self;
  }
  World.prototype.cell = function (x, y) {
    if (x < 0 || x >= W || y >= H) return ROCK;
    if (y < 0) return EMPTY;
    return this.grid[((y / FC) | 0) * GW + ((x / FC) | 0)];
  };
  World.prototype.dig = function (x, y, r) {
    var n = 0, x0 = Math.max(0, Math.floor((x - r) / FC)), x1 = Math.min(GW - 1, Math.floor((x + r) / FC));
    var y0 = Math.max(0, Math.floor((y - r) / FC)), y1 = Math.min(GH - 1, Math.floor((y + r) / FC));
    for (var gy = y0; gy <= y1; gy++) for (var gx = x0; gx <= x1; gx++) {
      var cx = gx * FC + 5, cy = gy * FC + 5;
      if ((cx - x) * (cx - x) + (cy - y) * (cy - y) <= r * r && this.grid[gy * GW + gx] === DIRT) { this.grid[gy * GW + gx] = EMPTY; n++; }
    }
    return n;
  };
  World.prototype.digLine = function (a, b, r) {
    var dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy), n = Math.max(1, Math.ceil(d / 5)), tot = 0;
    for (var i = 0; i <= n; i++) tot += this.dig(a.x + dx * i / n, a.y + dy * i / n, r);
    return tot;
  };
  World.prototype.hit = function (x, y) {
    var c = this.cell(x, y);
    return c === EMPTY ? 0 : c;
  };
  World.prototype.step = function () {
    this.frame++;
    var ps = this.particles, i, j, p, q, n = ps.length;
    // hachage spatial
    var hash = {};
    for (i = 0; i < n; i++) { p = ps[i]; var k = ((p.x / 10) | 0) + ((p.y / 10) | 0) * 1000; (hash[k] || (hash[k] = [])).push(i); }
    for (i = 0; i < n; i++) {
      p = ps[i]; var cx = (p.x / 10) | 0, cy = (p.y / 10) | 0;
      for (var oy = -1; oy <= 1; oy++) for (var ox = -1; ox <= 1; ox++) {
        var lst = hash[(cx + ox) + (cy + oy) * 1000]; if (!lst) continue;
        for (j = 0; j < lst.length; j++) {
          var m = lst[j]; if (m <= i) continue; q = ps[m];
          var dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy;
          if (d2 < DIAM * DIAM) {
            var d = Math.sqrt(d2) || 0.01, nx = d2 ? dx / d : ((i * 7 + m) % 2 ? 1 : -1), ny = d2 ? dy / d : 0;
            var push = (DIAM - d) * 0.5;
            p.vx -= nx * push * 0.35; p.vy -= ny * push * 0.35; q.vx += nx * push * 0.35; q.vy += ny * push * 0.35;
            var rv = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
            if (rv < 0) { var imp = rv * 0.25; p.vx += nx * imp; p.vy += ny * imp; q.vx -= nx * imp; q.vy -= ny * imp; }
          }
        }
      }
    }
    var moving = 0, pipe = this.pipe;
    for (i = n - 1; i >= 0; i--) {
      p = ps[i];
      p.vy += GRAV;
      var sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      if (sp > VMAX) { p.vx *= VMAX / sp; p.vy *= VMAX / sp; }
      var res = 0, nx2 = p.x + p.vx, sx = p.vx > 0 ? R : -R;
      var h1 = this.hit(nx2 + sx, p.y) || this.hit(nx2 + sx, p.y - R * 0.6) || this.hit(nx2 + sx, p.y + R * 0.6);
      if (h1) { res = h1; p.vx *= -0.15; p.dir = p.vx > 0 ? 1 : -1; if (p.vx === 0) p.dir = -p.dir; } else p.x = nx2;
      var ny2 = p.y + p.vy, sy = p.vy > 0 ? R : -R;
      var h2 = this.hit(p.x, ny2 + sy) || this.hit(p.x - R * 0.6, ny2 + sy) || this.hit(p.x + R * 0.6, ny2 + sy);
      if (h2) {
        res = res || h2; p.vy *= -0.1;
        if (p.vy >= -0.5) {
          // au sol : l'eau glisse vers les côtés libres pour s'étaler
          var dl = !this.hit(p.x - R - 2, p.y + R + 2), dr = !this.hit(p.x + R + 2, p.y + R + 2);
          if (dl && !dr) p.vx -= 0.6; else if (dr && !dl) p.vx += 0.6;
          else if (Math.abs(p.vx) < 0.8) {
            if (this.hit(p.x + p.dir * (R + 3), p.y)) p.dir = -p.dir;
            p.vx += p.dir * 0.35;
          }
        }
      } else p.y = ny2;
      // sortie de secours si coincée dans le décor
      if (this.hit(p.x, p.y)) { p.y -= 2; }
      if (res === ALGAE) { ps.splice(i, 1); this.absorbed++; this.events.push('algae'); continue; }
      if (p.x > pipe.x + 2 && p.x < pipe.x + pipe.w - 2 && p.y > pipe.y + 6 && p.y < pipe.y + pipe.h + 4) { ps.splice(i, 1); this.delivered++; if (this.delivered % 6 === 1) this.events.push('glou'); continue; }
      if (p.y > H + 40) { ps.splice(i, 1); continue; }
      if (Math.abs(p.vx) + Math.abs(p.vy) > 0.6) moving++;
      for (j = 0; j < this.ducks.length; j++) {
        var dk = this.ducks[j];
        if (!dk.got && Math.abs(dk.x - p.x) < 22 && Math.abs(dk.y - p.y) < 22) { dk.got = true; this.events.push('duck'); }
      }
    }
    this.calm = moving < 3 ? this.calm + 1 : 0;
  };
  World.prototype.won = function () { return this.delivered >= this.need; };
  World.prototype.lost = function () { return !this.won() && (this.delivered + this.particles.length < this.need); };
  World.prototype.ducksGot = function () { var n = 0; this.ducks.forEach(function (d) { if (d.got) n++; }); return n; };

  var API = { World: World, W: W, H: H, MC: MC, FC: FC, GW: GW, GH: GH, EMPTY: EMPTY, DIRT: DIRT, ROCK: ROCK, ALGAE: ALGAE, R: R };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.GlouGlouPhysics = API;
})(this);

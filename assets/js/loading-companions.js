/* The drawings of the loading screen: the five little companions that follow the cursor. Used by loading-screen.js. Each one: make(env) -> { step(dt), draw(ctx) }.
   env = { x, y: where to go; free: true when there is no cursor; still: seconds since the cursor last moved; vx, vy: its speed; tap: above 0 just after a tap or click; cx, cy, r: the loading ring; s: size of the companion; q: how quick it is; W, H } */
(function () {
  'use strict';
  var PI = Math.PI, TAU = PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function turn(a, b) { var d = (b - a) % TAU; return d > PI ? d - TAU : d < -PI ? d + TAU : d; }
  function ease(rate, dt) { return 1 - Math.exp(-rate * dt); }
  function ell(c, x, y, rx, ry, a) { c.beginPath(); c.ellipse(x, y, Math.max(rx, .01), Math.max(ry, .01), a || 0, 0, TAU); }

  // direction to ride a circle of radius R round (tx, ty), from any distance
  function orbit(p, tx, ty, R, side) {
    var dx = p.x - tx, dy = p.y - ty, d = Math.hypot(dx, dy) || 1, out = dx / d, up = dy / d;
    var pull = clamp((d - R) / (R * .55), -1, 1), a = pull * PI / 2;
    // tangent, bent inwards when too far and outwards when too close
    var txx = -up * side, tyy = out * side;
    return { a: Math.atan2(tyy * Math.cos(a) - up * Math.sin(a), txx * Math.cos(a) - out * Math.sin(a)), d: d };
  }

  // True only when someone puts the cursor on the companion on purpose: the cursor itself has to move towards it,
  // faster than the companion comes closer. Lying still, moving away or a companion that swims into the cursor never counts.
  function Touch() {
    var t = 0, meant = false;
    return function (env, on, dt, p, vx, vy) {
      if (!on || env.free) { t = 0; meant = false; return false; }
      var dx = p.x - env.x, dy = p.y - env.y, d = Math.hypot(dx, dy) || 1, hand = env.still < .05 ? (env.vx * dx + env.vy * dy) / d : 0, own = -(vx * dx + vy * dy) / d;
      if (env.tap > 0 || hand > 45 * env.q && hand > own * 1.2) meant = true;
      t += dt; return meant && t > .04;
    };
  }

  function Ripples(squash, color) {
    var list = [];
    return {
      add: function (x, y, r, v, life, w) { if (list.length < 40) list.push({ x: x, y: y, r: r, v: v, t: 0, l: life, w: w || 1.2 }); },
      step: function (dt) { for (var i = list.length - 1; i >= 0; i--) { var o = list[i]; o.t += dt; o.r += o.v * dt; if (o.t > o.l) list.splice(i, 1); } },
      draw: function (c) { list.forEach(function (o) { var k = 1 - o.t / o.l; c.globalAlpha = k * k * .5; c.strokeStyle = color; c.lineWidth = o.w; ell(c, o.x, o.y, o.r, o.r * squash); c.stroke(); }); c.globalAlpha = 1; }
    };
  }

  /* ---------------- Lago di Como: a koi, seen from above ---------------- */
  function koi(env) {
    var N = 18, gap = 8.2, p = { x: env.cx - env.r - 90, y: env.cy + 40 }, a = -.4, v = 60, phase = 0, w = 0, drip = 0, side = 1;
    var sp = []; for (var i = 0; i < N; i++) sp.push({ x: p.x - i * gap, y: p.y, a: a });
    var wide = [.5, .78, .95, 1.04, 1.08, 1.08, 1.04, .98, .9, .8, .69, .58, .47, .37, .29, .22, .17, .13];
    var spots = [[1.5, 0, 9.5, 8, '#E4572B'], [5.6, 5, 15, 9, '#E4572B'], [6.8, -7, 9, 6, '#EE7A3A'], [10.4, -2, 10, 9, '#E4572B'], [4, -8.5, 4, 3, '#2A2320'], [8.8, 6, 4.5, 2.6, '#2A2320'], [14.3, 1, 9, 5, '#E4572B']];
    var rip = Ripples(1, '#A9C8EE');
    var L = [], Rr = [];
    function at(f) { // point on the bent, swimming spine
      var i = clamp(Math.floor(f), 0, N - 2), t = f - i, A = pts[i], B = pts[i + 1];
      return { x: mix(A.x, B.x, t), y: mix(A.y, B.y, t), a: A.a + turn(A.a, B.a) * t };
    }
    var pts = sp.map(function () { return { x: 0, y: 0, a: 0 }; });
    return {
      step: function (dt) {
        var s = env.s, tx = env.free ? env.cx : env.x, ty = env.free ? env.cy : env.y, R = env.free ? env.r + 58 * s : 62 * s;
        var o = orbit(p, tx, ty, R, side), far = clamp((o.d - R) / (260 * env.q), 0, 1);
        var want = turn(a, o.a), most = mix(3.4, 5.2, far);
        w += (clamp(want * 5, -most, most) - w) * ease(9, dt); a += w * dt;
        v += ((env.free ? 95 : 88) * s + far * 620 * env.q - v) * ease(3.2, dt);
        p.x += Math.cos(a) * v * dt; p.y += Math.sin(a) * v * dt; phase += (3.2 + v / env.q * .034) * dt;
        sp[0].x = p.x; sp[0].y = p.y; sp[0].a = a;
        for (var i = 1; i < N; i++) {
          var q = sp[i - 1], m = sp[i], ang = Math.atan2(q.y - m.y, q.x - m.x), bend = clamp(turn(q.a, ang), -.3, .3);
          ang = q.a + bend; m.a = ang; m.x = q.x - Math.cos(ang) * gap * s; m.y = q.y - Math.sin(ang) * gap * s;
        }
        drip += dt * (.7 + v / (300 * env.q)); if (drip > 1) { drip = 0; rip.add(sp[2].x, sp[2].y, 10 * s, 26 * s, 1.7, 1); }
        rip.step(dt);
      },
      draw: function (c) {
        var s = env.s, i, k, amp = (3 + clamp(v / env.q / 60, 0, 6)) * s;
        rip.draw(c);
        for (i = 0; i < N; i++) {
          k = i / (N - 1); var off = Math.sin(phase - i * .42) * amp * (.12 + 1.5 * k * k);
          pts[i].x = sp[i].x - Math.sin(sp[i].a) * off; pts[i].y = sp[i].y + Math.cos(sp[i].a) * off;
        }
        for (i = 0; i < N; i++) { var A = pts[Math.max(0, i - 1)], B = pts[Math.min(N - 1, i + 1)]; pts[i].a = Math.atan2(A.y - B.y, A.x - B.x); }
        var half = 15.5 * s;
        for (i = 0; i < N; i++) { var nx = -Math.sin(pts[i].a), ny = Math.cos(pts[i].a), ww = wide[i] * half; L[i] = [pts[i].x + nx * ww, pts[i].y + ny * ww]; Rr[i] = [pts[i].x - nx * ww, pts[i].y - ny * ww]; }
        function body() {
          var h = pts[0], nose = [h.x + Math.cos(h.a) * 11 * s, h.y + Math.sin(h.a) * 11 * s]; c.beginPath(); c.moveTo(nose[0], nose[1]);
          c.quadraticCurveTo(L[0][0] + Math.cos(h.a) * 7 * s, L[0][1] + Math.sin(h.a) * 7 * s, L[0][0], L[0][1]);
          for (i = 1; i < N - 1; i++) c.quadraticCurveTo(L[i][0], L[i][1], (L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2);
          c.lineTo(L[N - 1][0], L[N - 1][1]); c.lineTo(Rr[N - 1][0], Rr[N - 1][1]);
          for (i = N - 2; i > 0; i--) c.quadraticCurveTo(Rr[i][0], Rr[i][1], (Rr[i][0] + Rr[i - 1][0]) / 2, (Rr[i][1] + Rr[i - 1][1]) / 2);
          c.lineTo(Rr[0][0], Rr[0][1]); c.quadraticCurveTo(Rr[0][0] + Math.cos(h.a) * 7 * s, Rr[0][1] + Math.sin(h.a) * 7 * s, nose[0], nose[1]); c.closePath();
        }
        function tail(col) {
          var e = pts[N - 1], wag = Math.sin(phase - N * .42 - .7) * .5, len = 46 * s; c.save(); c.translate(e.x, e.y); c.rotate(e.a + PI + wag); c.fillStyle = col;
          c.beginPath(); c.moveTo(-5 * s, 0); c.bezierCurveTo(len * .3, -5 * s, len * .7, -21 * s, len * 1.05, -19 * s); c.bezierCurveTo(len * .95, -9 * s, len * .78, -4 * s, len * .66, 0);
          c.bezierCurveTo(len * .78, 4 * s, len * .95, 9 * s, len * 1.05, 19 * s); c.bezierCurveTo(len * .7, 21 * s, len * .3, 5 * s, -5 * s, 0); c.fill();
          c.restore();
        }
        function fins(col, rays) {
          [[3.4, 1, 30], [3.4, -1, 30], [9.6, 1, 17], [9.6, -1, 17]].forEach(function (f, n) {
            var q = at(f[0]), hw = half * (n < 2 ? .92 : .72), flap = .2 * Math.sin(phase * .8 + n) + clamp(w * f[1] * -.12, -.4, .4); c.save();
            c.translate(q.x - Math.sin(q.a) * hw * f[1], q.y + Math.cos(q.a) * hw * f[1]); c.rotate(q.a + f[1] * (2.05 + flap)); c.scale(1, f[1]); var l = f[2] * s;
            c.fillStyle = col; c.beginPath(); c.moveTo(0, -3 * s); c.bezierCurveTo(l * .5, -9 * s, l * 1.05, -7 * s, l * 1.08, 1 * s); c.bezierCurveTo(l * .9, 10 * s, l * .4, 10 * s, 0, 5 * s); c.closePath(); c.fill();
            if (rays) { c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = .8 * s; c.beginPath(); for (var r = -1; r < 3; r++) { c.moveTo(1, r); c.lineTo(l * .92, r * 3.3 * s); } c.stroke(); }
            c.restore();
          });
        }
        fins('rgba(246,214,190,.62)', true); tail('rgba(247,206,178,.78)');
        body(); c.fillStyle = '#FBF4EA'; c.fill();
        c.save(); body(); c.clip();
        spots.forEach(function (o) { var q = at(o[0]); c.fillStyle = o[4]; ell(c, q.x - Math.sin(q.a) * o[1] * s, q.y + Math.cos(q.a) * o[1] * s, o[2] * s, o[3] * s, q.a); c.fill(); });
        // shade along one flank, light along the back
        c.lineCap = 'round'; c.strokeStyle = 'rgba(60,40,70,.2)'; c.lineWidth = 8 * s; c.beginPath(); Rr.forEach(function (q, j) { j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = 4 * s; c.beginPath(); for (i = 2; i < N - 3; i++) { var z = at(i); var ox = z.x - Math.sin(z.a) * 4 * s, oy = z.y + Math.cos(z.a) * 4 * s; i === 2 ? c.moveTo(ox, oy) : c.lineTo(ox, oy); } c.stroke();
        c.restore();
        // dorsal fin
        c.fillStyle = 'rgba(255,240,226,.85)'; c.beginPath(); for (i = 5; i < 12; i++) { var d = pts[i]; i === 5 ? c.moveTo(d.x, d.y) : c.lineTo(d.x, d.y); }
        for (i = 11; i > 4; i--) { var g = pts[i], b = Math.sin((i - 4.5) / 7 * PI) * 5 * s * (Math.sin(phase - i * .4) > 0 ? 1 : .7); c.lineTo(g.x + Math.sin(g.a) * b, g.y - Math.cos(g.a) * b); } c.closePath(); c.fill();
        // eyes and barbels
        [1, -1].forEach(function (f) {
          var h = pts[0], ex = h.x + Math.cos(h.a) * 2 * s - Math.sin(h.a) * 7.4 * s * f, ey = h.y + Math.sin(h.a) * 2 * s + Math.cos(h.a) * 7.4 * s * f; c.fillStyle = '#17120F'; ell(c, ex, ey, 2.1 * s, 1.7 * s, h.a); c.fill();
          var mx = h.x + Math.cos(h.a) * 9 * s - Math.sin(h.a) * 3.5 * s * f, my = h.y + Math.sin(h.a) * 9 * s + Math.cos(h.a) * 3.5 * s * f; c.strokeStyle = '#EBC6A6'; c.lineWidth = 1.2 * s; c.beginPath(); c.moveTo(mx, my);
          c.quadraticCurveTo(mx + Math.cos(h.a + f * .5) * 6 * s, my + Math.sin(h.a + f * .5) * 6 * s, mx + Math.cos(h.a + f * 1.2) * 9 * s, my + Math.sin(h.a + f * 1.2) * 9 * s); c.stroke();
        });
      }
    };
  }

  /* ---------------- Lago Maggiore: a swan, seen from above. Touch it and it dives ---------------- */
  function swan(env) {
    var p = { x: env.cx - env.r - 90, y: env.cy }, a = -PI / 2, v = 40, w = 0, neck = 0, open = 0, t = 0, drip = 0, trail = [], mode = 'swim', k = 0, rings = 0, touched = Touch();
    var rip = Ripples(1, '#EAD3A4'), M = 10, half = [12, 10.4, 8.4, 6.9, 6, 5.5, 5.4, 5.9, 6.7, 5.2], q = [], lft = [], rgt = [];
    var feathers = ['#DDD2C5', '#E3D9CD', '#E9E0D5', '#EEE7DD', '#F3EDE4', '#F7F2EA'];
    function smooth(e, n) { e = clamp(e, 0, 1); return n ? 1 - Math.pow(1 - e, n) : e * e * (3 - 2 * e); }
    function wing(c, f) { // six soft feathers and the shoulder; folded on the back or spread out
      var flap = 1 - open * .13 * (1 - Math.cos(t * 11)), rx = mix(20, 23, open), ry = mix(7, 6, open), wx = mix(15, 32, open), wy = mix(17, 58 * flap, open), i, e, x0, y0, x1, y1, d, nx, ny, b;
      for (i = 0; i < 6; i++) {
        e = i / 5; x0 = mix(wx, rx, e); y0 = mix(wy, ry, e); x1 = mix(mix(-60, -30, e), mix(-8, -31, Math.pow(e, .7)), open); y1 = mix(mix(2.6, 13, e), mix(110 * flap, 30, Math.pow(e, .85)), open);
        d = Math.hypot(x1 - x0, y1 - y0) || 1; nx = -(y1 - y0) / d; ny = (x1 - x0) / d; b = mix(9, 17, open);
        c.fillStyle = feathers[f < 0 ? Math.min(5, i + 1) : i]; c.beginPath(); c.moveTo(x0, y0 * f);
        c.bezierCurveTo(mix(x0, x1, .3) + nx * b, (mix(y0, y1, .3) + ny * b) * f, mix(x0, x1, .92) + nx * b * .85, (mix(y0, y1, .92) + ny * b * .85) * f, x1, y1 * f);
        c.bezierCurveTo(mix(x0, x1, .92) - nx * b * .85, (mix(y0, y1, .92) - ny * b * .85) * f, mix(x0, x1, .3) - nx * b, (mix(y0, y1, .3) - ny * b) * f, x0, y0 * f); c.fill();
      }
      c.fillStyle = '#FBF7F0'; c.beginPath(); c.moveTo(29, 3 * f); c.bezierCurveTo(mix(30, 40, open), wy * .75 * f, wx + 6, (wy + 5) * f, wx - 3, (wy + 4) * f);
      c.bezierCurveTo(mix(-8, 14, open), mix(23, wy * .9, open) * f, mix(-34, -4, open), mix(14, wy * .4, open) * f, -26, 3 * f); c.closePath(); c.fill();
    }
    function bird(c) {
      var i, f, s = 1;
      c.fillStyle = '#E3D9CD'; c.beginPath(); c.moveTo(-34, -9); c.quadraticCurveTo(-52, -8, -63, -2.5); c.quadraticCurveTo(-65, 0, -63, 2.5); c.quadraticCurveTo(-52, 8, -34, 9); c.fill();
      function body() { c.beginPath(); c.moveTo(39, 0); c.bezierCurveTo(38, -15, 20, -22.5, -3, -21.5); c.bezierCurveTo(-28, -20.5, -43, -10, -51, 0); c.bezierCurveTo(-43, 10, -28, 20.5, -3, 21.5); c.bezierCurveTo(20, 22.5, 38, 15, 39, 0); }
      body(); c.fillStyle = '#FBF4EA'; c.fill(); c.save(); body(); c.clip(); c.strokeStyle = 'rgba(70,48,60,.16)'; c.lineWidth = 13; c.beginPath(); c.moveTo(40, 10); c.bezierCurveTo(22, 27, -20, 26, -52, 4); c.stroke(); c.restore();
      wing(c, 1); wing(c, -1);
      // soft light over the back
      var g = c.createRadialGradient(2, -5, 2, 0, 0, 40); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; ell(c, 0, 0, 40, 17); c.fill();
      // neck and head: one flowing shape
      var h = -neck * .42, sway = Math.sin(t * 1.3) * .07 * (1 - open), l = 9.2 * (1 + open * .14); q[0] = [15, 0, h];
      for (i = 1; i < M; i++) { if (i < 8) h += neck * (i < 3 ? .08 : .25) + sway * Math.cos(i * .9); q[i] = [q[i - 1][0] + Math.cos(h) * l * (i > 7 ? .72 : 1), q[i - 1][1] + Math.sin(h) * l * (i > 7 ? .72 : 1), h]; }
      for (i = 0; i < M; i++) { var nx = -Math.sin(q[i][2]) * half[i], ny = Math.cos(q[i][2]) * half[i]; lft[i] = [q[i][0] + nx, q[i][1] + ny]; rgt[i] = [q[i][0] - nx, q[i][1] - ny]; }
      var E = q[M - 1], cs = Math.cos(E[2]), sn = Math.sin(E[2]);
      function shape() {
        c.beginPath(); c.moveTo(q[0][0] - 9, q[0][1]); c.quadraticCurveTo(q[0][0] - 7, lft[0][1], lft[0][0], lft[0][1]); for (i = 1; i < M - 1; i++) c.quadraticCurveTo(lft[i][0], lft[i][1], (lft[i][0] + lft[i + 1][0]) / 2, (lft[i][1] + lft[i + 1][1]) / 2);
        c.quadraticCurveTo(lft[M - 1][0] + cs * 4, lft[M - 1][1] + sn * 4, E[0] + cs * 7, E[1] + sn * 7); c.quadraticCurveTo(rgt[M - 1][0] + cs * 4, rgt[M - 1][1] + sn * 4, (rgt[M - 1][0] + rgt[M - 2][0]) / 2, (rgt[M - 1][1] + rgt[M - 2][1]) / 2);
        for (i = M - 2; i > 0; i--) c.quadraticCurveTo(rgt[i][0], rgt[i][1], (rgt[i][0] + rgt[i - 1][0]) / 2, (rgt[i][1] + rgt[i - 1][1]) / 2); c.quadraticCurveTo(q[0][0] - 7, rgt[0][1], q[0][0] - 9, q[0][1]); c.closePath();
      }
      // the neck's own soft shade on the back
      var sh = c.createRadialGradient(20, 4, 2, 20, 4, 24); sh.addColorStop(0, 'rgba(92,70,66,.2)'); sh.addColorStop(.5, 'rgba(92,70,66,.12)'); sh.addColorStop(1, 'rgba(92,70,66,0)'); c.fillStyle = sh; ell(c, 20, 4, 24, 15); c.fill();
      c.save(); c.translate(E[0], E[1]); c.rotate(E[2]);
      c.fillStyle = '#EE7A3A'; c.beginPath(); c.moveTo(1, -4.6); c.bezierCurveTo(9, -4.8, 15, -3.4, 18.6, -1.7); c.quadraticCurveTo(20.6, 0, 18.6, 1.7); c.bezierCurveTo(15, 3.4, 9, 4.8, 1, 4.6); c.fill(); c.fillStyle = 'rgba(190,64,24,.35)'; c.beginPath(); c.moveTo(1, .6); c.quadraticCurveTo(11, 1.2, 19.4, .4); c.quadraticCurveTo(17, 3.4, 1, 4.6); c.fill(); c.restore();
      shape(); c.fillStyle = '#FBF4EA'; c.fill(); c.save(); shape(); c.clip(); c.lineCap = 'round'; c.strokeStyle = 'rgba(70,48,60,.17)'; c.lineWidth = 6; c.beginPath(); lft.forEach(function (m, j) { j ? c.lineTo(m[0], m[1]) : c.moveTo(m[0], m[1]); }); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.beginPath(); q.forEach(function (m, j) { var X = m[0] + Math.sin(m[2]) * 1.8, Y = m[1] - Math.cos(m[2]) * 1.8; j ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke(); c.restore();
      c.save(); c.translate(E[0], E[1]); c.rotate(E[2]); c.fillStyle = '#2A2320'; c.beginPath(); c.moveTo(1.5, -3.6); c.quadraticCurveTo(7.4, -2.6, 8.4, 0); c.quadraticCurveTo(7.4, 2.6, 1.5, 3.6); c.quadraticCurveTo(4.4, 0, 1.5, -3.6); c.fill(); [-1, 1].forEach(function (f) { ell(c, -2.6, f * 4.6, 1.5, 1.1, f * .3); c.fill(); }); c.restore();
    }
    return {
      state: function () { return mode; },
      step: function (dt) {
        var s = env.s, Q = env.q, want = 0, go = 0, look = 0, dx = env.x - p.x, dy = env.y - p.y, d = Math.hypot(dx, dy), wide = 0; t += dt; k += dt;
        if (mode === 'swim') {
          if (env.free) { var o = orbit(p, env.cx, env.cy, env.r + 62 * s, 1); want = turn(a, o.a); go = 82 * Q; look = want * .8 + .32 * Math.sin(t * .9); }
          else { var stop = 158 * s; want = turn(a, Math.atan2(dy, dx)); look = want; go = d < stop ? 0 : clamp((d - stop) * 1.9 + 6, 0, 660 * Q) * Math.max(.22, Math.cos(want)); if (d < 128 * s) { want = clamp(-want * 2, -1, 1); look = want; go = 60 * Q; } }   // ended up on the cursor: glide on
          wide = clamp((v / Q - 270) / 170, 0, 1);
          var ahead = dx * Math.cos(a) + dy * Math.sin(a), along = clamp(ahead, -50 * s, 68 * s); // the nearest point of its body or neck
          if (touched(env, Math.hypot(dx - Math.cos(a) * along, dy - Math.sin(a) * along) < (ahead > 26 * s ? 14 : 23) * s, dt, p, Math.cos(a) * v, Math.sin(a) * v)) { mode = 'dive'; k = 0; rings = 0; w *= .3; }
        } else if (mode === 'dive') { go = k < .16 ? 0 : 130 * Q; wide = k < .3 ? .6 : 0; if (rings < 4 && k > .12 + rings * .15) { var at = mix(58, -40, rings / 3) * s; rip.add(p.x + Math.cos(a) * at, p.y + Math.sin(a) * at, 9 * s, (58 + rings * 16) * s, .95, 1.8); rings++; } if (k > .78) { mode = 'under'; k = 0; drip = .4; rip.add(p.x, p.y, 14 * s, 74 * s, 1.5, 1.4); } }
        else if (mode === 'under') { go = 0; drip += dt * 1.5; if (drip > 1) { drip = Math.random() * .5; rip.add(p.x + (Math.random() - .5) * 26 * s, p.y + (Math.random() - .5) * 26 * s, 1.5 * s, 9 * s, .8, 1.3); } if (k > 1.1 && (env.free || d > 165 * Q)) { mode = 'rise'; k = 0; rings = 0; if (!env.free) a = Math.atan2(dy, dx); rip.add(p.x, p.y, 12 * s, 70 * s, 1.2, 1.8); } }
        else { go = 46 * Q; wide = k > .3 ? .5 : 0; if (rings < 2 && k > .2 + rings * .22) { rings++; rip.add(p.x, p.y, 20 * s, 60 * s, 1, 1.4); } if (k > .85) { mode = 'swim'; k = 0; drip = 0; } }
        var most = 1.5 + 3.4 * clamp(v / (260 * Q), 0, 1); w += (clamp(want * 3.6, -most, most) - w) * ease(6, dt); if (mode !== 'under') a += w * dt;
        v += (go - v) * ease(go < v ? 6 : 2.5, dt); p.x += Math.cos(a) * v * dt; p.y += Math.sin(a) * v * dt;
        neck += (clamp(look, -1.15, 1.15) - neck) * ease(5, dt); open += (wide - open) * ease(mode === 'swim' ? 5.5 : 9, dt); if (open < .002) open = 0;
        for (var i = 0; i < trail.length; i++) trail[i].t += dt; while (trail.length && trail[0].t > 1.5) trail.shift();
        var l = trail[trail.length - 1]; if (mode === 'swim' && v > 12 && (!l || Math.hypot(l.x - p.x, l.y - p.y) > 6 * s) && trail.length < 200) trail.push({ x: p.x, y: p.y, a: a, t: 0 });
        if (mode === 'swim') { drip += dt * (.4 + v / Q / 150); if (drip > 1) { drip = 0; rip.add(p.x - Math.cos(a) * 12 * s, p.y - Math.sin(a) * 12 * s, 24 * s, 30 * s, 1.8, 1.1); } }
        rip.step(dt);
      },
      draw: function (c) {
        var s = env.s * 1.04, i, f, z, line; rip.draw(c); c.strokeStyle = '#EAD3A4'; c.lineCap = 'round'; c.lineWidth = 1.5 * s;
        for (i = 1; i < trail.length; i++) { var A = trail[i - 1], B = trail[i]; if (Math.hypot(A.x - B.x, A.y - B.y) > 40 * s) continue; c.globalAlpha = .34 * Math.pow(1 - A.t / 1.5, 1.6); c.beginPath(); for (f = -1; f < 2; f += 2) { var oa = (15 + A.t * 34) * s * f, ob = (15 + B.t * 34) * s * f; c.moveTo(A.x - Math.sin(A.a) * oa, A.y + Math.cos(A.a) * oa); c.lineTo(B.x - Math.sin(B.a) * ob, B.y + Math.cos(B.a) * ob); } c.stroke(); }
        c.globalAlpha = 1; c.save(); c.translate(p.x, p.y); c.rotate(a); c.lineJoin = 'round';
        if (mode === 'swim') { c.scale(s, s); bird(c); }
        else if (mode !== 'under') { // only the part above the water; what is under it can't be seen
          z = mode === 'dive' ? smooth((k - .12) / .62) : smooth(k / .7); line = mix(96, -70, z);
          var tip = mode === 'dive' ? 1 - .34 * z : .7 + .3 * z; c.scale(s * tip, s);
          c.beginPath(); if (mode === 'dive') c.rect(-140, -140, line + 140, 280); else c.rect(line, -140, 300, 280); c.clip(); bird(c);
        }
        c.restore();
      }
    };
  }

  /* ---------------- Maison Blanche: a hopping palm tree, seen from above ---------------- */
  function palm(env) {
    var p = { x: env.cx - env.r - 60, y: env.cy }, mode = 'stand', m = 0, from = null, to = null, z = 0, t = 0, idle = 0, step = 0, turnTo = 0, rot = 0, bits = [], dance = 0, touched = Touch();
    var lx = 0, ly = 0, lvx = 0, lvy = 0, sp = 0, spv = 0;            // the lean of the crown, and how far the leaves spread
    var rip = Ripples(1, '#9CCB92'), N = 9, L = []; for (var i = 0; i < N; i++) L.push({ a: i / N * TAU + (i % 3 - 1) * .1, l: 47 + (i * 5) % 9, c: (i * 7 % 5 - 2) * .13, d: 0, v: 0 });
    function frond(c, o, low) { // one feathery leaf: a rib with loose blades, hanging down at the end
      var a = o.a + rot + o.d, len = o.l * (low ? .84 : 1) * (1 + sp * .5), n = 14, side, j;
      var mx = Math.cos(a) * len * .6, my = Math.sin(a) * len * .54 - 5, ex = Math.cos(a + o.c + o.d * .5) * len, ey = Math.sin(a + o.c + o.d * .5) * len * .9 + 5; c.lineCap = 'round';
      for (side = -1; side < 2; side += 2) {
        c.strokeStyle = low ? '#23603C' : side < 0 ? '#58B56D' : '#3A9554'; c.lineWidth = 1.9; c.beginPath();
        for (j = 2; j <= n; j++) {
          var u = j / (n + .3), x = 2 * (1 - u) * u * mx + u * u * ex, y = 2 * (1 - u) * u * my + u * u * ey, gx = (1 - u) * mx + u * (ex - mx), gy = (1 - u) * my + u * (ey - my), g = Math.hypot(gx, gy) || 1, l = 11.5 * Math.sin(PI * (.22 + u * .7)) + 1;
          gx /= g; gy /= g; c.moveTo(x, y); c.lineTo(x + gx * l * .8 - gy * l * .6 * side, y + gy * l * .8 + gx * l * .6 * side + l * .16);
        }
        c.stroke();
      }
      c.strokeStyle = low ? '#3B8453' : '#BFE8AC'; c.lineWidth = low ? 1.2 : 1.6; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
    }
    return {
      state: function () { return dance ? 'dance' : mode; },
      step: function (dt) {
        var s = env.s, q = env.q, tx, ty, i, o; t += dt;
        if (env.free) { var g = PI + step * .46; tx = env.cx + Math.cos(g) * (env.r + 62 * s); ty = env.cy + Math.sin(g) * (env.r + 62 * s); }
        else { var bx = p.x - env.x, by = p.y - env.y, bd = Math.hypot(bx, by) || 1; 
          if (!dance && touched(env, Math.abs(bx) < 46 * s && Math.abs(by) < 58 * s, dt, p, 0, 0)) dance = bx > 0 ? -1 : 1;   // cursor on the tree: it hops from side to side
          if (dance && bd > 150 * s && env.still < .3) dance = 0;
          if (dance) { tx = env.x + dance * 40 * s; ty = env.y + 6 * s; } else { tx = env.x + bx / bd * 108 * s; ty = env.y + by / bd * 108 * s; if (bd < 108 * s) { tx = p.x; ty = p.y; } } }
        if (env.free) dance = 0;
        var dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy); m += dt;
        if (mode === 'stand') { idle += dt; if (d > (env.free ? 6 : 16) * s && m > (env.free ? .3 : dance ? .1 : .05)) { mode = 'crouch'; m = 0; } else if (idle > 2.4) { idle = 0; spv += 3; } }
        else if (mode === 'crouch') { spv -= 46 * dt; if (m > .09) { var len = Math.min(d, clamp(d * .55, 60 * s, 210 * q)); from = { x: p.x, y: p.y }; to = { x: p.x + (d ? dx / d * len : 0), y: p.y + (d ? dy / d * len : 0) }; mode = 'air'; m = 0; spv = -3; turnTo += (step % 2 ? 1 : -1) * .32; } }
        else {
          var k = Math.min(1, m / .4), vx = (to.x - from.x) / .4, vy = (to.y - from.y) / .4; p.x = mix(from.x, to.x, k); p.y = mix(from.y, to.y, k); z = 4 * k * (1 - k);
          lvx -= vx / q * .9 * dt * 10; lvy -= vy / q * .9 * dt * 10; var back = Math.atan2(-vy, -vx), hard = clamp(Math.hypot(vx, vy) / (520 * q), 0, 1);
          for (i = 0; i < N; i++) { o = L[i]; o.v += Math.sin(back - (o.a + rot + o.d)) * hard * 34 * dt; }
          if (k === 1) {
            z = 0; mode = 'stand'; m = 0; idle = 0; step++; dance = -dance; spv = 5.5; lvx += vx / q * .3; lvy += vy / q * .3; rip.add(p.x, p.y, 10 * s, 62 * s, .6, 1.4);
            for (i = 0; i < 10 && bits.length < 50; i++) { var r = Math.random() * TAU, e = (50 + Math.random() * 90) * s; bits.push({ x: p.x, y: p.y, vx: Math.cos(r) * e, vy: Math.sin(r) * e, t: 0, r: r }); }
          }
        }
        rot += (turnTo - rot) * ease(5, dt); spv += (-sp * 150 - spv * 10) * dt; sp = clamp(sp + spv * dt, -.34, .3);
        lvx += (-lx * 80 - lvx * 7) * dt; lvy += (-ly * 80 - lvy * 7) * dt; lx = clamp(lx + lvx * dt, -16, 16); ly = clamp(ly + lvy * dt, -16, 16);
        for (i = 0; i < N; i++) { o = L[i]; o.v += (-o.d * 85 - o.v * 6) * dt; o.d = clamp(o.d + o.v * dt, -.6, .6); }
        for (i = bits.length - 1; i >= 0; i--) { o = bits[i]; o.t += dt; o.x += o.vx * dt; o.y += o.vy * dt; o.vx *= 1 - 3 * dt; o.vy *= 1 - 3 * dt; if (o.t > .55) bits.splice(i, 1); }
        rip.step(dt);
      },
      draw: function (c) {
        var s = env.s * 1.06 * (1 + z * .24), i, cx = 15 + lx + Math.sin(t * 1.3) * 1.2, cy = -61 + ly + Math.cos(t * 1.1) * 1.2 - z * 5; rip.draw(c);
        bits.forEach(function (o) { c.globalAlpha = 1 - o.t / .55; c.strokeStyle = '#6DBB6B'; c.lineCap = 'round'; c.lineWidth = 2 * env.s; c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(o.x + Math.cos(o.r + o.t * 8) * 6 * env.s, o.y + Math.sin(o.r + o.t * 8) * 6 * env.s); c.stroke(); }); c.globalAlpha = 1;
        c.save(); c.translate(p.x, p.y); c.scale(s, s); c.translate(-8, 34);
        // a few blades of grass, then the trunk going up to the crown
        c.lineCap = 'round'; c.lineWidth = 2.3; [[-1, 2.6, '#4C9A57'], [1, .5, '#63B463'], [-1, .2, '#63B463'], [1, 2.9, '#4C9A57']].forEach(function (g) { c.strokeStyle = g[2]; c.beginPath(); c.moveTo(g[0] * 5, g[1] + 2); c.quadraticCurveTo(g[0] * 9, g[1], g[0] * (11 + g[1]), g[1] - 5); c.stroke(); });
        for (i = 0; i < 13; i++) { var u = i / 12, r = mix(7.6, 5.4, u) + (i ? 0 : 1.2), bow = Math.sin(u * PI) * -5; c.fillStyle = i % 2 ? '#BE8C57' : '#94663B'; ell(c, cx * u + bow, cy * u, r, r * .92); c.fill(); }
        c.translate(cx, cy);
        c.save(); c.rotate(PI / N); L.forEach(function (o, k) { if (k % 2) frond(c, o, true); }); c.restore();
        L.forEach(function (o) { frond(c, o, false); });
        // coconuts in the heart
        [[-5, 3], [5, 4], [.5, -4.6]].forEach(function (q) { c.fillStyle = '#5E3A1F'; ell(c, q[0], q[1], 4.6, 4.6); c.fill(); c.fillStyle = '#A06F41'; ell(c, q[0] - 1.5, q[1] - 1.6, 2, 2); c.fill(); });
        c.fillStyle = '#CDE7A6'; ell(c, 0, .4, 2.3, 2.3); c.fill(); c.restore();
      }
    };
  }

  /* ---------------- Rond-Point: a cyclist who rides round and round. Touch him and he falls ---------------- */
  function cyclist(env) {
    var p = { x: env.cx, y: env.cy - env.r - 40 }, a = 0, v = 150, w = 0, ped = 0, mode = 'ride', k = 0, F = 0, side = 1, spin = 0, t = 0, touched = Touch();
    var bloom = [[9, -5, '#E8503A', 26, -20], [14, -1, '#F2B63C', 40, 6], [9, 4, '#E8503A', 14, 26], [16, 6, '#F08A5C', 34, 24], [16, -7, '#5FA35A', 20, -8], [12, 7, '#5FA35A', 6, 12]];
    function P2(x, y, x2, y2) { return [mix(x, x2, F), mix(y, y2, F)]; }
    function line(c, col, wd, pts) { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); pts.forEach(function (m, i) { i ? c.lineTo(m[0], m[1]) : c.moveTo(m[0], m[1]); }); c.stroke(); }
    return {
      state: function () { return mode; },
      step: function (dt) {
        var s = env.s, tx = env.free ? env.cx : env.x, ty = env.free ? env.cy : env.y, dx = env.x - p.x, dy = env.y - p.y, d = Math.hypot(dx, dy); t += dt; k += dt;
        if (mode === 'ride') {
          var R = env.free ? env.r + 54 * s : 84 * s, o = orbit(p, tx, ty, R, 1), far = clamp((o.d - R * 1.25) / (260 * env.q), 0, 1);
          w += (clamp(turn(a, o.a) * 7, -5.4, 5.4) - w) * ease(10, dt); v += ((env.free ? 165 : 172) * s + far * 600 * env.q - v) * ease(2.8, dt); ped += clamp(v / s / 26, 0, 15) * dt; F = 0;
          if (touched(env, d < 36 * s, dt, p, Math.cos(a) * v, Math.sin(a) * v)) { mode = 'fall'; k = 0; side = Math.cos(a) * dy - Math.sin(a) * dx > 0 ? -1 : 1; spin = 9; v = Math.max(v, 120 * env.q); }
        } else if (mode === 'fall') { // skids a little further, tips over and bounces once
          v *= Math.exp(-3.6 * dt); w = side * 1.9 * Math.exp(-k * 3); var u = k / .4; F = u < 1 ? u * u : 1 - .1 * Math.max(0, Math.sin((k - .4) / .2 * PI)) * (k < .6 ? 1 : 0); if (k > .75) { mode = 'down'; k = 0; F = 1; }
        } else if (mode === 'down') { v *= Math.exp(-6 * dt); w = 0; F = 1; if (k > .7 && (env.free || d > 135 * env.q)) { mode = 'up'; k = 0; } }
        else { v = 0; w = 0; var e = clamp(k / .8, 0, 1); F = 1 - e * e * (3 - 2 * e); if (k > .85) { mode = 'ride'; k = 0; F = 0; v = 30 * s; } }
        a += w * dt; p.x += Math.cos(a) * v * dt; p.y += Math.sin(a) * v * dt; spin *= Math.exp(-.7 * dt); ped += mode === 'ride' ? 0 : spin * dt;
      },
      draw: function (c) {
        var s = env.s * 1.26, up = 1 - F, lean = clamp(w * v / s / 520, -1, 1) * 7 * up, st = clamp(w * .16, -.5, .5) * up + F * .5, i;
        c.save(); c.translate(p.x, p.y); c.rotate(a); c.scale(s, s * side); lean *= side; st *= F ? 1 : side; c.lineCap = 'round'; c.lineJoin = 'round';
        // the bike: a thin line from above, its full side once it lies on the ground
        if (F > .03) {
          c.save(); c.transform(1, 0, 0, F, 0, 0); [[-29, 15], [29, 15]].forEach(function (q, n) {
            c.strokeStyle = 'rgba(201,195,184,.5)'; c.lineWidth = .9; c.beginPath(); for (i = 0; i < 6; i++) { var g = ped * (n ? .9 : 1.2) + i * PI / 6; c.moveTo(q[0] - Math.cos(g) * 13, q[1] - Math.sin(g) * 13); c.lineTo(q[0] + Math.cos(g) * 13, q[1] + Math.sin(g) * 13); } c.stroke();
            c.strokeStyle = '#7D766C'; c.lineWidth = 3.6; ell(c, q[0], q[1], 14.5, 14.5); c.stroke(); });
          line(c, '#E8CFA4', 3, [[-29, 15], [-13, 40], [19, 41], [-3, 16], [-13, 40]]); line(c, '#E8CFA4', 3, [[-29, 15], [-3, 16]]); line(c, '#E8CFA4', 3, [[29, 15], [18, 50]]); line(c, '#A79F93', 3.4, [[18, 50], [25, 53]]); line(c, '#5A4632', 5, [[-18, 47], [-8, 47]]); c.restore();
        }
        if (F < .7) {
          c.globalAlpha = clamp(1 - F * 1.5, 0, 1); c.fillStyle = '#7D766C'; c.beginPath(); c.roundRect(-46, -2.6, 34, 5.2, 2.6); c.fill(); c.save(); c.translate(29, 0); c.rotate(st); c.beginPath(); c.roundRect(-17, -2.6, 34, 5.2, 2.6); c.fill(); c.fillStyle = '#C9C3B8'; c.fillRect(-15, -.8, 30, 1.6); c.restore(); c.fillStyle = '#C9C3B8'; c.fillRect(-44, -.8, 30, 1.6);
          line(c, '#E8CFA4', 3.4, [[-29, 0], [24, 0]]); c.fillStyle = '#D9503E'; ell(c, -47, 0, 2.3, 2.6); c.fill(); c.globalAlpha = 1;
        }
        // basket, and the flowers that roll out of it
        c.save(); c.translate(mix(22, 26, F), 49 * F); c.rotate(st); c.fillStyle = '#9A6A3C'; c.beginPath(); c.roundRect(5, -10 + 2 * F, 16, 20 - 5 * F, 3); c.fill(); c.strokeStyle = '#6E4724'; c.lineWidth = 1.2; c.strokeRect(6.5, -8.5 + 2 * F, 13, 17 - 5 * F);
        bloom.forEach(function (f) { c.fillStyle = f[2]; ell(c, f[0] + f[3] * F, f[1] + f[4] * F, 3.4, 3.4); c.fill(); if (f[2] !== '#5FA35A') { c.fillStyle = 'rgba(255,240,200,.75)'; ell(c, f[0] + f[3] * F, f[1] + f[4] * F, 1.1, 1.1); c.fill(); } }); c.restore();
        if (F < .6) { c.save(); c.globalAlpha = 1 - F / .6; c.translate(22, 49 * F); c.rotate(st); c.strokeStyle = '#A79F93'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-8, -18); c.quadraticCurveTo(4, -15, 3, 0); c.quadraticCurveTo(4, 15, -8, 18); c.stroke(); c.restore(); }
        // the rider: every joint moves from the saddle to the ground and back
        var q0 = Math.cos(ped) * 7, L0 = lean, breathe = Math.sin(t * 2.4) * F, hip = P2(-16, L0 * .5, -20, 62), chest = P2(2, L0, 1, 74), head = P2(8, L0, 21, 83);
        line(c, '#46648F', 9, [hip, P2(-1 + q0, 9.5 + L0 * .3, -39, 74)]); line(c, '#46648F', 8, [P2(-1 + q0, 9.5 + L0 * .3, -39, 74), P2(1 + q0, 9, -52, 60)]); line(c, '#46648F', 9, [hip, P2(-1 - q0, -9.5 + L0 * .3, -37, 50)]); line(c, '#46648F', 8, [P2(-1 - q0, -9.5 + L0 * .3, -37, 50), P2(1 - q0, -9, -56, 42)]);
        c.fillStyle = '#EDE7DC'; [P2(4 + q0, 9, -56, 57), P2(4 - q0, -9, -61, 40)].forEach(function (m) { ell(c, m[0], m[1], 6, 3.2, -.4 * F); c.fill(); });
        var h1 = P2(15, 17 - L0, -4, 101 + breathe * 2), h2 = P2(15, -17 - L0, 27 + breathe, 55); line(c, '#C93A2B', 7, [P2(-1, 12 + L0, -2, 84), P2(8, 20, 6, 95), h1]); line(c, '#C93A2B', 7, [P2(-1, -12 + L0, 7, 64), P2(8, -20, 21, 62), h2]);
        c.fillStyle = '#E9B98F'; [h1, h2].forEach(function (m) { ell(c, m[0], m[1], 3.6, 3.4); c.fill(); });
        c.save(); c.translate(chest[0], chest[1]); c.rotate(Math.atan2(chest[1] - hip[1], chest[0] - hip[0])); c.fillStyle = '#DB4735'; c.beginPath(); c.moveTo(-22, -8); c.quadraticCurveTo(-10, -16, 2, -15); c.quadraticCurveTo(8, 0, 2, 15); c.quadraticCurveTo(-10, 16, -22, 8); c.closePath(); c.fill(); c.fillStyle = 'rgba(60,8,4,.22)'; c.beginPath(); c.moveTo(-22, 3); c.quadraticCurveTo(-8, 8, 5, 4); c.quadraticCurveTo(5, 12, 2, 15); c.quadraticCurveTo(-10, 16, -22, 8); c.fill(); c.restore();
        c.save(); c.translate(head[0], head[1]); c.rotate(F * .9 + breathe * .05); c.fillStyle = '#F6F2EA'; ell(c, 0, 0, 11.5, 9.6); c.fill(); c.strokeStyle = '#4A4238'; c.lineWidth = 2; c.beginPath(); [-4.4, 0, 4.4].forEach(function (y) { c.moveTo(-7, y * .8); c.lineTo(6, y); }); c.stroke(); c.restore();
        c.restore();
      }
    };
  }

  /* ---------------- S-Park: a car that really steers ---------------- */
  function car(env) {
    var p = { x: env.cx - env.r - 90, y: env.cy }, a = -PI / 2, v = 0, st = 0, brake = 0, tracks = [], back = false, alarm = false, blink = 0, t = 0, touched = Touch();
    // the light of the headlights, blurred once and then only copied
    var beam = document.createElement('canvas'); beam.width = 460; beam.height = 440;
    (function (b) {
      b.scale(2, 2); [-15, 15].forEach(function (y) { for (var i = 0; i < 14; i++) { var k = i / 13, g = b.createLinearGradient(0, 0, 200, 0); g.addColorStop(0, 'rgba(255,240,205,.07)'); g.addColorStop(.22, 'rgba(255,238,196,.032)'); g.addColorStop(.5, 'rgba(255,236,190,.012)'); g.addColorStop(.78, 'rgba(255,236,190,.003)'); g.addColorStop(1, 'rgba(255,236,190,0)'); b.fillStyle = g; b.beginPath(); b.moveTo(6, 110 + y - 3); b.lineTo(210, 110 + y * 1.5 - 8 - k * 56); b.quadraticCurveTo(226, 110 + y * 1.5, 210, 110 + y * 1.5 + 8 + k * 56); b.lineTo(6, 110 + y + 3); b.fill(); } });
      var m = b.createRadialGradient(0, 110, 10, 0, 110, 196); m.addColorStop(0, '#000'); m.addColorStop(.35, 'rgba(0,0,0,.72)'); m.addColorStop(.65, 'rgba(0,0,0,.3)'); m.addColorStop(.85, 'rgba(0,0,0,.08)'); m.addColorStop(1, 'rgba(0,0,0,0)');
      b.globalCompositeOperation = 'destination-in'; b.fillStyle = m; b.fillRect(0, 0, 230, 220);
    })(beam.getContext('2d'));
    return {
      state: function () { return alarm ? 'alarm' : 'drive'; },
      step: function (dt) {
        var s = env.s, L = 54 * s, want, go, d; t += dt;
        if (env.free) { var o = orbit(p, env.cx, env.cy, env.r + 60 * s, 1); want = turn(a, o.a); go = 160 * env.q; back = alarm = false; }
        else {
          var dx = env.x - p.x, dy = env.y - p.y; d = Math.hypot(dx, dy); want = turn(a, Math.atan2(dy, dx)); var stop = 104 * s;
          if (!back && Math.abs(want) > 1.9 && d < 230 * s && d > stop && v < 80 * env.q) back = true; if (back && (Math.abs(want) < 1.1 || d > 300 * s)) back = false;
          go = d < stop * .6 ? 75 * env.q : d < stop ? 0 : clamp((d - stop) * 2.6 + 30, 0, 640 * env.q); if (d < stop * .6) want = 0; if (Math.abs(want) > .9) go = Math.min(go, 230 * env.q); if (back) { go = -120 * env.q; want = -want; }
          var ax = Math.abs(dx * Math.cos(a) + dy * Math.sin(a)), ay = Math.abs(dy * Math.cos(a) - dx * Math.sin(a));
          if (!alarm && touched(env, ax < 53 * s && ay < 27 * s, dt, p, Math.cos(a) * v, Math.sin(a) * v)) { alarm = true; t = 0; } if (alarm && d > 125 * env.q) alarm = false; if (alarm) { go = 0; want = 0; back = false; }
        }
        st += (clamp(want * 1.5, -.72, .72) - st) * ease(9, dt); var dv = go - v; v += clamp(dv, -1500 * env.q * dt, 780 * env.q * dt); if (Math.abs(v) < 2 && !go) v = 0;
        brake += ((dv < -40 * s && v > 25 * s ? 1 : 0) - brake) * ease(9, dt);
        blink += ((alarm && t % .8 < .42 ? 1 : 0) - blink) * ease(22, dt);
        a += v / L * Math.tan(st) * dt; p.x += Math.cos(a) * v * dt; p.y += Math.sin(a) * v * dt;
        for (var i = 0; i < tracks.length; i++) tracks[i].t += dt; while (tracks.length && tracks[0].t > 1.6) tracks.shift();
        var last = tracks[tracks.length - 1]; if (Math.abs(v) > 20 && (!last || Math.hypot(last.x - p.x, last.y - p.y) > 7 * s) && tracks.length < 170) tracks.push({ x: p.x - Math.cos(a) * 27 * s, y: p.y - Math.sin(a) * 27 * s, a: a, t: 0, h: clamp(Math.abs(st * v) / (230 * env.q), 0, 1) });
      },
      draw: function (c) {
        var s = env.s * 1.02; c.lineCap = 'butt'; c.strokeStyle = '#F3EDE3'; c.lineWidth = 6 * s;
        for (var i = 1; i < tracks.length; i++) { var A = tracks[i - 1], B = tracks[i]; if (Math.hypot(A.x - B.x, A.y - B.y) > 40 * s) continue; c.globalAlpha = (1 - B.t / 1.6) * (.04 + .1 * B.h); c.beginPath(); for (var f = -1; f < 2; f += 2) { c.moveTo(A.x - Math.sin(A.a) * 17 * s * f, A.y + Math.cos(A.a) * 17 * s * f); c.lineTo(B.x - Math.sin(B.a) * 17 * s * f, B.y + Math.cos(B.a) * 17 * s * f); } c.stroke(); }
        c.globalAlpha = 1;
        c.save(); c.translate(p.x, p.y); c.rotate(a); c.scale(s, s);
        // headlights on the ground
        c.drawImage(beam, 40, -110, 230, 220);
        if (brake > .02) [-13, 13].forEach(function (y) { var r = c.createRadialGradient(-48, y, 1, -50, y, 20); r.addColorStop(0, 'rgba(206,104,92,' + .1 * brake + ')'); r.addColorStop(1, 'rgba(206,104,92,0)'); c.fillStyle = r; ell(c, -50, y, 20, 20); c.fill(); });
        // hazard lights: a soft orange glow at all four corners
        if (blink > .02) [[45, -17], [45, 17], [-46, -17], [-46, 17]].forEach(function (q) { var r = c.createRadialGradient(q[0], q[1], 2, q[0], q[1], 34); r.addColorStop(0, 'rgba(255,170,50,' + .6 * blink + ')'); r.addColorStop(.4, 'rgba(255,160,40,' + .2 * blink + ')'); r.addColorStop(1, 'rgba(255,160,40,0)'); c.fillStyle = r; ell(c, q[0], q[1], 34, 34); c.fill(); });
        // wheels
        c.fillStyle = '#0A0A0B'; [[-28, 0], [29, st]].forEach(function (q) { [-20.5, 20.5].forEach(function (y) { c.save(); c.translate(q[0], y); c.rotate(q[1]); c.beginPath(); c.roundRect(-10, -4.5, 20, 9, 3); c.fill(); c.restore(); }); });
        // body
        var b = c.createLinearGradient(0, -23, 0, 23); b.addColorStop(0, '#7FB0EA'); b.addColorStop(.3, '#4F85C5'); b.addColorStop(1, '#2F5B93'); c.fillStyle = b;
        c.beginPath(); c.moveTo(-46, -15); c.quadraticCurveTo(-45, -21.5, -36, -22); c.lineTo(26, -22); c.quadraticCurveTo(46, -20, 50, -9); c.quadraticCurveTo(52, 0, 50, 9); c.quadraticCurveTo(46, 20, 26, 22); c.lineTo(-36, 22); c.quadraticCurveTo(-45, 21.5, -46, 15); c.quadraticCurveTo(-48, 0, -46, -15); c.fill();
        c.fillStyle = '#3F72B0'; [-1, 1].forEach(function (f) { c.beginPath(); c.moveTo(14, f * 21); c.lineTo(9, f * 27.5); c.lineTo(5, f * 27); c.lineTo(6, f * 21); c.fill(); });
        c.strokeStyle = 'rgba(16,36,66,.45)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(24, -15); c.quadraticCurveTo(38, -12, 46, -8); c.moveTo(24, 15); c.quadraticCurveTo(38, 12, 46, 8); c.stroke();
        // glass and roof
        c.fillStyle = '#101A28'; c.beginPath(); c.moveTo(22, -16); c.quadraticCurveTo(28, 0, 22, 16); c.lineTo(8, 14); c.lineTo(-26, 14.5); c.lineTo(-37, 16); c.quadraticCurveTo(-40, 0, -37, -16); c.lineTo(-26, -14.5); c.lineTo(8, -14); c.closePath(); c.fill();
        c.strokeStyle = '#101A28'; c.lineWidth = 3; c.beginPath(); c.moveTo(12, -17.4); c.lineTo(-32, -17.8); c.moveTo(12, 17.4); c.lineTo(-32, 17.8); c.stroke();
        c.fillStyle = b; c.beginPath(); c.roundRect(-27, -14.5, 36, 29, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.roundRect(-24, -12, 30, 7, 3.5); c.fill(); c.fillStyle = 'rgba(190,220,255,.22)'; c.beginPath(); c.moveTo(21, -14); c.quadraticCurveTo(25, -6, 25, -3); c.lineTo(12, -6); c.lineTo(10, -13); c.fill();
        // lights
        c.fillStyle = '#FFF4D2'; [-1, 1].forEach(function (f) { c.beginPath(); c.moveTo(40, f * 17.5); c.quadraticCurveTo(47, f * 14, 48.8, f * 9); c.lineTo(45, f * 9.6); c.quadraticCurveTo(42, f * 14, 37, f * 16.6); c.fill(); });
        c.fillStyle = 'rgba(' + Math.round(mix(168, 206, brake)) + ',' + Math.round(mix(92, 104, brake)) + ',' + Math.round(mix(98, 96, brake)) + ',' + mix(.42, .72, brake) + ')'; [-1, 1].forEach(function (f) { c.beginPath(); c.roundRect(-47.6, f > 0 ? 8 : -17, 4, 9, 2); c.fill(); }); if (back) { c.fillStyle = '#fff'; ell(c, -46, 4, 1.8, 2.4); c.fill(); }
        if (blink > .02) { c.globalAlpha = blink; c.fillStyle = '#FFC257'; [-1, 1].forEach(function (f) { ell(c, 43.5, f * 17, 4.6, 2.4, -f * .5); c.fill(); c.beginPath(); c.roundRect(-47.4, f > 0 ? 13 : -18.5, 5, 5.5, 2); c.fill(); }); c.globalAlpha = 1; }
        c.restore();
      }
    };
  }

  window.COMPANIONS = { swan: swan, koi: koi, palm: palm, cyclist: cyclist, car: car };
})();

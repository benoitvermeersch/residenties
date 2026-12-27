/*
 * The loading screen of the five property pages: the logo in a circle that fills up, and a companion that follows the cursor.
 *
 * 100% means that the hero (its picture and, where there is one, its video) and all the videos of Explore are ready.
 * The circle follows the bytes that really came in. The videos of Explore come in one after the other, in the order they are needed.
 *
 * In the page: loading-companions.js and then this file (with data-project), right after <body>.
 * The small script in the <head> decides whether the screen shows (class is-loading on <html>): only the first time in a
 * visit, not for links to a part of the page (#…), and not with reduced motion or data saving. Without it, the page works as
 * it did before. To see the screen again and again while testing, add ?loading (or &loading) to the address.
 *
 * For app.js:
 *   Loading.on                true while the screen is there
 *   Loading.expect(urls)      the files that will be asked for one after the other: their sizes count from the start; promise: the sizes
 *   Loading.sizes(urls)       only asks how big files are; promise: the sizes
 *   Loading.instead(key, url, other, size)   another file will be asked for in the place of url (key: who asks for it)
 *   Loading.get(url, key)     a file as a blob; counts for the circle while the screen is there
 *   Loading.speed()           how fast the files come in, in bytes a second (0: not known yet)
 *   Loading.left()            how many bytes of the files that were asked for are still on their way
 *   Loading.time()            for how many seconds the visitor has been looking at the screen
 *   Loading.video(el, url)    gives a video its file (counts, and 100% waits for its first picture); promise: play it now
 *   Loading.need(promise)     100% also waits for this
 *   Loading.start()           everything that is needed has been asked for
 *   Loading.done              promise: the page opens (straight away when there is no screen)
 */
window.Loading = (function () {
  'use strict';
  var root = document.documentElement, me = document.currentScript, id = me && me.getAttribute('data-project');
  // companion, and the logo: width, height, share of the circle
  var P = {
    'lago-maggiore': ['swan', 3650, 2466, 0.64], 'lago-di-como': ['koi', 3071, 2515, 0.59], 'maison-blanche': ['palm', 1692, 1033, 0.63],
    'rond-point': ['cyclist', 988, 967, 0.47], 's-park': ['car', 2950, 980, 0.73]
  }[id];
  function plain(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }); }
  if (!P || !root.classList.contains('is-loading') || !window.COMPANIONS || !window.Promise) {
    root.classList.remove('is-loading');
    var none = function () { return 0; };
    return { on: false, expect: function () { return Promise.resolve([]); }, sizes: function () { return Promise.resolve([]); }, instead: none, speed: none, left: none, time: none, get: plain, video: function (v, url) { v.src = url; return Promise.resolve(); }, need: function (p) { return p; }, start: function () {}, done: Promise.resolve() };
  }

  var WORDS = { nl: ['Laden', 'Nu al verdergaan'], fr: ['Chargement', 'Continuer sans attendre'], en: ['Loading', 'Continue without waiting'] };
  var SIZE = 0.58, STEP = 1 / 120, SHORTEST = 1.3, SKIP_AFTER = 8, STUCK = 12, SETTLE = 2.5;
  var lang = (location.search.match(/[?&]lang=(nl|fr|en)\b/) || [])[1];
  try { lang = lang || localStorage.getItem('lm.lang'); } catch (e) { /* storage blocked */ }

  /* ---------------- the screen ---------------- */
  var box = document.createElement('div'); box.className = 'loading' + (P[0] === 'koi' ? ' is-under' : ''); box.id = 'loading';
  box.innerHTML = '<canvas aria-hidden="true"></canvas><div class="loading-circle" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">' +
    '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="98" pathLength="1" stroke-dasharray="0 2" opacity="0"/></svg>' +
    '<div class="loading-logo"><img src="assets/img/logo.svg" alt=""></div><div class="loading-pct" aria-hidden="true">0%</div></div>' +
    '<button type="button" class="loading-skip" hidden></button>';
  document.body.insertBefore(box, document.body.firstChild);
  var canvas = box.querySelector('canvas'), c = canvas.getContext('2d'), meter = box.querySelector('.loading-circle'), ring = box.querySelector('circle'), logo = box.querySelector('.loading-logo'), img = logo.firstChild, pct = box.querySelector('.loading-pct'), skip = box.querySelector('.loading-skip');
  function say(l) { var w = WORDS[l] || WORDS.nl; meter.setAttribute('aria-label', w[0]); skip.textContent = w[1]; }
  say(lang);
  var env = { x: 0, y: 0, free: true, still: 9, vx: 0, vy: 0, tap: 0, cx: 0, cy: 0, r: 130, s: SIZE, q: 1, W: 1, H: 1 };
  function size() {
    var W = window.innerWidth, H = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2), d = Math.round(Math.max(168, Math.min(Math.min(W, H) * 0.37, 268)));
    env.W = W; env.H = H; env.cx = W / 2; env.cy = H / 2; env.r = d / 2; env.q = Math.max(0.66, Math.min(1.12, Math.min(W * 1.2, H) / 700)); env.s = env.q * SIZE;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    box.style.setProperty('--d', d + 'px'); img.style.width = d * P[3] + 'px'; img.style.height = d * P[3] * P[2] / P[1] + 'px';
  }
  size();
  var pet = window.COMPANIONS[P[0]](env), lastMove = 0;
  function point(e) {
    var x = e.clientX, y = e.clientY, now = performance.now(), dt = Math.max(0.004, (now - lastMove) / 1000), fresh = env.free || e.type === 'pointerdown' || dt > 0.25;
    env.vx = fresh ? 0 : env.vx * 0.4 + (x - env.x) / dt * 0.6; env.vy = fresh ? 0 : env.vy * 0.4 + (y - env.y) / dt * 0.6;
    if (e.type === 'pointerdown') env.tap = 0.15;
    env.x = x; env.y = y; env.free = false; env.still = 0; env.touch = e.pointerType !== 'mouse'; lastMove = now;
  }
  box.addEventListener('pointermove', point); box.addEventListener('pointerdown', point);
  box.addEventListener('pointerleave', function () { env.free = true; });
  window.addEventListener('resize', size);
  skip.addEventListener('click', function () { open(); });
  // the page behind the screen can't be reached with the keyboard yet
  function keys(e) { if (e.key !== 'Tab' || !api.on || root.classList.contains('gate-open')) return; e.preventDefault(); if (!skip.hidden) skip.focus(); }
  document.addEventListener('keydown', keys, true);

  /* ---------------- what is needed, and how far it is ---------------- */
  var files = [], needs = [], waiting = 0, started = false, moved = performance.now(), allIn = 0;
  function sizeOf(r) { return r.headers.get('content-encoding') ? 0 : Number(r.headers.get('content-length')) || 0; }
  function ask(url) { return fetch(url, { method: 'HEAD' }).then(function (r) { return r.ok && sizeOf(r) || 2e6; }, function () { return 2e6; }); }      // without an answer it counts as 2 MB until it comes in
  function sizes(urls) { return Promise.all(urls.map(ask)); }
  function expect(urls) {
    return Promise.all(urls.map(function (url) {
      var f = { url: url, got: 0, total: 0, end: false, asked: false }; files.push(f);
      return ask(url).then(function (n) { if (!f.total) f.total = n; return n; });
    }));
  }
  function instead(key, url, other, n) {
    var f = files.filter(function (x) { return !x.asked && (x.key ? x.key === key : x.url === url); })[0];
    if (f) { f.key = key; f.url = other; f.total = n; }
  }
  // how fast the files come in: over the last second and a half
  var arrived = [], sofar = 0, speed = 0, since = 0;
  function came(n) {
    var now = performance.now(), a; sofar += n; arrived.push([now, sofar]);
    while (arrived.length > 2 && now - arrived[1][0] > 1500) arrived.shift();
    a = arrived[0]; var span = (now - a[0]) / 1000, bytes = sofar - a[1];
    if (span > 0.25 && bytes > 3e5 || span > 1) speed = bytes / span;
    else if (sofar > 1.5e6 && bytes > 1e6) speed = bytes / Math.max(span, 0.02);
  }
  function underway() { return files.reduce(function (a, f) { return a + (f.asked && !f.end ? Math.max(0, f.total - f.got) : 0); }, 0); }
  function get(url, key) {
    if (!api.on) return plain(url);
    since = since || performance.now();
    var f = files.filter(function (x) { return !x.asked && (key && x.key ? x.key === key : x.url === url); })[0];
    if (!f) files.push(f = { got: 0, total: 0, end: false });
    f.url = url;
    f.asked = true;
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      var size = sizeOf(r), type = r.headers.get('content-type') || 'video/mp4';
      if (!r.body || !r.body.getReader) { f.total = size || f.total; return r.blob(); }
      f.total = size || f.total; var reader = r.body.getReader(), parts = [];
      return (function next() {
        return reader.read().then(function (part) {
          if (part.done) return new Blob(parts, { type: type });
          parts.push(part.value); f.got += part.value.length; moved = performance.now(); came(part.value.length); return next();
        });
      })();
    }).then(function (b) { f.total = f.got = b.size; f.end = true; if (!speed && sofar) speed = sofar * 1000 / (performance.now() - since); return b; }, function (e) { f.end = true; f.got = f.total; throw e; });
  }
  function need(p) { waiting++; var off = function () { waiting--; moved = performance.now(); }; Promise.resolve(p).then(off, off); return p; }
  function video(v, url) {
    if (!api.on) { v.src = url; return Promise.resolve(); }
    need(get(url).then(function (b) { v.src = URL.createObjectURL(b); }, function () { v.src = url; }).then(function () {
      return new Promise(function (r) {
        // it plays for a moment to have its first picture ready, then waits: nothing moves behind the screen, so the companion stays smooth
        v.addEventListener('loadeddata', function () { if (api.on) v.pause(); r(); }, { once: true }); v.addEventListener('error', r, { once: true });
        v.preload = 'auto'; var p = v.play(); if (p && p.catch) p.catch(function () {});
      });
    }));
    return api.done;
  }
  function real() { // 0 to 1
    if (!started) return 0;
    var got = 0, total = 0, open = false;
    files.forEach(function (f) { got += f.got; total += f.total; if (!f.total && !f.end) open = true; });
    if (open) return 0.03;                                   // not every file has said how big it is
    var bytes = total ? got / total : 1, ended = files.every(function (f) { return f.end; });
    if (ended && !allIn) allIn = performance.now();
    // all in, now the browser gets the first pictures ready (an iPhone that saves power never says so)
    if (ended && (!waiting || performance.now() - allIn > SETTLE * 1000)) return 1;
    return 0.03 + bytes * 0.96;
  }

  /* ---------------- the loop ---------------- */
  var then = 0, left = 0, shown = 0, seen = -1, bounce = 0, visible = 0, leaving = 0, wasGate = false, resolve, api;
  function open() { if (leaving) return; leaving = performance.now(); box.classList.add('is-leaving'); root.classList.add('is-opening'); try { sessionStorage.setItem('lm.loaded.' + id, '1'); } catch (e) { /* storage blocked */ } api.on = false; resolve(); }
  function frame(now) {
    var dt = Math.min(0.05, (now - then) / 1000 || 0); then = now;
    if (leaving) { // a circle opens onto the page
      var k = Math.min(1, Math.max(0, (now - leaving - 120) / 950)), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, R = e * Math.hypot(env.cx, env.cy) * 1.03, x = env.cx, y = env.cy;
      if (R > 0.5) { var hole = 'path(evenodd, "M0 0H' + env.W + 'V' + env.H + 'H0Z M' + (x - R).toFixed(1) + ' ' + y + 'a' + R.toFixed(1) + ' ' + R.toFixed(1) + ' 0 1 0 ' + (2 * R).toFixed(1) + ' 0a' + R.toFixed(1) + ' ' + R.toFixed(1) + ' 0 1 0 ' + (-2 * R).toFixed(1) + ' 0Z")'; box.style.clipPath = hole; }
      if (k === 1) { window.removeEventListener('resize', size); document.removeEventListener('keydown', keys, true); box.remove(); canvas.width = canvas.height = 0; root.classList.remove('is-loading', 'is-opening'); return; }
    }
    requestAnimationFrame(frame);
    var gate = root.classList.contains('gate-open');
    if (gate) { moved = now; wasGate = true; return; }
    if (wasGate) { wasGate = false; say(root.lang); }
    if (!leaving) {
      visible += dt;
      var far = real(); shown = Math.min(Math.max(far, shown), shown + dt / SHORTEST); if (shown > 0.99 && shown < 1) shown = 0.99;
      if (visible > SKIP_AFTER && skip.hidden) { skip.hidden = false; void skip.offsetWidth; skip.classList.add('is-on'); }
      if (started && far < 1 && now - moved > STUCK * 1000) open();      // nothing comes in any more: never keep a visitor waiting
    }
    if (!env.free && env.touch && now - lastMove > 2500) env.free = true;
    env.still += dt; env.tap -= dt; left += dt; while (left >= STEP) { pet.step(STEP); left -= STEP; }
    c.clearRect(0, 0, env.W, env.H); pet.draw(c);
    bounce = (bounce + dt / 0.92) % 1; var h = 4 * bounce * (1 - bounce), low = Math.max(0, 1 - h * 5), A = env.r * 0.13;
    logo.style.transform = 'translateY(' + (A * 0.45 - h * A).toFixed(2) + 'px) scale(' + (1 + low * 0.045).toFixed(4) + ',' + (1 - low * 0.06).toFixed(4) + ')';
    var n = Math.round(shown * 100); ring.setAttribute('stroke-dasharray', shown.toFixed(4) + ' 2'); ring.setAttribute('opacity', shown > 0.002 ? 1 : 0);
    if (n !== seen) { seen = n; pct.textContent = n + '%'; meter.setAttribute('aria-valuenow', n); }
    if (shown === 1 && !leaving) { if (!frame.full) frame.full = now; else if (now - frame.full > 260) open(); }
  }
  requestAnimationFrame(frame);
  api = { on: true, expect: expect, sizes: sizes, instead: instead, speed: function () { return speed; }, left: underway, time: function () { return visible; }, get: get, video: video, need: need, start: function () { started = true; moved = performance.now(); }, done: new Promise(function (r) { resolve = r; }) };
  setTimeout(function () { if (!started) open(); }, 15000);   // app.js didn't get this far
  return api;
})();

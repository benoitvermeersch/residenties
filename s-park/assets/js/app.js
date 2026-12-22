/* S-Park – garage map, scroll journey and request form. Settings: config.js. Garage positions: garage-shapes.js. */
(function () {
  'use strict';

  var C = window.SP_CONFIG, M = window.SP_MAP;
  var root = document.documentElement, body = document.body;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var smooth = function (a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  var coverQuery = window.matchMedia('(min-width: 980px) and (min-aspect-ratio: 4/3)');
  var reduced = function () { return motionQuery.matches; };
  var SVGNS = 'http://www.w3.org/2000/svg';
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function dpr() { return Math.min(window.devicePixelRatio || 1, 2); }
  function saveData() { return !!(navigator.connection && navigator.connection.saveData); }
  function headerH() { return $('#siteHeader').offsetHeight; }
  var priceText = '€' + C.price + '/month';

  /* ---------------- garages: shapes from garage-shapes.js, status from garages.json ---------------- */
  var ids = Object.keys(M.garages);            // "S1/0" … "S4/17", in plan order
  var status = {};                              // id -> 'free' | 'rented' | 'unknown'
  var shapeEl = {}, numberEl = {};
  var statusKnown = false;

  (function buildMap() {
    var gShapes = $('#garageShapes'), gNums = $('#garageNumbers'), gRows = $('#rowLabels');
    ids.forEach(function (id) {
      var g = M.garages[id];
      var p = document.createElementNS(SVGNS, 'polygon');
      p.setAttribute('points', g.shape);
      p.setAttribute('class', 'garage');
      p.setAttribute('data-id', id);
      gShapes.appendChild(p);
      shapeEl[id] = p;
      var t = document.createElementNS(SVGNS, 'text');
      t.setAttribute('x', g.label[0]); t.setAttribute('y', g.label[1]);
      t.textContent = id.split('/')[1];
      gNums.appendChild(t);
      numberEl[id] = t;
    });
    Object.keys(M.rowLabels).forEach(function (row) {
      var t = document.createElementNS(SVGNS, 'text');
      t.setAttribute('x', M.rowLabels[row][0]); t.setAttribute('y', M.rowLabels[row][1]);
      t.textContent = row;
      gRows.appendChild(t);
    });
  })();

  function freeIds() { return ids.filter(function (id) { return status[id] === 'free'; }); }

  function applyStatuses(list) {
    statusKnown = !!list;
    ids.forEach(function (id) { status[id] = list ? 'rented' : 'unknown'; });
    if (list) list.forEach(function (e) {
      var id = e && e.row + '/' + e.number;
      if (id && status[id]) status[id] = e.status === 'free' ? 'free' : 'rented';
    });
    ids.forEach(function (id) {
      var s = status[id];
      shapeEl[id].setAttribute('class', 'garage' + (s === 'free' ? ' is-free is-pulse' : s === 'unknown' ? ' is-unknown' : ''));
      numberEl[id].setAttribute('class', s === 'free' ? 'is-free' : '');
    });
    var free = freeIds();
    $('#countFree').textContent = list ? free.length : '–';
    $('#countRented').textContent = list ? ids.length - free.length : '–';
    var label = $('#mapLabel');
    label.textContent = 'Map of the ' + ids.length + ' garages' + (list ? ': ' + free.length + ' free' + (free.length ? ' (' + free.join(', ') + ')' : '') : '');
    var fl = $('#freeList');
    if (!list) {
      fl.innerHTML = '<p class="free-none">Ask us which garages are free.</p>';
    } else if (!free.length) {
      fl.innerHTML = '<p class="free-none">All garages are rented at the moment.</p>';
    } else {
      fl.innerHTML = '<span class="label">Free now</span>' + free.map(function (id) {
        return '<button type="button" class="free-chip" data-garage="' + esc(id) + '" aria-label="Request garage ' + esc(id) + ', free, ' + C.price + ' euros a month"><span>' + esc(id) + '</span><span class="go">Request</span></button>';
      }).join('');
    }
    var fn = $('#freeNow');
    fn.innerHTML = !list ? '' : free.length
      ? '<b>' + free.length + (free.length === 1 ? ' garage' : ' garages') + ' free</b> right now: ' + free.map(esc).join(', ')
      : 'All garages are rented at the moment.';
    fillGarageSelect();
  }

  function loadStatuses() {
    return fetch(C.garagesUrl, { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { applyStatuses(Array.isArray(j) ? j : (j && j.garages) || []); })
      .catch(function () { applyStatuses(null); });   // unknown: show the garages without a status rather than a wrong one
  }

  /* ---------------- map layout: fills wide screens, pans and zooms in a frame elsewhere ---------------- */
  var hero = $('#top'), frame = $('#mapFrame'), vp = $('#mapViewport'), stage = $('#mapStage');
  var poster = $('#mapPoster'), heroVideo = $('#mapVideo');
  var MW = M.width, MH = M.height, A = M.garageArea;
  var map = { cover: null, W: 0, H: 0, base: 1, z: 1, zMin: 1, zMax: 4, zStart: 1, ml: 0, mt: 0 };

  function setStage(W, H, left, top) {
    map.W = W; map.H = H;
    stage.style.width = W + 'px';
    stage.style.height = H + 'px';
    if (map.cover) { stage.style.left = left + 'px'; stage.style.top = top + 'px'; stage.style.margin = '0'; }
    hero.classList.toggle('hide-numbers', W < 1150);
    poster.sizes = Math.round(W) + 'px';
  }
  function within(pos, lo, hi, clo, chi) {
    // keep the garages in view first; cover the screen where that is also possible
    var a = Math.max(lo, clo), b = Math.min(hi, chi);
    if (a <= b) return clamp(pos, a, b);
    return clamp(pos, Math.min(lo, hi), Math.max(lo, hi));
  }
  function layoutCover() {
    var vw = vp.clientWidth, vh = vp.clientHeight;
    var top = headerH() * 0.6, bottom = 8, mx = 12, m = 0.012;
    var s = Math.min(Math.max(vw / MW, vh / MH),
      (vw - 2 * mx) / ((A.x1 - A.x0 + 2 * m) * MW),
      (vh - top - bottom) / ((A.y1 - A.y0 + 2 * m) * MH));
    var W = MW * s, H = MH * s;
    var gx0 = (A.x0 - m) * W, gx1 = (A.x1 + m) * W, gy0 = (A.y0 - m) * H, gy1 = (A.y1 + m) * H;
    // garages in view: left in [mx - gx0, vw - mx - gx1]; screen covered: left in [vw - W, 0] (or centred when the map is narrower)
    var left = within(vw / 2 - (gx0 + gx1) / 2, mx - gx0, vw - mx - gx1, Math.min(vw - W, 0), Math.max(vw - W, 0));
    var topPos = within((top + vh - bottom) / 2 - (gy0 + gy1) / 2, top - gy0, vh - bottom - gy1, Math.min(vh - H, 0), Math.max(vh - H, 0));
    setStage(W, H, left, topPos);
    var f = function (gap) { return gap > 1 ? Math.min(90, Math.max(40, W * 0.04)) + 'px' : '0px'; };
    stage.style.setProperty('--fl', f(left));
    stage.style.setProperty('--fr', f(vw - (left + W)));
    stage.style.setProperty('--ft', f(topPos));
    stage.style.setProperty('--fb', f(vh - (topPos + H)));
  }
  function layoutPanel(reset) {
    var bw = vp.clientWidth, bh = vp.clientHeight;
    map.base = Math.min(bw / MW, bh / MH);              // the whole map in the frame
    map.zMin = 1;
    map.zStart = Math.max(1, Math.min((bh / MH) / map.base, 3));   // fill the frame's height
    map.zMax = Math.max(map.zStart * 3, 4);
    ['--fl', '--fr', '--ft', '--fb'].forEach(function (k) { stage.style.setProperty(k, '0px'); });
    stage.style.left = stage.style.top = '';
    if (reset || !map.W) {
      setZoom(map.zStart, null, null, (A.x0 + A.x1) / 2, (A.y0 + A.y1) / 2);
    } else {
      setZoom(map.z);
    }
  }
  // z: zoom (1 = whole map); fx, fy: point of the frame that stays put; u, v: map point to centre on instead
  function setZoom(z, fx, fy, u, v) {
    var bw = vp.clientWidth, bh = vp.clientHeight;
    z = clamp(z, map.zMin, map.zMax);
    if (fx == null) { fx = bw / 2; fy = bh / 2; }
    if (u == null) {
      u = map.W ? (vp.scrollLeft + fx - map.ml) / map.W : 0.5;
      v = map.H ? (vp.scrollTop + fy - map.mt) / map.H : 0.5;
    }
    var s = map.base * z, W = MW * s, H = MH * s;
    map.z = z;
    map.ml = Math.max(0, (bw - W) / 2); map.mt = Math.max(0, (bh - H) / 2);
    stage.style.marginLeft = map.ml + 'px';
    stage.style.marginTop = map.mt + 'px';
    setStage(W, H);
    vp.scrollLeft = u * W + map.ml - fx;
    vp.scrollTop = v * H + map.mt - fy;
    $('[data-zoom="in"]').disabled = z >= map.zMax - 0.01;
    $('[data-zoom="out"]').disabled = z <= map.zMin + 0.01;
  }
  function layoutMap(reset) {
    var cover = coverQuery.matches;
    var changed = cover !== map.cover;
    map.cover = cover;
    hero.classList.toggle('is-cover', cover);
    $('#zoomCtrl').hidden = cover;
    if (cover) layoutCover(); else layoutPanel(reset || changed);
    hideTip();
  }

  // pinch, ctrl+wheel (trackpads) and the + / − buttons
  $('#zoomCtrl').addEventListener('click', function (e) {
    var b = e.target.closest('[data-zoom]'); if (!b) return;
    setZoom(map.z * (b.getAttribute('data-zoom') === 'in' ? 1.5 : 1 / 1.5));
  });
  var pinch = null;
  function touchMid(t, r) { return { x: (t[0].clientX + t[1].clientX) / 2 - r.left, y: (t[0].clientY + t[1].clientY) / 2 - r.top, d: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) }; }
  vp.addEventListener('touchstart', function (e) {
    if (map.cover || e.touches.length !== 2) return;
    var r = vp.getBoundingClientRect(), m = touchMid(e.touches, r);
    pinch = { d: m.d || 1, z: map.z, u: (vp.scrollLeft + m.x - map.ml) / map.W, v: (vp.scrollTop + m.y - map.mt) / map.H };
    hideTip();
  }, { passive: true });
  vp.addEventListener('touchmove', function (e) {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    var r = vp.getBoundingClientRect(), m = touchMid(e.touches, r);
    setZoom(pinch.z * m.d / pinch.d, m.x, m.y, pinch.u, pinch.v);
  }, { passive: false });
  vp.addEventListener('touchend', function (e) { if (e.touches.length < 2) pinch = null; });
  vp.addEventListener('wheel', function (e) {
    if (map.cover || !e.ctrlKey) return;
    e.preventDefault();
    var r = vp.getBoundingClientRect();
    setZoom(map.z * Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });

  /* ---------------- hover / tap labels and clicks on the map ---------------- */
  var tip = $('#mapTip'), tipTimer = 0, hot = null;
  function tipHTML(id) {
    var s = status[id];
    var st = s === 'free' ? '<span class="st free">Free</span>' : s === 'rented' ? '<span class="st">Rented</span>' : '';
    var cta = s !== 'rented' ? '<span class="cta">' + (hoverQuery.matches ? 'Click' : 'Tap') + ' to request this garage</span>' : '';
    return '<b>' + esc(id) + '</b> · ' + priceText + (st ? ' · ' + st : '') + cta;
  }
  function setHot(id) {
    if (hot === id) return;
    if (hot && shapeEl[hot]) shapeEl[hot].classList.remove('is-hot');
    $$('.free-chip.is-hot').forEach(function (c) { c.classList.remove('is-hot'); });
    hot = id;
    if (id && shapeEl[id]) {
      shapeEl[id].classList.add('is-hot');
      var chip = $('.free-chip[data-garage="' + id + '"]'); if (chip) chip.classList.add('is-hot');
    }
  }
  function placeTip(x, y) {
    var r = hero.getBoundingClientRect();
    tip.style.left = clamp(x - r.left, 110, r.width - 110) + 'px';
    var below = y - r.top < 90;
    tip.style.top = (y - r.top + (below ? 70 : 0)) + 'px';
  }
  function showTip(id, x, y) {
    clearTimeout(tipTimer);
    tip.innerHTML = tipHTML(id);
    placeTip(x, y);
    tip.classList.add('is-on');
    setHot(id);
  }
  function hideTip() { clearTimeout(tipTimer); tip.classList.remove('is-on'); setHot(null); }
  function shapeCentre(id) {
    var b = shapeEl[id].getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height * 0.25 };
  }
  var svgMap = $('#garageMap');
  svgMap.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var p = e.target.closest && e.target.closest('.garage');
    if (!p) { hideTip(); return; }
    showTip(p.getAttribute('data-id'), e.clientX, e.clientY);
  });
  svgMap.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') hideTip(); });
  svgMap.addEventListener('click', function (e) {
    var p = e.target.closest && e.target.closest('.garage');
    if (!p) { hideTip(); return; }
    var id = p.getAttribute('data-id');
    if (status[id] !== 'rented') { hideTip(); openRequest(id); return; }
    if (!hoverQuery.matches) {          // touch: show the label of a rented garage for a moment
      var c = shapeCentre(id);
      showTip(id, c.x, c.y);
      tipTimer = setTimeout(hideTip, 2600);
    }
  });
  $('#freeList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-garage]'); if (b) openRequest(b.getAttribute('data-garage'));
  });
  $('#freeList').addEventListener('pointerover', function (e) {
    var b = e.target.closest('[data-garage]'); if (b && e.pointerType !== 'touch') setHot(b.getAttribute('data-garage'));
  });
  $('#freeList').addEventListener('pointerout', function (e) {
    var b = e.target.closest('[data-garage]'); if (b && e.pointerType !== 'touch') setHot(null);
  });
  vp.addEventListener('scroll', function () { if (!map.cover) hideTip(); }, { passive: true });

  /* ---------------- the hero loop (V1) ---------------- */
  var heroVideoOn = false;
  function startHeroVideo() {
    if (heroVideoOn || reduced() || saveData()) return;
    heroVideoOn = true;
    var q = map.W * dpr() > 1400 ? '1080' : '720';
    heroVideo.src = 'assets/video/' + C.media.hero + '-' + q + '.mp4';
    heroVideo.addEventListener('playing', function () { heroVideo.classList.add('is-playing'); });
    playHero();
  }
  function playHero() {
    if (!heroVideoOn || document.hidden) return;
    var p = heroVideo.play(); if (p && p.catch) p.catch(function () {});
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) playHero(); else if (heroVideoOn) heroVideo.pause(); });
    }, { threshold: 0.02 }).observe(hero);
  }

  /* ---------------- Explore: the scroll journey ---------------- */
  // Every frame of the scroll videos is a keyframe and the whole file is held in memory, so they play forwards and backwards smoothly.
  function Scrub(video, src) { this.v = video; this.src = src; this.ready = false; this.loading = null; this.k = 0; }
  Scrub.prototype.load = function () {
    if (this.loading) return this.loading;
    var self = this, v = this.v, src = this.src;
    this.loading = fetch(src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(function (b) { v.src = URL.createObjectURL(b); })
      .catch(function () { v.src = src; })
      .then(function () {
        return new Promise(function (res) {
          v.preload = 'auto';
          v.addEventListener('loadeddata', function () {
            self.ready = true;
            // iOS only draws frames after a seek once the video has played
            var p = v.play();
            if (p && p.then) p.then(function () { v.pause(); self.seek(self.k, true); }).catch(function () {});
            self.seek(self.k, true);
            res();
            requestTick();
          }, { once: true });
          v.addEventListener('error', function () { res(); }, { once: true });
          v.load();
        });
      });
    return this.loading;
  };
  Scrub.prototype.seek = function (k, force) {
    this.k = k;
    var v = this.v;
    if (!this.ready || !v.duration || !isFinite(v.duration)) return;
    var tt = k * (v.duration - 0.05);
    if (force || (!v.seeking && Math.abs(v.currentTime - tt) > 0.02)) { try { v.currentTime = tt; } catch (e) { /* ignore */ } }
  };
  Scrub.prototype.busy = function () { return this.ready && this.v.seeking; };

  var J = {
    sec: $('#explore'), scene: $('#scene'),
    stills: {}, layers: $$('#layers .layer'), state: new Map(),
    captions: $$('#journeyCopy [data-seg]'), ui: $('#garageUi'),
    bar: $('#journeyProgress span'), barWrap: $('#journeyProgress'),
    target: 0, cur: 0, raf: 0, use: 'I1-garage-car', segs: [], holdStart: 1
  };
  $$('#layers [data-still]').forEach(function (im) { J.stills[im.getAttribute('data-still')] = im; });
  (function buildSegments() {
    var vq = (window.innerWidth * dpr() > 1400 && !saveData()) ? '1080' : '720';
    var weights = [];
    C.media.journey.forEach(function (j, i) {
      var vEl = $('#layers [data-video="' + i + '"]');
      var seg = { video: null, el: vEl, from: J.stills[j[1]], to: J.stills[j[2]], door: !j[0] };
      if (j[0]) seg.video = new Scrub(vEl, 'assets/video/' + j[0] + '-' + vq + '-scrub.mp4');
      J.segs.push(seg);
      weights.push(j[0] ? { 'V2-map-to-aerial': 6, 'V3-down-to-street': 8, 'V4-through-the-gate': 10, 'V5-into-the-rows': 6 }[j[0]] || 8 : 4);
    });
    var hold = 3.5, total = weights.reduce(function (a, b) { return a + b; }, 0) + hold, at = 0;
    J.segs.forEach(function (s, i) { s.start = at / total; at += weights[i]; s.end = at / total; });
    J.holdStart = at / total;
    J.sec.style.height = Math.round(total * 17 + 100) + 'vh';
  })();
  function stillSrc(name) {
    var w = window.innerWidth * dpr() > 1400 ? 1920 : 1280;
    if (/^I[12]-/.test(name) && window.innerWidth * dpr() > 2000) w = 2560;
    return 'assets/img/' + name + '-' + w + '.webp';
  }
  var stillsSet = false;
  function loadStills() {
    if (stillsSet) return; stillsSet = true;
    Object.keys(J.stills).forEach(function (n) { J.stills[n].src = stillSrc(n); });
  }
  var loadsStarted = false;
  function startLoads() {
    if (loadsStarted) return;
    loadsStarted = true;
    loadStills();
    if (reduced()) return;
    J.segs.reduce(function (chain, s) { return s.video ? chain.then(function () { return s.video.load(); }) : chain; }, Promise.resolve());
  }

  function journeyTotal() { return Math.max(1, J.sec.offsetHeight - J.scene.offsetHeight); }
  function journeyProgress() { return clamp((window.scrollY - J.sec.offsetTop) / journeyTotal(), 0, 1); }
  function placeGarageAnchor() { $('#garage').style.top = Math.round(journeyTotal() * (J.holdStart + (1 - J.holdStart) * 0.35)) + 'px'; }

  function show(el, o, z, tf) {
    var cur = J.next.get(el) || { o: 0 };
    if (o > cur.o || cur.o === 0) J.next.set(el, { o: o, z: z, tf: tf || '' });
  }
  function drawSeg(s, u, alpha, z) {
    if (alpha <= 0) return;
    if (s.video && s.video.ready && !reduced()) {
      show(s.el, alpha, z);
      s.video.seek(u);
    } else if (s.door) {
      // no video for this step yet: move in on the rows, then the open garage fades in
      var e = smooth(0, 1, u);
      show(s.from, alpha, z, reduced() ? '' : 'scale(' + (1 + 0.24 * e).toFixed(4) + ')');
      var k = smooth(0.5, 0.84, u);
      if (k > 0) show(s.to, alpha * k, z + 1, reduced() ? '' : 'scale(' + (1.06 - 0.06 * k).toFixed(4) + ')');
    } else {
      show(s.from, alpha, z);
      var w = smooth(0.15, 0.95, u);
      if (w > 0) show(s.to, alpha * w, z + 1);
    }
  }
  function renderJourney(p) {
    J.next = new Map();
    var hold = p >= J.holdStart - 0.0005;
    var segI = -1;
    if (hold) {
      var gEl = J.stills[J.use], other = J.stills[J.use === 'I1-garage-car' ? 'I2-garage-storage' : 'I1-garage-car'];
      show(gEl, 1, 2);
      J.next.set(other, { o: 0, z: 3 });
    } else {
      for (var i = 0; i < J.segs.length; i++) if (p < J.segs[i].end || i === J.segs.length - 1) { segI = i; break; }
      var s = J.segs[segI], u = clamp((p - s.start) / (s.end - s.start), 0, 1);
      drawSeg(s, u, 1, 2);
      var XF = 0.06;   // the next step fades in over the last bit of this one
      if (segI + 1 < J.segs.length && u > 1 - XF) {
        var n = J.segs[segI + 1];
        if (n.video && n.video.ready && !reduced()) n.video.seek(0);
        drawSeg(n, 0, smooth(1 - XF, 1, u), 5);
      }
    }
    J.layers.forEach(function (el) {
      var want = J.next.get(el) || { o: 0, z: 1, tf: '' }, had = J.state.get(el) || {};
      var o = Math.round(want.o * 1000) / 1000;
      if (had.o !== o) { el.style.opacity = o; el.style.visibility = o > 0 ? 'visible' : 'hidden'; }
      if (had.z !== want.z) el.style.zIndex = want.z;
      if (had.tf !== want.tf) el.style.transform = want.tf || '';
      J.state.set(el, { o: o, z: want.z, tf: want.tf });
    });
    J.captions.forEach(function (c) {
      var k = +c.getAttribute('data-seg'), s = J.segs[k];
      var u = (p - s.start) / (s.end - s.start);
      c.classList.toggle('is-on', !hold && k === segI && u > (k === 0 ? 0.03 : 0.1) && u < 0.86);
    });
    J.ui.classList.toggle('is-on', hold);
    J.scene.classList.toggle('is-hold', hold);
    J.ui.setAttribute('aria-hidden', hold ? 'false' : 'true');
    J.layers.forEach(function (el) { if (/^I[12]-/.test(el.getAttribute('data-still') || '')) el.classList.toggle('fade', hold); });
    J.bar.style.transform = 'scaleX(' + clamp(p / J.holdStart, 0, 1) + ')';
    J.barWrap.classList.toggle('is-on', p > 0.003 && !hold);
  }
  function tick() {
    J.raf = 0;
    var dd = J.target - J.cur;
    J.cur = Math.abs(dd) < 0.0003 ? J.target : J.cur + dd * (reduced() ? 1 : 0.16);
    renderJourney(J.cur);
    var busy = J.segs.some(function (s) { return s.video && s.video.busy(); });
    if (J.cur !== J.target || busy) J.raf = requestAnimationFrame(tick);
  }
  function requestTick() { if (!J.raf) J.raf = requestAnimationFrame(tick); }

  $('#useToggle').addEventListener('click', function (e) {
    var b = e.target.closest('[data-use]'); if (!b) return;
    J.use = b.getAttribute('data-use');
    $$('#useToggle [data-use]').forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
    renderJourney(J.cur);
  });
  $('#useToggle').addEventListener('keydown', function (e) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(e.key) < 0) return;
    e.preventDefault();
    var bs = $$('#useToggle [data-use]'), i = bs.indexOf(document.activeElement);
    var n = bs[(i + 1) % bs.length]; n.focus(); n.click();
  });

  /* ---------------- scrolling, header and jumps ---------------- */
  function onScroll() {
    var y = window.scrollY, hh = headerH();
    var heroEnd = hero.offsetTop + hero.offsetHeight, jEnd = J.sec.offsetTop + J.sec.offsetHeight;
    body.classList.toggle('is-scrolled', (!map.cover && y < heroEnd - hh) || y > jEnd - hh - 2);
    J.target = journeyProgress(); requestTick();
    if (y > 40) startLoads();
    if (y > 8 && hot && map.cover) hideTip();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) heroVideo.pause(); else { playHero(); requestTick(); }
  });

  function jumpTo(y) {
    function instant() {
      window.scrollTo(0, y);
      J.target = J.cur = journeyProgress(); renderJourney(J.cur); onScroll();
    }
    if (reduced() || Math.abs(window.scrollY - y) < window.innerHeight * 1.2) {
      window.scrollTo({ top: y, behavior: reduced() ? 'auto' : 'smooth' });
      return;
    }
    var veil = $('#jumpVeil');
    veil.classList.add('is-on');
    wait(260).then(function () { instant(); return wait(80); }).then(function () { veil.classList.remove('is-on'); });
  }
  function targetY(hash) {
    if (hash === '#top') return 0;
    if (hash === '#explore') return J.sec.offsetTop + journeyTotal() * 0.03;
    if (hash === '#garage') return J.sec.offsetTop + journeyTotal() * (J.holdStart + (1 - J.holdStart) * 0.35);
    var el = $(hash); if (!el) return null;
    return el.getBoundingClientRect().top + window.scrollY - headerH() + 1;
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || a.hasAttribute('data-request-link') || a.classList.contains('skip-link')) return;
    var h = a.getAttribute('href'); if (h.length < 2) return;
    var y = targetY(h); if (y == null) return;
    e.preventDefault();
    startLoads();
    jumpTo(y);
    if (history.replaceState) history.replaceState(null, '', h === '#top' ? location.pathname + location.search : h);
  });
  $('#backToMap').addEventListener('click', function () { jumpTo(0); });

  /* ---------------- the request form ---------------- */
  var dlg = $('#request'), form = $('#requestForm');
  function fillGarageSelect(pick) {
    var sel = $('#f-garage'), keep = pick || sel.value;
    var opts = ['No preference'].concat(freeIds());
    if (pick && opts.indexOf(pick) < 0) opts.push(pick);
    sel.innerHTML = opts.map(function (o) {
      var label = o === 'No preference' ? o : o + (status[o] === 'free' ? ' · free' : '');
      return '<option value="' + esc(o) + '">' + esc(label) + '</option>';
    }).join('');
    sel.value = opts.indexOf(keep) > -1 ? keep : 'No preference';
  }
  function today() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function openRequest(garage) {
    fillGarageSelect(garage || 'No preference');
    $('#f-garage').closest('.field').classList.toggle('is-picked', !!garage);
    $('#f-start').min = today();
    form.hidden = false; $('#requestDone').hidden = true;
    $('#formStatus').textContent = '';
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    setTimeout(function () { $('#f-name').focus(); }, 60);
  }
  function closeRequest() { if (dlg.open) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); } }
  $$('[data-request]').forEach(function (b) { b.addEventListener('click', function () { openRequest(null); }); });
  $$('[data-request-link]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); openRequest(null); }); });
  $('#f-garage').addEventListener('change', function () { this.closest('.field').classList.remove('is-picked'); });
  $('#requestClose').addEventListener('click', closeRequest);
  $('#requestDoneClose').addEventListener('click', closeRequest);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeRequest(); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true, first = null;
    ['#f-name', '#f-email'].forEach(function (s) {
      var f = $(s), bad = !f.value.trim() || (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim()));
      f.setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad) { ok = false; first = first || f; }
    });
    var st = $('#formStatus');
    if (!ok) { st.textContent = 'Please fill in your name and a valid email address.'; first.focus(); return; }
    var btn = $('#formSubmit');
    btn.disabled = true; st.textContent = '';
    fetch(C.formEndpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); })
      .then(function () {
        form.reset(); form.hidden = true; $('#requestDone').hidden = false; $('#requestDoneClose').focus();
      })
      .catch(function () { st.textContent = 'Sorry, your request could not be sent. Please try again in a moment.'; })
      .then(function () { btn.disabled = false; });
  });

  /* ---------------- start ---------------- */
  $('#mapsLink').href = C.mapsUrl;
  applyStatuses(null);
  loadStatuses();
  layoutMap(true);
  placeGarageAnchor();
  var rz = 0;
  window.addEventListener('resize', function () {
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(function () { layoutMap(false); placeGarageAnchor(); onScroll(); });
  });
  coverQuery.addEventListener && coverQuery.addEventListener('change', function () { layoutMap(true); });
  window.addEventListener('load', function () {
    setTimeout(function () { startHeroVideo(); }, 150);
    setTimeout(loadStills, 900);
  });
  onScroll();
  renderJourney(journeyProgress());
  if (location.hash && location.hash.length > 1) {
    var y0 = targetY(location.hash);
    if (y0 != null) setTimeout(function () { window.scrollTo(0, y0); onScroll(); startLoads(); }, 0);
  }
})();

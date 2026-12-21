/* Residentie Lago Maggiore – explore the building */
(function () {
  'use strict';

  var C = window.LM_CONFIG;
  var D = window.LM_DATA;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  var reduced = function () { return motionQuery.matches; };
  var canHover = function () { return hoverQuery.matches; };
  var store = {
    get: function (k) { try { return window.localStorage.getItem('lm.' + k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem('lm.' + k, v); } catch (e) { /* private mode */ } }
  };

  var state = {
    lang: C.defaultLanguage,
    time: C.defaultTime,
    mode: 'street',           // street | moving | floor
    floor: null,
    hoverFloor: null,
    activeUnit: null,
    availability: {}
  };

  /* ---------------- data helpers ---------------- */
  var floorsById = {};
  D.floors.forEach(function (f) { floorsById[f.id] = f; });
  var unitsByCode = {};
  var unitsByFloor = {};
  D.floors.forEach(function (f) {
    var list = D.units.filter(function (u) { return u.floor === f.id; });
    // numbering west to east: west rear first, then the front, east rear last
    list.sort(function (a, b) { return rank(a) - rank(b); });
    list.forEach(function (u, i) { u.n = i + 1; unitsByCode[u.code] = u; });
    unitsByFloor[f.id] = list;
  });
  function rank(u) { return u.side === 'rear' ? (u.dot[0] < 0.5 ? -1 : 2) : u.dot[0]; }
  var floorsAscending = D.floors.slice().sort(function (a, b) { return a.order - b.order; });

  /* ---------------- i18n ---------------- */
  var dict = window.LM_I18N.en;
  function t(key, vars) {
    var s = dict[key] != null ? dict[key] : (window.LM_I18N.en[key] != null ? window.LM_I18N.en[key] : key);
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
    return s;
  }
  function num(v, digits) {
    return new Intl.NumberFormat(state.lang, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
  }
  function fmtSize(v) { return num(v, 2) + '\u00a0m²'; }
  function floorName(id) { return t('floor.' + id); }
  function countLabel(n) { return t(n === 1 ? 'floor.count.one' : 'floor.count.other', { n: n }); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  function applyI18n() {
    document.documentElement.lang = state.lang;
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-html]').forEach(function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    $$('[data-i18n-placeholder]').forEach(function (el) { el.placeholder = t(el.getAttribute('data-i18n-placeholder')); });
    $$('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    document.title = t('meta.title');
    var md = $('meta[name="description"]'); if (md) md.content = t('meta.description');
    $('#bookingForm [name="_subject"]').value = t('form.subject');
    $('#bookingForm [name="language"]').value = state.lang;
  }
  function loadLanguage(lang) {
    if (window.LM_I18N[lang]) return Promise.resolve();
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = C.mediaRoot + '/js/i18n/' + lang + '.js';
      s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  function setLanguage(lang) {
    return loadLanguage(lang).then(function () {
      state.lang = lang; dict = window.LM_I18N[lang]; store.set('lang', lang);
      applyI18n(); renderAll();
    }).catch(function () { /* missing file: stay on the current language */ });
  }

  /* ---------------- media paths ---------------- */
  function dpr() { return Math.min(window.devicePixelRatio || 1, 2); }
  function imgWidth(name) {
    if (name.charAt(0) === 'I') return (window.innerHeight * dpr() * 2.34 > 2100) ? 4096 : 2048;
    return (window.innerWidth * dpr() > 1400) ? 2560 : 1280;
  }
  function imgSrc(name, w) { return C.mediaRoot + '/img/' + state.time + '/' + name + '-' + (w || imgWidth(name)) + '.webp'; }
  function videoQuality() {
    var small = window.innerWidth < 900 || Math.min(screen.width, screen.height) < 600;
    var save = navigator.connection && navigator.connection.saveData;
    return (small || save) ? '720' : '1080';
  }
  function videoSrc(name, rev) { return C.mediaRoot + '/video/' + state.time + '/' + name + '-' + videoQuality() + (rev ? '-rev' : '') + '.mp4'; }

  /* ---------------- elements ---------------- */
  var body = document.body;
  var explore = $('#explore');
  var stage = $('#stage');
  var heroVideo = $('#heroVideo');
  var heroPoster = $('#heroPoster');
  var clips = [$('#clipA'), $('#clipB')];
  var cutaway = $('#cutaway');
  var svg = $('#floorZones');
  var dotsBox = $('#dots');
  var floorCard = $('#floorCard');
  var unitCard = $('#unitCard');
  var floorUi = $('#floorUi');
  var transitionUi = $('#transitionUi');

  function setMode(m) {
    state.mode = m;
    body.classList.remove('mode-street', 'mode-moving', 'mode-floor');
    body.classList.add('mode-' + m);
  }

  /* ---------------- hero ---------------- */
  function startHero() {
    heroPoster.src = imgSrc(D.media.hero, 1280);
    heroPoster.srcset = imgSrc(D.media.hero, 1280) + ' 1280w, ' + imgSrc(D.media.hero, 2560) + ' 2560w';
    if (reduced()) { heroVideo.classList.add('is-hidden'); heroVideo.removeAttribute('src'); return; }
    heroVideo.poster = imgSrc(D.media.hero);
    heroVideo.src = videoSrc(D.media.heroLoop);
    var p = heroVideo.play(); if (p && p.catch) p.catch(function () {});
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) heroVideo.pause();
    else if (state.mode === 'street' && !reduced()) { var p = heroVideo.play(); if (p && p.catch) p.catch(function () {}); }
  });

  /* ---------------- floor zones on the street view ---------------- */
  var NS = 'http://www.w3.org/2000/svg';
  D.floors.forEach(function (f) {
    var p = document.createElementNS(NS, 'polygon');
    p.setAttribute('points', f.zone);
    p.setAttribute('class', 'zone');
    p.setAttribute('data-floor', f.id);
    svg.appendChild(p);
  });
  var hideCardTimer = 0;
  function zoneEl(id) { return svg.querySelector('[data-floor="' + id + '"]'); }

  function highlightFloor(id, opts) {
    opts = opts || {};
    clearTimeout(hideCardTimer);
    state.hoverFloor = id;
    $$('.zone', svg).forEach(function (z) { z.classList.toggle('is-active', z.getAttribute('data-floor') === id); });
    $$('#floorTabs button').forEach(function (b) { b.classList.toggle('is-hover', b.getAttribute('data-floor') === id); });
    showFloorCard(id, opts.touch);
    prepare(videoSrc(D.media.approach), 0);
    prepare(videoSrc(floorsById[id].flyIn), 1);
    preloadImage(imgSrc(floorsById[id].cutaway));
  }
  function clearHighlight(delay) {
    clearTimeout(hideCardTimer);
    hideCardTimer = setTimeout(function () {
      state.hoverFloor = null;
      $$('.zone', svg).forEach(function (z) { z.classList.remove('is-active'); });
      $$('#floorTabs button').forEach(function (b) { b.classList.remove('is-hover'); });
      floorCard.hidden = true;
    }, delay == null ? 160 : delay);
  }

  svg.addEventListener('pointerover', function (e) {
    var id = e.target.getAttribute && e.target.getAttribute('data-floor');
    if (id && e.pointerType === 'mouse' && state.mode === 'street') highlightFloor(id);
  });
  svg.addEventListener('pointerout', function (e) {
    if (e.pointerType === 'mouse' && e.target.getAttribute && e.target.getAttribute('data-floor')) clearHighlight();
  });
  svg.addEventListener('click', function (e) {
    var id = e.target.getAttribute && e.target.getAttribute('data-floor');
    if (!id || state.mode !== 'street') return;
    if (canHover() || state.hoverFloor === id) goToFloor(id);
    else highlightFloor(id, { touch: true });
  });
  stage.addEventListener('click', function (e) {
    if (canHover() || dragMoved) return;
    if (state.mode === 'street' && !(e.target.getAttribute && e.target.getAttribute('data-floor'))) clearHighlight(0);
    if (state.mode === 'floor' && !e.target.closest('.dot')) hideUnitCard();
  });

  function showFloorCard(id, touch) {
    var units = unitsByFloor[id];
    var html = '<div class="card-head"><span class="card-title">' + esc(floorName(id)) + '</span>' +
      (units.length ? '<span class="card-count">' + esc(countLabel(units.length)) + '</span>' : '') + '</div>';
    if (units.length) {
      html += '<ul class="card-list">' + units.map(function (u) {
        return '<li><span class="n">' + u.n + '</span><span>' + esc(u.code) + statusChip(u.code, true) + '</span><span class="s">' + fmtSize(u.size) + '</span></li>';
      }).join('') + '</ul>';
    } else {
      html += '<p class="card-note">' + esc(t('floor.desc.garage')) + '</p>';
    }
    html += touch
      ? '<button type="button" class="btn btn-gold card-cta-btn" data-go="' + id + '">' + esc(t('floor.explore.touch')) + '</button>'
      : '<span class="card-cta">' + esc(t('floor.explore')) + ' →</span>';
    floorCard.innerHTML = html;
    floorCard.hidden = false;
    positionFloorCard(id);
  }
  function positionFloorCard(id) {
    var z = zoneEl(id); if (!z || floorCard.hidden) return;
    var zr = z.getBoundingClientRect();
    var er = explore.getBoundingClientRect();
    var cw = floorCard.offsetWidth, ch = floorCard.offsetHeight;
    var pad = 24, W = er.width, H = er.height;
    var headerH = $('#siteHeader').offsetHeight;
    var left = Math.min(zr.right - er.left + pad, W - cw - pad);
    if (left < zr.right - er.left - cw * 0.5) {
      // not enough room on the right: try the left of the building
      var l2 = zr.left - er.left - cw - pad;
      if (l2 >= pad) left = l2;
    }
    var top = clamp(zr.top - er.top + zr.height / 2 - ch / 2, headerH + 12, H - ch - 16);
    floorCard.style.left = Math.max(pad, left) + 'px';
    floorCard.style.top = top + 'px';
  }
  floorCard.addEventListener('pointerenter', function () { clearTimeout(hideCardTimer); });
  floorCard.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') clearHighlight(); });
  floorCard.addEventListener('click', function (e) {
    var go = e.target.closest('[data-go]');
    if (go) goToFloor(go.getAttribute('data-go'));
    else if (canHover() && state.hoverFloor) goToFloor(state.hoverFloor);
  });

  /* ---------------- floor tabs and pickers ---------------- */
  function renderTabs() {
    var nav = $('#floorTabs');
    nav.setAttribute('aria-label', t('nav.floors'));
    nav.innerHTML = floorsAscending.map(function (f) {
      return '<button type="button" data-floor="' + f.id + '"' + (state.floor === f.id ? ' class="is-active" aria-current="true"' : '') + '>' + esc(floorName(f.id)) + '</button>';
    }).join('');
  }
  $('#floorTabs').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-floor]'); if (!b) return;
    goToFloor(b.getAttribute('data-floor'));
  });
  $('#floorTabs').addEventListener('pointerover', function (e) {
    var b = e.target.closest('button[data-floor]');
    if (b && state.mode === 'street' && e.pointerType === 'mouse') highlightFloor(b.getAttribute('data-floor'));
  });
  $('#floorTabs').addEventListener('pointerout', function (e) {
    if (e.pointerType === 'mouse' && state.mode === 'street') clearHighlight();
  });
  $('#floorTabs').addEventListener('focusin', function (e) {
    var b = e.target.closest('button[data-floor]');
    if (b && state.mode === 'street') highlightFloor(b.getAttribute('data-floor'));
  });
  $('#floorTabs').addEventListener('focusout', function () { if (state.mode === 'street') clearHighlight(); });

  function pickerItems() {
    return D.floors.map(function (f) {
      var n = unitsByFloor[f.id].length;
      return '<li><button type="button" data-floor="' + f.id + '"' + (state.floor === f.id ? ' aria-current="true"' : '') + '>' + esc(floorName(f.id)) +
        '<span>' + (n ? esc(countLabel(n)) : '') + '</span></button></li>';
    }).join('');
  }
  function makePicker(btn, listEl) {
    function close() { listEl.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = listEl.hidden;
      closePickers();
      if (open) { hideUnitCard(); listEl.innerHTML = pickerItems(); listEl.hidden = false; btn.setAttribute('aria-expanded', 'true'); var first = listEl.querySelector('button'); if (first) first.focus({ preventScroll: true }); }
    });
    listEl.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-floor]'); if (!b) return;
      close(); goToFloor(b.getAttribute('data-floor'));
    });
    return close;
  }
  var mobileList = document.createElement('ul');
  mobileList.className = 'picker-list';
  mobileList.id = 'mobilePickerList';
  mobileList.hidden = true;
  $('#mobilePicker').appendChild(mobileList);
  $('#mobilePickerBtn').setAttribute('aria-controls', 'mobilePickerList');
  var closers = [makePicker($('#pickerBtn'), $('#pickerList')), makePicker($('#mobilePickerBtn'), mobileList)];
  function closePickers() { closers.forEach(function (c) { c(); }); }
  document.addEventListener('click', function (e) { if (!e.target.closest('.picker, .mobile-picker')) closePickers(); });

  /* ---------------- video sequencing ---------------- */
  var seqId = 0;
  var skipping = false;
  var waiters = [];
  function releaseWaiters() { var w = waiters; waiters = []; w.forEach(function (f) { f(); }); }
  function waitEvent(el, events, timeout) {
    return new Promise(function (res) {
      var done = false, tm = 0;
      function fin() {
        if (done) return; done = true;
        waiters = waiters.filter(function (w) { return w !== fin; });
        events.forEach(function (ev) { el.removeEventListener(ev, fin); });
        clearTimeout(tm);
        res();
      }
      events.forEach(function (ev) { el.addEventListener(ev, fin); });
      if (timeout) tm = setTimeout(fin, timeout);
      waiters.push(fin);
    });
  }
  function firstFrame(v) {
    return new Promise(function (res) {
      var done = false; var fin = function () { if (!done) { done = true; res(); } };
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(fin);
      else v.addEventListener('playing', function () { requestAnimationFrame(fin); }, { once: true });
      setTimeout(fin, 900);
    });
  }
  function loadClip(v, src) {
    if (v.getAttribute('src') !== src) { v.setAttribute('src', src); v.load(); }
  }
  function visibleClip() { return clips.filter(function (v) { return !v.classList.contains('is-hidden'); })[0] || null; }
  function prepare(src, slot) {
    if (reduced()) return;
    if (clips.some(function (v) { return v.getAttribute('src') === src; })) return;
    var v = clips[slot];
    if (v === visibleClip()) v = clips[1 - slot];
    if (v === visibleClip()) return;
    loadClip(v, src);
  }
  function clipFor(src) {
    var vis = visibleClip();
    var have = clips.filter(function (v) { return v.getAttribute('src') === src && v !== vis; })[0];
    if (have) return have;
    var free = clips.filter(function (v) { return v !== vis; })[0];
    loadClip(free, src);
    return free;
  }
  function reveal(v, fade) {
    v.classList.toggle('fade', !!fade);
    v.classList.remove('is-hidden');
    clips.forEach(function (o) { if (o !== v) { o.classList.remove('fade'); o.classList.add('is-hidden'); o.pause(); } });
    heroVideo.classList.add('is-hidden');
    heroVideo.pause();
    if (!cutaway.classList.contains('is-hidden')) cutaway.classList.add('is-hidden');
  }
  function hideClips(fade) {
    clips.forEach(function (v) { v.classList.toggle('fade', !!fade); v.classList.add('is-hidden'); v.pause(); });
  }
  function setLoading(on) { transitionUi.classList.toggle('is-loading', on); }

  function runSequence(srcs, land) {
    var my = ++seqId;
    skipping = false;
    setMode('moving');
    floorUi.hidden = true; unitCard.hidden = true; floorCard.hidden = true;
    dotsBox.innerHTML = '';
    transitionUi.hidden = false;
    if (reduced()) return land(my);
    var i = 0;
    var fromStreet = !heroVideo.classList.contains('is-hidden');
    var v = clipFor(srcs[0]);
    function step() {
      if (my !== seqId) return Promise.resolve();
      if (skipping || i >= srcs.length) return land(my);
      var ready = v.readyState >= 3 ? Promise.resolve() : (setLoading(true), waitEvent(v, ['canplay', 'error'], 15000));
      return ready.then(function () {
        setLoading(false);
        if (my !== seqId) return;
        if (skipping || v.error) return land(my);
        try { v.currentTime = 0; } catch (e) { /* not seekable yet */ }
        v.playbackRate = rateFor(v.getAttribute('src'));
        var p = v.play();
        return Promise.resolve(p).then(function () { return firstFrame(v); }).then(function () {
          if (my !== seqId) return;
          reveal(v, i === 0 && fromStreet);
          var next = srcs[i + 1];
          var other = null;
          if (next) { other = clips[0] === v ? clips[1] : clips[0]; loadClip(other, next); }
          var ms = (isFinite(v.duration) && v.duration ? v.duration * 1000 : 12000) + 4000;
          return waitEvent(v, ['ended', 'error'], ms).then(function () {
            if (my !== seqId) return;
            i++;
            if (other) v = other;
            return step();
          });
        }, function () { return land(my); });
      });
    }
    return step();
  }
  // the approach flight is long, so it plays a little faster; the fly-ins almost at real speed
  function rateFor(src) { return src && src.indexOf(D.media.approach) > -1 ? 1.5 : 1.15; }
  $('#skipBtn').addEventListener('click', function () { skipping = true; releaseWaiters(); });

  function preloadImage(src) { var im = new Image(); im.decoding = 'async'; im.src = src; return im; }

  function goToFloor(id, opts) {
    opts = opts || {};
    if (!floorsById[id]) return Promise.resolve();
    closePickers();
    if (state.mode === 'moving') return Promise.resolve();
    if (state.mode === 'floor' && state.floor === id) { if (opts.unit) focusUnit(opts.unit); return Promise.resolve(); }
    var f = floorsById[id];
    preloadImage(imgSrc(f.cutaway));
    var srcs = [];
    var ready = Promise.resolve();
    if (state.mode === 'floor') {
      srcs.push(videoSrc(floorsById[state.floor].flyIn, true));
      ready = recentre();
    } else {
      srcs.push(videoSrc(D.media.approach));
      floorCard.hidden = true;
      clearHighlight(0);
    }
    srcs.push(videoSrc(f.flyIn));
    state.floor = id;
    renderTabs();
    return ready.then(function () { return runSequence(srcs, function (my) { return landFloor(id, my, opts); }); });
  }
  function goToStreet() {
    if (state.mode !== 'floor') return Promise.resolve();
    var srcs = [videoSrc(floorsById[state.floor].flyIn, true), videoSrc(D.media.approach, true)];
    state.floor = null;
    renderTabs();
    return recentre().then(function () { return runSequence(srcs, landStreet); });
  }
  function recentre() {
    if (Math.abs(pan) < 1) return Promise.resolve();
    pan = 0; cutaway.classList.remove('is-panning'); layoutCutaway();
    return wait(450);
  }

  function landFloor(id, my, opts) {
    var f = floorsById[id];
    var src = imgSrc(f.cutaway);
    if (cutaway.getAttribute('src') !== src) cutaway.setAttribute('src', src);
    cutaway.alt = '';
    var decoded = cutaway.decode ? cutaway.decode().catch(function () {}) : Promise.resolve();
    return decoded.then(function () {
      if (my !== seqId) return;
      pan = 0; layoutCutaway();
      cutaway.classList.remove('is-hidden');
      return wait(reduced() ? 0 : 620);
    }).then(function () {
      if (my !== seqId) return;
      hideClips(false);
      heroVideo.classList.add('is-hidden');
      transitionUi.hidden = true;
      setMode('floor');
      renderFloorUi(id);
      renderDots(id);
      prepare(videoSrc(f.flyIn, true), 0);
      if (opts && opts.unit) focusUnit(opts.unit);
      else { var h = $('#floorTitle'); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    });
  }
  function landStreet(my) {
    if (my !== seqId) return;
    cutaway.classList.add('is-hidden');
    if (!reduced()) {
      heroVideo.classList.add('fade');
      heroVideo.classList.remove('is-hidden');
      try { heroVideo.currentTime = 0; } catch (e) { /* ignore */ }
      var p = heroVideo.play(); if (p && p.catch) p.catch(function () {});
    }
    hideClips(true);
    transitionUi.hidden = true;
    floorUi.hidden = true;
    dotsBox.innerHTML = '';
    setMode('street');
    setTimeout(function () { heroVideo.classList.remove('fade'); }, 600);
    prepare(videoSrc(D.media.approach), 0);
  }

  /* ---------------- floor view ---------------- */
  var pan = 0;
  var cutRect = { x: 0, y: 0, w: 0, h: 0, maxPan: 0 };
  function layoutCutaway() {
    var W = stage.clientWidth, H = stage.clientHeight;
    var s = Math.max(W / 16, H / 9);
    var w = 16 * s, h = 9 * s;
    var maxPan = Math.max(0, (w - W) / 2);
    pan = clamp(pan, -maxPan, maxPan);
    cutRect = { x: (W - w) / 2 + pan, y: (H - h) / 2, w: w, h: h, maxPan: maxPan };
    cutaway.style.left = cutRect.x + 'px';
    cutaway.style.top = cutRect.y + 'px';
    cutaway.style.width = w + 'px';
    cutaway.style.height = h + 'px';
    positionDots();
    var pl = $('#panLeft'), pr = $('#panRight');
    pl.hidden = pr.hidden = !(maxPan > W * 0.12);
    pl.disabled = pan >= maxPan - 1;
    pr.disabled = pan <= -maxPan + 1;
  }
  function panFloor(dir) {
    pan += dir * stage.clientWidth * 0.6;
    layoutCutaway();
  }
  function renderFloorUi(id) {
    var units = unitsByFloor[id];
    $('#floorEyebrow').textContent = id === 'ph' ? t('floor.ph.long') : (units.length ? countLabel(units.length) : '');
    $('#floorTitle').textContent = floorName(id);
    $('#floorDesc').textContent = t('floor.desc.' + id);
    var plan = $('#floorPlan');
    plan.href = 'pdf/' + D.floorPlans[id];
    $('#floorHint').textContent = units.length ? t(canHover() ? 'floor.hint' : 'floor.hint.touch') : t('floor.hint.garage');
    floorUi.hidden = false;
  }
  function renderDots(id) {
    dotsBox.innerHTML = '';
    unitsByFloor[id].forEach(function (u, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'dot';
      b.setAttribute('data-code', u.code);
      b.setAttribute('aria-label', t('unit.apartment') + ' ' + u.code + ', ' + fmtSize(u.size));
      b.style.animationDelay = (i * 70) + 'ms';
      b.innerHTML = '<span aria-hidden="true">' + u.n + '</span>' + badge(u.code);
      dotsBox.appendChild(b);
    });
    positionDots();
  }
  function positionDots() {
    $$('.dot', dotsBox).forEach(function (b) {
      var u = unitsByCode[b.getAttribute('data-code')];
      b.style.left = (cutRect.x + u.dot[0] * cutRect.w) + 'px';
      b.style.top = (cutRect.y + u.dot[1] * cutRect.h) + 'px';
    });
    if (!unitCard.hidden && state.activeUnit) positionUnitCard(dotFor(state.activeUnit));
  }
  function dotFor(code) { return dotsBox.querySelector('[data-code="' + code + '"]'); }

  var unitHideTimer = 0;
  var dragMoved = false;
  dotsBox.addEventListener('pointerover', function (e) {
    var b = e.target.closest('.dot'); if (!b || e.pointerType !== 'mouse') return;
    clearTimeout(unitHideTimer);
    showUnitCard(unitsByCode[b.getAttribute('data-code')], b, false);
  });
  dotsBox.addEventListener('pointerout', function (e) {
    if (e.pointerType === 'mouse' && e.target.closest('.dot')) hideUnitCardSoon();
  });
  dotsBox.addEventListener('focusin', function (e) {
    var b = e.target.closest('.dot'); if (b) showUnitCard(unitsByCode[b.getAttribute('data-code')], b, false);
  });
  dotsBox.addEventListener('click', function (e) {
    var b = e.target.closest('.dot'); if (!b || dragMoved) return;
    var u = unitsByCode[b.getAttribute('data-code')];
    if (!canHover() && state.activeUnit !== u.code) { showUnitCard(u, b, true); return; }
    openInterior(u, b);
  });
  unitCard.addEventListener('pointerenter', function () { clearTimeout(unitHideTimer); });
  unitCard.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hideUnitCardSoon(); });
  unitCard.addEventListener('click', function (e) {
    var go = e.target.closest('[data-inside]');
    if (go) { var u = unitsByCode[go.getAttribute('data-inside')]; openInterior(u, dotFor(u.code) || go); }
    var x = e.target.closest('[data-close-card]');
    if (x) hideUnitCard();
  });
  function hideUnitCardSoon() { clearTimeout(unitHideTimer); unitHideTimer = setTimeout(hideUnitCard, 220); }
  function hideUnitCard() {
    unitCard.hidden = true; state.activeUnit = null;
    $$('.dot', dotsBox).forEach(function (d) { d.classList.remove('is-active'); });
  }
  function unitFacts(u) {
    var a = state.availability[u.code] || {};
    var rows = '<div><dt>' + esc(t('unit.size')) + '</dt><dd>' + fmtSize(u.size) + '</dd></div>' +
      '<div><dt>' + esc(t('unit.floor')) + '</dt><dd>' + esc(floorName(u.floor)) + '</dd></div>';
    if (a.rent) rows += '<div><dt>' + esc(t('apts.col.rent')) + '</dt><dd>' + esc(t('rent.month', { rent: num(a.rent, 0) })) + '</dd></div>';
    if (a.availableFrom) rows += '<div><dt>' + esc(t('apts.col.status')) + '</dt><dd>' + esc(t('availableFrom', { date: fmtDate(a.availableFrom) })) + '</dd></div>';
    return rows;
  }
  function showUnitCard(u, dotEl, touch) {
    state.activeUnit = u.code;
    $$('.dot', dotsBox).forEach(function (d) { d.classList.toggle('is-active', d === dotEl); });
    unitCard.innerHTML =
      '<div class="card-head"><span class="card-count">' + esc(t('unit.block', { block: u.block })) + ' · ' + esc(t(u.side === 'rear' ? 'unit.rear' : 'unit.front')) + '</span>' + statusChip(u.code) + '</div>' +
      '<p class="card-title">' + esc(u.code) + '</p>' +
      '<dl class="unit-rows">' + unitFacts(u) + '</dl>' +
      '<div class="unit-actions">' +
        '<button type="button" class="btn btn-gold" data-inside="' + esc(u.code) + '">' + esc(t('unit.stepInside')) + ' →</button>' +
        (touch ? '<button type="button" class="btn btn-ghost" data-book data-unit="' + esc(u.code) + '">' + esc(t('book')) + '</button>' +
          '<button type="button" class="btn btn-ghost btn-small" data-close-card>' + esc(t('interior.close')) + '</button>' : '') +
      '</div>';
    unitCard.hidden = false;
    positionUnitCard(dotEl);
    preloadImage(imgSrc(D.media.interiors[u.interiors[0]]));
  }
  function positionUnitCard(dotEl) {
    if (!dotEl) return;
    var er = explore.getBoundingClientRect();
    var dr = dotEl.getBoundingClientRect();
    var cw = unitCard.offsetWidth, ch = unitCard.offsetHeight;
    var cx = dr.left - er.left + dr.width / 2, cy = dr.top - er.top + dr.height / 2;
    // keep clear of the header, the floor title and the bottom bar
    var minTop = $('#siteHeader').offsetHeight + 10;
    var head = $('.floor-head');
    var hr = head && !floorUi.hidden ? head.getBoundingClientRect() : null;
    var bar = $('.floor-bar');
    var maxBottom = bar && !floorUi.hidden ? bar.getBoundingClientRect().top - er.top - 10 : er.height - 10;
    var gap = 34;
    function clearOfHead(l, tp) {
      if (!hr) return true;
      var hl = hr.left - er.left, hrt = hr.right - er.left, hb = hr.bottom - er.top;
      return l + cw < hl || l > hrt || tp > hb + 8;
    }
    var left = clamp(cx - cw / 2, 16, er.width - cw - 16);
    var top = cy - gap - ch;
    if (top < minTop || !clearOfHead(left, top)) {
      top = cy + gap;
      if (top + ch > maxBottom) {
        // neither above nor below: sit beside the dot
        left = cx + gap + cw < er.width - 16 ? cx + gap : cx - gap - cw;
        top = clamp(cy - ch / 2, minTop, Math.max(minTop, maxBottom - ch));
        if (!clearOfHead(left, top) && hr) top = Math.max(top, hr.bottom - er.top + 10);
      }
    }
    unitCard.style.left = Math.max(16, left) + 'px';
    unitCard.style.top = top + 'px';
  }
  function focusUnit(code) {
    var b = dotFor(code); if (!b) return;
    var u = unitsByCode[code];
    if (cutRect.maxPan > 0) { pan = clamp(cutRect.w * (0.5 - u.dot[0]), -cutRect.maxPan, cutRect.maxPan); layoutCutaway(); }
    showUnitCard(u, b, !canHover());
    b.focus({ preventScroll: true });
  }

  // drag the cut-away sideways where it is wider than the screen (phones)
  (function () {
    var startX = 0, startPan = 0, id = null;
    stage.addEventListener('pointerdown', function (e) {
      if (state.mode !== 'floor' || cutRect.maxPan <= 0) return;
      id = e.pointerId; startX = e.clientX; startPan = pan; dragMoved = false;
    });
    stage.addEventListener('pointermove', function (e) {
      if (id !== e.pointerId) return;
      var dx = e.clientX - startX;
      if (!dragMoved && Math.abs(dx) < 6) return;
      dragMoved = true;
      cutaway.classList.add('is-panning'); dotsBox.classList.add('is-panning');
      pan = startPan + dx;
      layoutCutaway();
    });
    function end(e) {
      if (id !== e.pointerId) return;
      id = null;
      cutaway.classList.remove('is-panning'); dotsBox.classList.remove('is-panning');
      setTimeout(function () { dragMoved = false; }, 50);
    }
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
  })();

  $('#backBtn').addEventListener('click', function () { goToStreet(); });
  $('#panLeft').addEventListener('click', function () { hideUnitCard(); panFloor(1); });
  $('#panRight').addEventListener('click', function () { hideUnitCard(); panFloor(-1); });

  /* ---------------- availability (CRM) ---------------- */
  function statusOf(code) { var a = state.availability[code]; return a && a.status ? a.status : null; }
  function statusChip(code, compact) {
    var s = statusOf(code); if (!s) return '';
    return ' <span class="status-chip status-' + esc(s) + '">' + (compact ? '' : esc(t('status.' + s))) + '</span>';
  }
  function badge(code) {
    var s = statusOf(code); if (!s) return '';
    return '<span class="badge status-' + esc(s) + '" title="' + esc(t('status.' + s)) + '"></span>';
  }
  function fmtDate(iso) {
    var d = new Date(iso); if (isNaN(d)) return iso;
    return new Intl.DateTimeFormat(state.lang, { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  }

  /* ---------------- interior viewer ---------------- */
  var dlg = $('#interior');
  var pano = $('#pano');
  var panoImg = $('#panoImg');
  var panoState = { x: 0, min: 0, w: 0, h: 0, top: 0, v: 0, raf: 0, unit: null, room: null };
  var PANO_RATIO = 6122 / 2624;

  function openInterior(u, originEl) {
    hideUnitCard();
    panoState.unit = u;
    var room = u.interiors[0];
    $('#interiorEyebrow').textContent = floorName(u.floor) + ' · ' + t('unit.block', { block: u.block });
    $('#interiorTitle').textContent = u.code;
    var a = state.availability[u.code] || {};
    $('#interiorFacts').innerHTML = '<span>' + fmtSize(u.size) + '</span><span>' + esc(t(u.side === 'rear' ? 'unit.rear' : 'unit.front')) + '</span>' +
      (statusOf(u.code) ? statusChip(u.code) : '') + (a.rent ? '<span>' + esc(t('rent.month', { rent: num(a.rent, 0) })) + '</span>' : '');
    $('#interiorPlan').href = 'pdf/' + u.pdf;
    $('#interiorBook').setAttribute('data-unit', u.code);
    renderRooms(u, room);
    var r = originEl && originEl.getBoundingClientRect ? originEl.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    var ox = r.left + r.width / 2, oy = r.top + r.height / 2;
    dlg.style.setProperty('--ox', ox + 'px');
    dlg.style.setProperty('--oy', oy + 'px');
    dlg.classList.remove('is-open', 'is-closing');
    dlg.style.transition = 'none'; panoImg.style.transition = 'none';
    var src = imgSrc(D.media.interiors[room]);
    panoImg.alt = t('room.' + room) + ' – ' + u.code;
    var loaded = setPanoSrc(src);
    dlg.showModal();
    layoutPano(true);
    panoImg.style.transformOrigin = (ox - panoState.x) + 'px ' + (oy - panoState.top) + 'px';
    void dlg.offsetWidth;
    dlg.style.transition = ''; panoImg.style.transition = '';
    var timeout = wait(700);
    Promise.race([loaded, timeout]).then(function () {
      requestAnimationFrame(function () { requestAnimationFrame(function () { dlg.classList.add('is-open'); }); });
    });
  }
  function setPanoSrc(src) {
    if (panoImg.getAttribute('src') === src && panoImg.complete) return Promise.resolve();
    panoImg.setAttribute('src', src);
    return panoImg.decode ? panoImg.decode().catch(function () {}) : new Promise(function (r) { panoImg.onload = r; });
  }
  function renderRooms(u, active) {
    panoState.room = active;
    var box = $('#rooms');
    box.setAttribute('aria-label', t('interior.rooms'));
    if (u.interiors.length < 2) { box.innerHTML = '<span class="drag-hint" style="text-align:left">' + esc(t('room.' + active)) + '</span>'; return; }
    box.innerHTML = u.interiors.map(function (r) {
      return '<button type="button" data-room="' + r + '" aria-pressed="' + (r === active) + '">' + esc(t('room.' + r)) + '</button>';
    }).join('');
  }
  $('#rooms').addEventListener('click', function (e) {
    var b = e.target.closest('[data-room]'); if (!b) return;
    var room = b.getAttribute('data-room'); if (room === panoState.room) return;
    renderRooms(panoState.unit, room);
    panoImg.classList.add('is-swapping');
    setTimeout(function () {
      setPanoSrc(imgSrc(D.media.interiors[room])).then(function () {
        panoImg.alt = t('room.' + room) + ' – ' + panoState.unit.code;
        layoutPano(true);
        panoImg.classList.remove('is-swapping');
      });
    }, 300);
  });
  function layoutPano(centre) {
    var W = pano.clientWidth || innerWidth, H = pano.clientHeight || innerHeight;
    var h = H, w = H * PANO_RATIO;
    if (w < W) { w = W; h = W / PANO_RATIO; }
    panoState.w = w; panoState.h = h; panoState.min = W - w; panoState.top = (H - h) / 2;
    if (centre) panoState.x = (W - w) / 2;
    panoImg.style.width = w + 'px';
    panoImg.style.height = h + 'px';
    panoImg.style.top = panoState.top + 'px';
    applyPano();
  }
  function applyPano() {
    panoState.x = clamp(panoState.x, panoState.min, 0);
    panoImg.style.left = panoState.x + 'px';
    var W = pano.clientWidth || innerWidth;
    var bar = $('#panoBar');
    bar.style.width = (W / panoState.w * 100) + '%';
    bar.style.left = (-panoState.x / panoState.w * 100) + '%';
  }
  (function () {
    var id = null, lastX = 0, lastT = 0;
    pano.addEventListener('pointerdown', function (e) {
      id = e.pointerId; lastX = e.clientX; lastT = performance.now(); panoState.v = 0;
      cancelAnimationFrame(panoState.raf);
      pano.classList.add('is-dragging');
      try { pano.setPointerCapture(id); } catch (err) { /* ignore */ }
    });
    pano.addEventListener('pointermove', function (e) {
      if (id !== e.pointerId) return;
      var now = performance.now(), dx = e.clientX - lastX;
      panoState.x += dx; panoState.v = dx / Math.max(1, now - lastT) * 16;
      lastX = e.clientX; lastT = now;
      applyPano();
    });
    function end(e) {
      if (id !== e.pointerId) return;
      id = null; pano.classList.remove('is-dragging');
      if (reduced()) return;
      (function glide() {
        panoState.v *= 0.93;
        if (Math.abs(panoState.v) < 0.2) return;
        panoState.x += panoState.v; applyPano();
        panoState.raf = requestAnimationFrame(glide);
      })();
    }
    pano.addEventListener('pointerup', end);
    pano.addEventListener('pointercancel', end);
    pano.addEventListener('wheel', function (e) {
      var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
      if (!d) d = e.deltaY;
      e.preventDefault();
      panoState.x -= d; applyPano();
    }, { passive: false });
  })();
  function panBy(dx) {
    var start = panoState.x, target = clamp(start + dx, panoState.min, 0), t0 = performance.now();
    cancelAnimationFrame(panoState.raf);
    (function anim(now) {
      var k = reduced() ? 1 : Math.min(1, (now - t0) / 450);
      var e = 1 - Math.pow(1 - k, 3);
      panoState.x = start + (target - start) * e; applyPano();
      if (k < 1) panoState.raf = requestAnimationFrame(anim);
    })(t0);
  }
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); panBy(innerWidth * 0.3); }
    if (e.key === 'ArrowRight') { e.preventDefault(); panBy(-innerWidth * 0.3); }
  });
  function closeInterior() {
    if (!dlg.open) return;
    dlg.classList.add('is-closing');
    setTimeout(function () {
      dlg.close();
      dlg.classList.remove('is-open', 'is-closing');
      var b = panoState.unit && dotFor(panoState.unit.code);
      if (b) b.focus({ preventScroll: true });
    }, reduced() ? 0 : 340);
  }
  $('#interiorClose').addEventListener('click', closeInterior);
  dlg.addEventListener('cancel', function (e) { e.preventDefault(); closeInterior(); });

  /* ---------------- booking form ---------------- */
  var booking = $('#booking');
  var form = $('#bookingForm');
  var select = $('#f-apartment');
  function fillApartmentSelect() {
    var keep = select.value;
    select.innerHTML = '<option value="">' + esc(t('form.apartment.any')) + '</option>' + floorsAscending.map(function (f) {
      var units = unitsByFloor[f.id]; if (!units.length) return '';
      return '<optgroup label="' + esc(floorName(f.id)) + '">' + units.map(function (u) {
        return '<option value="' + esc(u.code) + '">' + esc(u.code) + ' · ' + fmtSize(u.size) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
    select.value = keep;
  }
  function openBooking(code) {
    fillApartmentSelect();
    select.value = code && unitsByCode[code] ? code : (select.value || '');
    $('#formStatus').textContent = '';
    form.hidden = false; $('#bookingDone').hidden = true;
    $$('[aria-invalid]', form).forEach(function (el) { el.removeAttribute('aria-invalid'); });
    booking.showModal();
    setTimeout(function () { $('#f-name').focus(); }, 30);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-book]'); if (!b) return;
    e.preventDefault();
    openBooking(b.getAttribute('data-unit'));
  });
  $('#bookingClose').addEventListener('click', function () { booking.close(); });
  $('#bookingDoneClose').addEventListener('click', function () { booking.close(); });
  booking.addEventListener('click', function (e) { if (e.target === booking) booking.close(); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var status = $('#formStatus');
    var bad = [];
    ['f-name', 'f-email'].forEach(function (id) {
      var el = $('#' + id);
      var ok = el.value.trim() && el.checkValidity();
      el.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok) bad.push(el);
    });
    if (bad.length) { status.textContent = t('form.invalid'); bad[0].focus(); return; }
    var btn = $('#formSubmit');
    btn.disabled = true; btn.textContent = t('form.sending'); status.textContent = '';
    fetch(C.formEndpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (res) {
        if (res.ok) return true;
        return res.json().then(function (j) { throw new Error((j && j.errors && j.errors.map(function (x) { return x.message; }).join(' ')) || 'error'); });
      })
      .then(function () {
        form.reset(); form.hidden = true; $('#bookingDone').hidden = false; $('#bookingDoneClose').focus();
      })
      .catch(function () { status.textContent = t('form.error'); })
      .then(function () { btn.disabled = false; btn.textContent = t('form.send'); });
  });

  /* ---------------- apartments table ---------------- */
  function renderTable() {
    var anyStatus = D.units.some(function (u) { return statusOf(u.code); });
    var anyRent = D.units.some(function (u) { return state.availability[u.code] && state.availability[u.code].rent; });
    var cols = 5 + (anyStatus ? 1 : 0) + (anyRent ? 1 : 0);
    var html = '<table class="units-table"><thead><tr>' +
      '<th scope="col">' + esc(t('apts.col.unit')) + '</th>' +
      '<th scope="col" class="c-side">' + esc(t('apts.col.side')) + '</th>' +
      '<th scope="col" class="num">' + esc(t('apts.col.size')) + '</th>' +
      (anyStatus ? '<th scope="col">' + esc(t('apts.col.status')) + '</th>' : '') +
      (anyRent ? '<th scope="col" class="num">' + esc(t('apts.col.rent')) + '</th>' : '') +
      '<th scope="col">' + esc(t('apts.col.plan')) + '</th>' +
      '<th scope="col" class="actions"><span class="sr-only">' + esc(t('apts.col.actions')) + '</span></th>' +
      '</tr></thead><tbody>';
    floorsAscending.forEach(function (f) {
      var units = unitsByFloor[f.id]; if (!units.length) return;
      html += '<tr class="group"><td colspan="' + cols + '">' + esc(floorName(f.id)) + '</td></tr>';
      units.forEach(function (u) {
        var a = state.availability[u.code] || {};
        html += '<tr>' +
          '<th scope="row" class="code">' + esc(u.code) + '</th>' +
          '<td class="c-side">' + esc(t(u.side === 'rear' ? 'unit.rear' : 'unit.front')) + '</td>' +
          '<td class="num">' + fmtSize(u.size) + '</td>' +
          (anyStatus ? '<td>' + statusChip(u.code) + '</td>' : '') +
          (anyRent ? '<td class="num">' + (a.rent ? esc(t('rent.month', { rent: num(a.rent, 0) })) : '') + '</td>' : '') +
          '<td><a href="pdf/' + esc(u.pdf) + '" target="_blank" rel="noopener">PDF</a></td>' +
          '<td class="actions"><button type="button" class="btn btn-ghost explore-btn" data-show="' + esc(u.code) + '">' + esc(t('unit.explore')) + '</button>' +
          '<button type="button" class="btn btn-outline" data-book data-unit="' + esc(u.code) + '">' + esc(t('book.short')) + '</button></td>' +
          '</tr>';
      });
    });
    html += '</tbody></table>';
    $('#unitTable').innerHTML = html;
    $('#floorPlans').innerHTML = '<span>' + esc(t('apts.floorplans')) + ':</span> ' + floorsAscending.map(function (f) {
      return '<a href="pdf/' + esc(D.floorPlans[f.id]) + '" target="_blank" rel="noopener">' + esc(floorName(f.id)) + '</a>';
    }).join(' · ');
  }
  $('#unitTable').addEventListener('click', function (e) {
    var b = e.target.closest('[data-show]'); if (!b) return;
    var u = unitsByCode[b.getAttribute('data-show')];
    window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
    var tries = 0;
    (function waitTop() {
      if (window.scrollY > 4 && tries++ < 60) return setTimeout(waitTop, 50);
      goToFloor(u.floor, { unit: u.code });
    })();
  });

  /* ---------------- stats ---------------- */
  function renderStats() {
    var sizes = D.units.map(function (u) { return u.size; });
    $('#statUnits').textContent = D.units.length;
    $('#statSize').textContent = Math.round(Math.min.apply(null, sizes)) + '–' + Math.round(Math.max.apply(null, sizes)) + '\u00a0m²';
    $('#statFloors').textContent = D.floors.filter(function (f) { return unitsByFloor[f.id].length; }).length;
  }

  /* ---------------- orbit (scroll-scrubbed video) ---------------- */
  var orbit = { v: $('#orbitVideo'), sec: $('#orbit'), target: 0, cur: 0, raf: 0, loaded: false, url: null };
  function orbitSrc() { return C.mediaRoot + '/video/' + state.time + '/' + D.media.orbit + '-' + videoQuality() + '-scrub.mp4'; }
  function orbitPoster() { return C.mediaRoot + '/img/' + state.time + '/' + D.media.orbit + '-poster-' + (window.innerWidth * dpr() > 1400 ? 1920 : 1280) + '.webp'; }
  function loadOrbit() {
    if (orbit.loaded) return;
    orbit.loaded = true;
    var v = orbit.v, src = orbitSrc();
    v.poster = orbitPoster();
    // Load the whole file into memory first: every frame is a keyframe, so seeking is then instant everywhere.
    fetch(src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(function (b) { if (orbit.url) URL.revokeObjectURL(orbit.url); orbit.url = URL.createObjectURL(b); v.src = orbit.url; })
      .catch(function () { v.src = src; })
      .then(function () {
        v.load();
        v.addEventListener('loadeddata', function () {
          // iOS draws seeked frames only after the video has played once
          var p = v.play(); if (p && p.then) p.then(function () { v.pause(); scrubTo(orbit.cur, true); }).catch(function () {});
          scrubTo(orbit.cur, true);
        }, { once: true });
      });
  }
  // start loading the orbit once the hero has had its turn, or as soon as the visitor scrolls towards it
  window.addEventListener('load', function () { setTimeout(loadOrbit, 3500); });
  function orbitProgress() {
    var r = orbit.sec.getBoundingClientRect();
    var total = r.height - window.innerHeight;
    return clamp(-r.top / total, 0, 1);
  }
  function scrubTo(p, force) {
    var v = orbit.v;
    if (!v.duration || !isFinite(v.duration)) return;
    var tt = p * (v.duration - 0.05);
    if (force || (!v.seeking && Math.abs(v.currentTime - tt) > 0.04)) { try { v.currentTime = tt; } catch (e) { /* ignore */ } }
  }
  function orbitTick() {
    orbit.raf = 0;
    var d = orbit.target - orbit.cur;
    orbit.cur = Math.abs(d) < 0.0008 ? orbit.target : orbit.cur + d * (reduced() ? 1 : 0.16);
    scrubTo(orbit.cur);
    $('#orbitBar').style.transform = 'scaleX(' + orbit.cur + ')';
    $$('.orbit-caption').forEach(function (c) {
      var a = parseFloat(c.getAttribute('data-from')), b = parseFloat(c.getAttribute('data-to'));
      c.classList.toggle('is-on', orbit.cur >= a && orbit.cur < b);
    });
    if (orbit.cur !== orbit.target || orbit.v.seeking) orbit.raf = requestAnimationFrame(orbitTick);
  }
  function onScroll() {
    body.classList.toggle('is-scrolled', window.scrollY > explore.offsetHeight - $('#siteHeader').offsetHeight - 2);
    var r = orbit.sec.getBoundingClientRect();
    if (!orbit.loaded && window.scrollY > 30 && r.top < window.innerHeight * 1.6) loadOrbit();
    if (r.bottom > 0 && r.top < window.innerHeight) {
      orbit.target = orbitProgress();
      if (!orbit.raf) orbit.raf = requestAnimationFrame(orbitTick);
    }
    if (state.mode === 'street' && state.hoverFloor && window.scrollY > 40) clearHighlight(0);
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------------- switches: language and time of day ---------------- */
  function renderSwitches() {
    var ls = $('#langSwitch');
    if (C.languages.length > 1) {
      ls.hidden = false;
      ls.setAttribute('role', 'group'); ls.setAttribute('aria-label', t('lang.label'));
      ls.innerHTML = C.languages.map(function (l) { return '<button type="button" data-lang="' + l + '" aria-pressed="' + (l === state.lang) + '">' + l.toUpperCase() + '</button>'; }).join('');
    }
    var ts = $('#timeSwitch');
    if (C.times.length > 1) {
      ts.hidden = false;
      ts.setAttribute('role', 'group');
      ts.innerHTML = C.times.map(function (x) { return '<button type="button" data-time="' + x + '" aria-pressed="' + (x === state.time) + '">' + esc(t('time.' + x)) + '</button>'; }).join('');
    }
  }
  $('#langSwitch').addEventListener('click', function (e) { var b = e.target.closest('[data-lang]'); if (b) setLanguage(b.getAttribute('data-lang')); });
  $('#timeSwitch').addEventListener('click', function (e) { var b = e.target.closest('[data-time]'); if (b) setTime(b.getAttribute('data-time')); });
  function setTime(time) {
    if (time === state.time) return;
    var old = state.time; state.time = time; store.set('time', time);
    $$('img').forEach(function (im) {
      ['src', 'srcset'].forEach(function (a) { var v = im.getAttribute(a); if (v && v.indexOf('/img/' + old + '/') > -1) im.setAttribute(a, v.split('/img/' + old + '/').join('/img/' + time + '/')); });
    });
    clips.forEach(function (v) { v.removeAttribute('src'); v.load(); });
    if (state.mode === 'street') startHero();
    else if (state.floor) { cutaway.setAttribute('src', imgSrc(floorsById[state.floor].cutaway)); }
    orbit.loaded = false; loadOrbit();
    renderSwitches();
  }

  /* ---------------- keyboard and resize ---------------- */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || dlg.open || booking.open) return;
    if (!$('#pickerList').hidden || !mobileList.hidden) { closePickers(); return; }
    if (!unitCard.hidden) { hideUnitCard(); return; }
    if (state.mode === 'floor') goToStreet();
  });
  var resizeRaf = 0;
  window.addEventListener('resize', function () {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(function () {
      if (state.mode === 'floor') layoutCutaway();
      if (state.hoverFloor) positionFloorCard(state.hoverFloor);
      if (dlg.open) layoutPano(false);
      onScroll();
    });
  });

  /* ---------------- start ---------------- */
  function renderAll() {
    renderTabs(); renderStats(); renderTable(); renderSwitches(); fillApartmentSelect();
    $('#heroHint span').textContent = t(canHover() ? 'hero.hint' : 'hero.hint.touch');
    if (state.mode === 'floor' && state.floor) { renderFloorUi(state.floor); renderDots(state.floor); }
  }
  function init() {
    var saved = store.get('lang');
    var urlLang = (location.search.match(/[?&]lang=(\w+)/) || [])[1];
    var lang = [urlLang, saved].filter(function (l) { return l && C.languages.indexOf(l) > -1; })[0] || C.defaultLanguage;
    var savedTime = store.get('time');
    if (savedTime && C.times.indexOf(savedTime) > -1 && savedTime !== state.time) {
      var old = state.time; state.time = savedTime;
      $$('img').forEach(function (im) { ['src', 'srcset'].forEach(function (a) { var v = im.getAttribute(a); if (v && v.indexOf('/img/' + old + '/') > -1) im.setAttribute(a, v.split('/img/' + old + '/').join('/img/' + savedTime + '/')); }); });
    }
    setMode('street');
    startHero();
    renderAll();
    if (lang !== 'en') setLanguage(lang);
    onScroll();
    // warm up the first flight once the page has settled (desktop only)
    if (canHover() && !reduced()) setTimeout(function () { prepare(videoSrc(D.media.approach), 0); }, 2500);
    Promise.resolve(window.loadAvailability ? window.loadAvailability() : {}).then(function (data) {
      state.availability = data || {};
      renderAll();
    }).catch(function () { /* CRM unavailable: show no availability */ });
  }
  init();
})();

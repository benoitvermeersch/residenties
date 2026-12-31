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
  var session = {
    get: function (k) { try { return window.sessionStorage.getItem('lm.' + k); } catch (e) { return null; } },
    set: function (k, v) { try { window.sessionStorage.setItem('lm.' + k, v); } catch (e) { /* private mode */ } }
  };
  var NS = 'http://www.w3.org/2000/svg';
  var root = document.documentElement;
  var body = document.body;

  var state = {
    lang: C.defaultLanguage,
    time: C.defaultTime,
    mode: 'street',           // street | moving | floor
    floor: null,
    hoverFloor: null,
    activeUnit: null,
    availability: {},
    parking: {},
    spots: {}
  };

  /* ---------------- data helpers ---------------- */
  var floorsById = {};
  D.floors.forEach(function (f) { floorsById[f.id] = f; });
  var unitsByCode = {};
  var unitsByFloor = {};
  D.floors.forEach(function (f) {
    var list = D.units.filter(function (u) { return u.floor === f.id; });
    // west to east: west rear first, then the front, east rear last
    list.sort(function (a, b) { return rank(a) - rank(b); });
    list.forEach(function (u) {
      unitsByCode[u.code] = u;
      var xs = [], ys = [];
      u.shape.trim().split(/\s+/).forEach(function (p) { var q = p.split(','); xs.push(+q[0]); ys.push(+q[1]); });
      u.box = { x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), y0: Math.min.apply(null, ys), y1: Math.max.apply(null, ys) };
    });
    unitsByFloor[f.id] = list;
  });
  function rank(u) { return u.side === 'rear' ? (u.label[0] < 0.5 ? -1 : 2) : u.label[0]; }
  var floorsAscending = D.floors.slice().sort(function (a, b) { return a.order - b.order; });
  var SPOT_FLOOR = 'garage', spotIds = Object.keys(D.spots);      // the parking spaces, see "the parking spaces in the garage"

  /* ---------------- i18n ---------------- */
  var LANG_NAMES = { nl: 'Nederlands', fr: 'Français', en: 'English' };
  var dict = window.LM_I18N[state.lang] || window.LM_I18N.en;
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
  // "5 apartments", or for the garage "22 parking spaces"
  function floorCount(id) { return id === SPOT_FLOOR ? t('floor.count.spots', { n: spotIds.length }) : countLabel(unitsByFloor[id].length); }
  function sideLabel(u) { return t(u.side === 'rear' ? 'unit.rear' : 'unit.front'); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  // the ground-floor apartments read 17/GV03, 17/RDC03 or 17/GF03, by language; the form always sends the code from data.js
  function unitCode(u) { return u.code.replace('GV', t('unit.code.GV')); }
  function applyI18n() {
    root.lang = state.lang;
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-html]').forEach(function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    $$('[data-i18n-placeholder]').forEach(function (el) { el.placeholder = t(el.getAttribute('data-i18n-placeholder')); });
    $$('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    $$('[data-i18n-alt]').forEach(function (el) { el.alt = t(el.getAttribute('data-i18n-alt')); });
    $$('[data-i18n-title]').forEach(function (el) { el.title = t(el.getAttribute('data-i18n-title')); });
    document.title = t('meta.title');
    var md = $('meta[name="description"]'); if (md) md.content = t('meta.description');
    $('#bookingForm [name="_subject"]').value = t('form.subject');
    $('#bookingForm [name="language"]').value = state.lang;
    window.VisitForm.show(state.lang);
    var lb = $('#langBtn');
    lb.querySelector('use').setAttribute('href', '#flag-' + state.lang);
    lb.querySelector('.lang-code').textContent = state.lang.toUpperCase();
    lb.setAttribute('aria-label', t('lang.label') + ': ' + (LANG_NAMES[state.lang] || state.lang));
  }
  function setLanguage(lang, remember) {
    if (!window.LM_I18N[lang] || C.languages.indexOf(lang) < 0) return;
    state.lang = lang; dict = window.LM_I18N[lang];
    if (remember) store.set('lang', lang);
    applyI18n(); renderAll();
  }
  function browserLanguage() {
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < list.length; i++) {
      var code = String(list[i]).slice(0, 2).toLowerCase();
      if (C.languages.indexOf(code) > -1) return code;
    }
    return null;
  }

  /* ---------------- language screen ---------------- */
  var gate = $('#langGate');
  var gateReopened = false;
  var gateResolve = null;
  var gateClosed = new Promise(function (r) { gateResolve = r; });
  function gateNeeded(urlLang) {
    if (urlLang || C.languages.length < 2 || !C.languageGate) return false;
    if (C.languageGate === 'first') return !store.get('lang');
    return !session.get('langChosen');
  }
  function setInert(on) {
    ['#siteHeader', 'main', '.site-footer', '.skip-link'].forEach(function (s) {
      var el = $(s); if (!el) return;
      if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert');
    });
  }
  function openGate(reopen) {
    gateReopened = !!reopen;
    $('#gateClose').hidden = !reopen;
    gate.classList.remove('is-leaving');
    root.classList.add('gate-open');
    setInert(true);
    var pick = reopen ? state.lang : (store.get('lang') || browserLanguage() || state.lang);
    $$('#gateChoices [data-lang]').forEach(function (b) {
      var l = b.getAttribute('data-lang');
      b.hidden = C.languages.indexOf(l) < 0;
      b.classList.toggle('is-current', l === pick);
      if (reopen) b.setAttribute('aria-current', l === state.lang ? 'true' : 'false');
      else b.removeAttribute('aria-current');
    });
    var first = $('#gateChoices .is-current') || $('#gateChoices button:not([hidden])');
    setTimeout(function () { if (first) first.focus({ preventScroll: true }); }, 60);
  }
  function closeGate() {
    if (!root.classList.contains('gate-open')) return;
    gate.classList.add('is-leaving');
    setInert(false);
    setTimeout(function () {
      root.classList.remove('gate-open');
      gate.classList.remove('is-leaving');
      if (gateReopened) $('#langBtn').focus({ preventScroll: true });
      gateResolve();
    }, reduced() ? 0 : 650);
  }
  $('#gateChoices').addEventListener('click', function (e) {
    var b = e.target.closest('[data-lang]'); if (!b) return;
    var lang = b.getAttribute('data-lang');
    session.set('langChosen', lang);
    setLanguage(lang, true);
    closeGate();
  });
  $('#gateClose').addEventListener('click', closeGate);
  $('#langBtn').addEventListener('click', function () { closeAllCards(); openGate(true); });
  function gateOpen() { return root.classList.contains('gate-open'); }

  /* ---------------- media paths ---------------- */
  function dpr() { return Math.min(window.devicePixelRatio || 1, 2); }
  function imgWidth(name) {
    if (name.charAt(0) === 'I') return (window.innerHeight * dpr() * 2.34 > 2100) ? 4096 : 2048;
    return (window.innerWidth * dpr() > 1400) ? 2560 : 1280;
  }
  function imgSrc(name, w) { return C.mediaRoot + '/img/' + state.time + '/' + name + '-' + (w || imgWidth(name)) + '.webp'; }
  function videoQuality() {
    var small = window.innerWidth < 900 || Math.min(screen.width, screen.height) < 600;
    return (small || saveData()) ? '720' : '1080';
  }
  // the loading screen (../assets/js/loading-screen.js), or its two loaders alone when that file is missing
  var Loading = window.Loading || {
    get: function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }); },
    video: function (v, u) { v.src = u; return Promise.resolve(); }
  };
  function saveData() { return !!(navigator.connection && navigator.connection.saveData); }
  function videoSrc(name, rev) { return C.mediaRoot + '/video/' + state.time + '/' + name + '-' + videoQuality() + (rev ? '-rev' : '') + '.mp4'; }
  // the fly-in of floor f, or the way back
  function flySrc(f, back) { return FloorVideos.url(C.mediaRoot + '/video/' + state.time + '/' + f.flyIn, videoQuality(), back, f.flyMax); }
  function scrubSrc(name, kind, size) { return C.mediaRoot + '/video/' + state.time + '/' + name + '-' + (size || videoQuality()) + '-' + kind + '.mp4'; }

  /* ---------------- elements ---------------- */
  var scene = $('#scene');
  var stage = $('#stage');
  var heroPoster = $('#heroPoster');
  var clips = [$('#clipA'), $('#clipB')];
  var cutaway = $('#cutaway');
  var zonesSvg = $('#floorZones');
  var shapesSvg = $('#unitShapes');
  var floorCard = $('#floorCard');
  var unitCard = $('#unitCard');
  var floorUi = $('#floorUi');
  var transitionUi = $('#transitionUi');

  function setMode(m) {
    state.mode = m;
    body.classList.remove('mode-street', 'mode-moving', 'mode-floor');
    body.classList.add('mode-' + m);
    if (m === 'street') layoutFreeTags();
  }
  function lockScroll(on) { root.classList.toggle('is-locked', on); }
  function headerH() { return $('#siteHeader').offsetHeight; }

  /* ---------------- hero: the aerial view (E2) ---------------- */
  function startHero() {
    heroPoster.src = imgSrc(D.media.hero, 1280);
    heroPoster.srcset = imgSrc(D.media.hero, 1280) + ' 1280w, ' + imgSrc(D.media.hero, 2560) + ' 2560w';
  }

  /* ---------------- floor zones on the aerial view ---------------- */
  D.floors.forEach(function (f) {
    var p = document.createElementNS(NS, 'polygon');
    p.setAttribute('points', f.zone);
    p.setAttribute('class', 'zone');
    p.setAttribute('data-floor', f.id);
    zonesSvg.appendChild(p);
  });
  var hideCardTimer = 0;
  function zoneEl(id) { return zonesSvg.querySelector('[data-floor="' + id + '"]'); }
  function atTop() { return window.scrollY <= 8; }

  function highlightFloor(id, opts) {
    opts = opts || {};
    if (!atTop() || state.mode !== 'street') return;
    clearTimeout(hideCardTimer);
    state.hoverFloor = id;
    $$('.zone', zonesSvg).forEach(function (z) { z.classList.toggle('is-active', z.getAttribute('data-floor') === id); });
    $$('#floorTabs button').forEach(function (b) { b.classList.toggle('is-hover', b.getAttribute('data-floor') === id); });
    if (opts.quiet) floorCard.hidden = true;      // a green label only lights up its floor: the card would cover the label
    else showFloorCard(id, opts.touch);
    prepare(floorsById[id]);
    preloadImage(imgSrc(floorsById[id].cutaway));
  }
  function clearHighlight(delay) {
    clearTimeout(hideCardTimer);
    hideCardTimer = setTimeout(function () {
      state.hoverFloor = null;
      $$('.zone', zonesSvg).forEach(function (z) { z.classList.remove('is-active'); });
      $$('#floorTabs button').forEach(function (b) { b.classList.remove('is-hover'); });
      floorCard.hidden = true;
    }, delay == null ? 160 : delay);
  }

  zonesSvg.addEventListener('pointerover', function (e) {
    var id = e.target.getAttribute && e.target.getAttribute('data-floor');
    if (id && e.pointerType === 'mouse') highlightFloor(id);
  });
  zonesSvg.addEventListener('pointerout', function (e) {
    if (e.pointerType === 'mouse' && e.target.getAttribute && e.target.getAttribute('data-floor')) clearHighlight();
  });
  zonesSvg.addEventListener('click', function (e) {
    var id = e.target.getAttribute && e.target.getAttribute('data-floor');
    if (!id || state.mode !== 'street' || !atTop()) return;
    if (canHover() || state.hoverFloor === id) goToFloor(id);
    else highlightFloor(id, { touch: true });
  });
  stage.addEventListener('click', function (e) {
    if (canHover() || dragMoved) return;
    if (state.mode === 'street' && !(e.target.getAttribute && e.target.getAttribute('data-floor'))) clearHighlight(0);
    if (state.mode === 'floor' && !e.target.closest('.unit')) hideUnitCard();
  });

  function showFloorCard(id, touch) {
    var units = unitsByFloor[id];
    var html = '<div class="card-head"><span class="card-title">' + esc(floorName(id)) + '</span>' +
      '<span class="card-count">' + esc(floorCount(id)) + '</span></div>' +
      '<p class="card-note">' + esc(t('floor.desc.' + id)) + '</p>';
    if (units.length > 1) {
      html += '<ul class="card-list">' + units.map(function (u) {
        return '<li><span class="c">' + esc(unitCode(u)) + statusChip(u.code, true) + '</span><span class="w">' + esc(sideLabel(u)) + '</span><span class="s">' + fmtSize(u.size) + '</span></li>';
      }).join('') + '</ul>';
    } else if (units.length === 1) {
      html += '<ul class="card-list"><li><span class="c">' + esc(unitCode(units[0])) + statusChip(units[0].code, true) + '</span><span class="w"></span><span class="s">' + fmtSize(units[0].size) + '</span></li></ul>';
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
    var er = scene.getBoundingClientRect();
    var cw = floorCard.offsetWidth, ch = floorCard.offsetHeight;
    var pad = 24, W = er.width, H = er.height;
    var left = Math.min(zr.right - er.left + pad, W - cw - pad);
    if (left < zr.right - er.left - cw * 0.5) {
      var l2 = zr.left - er.left - cw - pad;
      if (l2 >= pad) left = l2;
    }
    var top = clamp(zr.top - er.top + zr.height / 2 - ch / 2, headerH() + 12, H - ch - 16);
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

  /* ---------------- green labels on the building: where something is free (or will be within three months) ---------------- */
  // One label per floor. With one free apartment it carries its name and stands at that apartment (`hero` in data.js: how far to the
  // right it is on the hero picture); an apartment on the side you can't see here gets its label at the edge of the building.
  // A click flies to the floor, where the free apartment is green too.
  var freeTags = $('#freeTags'), unitTags = $('#unitTags');
  function greenUnits(floor) { return unitsByFloor[floor].filter(function (u) { return toneOf(u.code) === 'available'; }); }
  // what is green on a floor: apartments, and in the garage the parking spaces ({ spot: 'P20', label })
  function greenAt(floor) {
    return floor !== SPOT_FLOOR ? greenUnits(floor) : spotIds.filter(isFreeSpot).map(function (id) {
      var at = D.spots[id].label; return { spot: id, label: [at[0] / 2560, at[1] / 1440] };
    });
  }
  function shortName(u) { return u.spot || unitCode(u); }
  function renderFreeTags() {
    freeTags.innerHTML = floorsAscending.map(function (f) {
      var us = greenAt(f.id), u = us.length === 1 ? us[0] : null;
      if (!us.length) return '';
      var text = u ? t('free.tag', { n: shortName(u) }) + (u.hero || u.spot ? '' : ' · ' + sideLabel(u).split(',')[0].toLowerCase()) : t('free.tag.other', { n: us.length });
      return '<button type="button" class="free-tag" data-floor="' + f.id + '"' + (u && u.code ? ' data-unit="' + esc(u.code) + '"' : '') + ' aria-label="' +
        esc(floorName(f.id) + ': ' + us.map(function (x) { return x.spot ? spotName(x.spot) + ', ' + spotFreeText(x.spot) : t('unit.apartment') + ' ' + unitCode(x) + ', ' + statusText(x.code); }).join('; ')) + '"><span class="free-dot" aria-hidden="true"></span>' + esc(text) + '</button>';
    }).join('');
    layoutFreeTags();
  }
  // top and bottom of a floor on the hero picture, at a distance x from the left
  function floorAt(id, x) {
    var p = floorsById[id].zone.split(' ').map(function (s) { return s.split(',').map(Number); }), y = [];
    p.forEach(function (a, i) {
      var b = p[(i + 1) % p.length];
      if (a[0] !== b[0] && (a[0] - x) * (b[0] - x) <= 0) y.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]));
    });
    return y.length ? [Math.min.apply(null, y), Math.max.apply(null, y)] : null;
  }
  function layoutFreeTags() {
    var m = state.mode === 'street' && zonesSvg.getScreenCTM(); if (!m) return;
    var sr = stage.getBoundingClientRect(), put = [];
    $$('.free-tag', freeTags).forEach(function (b) {
      var id = b.getAttribute('data-floor'), xs = floorsById[id].zone.split(' ').map(function (s) { return Number(s.split(',')[0]); });
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), edge = (x1 - x0) * 0.03;
      var all = greenAt(id).map(function (u) { return u.spot ? (x0 + x1) / 2 : u.hero || (u.label[0] < 0.5 ? x0 + edge : x1 - edge); });
      if (!all.length) return;
      var x = all.reduce(function (a, b) { return a + b; }, 0) / all.length, y = floorAt(id, x) || floorAt(id, (x0 + x1) / 2);
      var half = b.offsetWidth / 2 + 10;
      put.push({ el: b, w: half, h: b.offsetHeight / 2, x: clamp(m.a * x + m.e - sr.left, half, sr.width - half), y: m.d * (y[0] + y[1]) / 2 + m.f - sr.top });
    });
    // never over the title (phones), and never over one another: from the bottom up
    var texts = [$('#heroCopy .eyebrow'), $('#heroCopy h1')].map(function (el) {
      var g = document.createRange(); g.selectNodeContents(el);
      var q = g.getBoundingClientRect(); return { x0: q.left - sr.left, x1: q.right - sr.left, y: q.top - sr.top };
    });
    var pick = $('#mobilePickerBtn').getBoundingClientRect();
    put.sort(function (a, b) { return b.y - a.y; }).forEach(function (a, i) {
      texts.forEach(function (q) { if (a.x - a.w < q.x1 && a.x + a.w > q.x0) a.y = Math.min(a.y, q.y - a.h - 7); });
      put.slice(0, i).forEach(function (o) { if (Math.abs(a.x - o.x) < a.w + o.w) a.y = Math.min(a.y, o.y - o.h - a.h - 6); });
      if (pick.height && a.x - a.w < pick.right - sr.left && a.x + a.w > pick.left - sr.left) a.y = Math.max(a.y, pick.bottom - sr.top + a.h + 5);
      a.el.style.left = a.x + 'px';
      a.el.style.top = a.y + 'px';
    });
  }
  freeTags.addEventListener('pointerover', function (e) {
    var b = e.target.closest('.free-tag'); if (b && e.pointerType === 'mouse') highlightFloor(b.getAttribute('data-floor'), { quiet: true });
  });
  freeTags.addEventListener('pointerout', function (e) { if (e.pointerType === 'mouse') clearHighlight(); });
  freeTags.addEventListener('click', function (e) {
    var b = e.target.closest('.free-tag'); if (!b) return;
    e.stopPropagation();
    focusPin = { x: e.clientX, y: e.clientY };      // no card of another apartment that happens to lie under the mouse
    goToFloor(b.getAttribute('data-floor'), { unit: b.getAttribute('data-unit') });
  });
  // the same on the floor plan: the free apartments carry their name
  function renderUnitTags(id) {
    unitTags.innerHTML = greenUnits(id).map(function (u) {
      return '<span class="unit-tag" style="left:' + u.label[0] * 100 + '%;top:' + u.label[1] * 100 + '%"><span class="free-dot"></span>' + esc(shortName(u)) + '</span>';
    }).join('');
  }

  /* ---------------- floor tabs and pickers ---------------- */
  // a green dot next to a floor with something free
  function freeDot(id) { var n = greenAt(id).length; return n ? '<i class="free-dot" role="img" aria-label="' + esc(t(n === 1 ? 'free.tag' : 'free.tag.other', { n: n })) + '"></i>' : ''; }
  function renderTabs() {
    var nav = $('#floorTabs');
    nav.setAttribute('aria-label', t('nav.floors'));
    nav.innerHTML = floorsAscending.map(function (f) {
      return '<button type="button" data-floor="' + f.id + '"' + (state.floor === f.id ? ' class="is-active" aria-current="true"' : '') + '>' + esc(floorName(f.id)) + freeDot(f.id) + '</button>';
    }).join('');
  }
  $('#floorTabs').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-floor]'); if (!b) return;
    goToFloor(b.getAttribute('data-floor'));
  });
  $('#floorTabs').addEventListener('pointerover', function (e) {
    var b = e.target.closest('button[data-floor]');
    if (b && e.pointerType === 'mouse') highlightFloor(b.getAttribute('data-floor'));
  });
  $('#floorTabs').addEventListener('pointerout', function (e) {
    if (e.pointerType === 'mouse' && state.mode === 'street') clearHighlight();
  });
  $('#floorTabs').addEventListener('focusin', function (e) {
    var b = e.target.closest('button[data-floor]');
    if (b) highlightFloor(b.getAttribute('data-floor'));
  });
  $('#floorTabs').addEventListener('focusout', function () { if (state.mode === 'street') clearHighlight(); });

  function pickerItems() {
    return D.floors.map(function (f) {
      return '<li><button type="button" data-floor="' + f.id + '"' + (state.floor === f.id ? ' aria-current="true"' : '') + '>' + esc(floorName(f.id)) + freeDot(f.id) +
        '<span>' + esc(floorCount(f.id)) + '</span></button></li>';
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

  /* ---------------- fly-in videos ---------------- */
  // They come in quietly once the page is open (../assets/js/floor-videos.js). One that isn't completely in yet is left out.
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
  // gets a fly-in ready before it is needed: it goes to the front of the line, and into a clip as soon as it is in
  var wanted = null;
  function prepare(f, back) {
    if (reduced()) return;
    var src = null;
    FloorVideos.choose().then(function () { src = wanted = flySrc(f, back); return FloorVideos.first(src); }).then(function (file) {
      if (!file || wanted !== src || state.mode === 'moving') return;
      if (clips.some(function (v) { return v.getAttribute('src') === file; })) return;
      var v = clips.filter(function (c) { return c !== visibleClip(); })[0];
      if (v) loadClip(v, file);
    });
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
    if (!cutaway.classList.contains('is-hidden')) cutaway.classList.add('is-hidden');
  }
  function hideClips(fade) {
    clips.forEach(function (v) { v.classList.toggle('fade', !!fade); v.classList.add('is-hidden'); v.pause(); });
  }
  function setLoading(on) { transitionUi.classList.toggle('is-loading', on); }

  // without the animation: the picture fades into the plan, or the plan into the picture
  function goStraight(my, land) {
    var skip = $('#skipBtn'), old = null;
    // from one plan to another: the first one lies on top and fades away
    if (state.floor && !cutaway.classList.contains('is-hidden') && cutaway.getAttribute('src') !== imgSrc(floorsById[state.floor].cutaway)) {
      old = cutaway.cloneNode(false); old.removeAttribute('id'); cutaway.parentNode.insertBefore(old, cutaway.nextSibling);
      (cutaway.decode ? preloadImage(imgSrc(floorsById[state.floor].cutaway)).decode().catch(function () {}) : wait(300)).then(function () { return wait(60); }).then(function () { old.classList.add('is-hidden'); return wait(450); }).then(function () { old.remove(); });
    }
    transitionUi.hidden = true;
    // only when the plan itself is still on its way: the small turning circle
    var slow = setTimeout(function () { if (my === seqId) { skip.hidden = true; transitionUi.hidden = false; setLoading(true); } }, 900);
    return Promise.resolve(land(my)).then(function () { clearTimeout(slow); if (my === seqId) { setLoading(false); skip.hidden = false; } });
  }
  function runSequence(srcs, land) {
    var my = ++seqId;
    skipping = false;
    setMode('moving');
    floorUi.hidden = true; unitCard.hidden = true; floorCard.hidden = true;
    clearShapes();
    var files = srcs.map(FloorVideos.src);
    if (reduced() || !files.every(Boolean)) return goStraight(my, land);
    $('#skipBtn').hidden = false; setLoading(false);
    transitionUi.hidden = false;
    var i = 0;
    var fromStreet = !visibleClip() && cutaway.classList.contains('is-hidden');
    var v = clipFor(files[0]);
    function step() {
      if (my !== seqId) return Promise.resolve();
      if (skipping || i >= files.length) return land(my);
      var ready = v.readyState >= 3 ? Promise.resolve() : waitEvent(v, ['canplay', 'error'], 1500);      // the file is in: this only takes a moment
      return ready.then(function () {
        if (my !== seqId) return;
        if (v.error) FloorVideos.plain();
        if (skipping || v.error || v.readyState < 2) return land(my);
        try { v.currentTime = 0; } catch (e) { /* not seekable yet */ }
        v.playbackRate = 1;   // the fly-ins are already cut to 2.4 s
        var p = v.play();
        return Promise.resolve(p).then(function () { return firstFrame(v); }).then(function () {
          if (my !== seqId) return;
          reveal(v, i === 0 && fromStreet);
          var next = files[i + 1];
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
  $('#skipBtn').addEventListener('click', function () { skipping = true; releaseWaiters(); });

  function preloadImage(src) { var im = new Image(); im.decoding = 'async'; im.src = src; return im; }
  // once the page is open: the plans, and after them the fly-ins, first the ones of the floors with something free
  function loadFloors() {
    if (saveData()) return;
    var first = D.floors.slice().sort(function (a, b) { return (greenAt(b.id).length ? 1 : 0) - (greenAt(a.id).length ? 1 : 0); });
    first.forEach(function (f) { preloadImage(imgSrc(f.cutaway)); });
    if (!reduced()) FloorVideos.choose().then(function () { FloorVideos.load(first.map(function (f) { return flySrc(f); })); });
  }

  // Floors are chosen on the aerial view at the top of the page. From further down, go back up first.
  function goToFloor(id, opts) {
    opts = opts || {};
    if (!floorsById[id]) return Promise.resolve();
    closePickers();
    if (state.mode === 'moving') return Promise.resolve();
    if (state.mode === 'floor' && state.floor === id) { if (opts.unit) focusUnit(opts.unit); return Promise.resolve(); }
    if (state.mode === 'street' && !atTop()) return jumpToTop().then(function () { return goToFloor(id, opts); });
    var f = floorsById[id];
    preloadImage(imgSrc(f.cutaway));
    var srcs = [];
    var ready = Promise.resolve();
    if (state.mode === 'floor') {
      srcs.push(flySrc(floorsById[state.floor], true));
      ready = recentre();
    } else {
      floorCard.hidden = true;
      clearHighlight(0);
      lockScroll(true);
    }
    srcs.push(flySrc(f));
    state.floor = id;
    renderTabs();
    return ready.then(function () { return runSequence(srcs, function (my) { return landFloor(id, my, opts); }); });
  }
  function goToStreet() {
    if (state.mode !== 'floor') return Promise.resolve();
    var srcs = [flySrc(floorsById[state.floor], true)];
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
    var decoded = cutaway.decode ? cutaway.decode().catch(function () {}) : Promise.resolve();
    return decoded.then(function () {
      if (my !== seqId) return;
      pan = 0; layoutCutaway();
      cutaway.classList.remove('is-hidden');
      return wait(reduced() ? 0 : 420);
    }).then(function () {
      if (my !== seqId) return;
      hideClips(false);
      transitionUi.hidden = true;
      setMode('floor');
      renderFloorUi(id);
      renderShapes(id);
      prepare(f, true);
      if (opts && opts.unit) focusUnit(opts.unit);
      else { $('#floorTitle').focus({ preventScroll: true }); showGreen(id); }
    });
  }
  function landStreet(my) {
    if (my !== seqId) return;
    cutaway.classList.add('is-hidden');
    hideClips(true);
    transitionUi.hidden = true;
    floorUi.hidden = true;
    clearShapes();
    $('#floorTitle').textContent = '';
    setMode('street');
    lockScroll(false);
    onScroll();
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
    [cutaway, shapesSvg, unitTags].forEach(function (el) {
      el.style.left = cutRect.x + 'px';
      el.style.top = cutRect.y + 'px';
      el.style.width = w + 'px';
      el.style.height = h + 'px';
    });
    shapesSvg.classList.toggle('hide-numbers', w < 1150);
    hideSpotTip();
    if (!unitCard.hidden && state.activeUnit) positionUnitCard(unitsByCode[state.activeUnit]);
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
    var count = floorCount(id);
    $('#floorTitle').textContent = floorName(id) + ' · ' + count;
    $('#pickerFloor').textContent = floorName(id);
    $('#pickerCount').textContent = count;
    $('#pickerBtn').setAttribute('aria-label', t('floor.choose') + ': ' + floorName(id));
    $('#floorPlan').href = 'pdf/' + D.floorPlans[id];
    showHint(t((id === SPOT_FLOOR ? 'floor.hint.garage' : 'floor.hint') + (canHover() ? '' : '.touch')));
    floorUi.hidden = false;
  }
  // the hint shows briefly above the bar, then gets out of the way of the plan
  var hintTimer = 0;
  function showHint(text) {
    var h = $('#floorHint');
    h.textContent = text;
    h.classList.add('is-on');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(hideHint, 4500);
  }
  function hideHint() { clearTimeout(hintTimer); $('#floorHint').classList.remove('is-on'); }

  /* apartment outlines on the cut-away */
  function clearShapes() { $$('.unit, .spots', shapesSvg).forEach(function (g) { g.parentNode.removeChild(g); }); unitTags.innerHTML = ''; hideSpotTip(); }
  function renderShapes(id) {
    clearShapes();
    unitsByFloor[id].forEach(function (u, i) {
      var g = document.createElementNS(NS, 'g');
      var s = statusOf(u.code);
      g.setAttribute('class', 'unit' + (s ? ' status-' + toneOf(u.code) : '') + (state.activeUnit === u.code ? ' is-active' : ''));
      g.setAttribute('data-code', u.code);
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', t('unit.apartment') + ' ' + unitCode(u) + ', ' + fmtSize(u.size) + ', ' + sideLabel(u) + (s ? ', ' + statusText(u.code) : ''));
      g.style.animationDelay = (i * 80) + 'ms';
      var p = document.createElementNS(NS, 'polygon');
      p.setAttribute('points', u.shape);
      g.appendChild(p);
      shapesSvg.appendChild(g);
    });
    renderUnitTags(id);
    shapesSvg.setAttribute('aria-label', t('floor.shapes'));
    if (id === SPOT_FLOOR) renderSpots();
  }
  function shapeFor(code) { return shapesSvg.querySelector('.unit[data-code="' + code + '"]'); }
  function unitOf(el) { var g = el && el.closest && el.closest('.unit'); return g ? unitsByCode[g.getAttribute('data-code')] : null; }

  var unitHideTimer = 0;
  var unitHoverTimer = 0;
  var dragMoved = false;
  // where the mouse was when an apartment was opened from somewhere else: its card stays until the mouse really moves
  var pointerAt = { x: 0, y: 0 }, focusPin = null;
  document.addEventListener('pointermove', function (e) { pointerAt.x = e.clientX; pointerAt.y = e.clientY; }, { passive: true });
  function pinned(e) {
    if (!focusPin) return false;
    if (Math.abs(e.clientX - focusPin.x) + Math.abs(e.clientY - focusPin.y) < 6) return true;
    focusPin = null;
    return false;
  }
  shapesSvg.addEventListener('pointerover', function (e) {
    var u = unitOf(e.target); if (!u || e.pointerType !== 'mouse' || state.mode !== 'floor' || pinned(e)) return;
    clearTimeout(unitHideTimer); clearTimeout(unitHoverTimer);
    if (unitCard.hidden || !state.activeUnit) { showUnitCard(u, false); return; }
    if (state.activeUnit === u.code) return;
    // a short pause, so the pointer can cross a neighbour on its way to the open card
    unitHoverTimer = setTimeout(function () { showUnitCard(u, false); }, 90);
  });
  shapesSvg.addEventListener('pointermove', function (e) {
    if (!focusPin || e.pointerType !== 'mouse' || pinned(e)) return;
    var u = unitOf(e.target); if (u && state.activeUnit !== u.code && state.mode === 'floor') showUnitCard(u, false);
  });
  shapesSvg.addEventListener('pointerout', function (e) {
    if (e.pointerType !== 'mouse' || !unitOf(e.target) || pinned(e)) return;
    if (unitOf(e.relatedTarget)) return;
    clearTimeout(unitHoverTimer);
    hideUnitCardSoon();
  });
  // keyboard focus shows the card; a tap or click also focuses the outline, and is handled by the click below
  var lastPointer = 0;
  shapesSvg.addEventListener('pointerdown', function () { lastPointer = performance.now(); });
  shapesSvg.addEventListener('focusin', function (e) {
    if (performance.now() - lastPointer < 800) return;
    var u = unitOf(e.target); if (u) showUnitCard(u, false);
  });
  shapesSvg.addEventListener('click', function (e) {
    var u = unitOf(e.target); if (!u || dragMoved) return;
    if (!canHover() && state.activeUnit !== u.code) { showUnitCard(u, true); return; }
    openInterior(u, anchorRect(u));
  });
  shapesSvg.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var u = unitOf(e.target); if (!u) return;
    e.preventDefault();
    openInterior(u, anchorRect(u));
  });
  unitCard.addEventListener('pointerenter', function () { clearTimeout(unitHideTimer); clearTimeout(unitHoverTimer); });
  unitCard.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !unitOf(e.relatedTarget) && !pinned(e)) hideUnitCardSoon(); });
  unitCard.addEventListener('click', function (e) {
    var go = e.target.closest('[data-inside]');
    if (go) { var u = unitsByCode[go.getAttribute('data-inside')]; openInterior(u, anchorRect(u)); }
    if (e.target.closest('[data-close-card]')) hideUnitCard();
  });
  function hideUnitCardSoon() { clearTimeout(unitHideTimer); unitHideTimer = setTimeout(hideUnitCard, 220); }
  function hideUnitCard() {
    clearTimeout(unitHoverTimer);
    unitCard.hidden = true; state.activeUnit = null;
    $$('.unit', shapesSvg).forEach(function (g) { g.classList.remove('is-active'); });
  }
  function closeAllCards() { hideUnitCard(); hideSpotTip(); clearHighlight(0); closePickers(); }
  function unitFacts(u) {
    var a = state.availability[u.code] || {};
    var rows = '<div><dt>' + esc(t('unit.size')) + '</dt><dd>' + fmtSize(u.size) + '</dd></div>' +
      '<div><dt>' + esc(t('unit.floor')) + '</dt><dd>' + esc(floorName(u.floor)) + '</dd></div>';
    if (a.rent) rows += '<div><dt>' + esc(t('apts.col.rent')) + '</dt><dd>' + esc(rentText(a)) + '</dd></div>';
    return rows;
  }
  function showUnitCard(u, touch) {
    clearTimeout(unitHoverTimer);
    hideHint();
    state.activeUnit = u.code;
    $$('.unit', shapesSvg).forEach(function (g) { g.classList.toggle('is-active', g.getAttribute('data-code') === u.code); });
    unitCard.innerHTML =
      '<div class="card-head"><span class="card-count">' + esc(t('unit.block', { block: u.block })) + ' · ' + esc(sideLabel(u)) + '</span>' + statusChip(u.code) + '</div>' +
      '<p class="card-title">' + esc(unitCode(u)) + '</p>' +
      '<dl class="unit-rows">' + unitFacts(u) + '</dl>' +
      '<div class="unit-actions">' +
        '<button type="button" class="btn btn-gold" data-inside="' + esc(u.code) + '">' + esc(t('unit.stepInside')) + ' →</button>' +
        (touch ? '<button type="button" class="btn btn-ghost" data-book data-unit="' + esc(u.code) + '">' + esc(t('book')) + '</button>' +
          '<button type="button" class="btn btn-ghost btn-small" data-close-card>' + esc(t('interior.close')) + '</button>' : '') +
      '</div>';
    unitCard.hidden = false;
    positionUnitCard(u);
    preloadImage(imgSrc(D.media.interiors[u.interiors[0]]));
  }
  // where a unit's label point is, in scene pixels
  function labelPoint(u) { return { x: cutRect.x + u.label[0] * cutRect.w, y: cutRect.y + u.label[1] * cutRect.h }; }
  function anchorRect(u) {
    var sr = scene.getBoundingClientRect(), p = labelPoint(u);
    return { left: sr.left + p.x, top: sr.top + p.y, width: 0, height: 0 };
  }
  // The card sits beside the apartment, on the side facing the middle of the screen, so the outline stays visible.
  function positionUnitCard(u) {
    if (!u || unitCard.hidden) return;
    var W = scene.clientWidth;
    var cw = unitCard.offsetWidth, ch = unitCard.offsetHeight;
    var k = cutRect.w / 2560;
    var bx0 = cutRect.x + u.box.x0 * k, bx1 = cutRect.x + u.box.x1 * k;
    var p = labelPoint(u);
    var minTop = headerH() + 10;
    var bar = $('.floor-bar');
    var maxBottom = bar && !floorUi.hidden ? bar.getBoundingClientRect().top - scene.getBoundingClientRect().top - 12 : scene.clientHeight - 12;
    var gap = 18, edge = 16;
    var fits = {
      right: bx1 + gap + cw <= W - edge,
      left: bx0 - gap - cw >= edge
    };
    var prefer = (bx0 + bx1) / 2 < W / 2 ? 'right' : 'left';
    var side = fits[prefer] ? prefer : (fits[prefer === 'right' ? 'left' : 'right'] ? (prefer === 'right' ? 'left' : 'right') : null);
    var left, top;
    if (side) {
      left = side === 'right' ? bx1 + gap : bx0 - gap - cw;
      top = clamp(p.y - ch / 2, minTop, Math.max(minTop, maxBottom - ch));
    } else {
      left = clamp(p.x - cw / 2, edge, W - cw - edge);
      top = p.y - 30 - ch;
      if (top < minTop) top = Math.min(p.y + 30, maxBottom - ch);
      top = Math.max(minTop, top);
    }
    unitCard.style.left = left + 'px';
    unitCard.style.top = top + 'px';
  }
  // a floor that is wider than the screen opens on what is free
  function showGreen(id) {
    var us = greenAt(id); if (cutRect.maxPan <= 0 || !us.length) return false;
    // the garage on a laptop: when the free spaces are in view already, the picture stays as it is, with every space on the screen
    if (id === SPOT_FLOOR && us.every(function (u) { var x = cutRect.x + u.label[0] * cutRect.w; return x > 90 && x < stage.clientWidth - 90; })) return false;
    var x0 = Math.min.apply(null, us.map(function (u) { return u.label[0]; })), x1 = Math.max.apply(null, us.map(function (u) { return u.label[0]; }));
    var x = (x1 - x0) * cutRect.w < stage.clientWidth * 0.7 ? (x0 + x1) / 2 : us.slice().sort(function (a, b) { return Math.abs(a.label[0] - 0.5) - Math.abs(b.label[0] - 0.5); })[0].label[0];
    var target = clamp(cutRect.w * (0.5 - x), -cutRect.maxPan, cutRect.maxPan);
    setTimeout(function () { if (state.mode === 'floor' && state.floor === id && !state.activeUnit) { pan = target; layoutCutaway(); } }, reduced() ? 0 : 250);
    return true;
  }
  function focusUnit(code) {
    var g = shapeFor(code); if (!g) return;
    var u = unitsByCode[code];
    if (cutRect.maxPan > 0) { pan = clamp(cutRect.w * (0.5 - u.label[0]), -cutRect.maxPan, cutRect.maxPan); layoutCutaway(); }
    focusPin = { x: pointerAt.x, y: pointerAt.y };
    showUnitCard(u, !canHover());
    g.focus({ preventScroll: true });
  }

  /* ---------------- the parking spaces in the garage ---------------- */
  // P01 to P22, drawn over the picture (`spots` in data.js) with the status of the live list. They look and work like the garages on the
  // S-Park page: green = free now or within three months, a click opens the viewing form; grey = rented. A space that isn't in the list,
  // or every space when the list can't be read, only shows its number.
  var spotTip = $('#spotTip'), spotTimer = 0, hotSpot = null;
  function spotTone(id) { var s = state.spots[id]; return !s ? 'unknown' : s.green === true ? 'free' : 'rented'; }
  function isFreeSpot(id) { return spotTone(id) === 'free'; }
  function spotName(id) { return t('spot.name', { id: id }); }
  function spotFreeText(id) { var day = state.spots[id].availableFrom; return day ? t('spot.from', { date: fmtDate(day) }) : t('spot.free'); }
  function spotPrice(id) { var r = state.spots[id].rent; return r ? t('rent.month', { rent: money(r) }) : ''; }
  function svgEl(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    parent.appendChild(e);
    return e;
  }
  function renderSpots() {
    var free = spotIds.filter(isFreeSpot), all = svgEl('g', { 'class': 'spots' }, shapesSvg);
    // the free ones last: their line lies over the lines of the spaces beside them
    spotIds.filter(function (id) { return !isFreeSpot(id); }).concat(free).forEach(function (id) {
      var g = svgEl('g', { 'class': 'spot is-' + spotTone(id), 'data-spot': id }, all);
      svgEl('polygon', { points: D.spots[id].shape }, g);
      if (!isFreeSpot(id)) return;
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', [spotName(id), spotPrice(id), spotFreeText(id)].filter(Boolean).join(', ') + '. ' + t('book'));
    });
    svgEl('polygon', { 'class': 'spot-line', points: '' }, all);
    var numbers = svgEl('g', { 'class': 'spot-numbers', 'aria-hidden': 'true' }, all);
    spotIds.forEach(function (id) {
      svgEl('text', { x: D.spots[id].label[0], y: D.spots[id].label[1], 'class': isFreeSpot(id) ? 'is-free' : '' }, numbers).textContent = id;
    });
    shapesSvg.setAttribute('aria-label', floorCount(SPOT_FLOOR) + (free.length ? ', ' + t(free.length === 1 ? 'free.tag' : 'free.tag.other', { n: free.length }) : ''));
  }
  function spotOf(el) { var g = el && el.closest && el.closest('.spot'); return g ? g.getAttribute('data-spot') : null; }
  function setHotSpot(id) {
    if (hotSpot === id) return;
    hotSpot = id;
    $$('.spot', shapesSvg).forEach(function (g) { g.classList.toggle('is-hot', g.getAttribute('data-spot') === id); });
    var line = $('.spot-line', shapesSvg); if (!line) return;
    line.setAttribute('points', id ? D.spots[id].shape : '');
    line.setAttribute('class', 'spot-line' + (id ? ' is-' + spotTone(id) : ''));
  }
  function spotTipHTML(id) {
    var name = '<b>' + esc(spotName(id)) + '</b>', tone = spotTone(id);
    if (tone === 'unknown') return name;
    if (tone === 'rented') return name + ' · <span class="st">' + esc(t('spot.rented')) + '</span>' +
      (state.spots[id].availableFrom ? '<span class="from">' + esc(spotFreeText(id)) + '</span>' : '');      // no price for a rented space
    return name + (spotPrice(id) ? ' · ' + esc(spotPrice(id)) : '') + ' · <span class="st free">' + esc(spotFreeText(id)) + '</span>' +
      '<span class="cta">' + esc(t(canHover() ? 'spot.click' : 'spot.tap')) + '</span>';
  }
  // above the point x, y of the screen; under it when there is no room below the header
  function showSpotTip(id, x, y) {
    clearTimeout(spotTimer);
    hideHint();
    if (hotSpot !== id || !spotTip.classList.contains('is-on')) spotTip.innerHTML = spotTipHTML(id);
    var r = scene.getBoundingClientRect(), half = spotTip.offsetWidth / 2 + 10, h = spotTip.offsetHeight + 14;
    var under = y - r.top - h < headerH() + 4;
    spotTip.style.left = clamp(x - r.left, half, Math.max(half, r.width - half)) + 'px';
    spotTip.style.top = (y - r.top + (under ? h + 22 : 0)) + 'px';
    spotTip.classList.add('is-on');
    setHotSpot(id);
  }
  function showSpotTipAtSpot(id) {
    var b = shapesSvg.querySelector('.spot[data-spot="' + id + '"] polygon').getBoundingClientRect();
    showSpotTip(id, b.left + b.width / 2, b.top + b.height * 0.25);
  }
  function hideSpotTip() { clearTimeout(spotTimer); spotTip.classList.remove('is-on'); setHotSpot(null); }
  shapesSvg.addEventListener('pointermove', function (e) {
    var id = spotOf(e.target); if (!id || e.pointerType === 'touch' || state.mode !== 'floor') return;
    if (dragMoved) hideSpotTip(); else showSpotTip(id, e.clientX, e.clientY);
  });
  shapesSvg.addEventListener('pointerout', function (e) {
    if (e.pointerType !== 'touch' && spotOf(e.target) && !spotOf(e.relatedTarget)) hideSpotTip();
  });
  shapesSvg.addEventListener('click', function (e) {
    var id = spotOf(e.target); if (!id || dragMoved || state.mode !== 'floor') return;
    if (isFreeSpot(id)) { hideSpotTip(); openBooking(id); return; }
    if (canHover() && e.pointerType !== 'touch') return;
    showSpotTipAtSpot(id);                          // a tap: the label of a rented space for a moment
    spotTimer = setTimeout(hideSpotTip, 2600);
  });
  stage.addEventListener('click', function (e) { if (!spotOf(e.target)) hideSpotTip(); });
  // with the keyboard: Tab goes from one free space to the next, Enter opens the form
  shapesSvg.addEventListener('focusin', function (e) {
    var id = spotOf(e.target); if (id && performance.now() - lastPointer > 800) showSpotTipAtSpot(id);
  });
  shapesSvg.addEventListener('focusout', function (e) { if (spotOf(e.target)) hideSpotTip(); });
  shapesSvg.addEventListener('keydown', function (e) {
    var id = spotOf(e.target); if (!id || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    hideSpotTip();
    openBooking(id);
  });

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
      cutaway.classList.add('is-panning'); shapesSvg.classList.add('is-panning');
      pan = startPan + dx;
      layoutCutaway();
    });
    function end(e) {
      if (id !== e.pointerId) return;
      id = null;
      cutaway.classList.remove('is-panning'); shapesSvg.classList.remove('is-panning');
      setTimeout(function () { dragMoved = false; }, 50);
    }
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
  })();

  $('#backBtn').addEventListener('click', function () { goToStreet(); });
  $('#panLeft').addEventListener('click', function () { hideUnitCard(); panFloor(1); });
  $('#panRight').addEventListener('click', function () { hideUnitCard(); panFloor(-1); });

  /* ---------------- availability and rents (the live list, through availability.js) ---------------- */
  function statusOf(code) { var a = state.availability[code]; return a && a.status ? a.status : null; }
  // The colour of a status. available = green: free now, or within three months. later = amber: free on a day further away.
  function toneOf(code) { var a = state.availability[code], s = statusOf(code); return s === 'available' && a.green === false ? 'later' : s; }
  // "Available", or "Available from 1 February 2027" as long as that day hasn't come
  function statusText(code) {
    var a = state.availability[code];
    return a.status === 'available' && a.availableFrom ? t('availableFrom', { date: fmtDate(a.availableFrom) }) : t('status.' + a.status);
  }
  // whole amounts without decimals, others with two; never rounded to whole euros
  function money(v) { return num(v, Math.round(v * 100) % 100 ? 2 : 0); }
  // "€ 725 / month + € 65 costs"
  function rentText(a) { return t('rent.month', { rent: money(a.rent) }) + (a.costs ? ' ' + t('rent.costs', { costs: money(a.costs) }) : ''); }
  function statusChip(code, compact) {
    var s = statusOf(code); if (!s) return '';
    return ' <span class="status-chip status-' + esc(toneOf(code)) + '"' + (compact ? ' title="' + esc(statusText(code)) + '"' : '') + '>' + (compact ? '' : esc(statusText(code))) + '</span>';
  }
  function fmtDate(iso) {
    var d = new Date(String(iso).slice(0, 10) + 'T12:00:00'); if (isNaN(d)) return iso;
    var s = new Intl.DateTimeFormat(state.lang === 'en' ? 'en-GB' : state.lang, { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    return state.lang === 'fr' ? s.replace(/^1 /, '1er ') : s;
  }

  /* ---------------- interior viewer ---------------- */
  var dlg = $('#interior');
  var pano = $('#pano');
  var panoImg = $('#panoImg');
  var panoState = { x: 0, min: 0, w: 0, h: 0, top: 0, v: 0, raf: 0, unit: null, room: null };
  var PANO_RATIO = 6122 / 2624;

  function renderInteriorFacts() {
    var u = panoState.unit, a = state.availability[u.code] || {};
    $('#interiorFacts').innerHTML = '<span>' + fmtSize(u.size) + '</span><span>' + esc(sideLabel(u)) + '</span>' +
      (statusOf(u.code) ? statusChip(u.code) : '') + (a.rent ? '<span>' + esc(rentText(a)) + '</span>' : '');
  }
  function openInterior(u, origin) {
    hideUnitCard();
    panoState.unit = u;
    var room = u.interiors[0];
    $('#interiorEyebrow').textContent = floorName(u.floor) + ' · ' + t('unit.block', { block: u.block });
    $('#interiorTitle').textContent = unitCode(u);
    renderInteriorFacts();
    $('#interiorPlan').href = 'pdf/' + u.pdf;
    $('#interiorBook').setAttribute('data-unit', u.code);
    renderRooms(u, room);
    var r = origin || { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    var ox = r.left + r.width / 2, oy = r.top + r.height / 2;
    dlg.style.setProperty('--ox', ox + 'px');
    dlg.style.setProperty('--oy', oy + 'px');
    dlg.classList.remove('is-open', 'is-closing');
    dlg.style.transition = 'none'; panoImg.style.transition = 'none';
    var src = imgSrc(D.media.interiors[room]);
    panoImg.alt = t('room.' + room) + ' – ' + unitCode(u);
    var loaded = setPanoSrc(src);
    dlg.showModal();
    layoutPano(true);
    panoImg.style.transformOrigin = (ox - panoState.x) + 'px ' + (oy - panoState.top) + 'px';
    void dlg.offsetWidth;
    dlg.style.transition = ''; panoImg.style.transition = '';
    Promise.race([loaded, wait(700)]).then(function () {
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
        panoImg.alt = t('room.' + room) + ' – ' + unitCode(panoState.unit);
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
      var g = panoState.unit && shapeFor(panoState.unit.code);
      if (g) g.focus({ preventScroll: true });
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
        return '<option value="' + esc(u.code) + '">' + esc(unitCode(u)) + ' · ' + fmtSize(u.size) + '</option>';
      }).join('') + '</optgroup>';
    }).join('') + spotOptions();
    select.value = keep;
    if (select.selectedIndex < 0) select.selectedIndex = 0;      // a parking space that is no longer free
    askPeople();
  }
  // only the parking spaces that are free
  function spotOptions() {
    var free = spotIds.filter(isFreeSpot);
    return !free.length ? '' : '<optgroup label="' + esc(t('form.spots')) + '">' + free.map(function (id) {
      return '<option value="' + esc(id) + '">' + esc([id, spotPrice(id), spotFreeText(id)].filter(Boolean).join(' · ')) + '</option>';
    }).join('') + '</optgroup>';
  }
  // a parking space has no question about adults and children
  function askPeople() { window.VisitForm.people(!D.spots[select.value]); }
  select.addEventListener('change', askPeople);
  function openBooking(code) {
    fillApartmentSelect();
    select.value = code && (unitsByCode[code] || isFreeSpot(code)) ? code : (select.value || '');
    askPeople();
    window.VisitForm.show(state.lang);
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
    ['f-name', 'f-email', 'f-phone'].forEach(function (id) {
      var el = $('#' + id);
      var ok = el.value.trim() && el.checkValidity();
      if (id === 'f-phone') ok = ok && el.value.replace(/\D/g, '').length >= 8;   // enough digits to call back
      el.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok) bad.push(el);
    });
    var when = window.VisitForm.check();
    if (bad.length) { status.textContent = t('form.invalid'); bad[0].focus(); return; }
    if (!when) { status.textContent = t('form.moments.missing'); $('#f-day1').focus(); return; }
    var btn = $('#formSubmit');
    btn.disabled = true; btn.textContent = t('form.sending'); status.textContent = '';
    // first to our own script; when that doesn't answer or can't take it, the same request goes to Formspree
    var backup = function () {
      return fetch(C.formEndpoint, { method: 'POST', body: window.VisitForm.data(form), headers: { Accept: 'application/json' } })
        .then(function (res) {
          if (res.ok) return true;
          return res.json().then(function (j) { throw new Error((j && j.errors && j.errors.map(function (x) { return x.message; }).join(' ')) || 'error'); });
        });
    };
    var fields = {
      action: 'visit', property: 'lago-maggiore', unit: select.value,
      name: $('#f-name').value.trim(), email: $('#f-email').value.trim(), phone: $('#f-phone').value.trim(),
      lang: state.lang, _gotcha: $('#f-gotcha').value
    };
    window.VisitForm.add(fields);
    if ($('#f-news').checked) fields.news = '1';
    (window.LiveList ? window.LiveList.post(fields) : Promise.resolve({ ok: false })).then(function (answer) {
      if (answer.ok) return true;
      if (answer.error === 'fields') throw new Error('fields');
      return backup();
    })
      .then(function () {
        form.reset(); askPeople(); form.hidden = true; $('#bookingDone').hidden = false; $('#bookingDoneClose').focus();
      })
      .catch(function (e) { status.textContent = t(e.message === 'fields' ? 'form.invalid' : 'form.error'); })
      .then(function () { btn.disabled = false; btn.textContent = t('form.send'); });
  });

  /* ---------------- apartments table ---------------- */
  // Energy: the label, the score, (in Wallonia) the total, the number of the certificate and its PDF.
  // Wide screens show it in a column, smaller ones on a line of its own under the row.
  function epcHtml(e, name) {
    return '<span class="epc">' +
      '<span class="epc-values"><span class="epc-label" data-label="' + esc(e.label) + '"><span class="sr-only">' + esc(t('epc.label')) + ' </span>' + esc(e.label) + '</span>' +
      '<span class="epc-score">' + esc(t('epc.score', { n: num(e.score, 0) })) + '</span>' +
      (e.total ? '<span class="epc-total">' + esc(t('epc.total', { n: num(e.total, 0) })) + '</span>' : '') + '</span>' +
      '<span class="epc-cert"><span class="epc-nr">' + esc(t('epc.nr')) + ' ' + esc(e.nr) + '</span>' +
      (e.pdf ? '<a href="epc/' + esc(e.pdf) + '" target="_blank" rel="noopener" aria-label="' + esc(t('epc.open', { name: name })) + '">PDF</a>' : '') + '</span></span>';
  }
  function renderTable() {
    var anyStatus = D.units.some(function (u) { return statusOf(u.code); });
    var anyEpc = D.units.some(function (u) { return u.epc; });
    var cols = 5 + (anyStatus ? 1 : 0) + (anyEpc ? 1 : 0);
    var html = '<table class="units-table' + (anyStatus ? ' has-status' : '') + '"><thead><tr>' +
      '<th scope="col">' + esc(t('apts.col.unit')) + '</th>' +
      '<th scope="col" class="c-side">' + esc(t('apts.col.side')) + '</th>' +
      '<th scope="col" class="num">' + esc(t('apts.col.size')) + '</th>' +
      (anyStatus ? '<th scope="col" class="c-status">' + esc(t('apts.col.status')) + '</th>' : '') +
      (anyEpc ? '<th scope="col" class="c-epc">' + esc(t('epc.col')) + '</th>' : '') +
      '<th scope="col">' + esc(t('apts.col.plan')) + '</th>' +
      '<th scope="col" class="actions"><span class="sr-only">' + esc(t('apts.col.actions')) + '</span></th>' +
      '</tr></thead><tbody>';
    floorsAscending.forEach(function (f) {
      var units = unitsByFloor[f.id]; if (!units.length) return;
      html += '<tr class="group"><td colspan="' + cols + '">' + esc(floorName(f.id)) + '</td></tr>';
      units.forEach(function (u) {
        var a = state.availability[u.code] || {}, live = statusChip(u.code) + (a.rent ? '<span class="row-rent">' + esc(rentText(a)) + '</span>' : '');
        html += '<tr class="' + (u.epc ? 'has-epc ' : '') + (live ? 'has-live' : '') + '">' +
          '<th scope="row" class="code">' + esc(unitCode(u)) + '</th>' +
          '<td class="c-side">' + esc(sideLabel(u)) + '</td>' +
          '<td class="num">' + fmtSize(u.size) + '</td>' +
          (anyStatus ? '<td class="c-status">' + live + '</td>' : '') +
          (anyEpc ? '<td class="c-epc">' + (u.epc ? epcHtml(u.epc, unitCode(u)) : '') + '</td>' : '') +
          '<td><a href="pdf/' + esc(u.pdf) + '" target="_blank" rel="noopener">PDF</a></td>' +
          '<td class="actions"><button type="button" class="btn btn-ghost explore-btn" data-show="' + esc(u.code) + '">' + esc(t('unit.explore')) + '</button>' +
          '<button type="button" class="btn btn-outline" data-book data-unit="' + esc(u.code) + '">' + esc(t('book.short')) + '</button></td>' +
          '</tr>' +
          (live ? '<tr class="live-row"><td colspan="' + cols + '">' + live + '</td></tr>' : '') +
          (u.epc ? '<tr class="epc-row"><td colspan="' + cols + '"><span class="epc-name">' + esc(t('epc.col')) + '</span>' + epcHtml(u.epc, unitCode(u)) + '</td></tr>' : '');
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
    goToFloor(u.floor, { unit: u.code });
  });

  /* ---------------- stats ---------------- */
  function renderStats() {
    var sizes = D.units.map(function (u) { return u.size; });
    $('#statUnits').textContent = D.units.length;
    $('#statSize').textContent = Math.round(Math.min.apply(null, sizes)) + '–' + Math.round(Math.max.apply(null, sizes)) + '\u00a0m²';
    $('#statFloors').textContent = D.floors.filter(function (f) { return unitsByFloor[f.id].length; }).length;
  }

  /* ---------------- the scroll journey: aerial view -> river view (E1) -> around the building -> aerial view ---------------- */
  // The Explore videos: …-sharp.mp4 and …-light.mp4, chosen, loaded and played along with the scrolling by ../assets/js/explore-videos.js
  ExploreVideos.tick = function () { requestTick(); };
  var J = {
    sec: $('#explore'),
    descent: new ExploreVideos.Scrub($('#descentVideo'), { light: function () { return scrubSrc(D.media.descent, 'reverse-light'); }, sharp: function (size) { return scrubSrc(D.media.descent, 'reverse-sharp', size); } }),
    orbit: new ExploreVideos.Scrub($('#orbitVideo'), { light: function () { return scrubSrc(D.media.orbit, 'light'); }, sharp: function (size) { return scrubSrc(D.media.orbit, 'sharp', size); },
      poster: function () { return C.mediaRoot + '/img/' + state.time + '/' + D.media.orbit + '-poster-' + (window.innerWidth * dpr() > 1400 ? 1920 : 1280) + '.webp'; } }),
    river: $('#riverVideo'),
    riverLoading: null,
    shade: $('#journeyShade'),
    bar: $('#journeyBar'),
    captions: $$('#journeyCopy [data-from]'),
    target: 0, cur: 0, raf: 0, ops: {},
    // where each part starts and ends, as a share of the journey
    P: { descentStart: 0.03, descentEnd: 0.30, holdEnd: 0.40, orbitStart: 0.45 }
  };
  function loadRiver() {
    if (J.riverLoading) return J.riverLoading;
    J.river.poster = imgSrc(D.media.riverLoop + '-poster');
    if (reduced()) return J.riverLoading = Promise.resolve();
    J.river.preload = 'auto';
    var src = videoSrc(D.media.riverLoop);
    return J.riverLoading = Loading.get(src).then(function (b) { return URL.createObjectURL(b); }, function () { return src; })
      .then(function (url) { J.river.src = url; requestTick(); });
  }
  // one after the other, in the order they are needed; done when they can all be seen
  function loadVideos() { return ExploreVideos.load([J.descent, J.orbit], loadRiver); }
  var loadsStarted = false;
  function startLoads() {
    if (loadsStarted || gateOpen()) return;
    loadsStarted = true;
    loadVideos();
  }
  function journeyTotal() { return Math.max(1, J.sec.offsetHeight - scene.offsetHeight); }
  function journeyProgress() { return clamp((window.scrollY - J.sec.offsetTop) / journeyTotal(), 0, 1); }
  function setOp(el, key, v) {
    v = Math.round(v * 1000) / 1000;
    if (J.ops[key] === v) return;
    J.ops[key] = v;
    el.style.opacity = v;
    el.style.visibility = v > 0 ? 'visible' : 'hidden';
  }
  function renderJourney(p) {
    var P = J.P;
    var d = clamp((p - P.descentStart) / (P.descentEnd - P.descentStart), 0, 1);
    var x = clamp((p - P.holdEnd) / (P.orbitStart - P.holdEnd), 0, 1);
    var o = clamp((p - P.orbitStart) / (1 - P.orbitStart), 0, 1);
    var dReady = J.descent.ready;
    // the river view fades in at the very end of the descent (or across all of it while the descent video loads)
    var riverIn = dReady ? clamp((d - 0.93) / 0.07, 0, 1) : d;
    setOp(J.descent.v, 'descent', dReady && p > P.descentStart && x < 1 ? 1 : 0);
    setOp(J.river, 'river', x < 1 ? riverIn : 0);
    setOp(J.orbit.v, 'orbit', x);
    if (dReady && p > P.descentStart && riverIn < 1) J.descent.seek(d);
    if (x > 0) J.orbit.seek(o);
    var riverOn = riverIn > 0 && x < 1 && J.river.getAttribute('src');
    if (riverOn && J.river.paused && !document.hidden) { var pr = J.river.play(); if (pr && pr.catch) pr.catch(function () {}); }
    if (!riverOn && !J.river.paused) J.river.pause();
    J.shade.style.opacity = clamp(p / 0.03, 0, 1);
    J.bar.style.transform = 'scaleX(' + p + ')';
    J.bar.parentNode.classList.toggle('is-on', p > 0.005 && p < 0.999);
    J.captions.forEach(function (c) {
      var a = parseFloat(c.getAttribute('data-from')), b = parseFloat(c.getAttribute('data-to'));
      c.classList.toggle('is-on', p >= a && p < b);
    });
  }
  function tick() {
    J.raf = 0;
    var dd = J.target - J.cur;
    J.cur = Math.abs(dd) < 0.0004 ? J.target : J.cur + dd * (reduced() ? 1 : 0.14);
    renderJourney(J.cur);
    if (J.cur !== J.target || J.descent.busy() || J.orbit.busy()) J.raf = requestAnimationFrame(tick);
  }
  function requestTick() { if (!J.raf) J.raf = requestAnimationFrame(tick); }

  function onScroll() {
    var y = window.scrollY;
    body.classList.toggle('is-away', y > 8);
    body.classList.toggle('is-scrolled', y > J.sec.offsetTop + J.sec.offsetHeight - headerH() - 2);
    if (state.mode === 'street') { J.target = journeyProgress(); requestTick(); }
    if (y > 8 && state.hoverFloor) clearHighlight(0);
    if (y > 8) startLoads();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) J.river.pause(); else requestTick();
  });

  // jump back to the aerial view: scroll there, or fade out and back in when it is far away
  function jumpToTop() {
    if (atTop()) return Promise.resolve();
    function instant() {
      var old = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, 0);
      root.style.scrollBehavior = old;
      J.target = J.cur = 0; renderJourney(0); onScroll();
    }
    if (reduced()) { instant(); return Promise.resolve(); }
    if (window.scrollY < window.innerHeight * 1.2) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return new Promise(function (res) {
        var tries = 0;
        (function check() { if (atTop() || tries++ > 60) { instant(); res(); } else setTimeout(check, 50); })();
      });
    }
    var veil = $('#jumpVeil');
    veil.classList.add('is-on');
    return wait(260).then(function () { instant(); return wait(60); }).then(function () {
      veil.classList.remove('is-on');
      return wait(200);
    });
  }
  $('#scrollCue').addEventListener('click', function (e) {
    e.preventDefault();
    var top = J.sec.offsetTop + journeyTotal() * 0.35;
    window.scrollTo({ top: top, behavior: reduced() ? 'auto' : 'smooth' });
  });
  $('.brand').addEventListener('click', function (e) {
    if (state.mode === 'floor') { e.preventDefault(); goToStreet(); }
  });

  /* ---------------- switches: language button and time of day ---------------- */
  function renderSwitches() {
    $('#langBtn').hidden = C.languages.length < 2;
    var ts = $('#timeSwitch');
    if (C.times.length > 1) {
      ts.hidden = false;
      ts.setAttribute('role', 'group');
      ts.innerHTML = C.times.map(function (x) { return '<button type="button" data-time="' + x + '" aria-pressed="' + (x === state.time) + '">' + esc(t('time.' + x)) + '</button>'; }).join('');
    }
  }
  $('#timeSwitch').addEventListener('click', function (e) { var b = e.target.closest('[data-time]'); if (b) setTime(b.getAttribute('data-time')); });
  function swapImageTime(old, time) {
    $$('img').forEach(function (im) {
      ['src', 'srcset'].forEach(function (a) { var v = im.getAttribute(a); if (v && v.indexOf('/img/' + old + '/') > -1) im.setAttribute(a, v.split('/img/' + old + '/').join('/img/' + time + '/')); });
    });
  }
  function setTime(time) {
    if (time === state.time) return;
    var old = state.time; state.time = time; store.set('time', time);
    swapImageTime(old, time);
    clips.forEach(function (v) { v.removeAttribute('src'); v.load(); });
    if (state.floor) cutaway.setAttribute('src', imgSrc(floorsById[state.floor].cutaway));
    J.descent.reset(); J.orbit.reset();
    J.river.removeAttribute('src'); J.river.removeAttribute('poster'); J.riverLoading = null;
    loadsStarted = false; startLoads();
    renderSwitches();
  }

  /* ---------------- keyboard and resize ---------------- */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (gateOpen()) { if (gateReopened) closeGate(); return; }
    if (dlg.open || booking.open) return;
    if (!$('#pickerList').hidden || !mobileList.hidden) { closePickers(); return; }
    if (!unitCard.hidden) { hideUnitCard(); return; }
    if (state.mode === 'floor') goToStreet();
  });
  var resizeRaf = 0;
  window.addEventListener('resize', function () {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(function () {
      if (state.mode === 'floor') layoutCutaway();
      layoutFreeTags();
      if (state.hoverFloor) positionFloorCard(state.hoverFloor);
      if (dlg.open) layoutPano(false);
      onScroll();
    });
  });

  /* ---------------- start ---------------- */
  // one line in the renting section: what a parking space costs, and how many are free now
  function renderParking() {
    var kinds = ['underground', 'covered', 'outside'].filter(function (k) { return state.parking[k]; });
    $('#parkingLine').hidden = !kinds.length;
    $('#parkingLine').innerHTML = !kinds.length ? '' : '<strong>' + esc(t('parking.title')) + '</strong> ' + kinds.map(function (k) {
      var p = state.parking[k];
      return '<span>' + esc(t('parking.' + k)) + ' ' + esc(t('rent.month', { rent: money(p.rent) })) +
        (p.free ? ' (' + esc(t(p.free === 1 ? 'parking.free.one' : 'parking.free.other', { n: p.free })) + ')' : '') + '</span>';
    }).join(', ') + '.';
  }
  function renderAll() {
    renderTabs(); renderFreeTags(); renderStats(); renderParking(); renderTable(); renderSwitches(); fillApartmentSelect();
    $('#heroHint span').textContent = t(canHover() ? 'hero.hint' : 'hero.hint.touch');
    if (state.mode === 'floor' && state.floor) {
      var active = state.activeUnit;
      renderFloorUi(state.floor); renderShapes(state.floor);
      if (active && !unitCard.hidden) showUnitCard(unitsByCode[active], !canHover());
    }
    if (state.hoverFloor && !floorCard.hidden) showFloorCard(state.hoverFloor, !canHover());
  }
  function init() {
    var urlLang = (location.search.match(/[?&]lang=(\w+)/) || [])[1];
    if (urlLang && C.languages.indexOf(urlLang) < 0) urlLang = null;
    var saved = store.get('lang');
    if (saved && C.languages.indexOf(saved) < 0) saved = null;
    var lang = urlLang || saved || browserLanguage() || C.defaultLanguage;
    if (C.languages.indexOf(lang) < 0) lang = C.languages[0];
    var savedTime = store.get('time');
    if (savedTime && C.times.indexOf(savedTime) > -1 && savedTime !== state.time) {
      var old = state.time; state.time = savedTime; swapImageTime(old, savedTime);
    }
    setMode('street');
    startHero();
    state.lang = lang; dict = window.LM_I18N[lang] || window.LM_I18N.en;
    applyI18n();
    renderAll();
    if (urlLang) { store.set('lang', urlLang); session.set('langChosen', urlLang); }
    if (gateNeeded(urlLang)) openGate(false);
    else { root.classList.remove('gate-open'); gateResolve(); }
    onScroll();
    // load the scroll videos once the first view is settled and the language is chosen
    // the loading screen: 100% is the hero and all the videos of Explore
    if (Loading.on) {
      Loading.need(heroPoster.decode ? heroPoster.decode().catch(function () {}) : null);
      if (!reduced()) Loading.expect([videoSrc(D.media.riverLoop)]);
      Loading.need(loadVideos());
      Loading.start();
    }
    var pageLoaded = new Promise(function (r) { if (document.readyState === 'complete') r(); else window.addEventListener('load', r, { once: true }); });
    Promise.all([pageLoaded, gateClosed, Loading.done]).then(function () { return wait(300); }).then(loadFloors);
    Promise.all([pageLoaded, gateClosed, Loading.done]).then(function () { return wait(saveData() ? 0 : 1200); }).then(function () { if (!saveData()) startLoads(); });
    Promise.resolve(window.loadAvailability ? window.loadAvailability() : {}).then(function (data) {
      if (!data || !Object.keys(data).length) return;
      state.availability = data;
      renderAll();
      if (panoState.unit) renderInteriorFacts();
    }).catch(function () { /* the list can't be read: show no prices and no statuses */ });
    Promise.resolve(window.loadSpots ? window.loadSpots() : {}).then(function (data) {
      if (!data || !Object.keys(data).length) return;
      state.spots = data;
      renderAll();
    }).catch(function () { /* the parking spaces show only their number */ });
    Promise.resolve(window.loadParking ? window.loadParking() : {}).then(function (data) {
      state.parking = data || {};
      renderParking();
    }).catch(function () { /* no line about the price of parking */ });
  }
  init();
})();

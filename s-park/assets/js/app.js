/* S-Park – garage map, scroll journey, languages and request form.
   Settings: config.js. Texts: i18n/nl.js, fr.js, en.js. Garage positions: garage-shapes.js. */
(function () {
  'use strict';

  var C = window.SP_CONFIG, M = window.SP_MAP, I18N = window.SP_I18N;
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
  // the loading screen (../assets/js/loading-screen.js), or its two loaders alone when that file is missing
  var Loading = window.Loading || {
    get: function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }); },
    video: function (v, u) { v.src = u; return Promise.resolve(); }
  };
  function saveData() { return !!(navigator.connection && navigator.connection.saveData); }
  function headerH() { return $('#siteHeader').offsetHeight; }
  // The same keys as the hub and Lago Maggiore, so the language chosen anywhere carries over.
  var store = {
    get: function (k) { try { return window.localStorage.getItem('lm.' + k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem('lm.' + k, v); } catch (e) { /* private mode */ } }
  };
  var session = {
    get: function (k) { try { return window.sessionStorage.getItem('lm.' + k); } catch (e) { return null; } },
    set: function (k, v) { try { window.sessionStorage.setItem('lm.' + k, v); } catch (e) { /* private mode */ } }
  };

  /* ---------------- languages ---------------- */
  var LANG_NAMES = { nl: 'Nederlands', fr: 'Français', en: 'English' };
  var state = { lang: C.defaultLanguage || 'en' };
  var dict = I18N[state.lang] || I18N.en;
  // The price of a garage a month: from the live list, and as long as that isn't there the one in config.js.
  // Every {p} in the texts becomes this amount.
  var price = C.price;
  // whole amounts without decimals, others with two
  function money(v) {
    var d = Math.round(v * 100) % 100 ? 2 : 0;
    return new Intl.NumberFormat(state.lang, { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
  }
  function fmtDate(iso) {
    var s = new Intl.DateTimeFormat(state.lang === 'en' ? 'en-GB' : state.lang, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso + 'T12:00:00'));
    return state.lang === 'fr' ? s.replace(/^1 /, '1er ') : s;
  }
  function shortDate(iso) {
    var s = new Intl.DateTimeFormat(state.lang === 'en' ? 'en-GB' : state.lang, { day: 'numeric', month: 'short' }).format(new Date(iso + 'T12:00:00'));
    return state.lang === 'fr' ? s.replace(/^1 /, '1er ') : s;
  }
  function t(key, vars) {
    var s = dict[key] != null ? dict[key] : (I18N.en[key] != null ? I18N.en[key] : key);
    return s.replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] != null ? vars[k] : k === 'p' ? money(price) : m; });
  }
  function priceMonth() { return t('price.month'); }
  function applyI18n() {
    root.lang = state.lang;
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-html]').forEach(function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    $$('[data-i18n-placeholder]').forEach(function (el) { el.placeholder = t(el.getAttribute('data-i18n-placeholder')); });
    $$('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    $$('[data-i18n-alt]').forEach(function (el) { el.alt = t(el.getAttribute('data-i18n-alt')); });
    $$('[data-i18n-title]').forEach(function (el) { el.title = t(el.getAttribute('data-i18n-title')); });
    $$('[data-price="big"]').forEach(function (el) { el.textContent = t('price.big'); });
    document.title = t('meta.title');
    var md = $('meta[name="description"]'); if (md) md.content = t('meta.description');
    $('#requestForm [name="_subject"]').value = t('form.subject');
    $('#requestForm [name="language"]').value = state.lang;
    window.VisitForm.show(state.lang);
    var lb = $('#langBtn');
    lb.querySelector('use').setAttribute('href', '#flag-' + state.lang);
    lb.querySelector('.lang-code').textContent = state.lang.toUpperCase();
    lb.setAttribute('aria-label', t('lang.label') + ': ' + (LANG_NAMES[state.lang] || state.lang));
    renderStatuses();
    if (tip.classList.contains('is-on') && hot) tip.innerHTML = tipHTML(hot);
  }
  function setLanguage(lang, remember) {
    if (!I18N[lang] || C.languages.indexOf(lang) < 0) return;
    state.lang = lang; dict = I18N[lang];
    if (remember) store.set('lang', lang);
    applyI18n();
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
  var gateReopened = false, gateResolve = null;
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
  $('#langBtn').addEventListener('click', function () { hideTip(); openGate(true); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && root.classList.contains('gate-open') && gateReopened) closeGate();
  });

  /* ---------------- garages: shapes from garage-shapes.js, status from the live list (garages.json when it can't be read) ---------------- */
  var ids = Object.keys(M.garages);            // "S1/0" … "S4/17", in plan order, then the outdoor parking spaces "A", "B" and "C"
  function isSpace(id) { return /^[ABC]$/.test(id); }
  function nameOf(id) { return isSpace(id) ? t('space.name', { id: id }) : id; }       // "Parking space A", and for a garage only its number
  var status = {};                              // id -> 'free' | 'rented' | 'unknown'
  var freeFrom = {};                            // id -> the day a garage comes free, when that is not today
  var waiting = true;                           // until the live list has arrived, or can't be read
  var shapeEl = {}, numberEl = {};
  var statusList = null;                        // [{ row, number, status, from }] (parking spaces: id for row and number), or null when no list could be read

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
      var tx = document.createElementNS(SVGNS, 'text');
      tx.setAttribute('x', g.label[0]); tx.setAttribute('y', g.label[1]);
      tx.textContent = id.split('/')[1] || id;
      gNums.appendChild(tx);
      numberEl[id] = tx;
    });
    Object.keys(M.rowLabels).forEach(function (row) {
      var tx = document.createElementNS(SVGNS, 'text');
      tx.setAttribute('x', M.rowLabels[row][0]); tx.setAttribute('y', M.rowLabels[row][1]);
      tx.textContent = row;
      gRows.appendChild(tx);
    });
  })();

  // "free", or "free from 1 January 2027"
  function freeText(id) { var s = freeFrom[id] ? t('tip.from', { date: fmtDate(freeFrom[id]) }) : t('form.garage.free'); return s.charAt(0).toLowerCase() + s.slice(1); }
  function freeIds() { return ids.filter(function (id) { return status[id] === 'free'; }); }

  function applyStatuses(list, wait) {
    statusList = list;
    waiting = !!wait;
    freeFrom = {};
    ids.forEach(function (id) { status[id] = 'unknown'; });        // a garage that isn't in the list has no status
    if (list) list.forEach(function (e) {
      var id = e && (e.id || e.row + '/' + e.number);
      if (!id || !status[id]) return;
      status[id] = e.status === 'free' ? 'free' : 'rented';
      if (e.from) freeFrom[id] = e.from;
    });
    ids.forEach(function (id) {
      var s = status[id];
      shapeEl[id].setAttribute('class', 'garage' + (s === 'free' ? ' is-free is-pulse' : s === 'unknown' ? ' is-unknown' : ''));
      numberEl[id].setAttribute('class', s === 'free' ? 'is-free' : '');
    });
    renderStatuses();
  }
  function renderStatuses() {
    var list = statusList, free = freeIds();
    var none = t(ids.some(function (id) { return isSpace(id) && status[id] !== 'unknown'; }) ? 'free.none.all' : 'free.none');       // the parking spaces only when the list has them
    $('#countFree').textContent = list ? free.length : '–';
    $('#countRented').textContent = list ? ids.filter(function (id) { return status[id] === 'rented'; }).length : '–';
    // read out by screen readers only (an SVG <title> would show as a tooltip that follows the mouse)
    $('#garageMap').setAttribute('aria-label', t('map.label', { n: ids.length - ids.filter(isSpace).length, s: ids.filter(isSpace).length }) + (list ? ': ' + t('map.label.free', { n: free.length }) + (free.length ? ' (' + free.join(', ') + ')' : '') : ''));
    var fl = $('#freeList');
    if (waiting) {
      fl.innerHTML = '<p class="free-none">\u00a0</p>';
    } else if (!list) {
      fl.innerHTML = '<p class="free-none">' + esc(t('free.unknown')) + '</p>';
    } else if (!free.length) {
      fl.innerHTML = '<p class="free-none">' + esc(none) + '</p>';
    } else {
      fl.innerHTML = '<span class="label">' + esc(t('free.label')) + '</span>' + free.map(function (id) {
        return '<button type="button" class="free-chip" data-garage="' + esc(id) + '" aria-label="' + esc(t(isSpace(id) ? 'free.aria.space' : 'free.aria', { id: id, free: freeText(id) })) + '"><span>' + esc(nameOf(id)) + '</span>' +
          (freeFrom[id] ? '<span class="when">' + esc(t('free.from', { date: shortDate(freeFrom[id]) })) + '</span>' : '') + '<span class="go">' + esc(t('free.go')) + '</span></button>';
      }).join('');
    }
    var now = function (some, key) {               // "2 garages free: S1/4, S3/12"
      return !some.length ? '' : t(key + (some.length === 1 ? '.one' : '.other'), { n: some.length, list: some.map(function (id) { return esc(id + (freeFrom[id] ? ' (' + t('free.from', { date: fmtDate(freeFrom[id]) }) + ')' : '')); }).join(', ') });
    };
    $('#freeNow').innerHTML = !list ? '' : free.length
      ? [now(free.filter(function (id) { return !isSpace(id); }), 'free.now'), now(free.filter(isSpace), 'free.now.space')].filter(Boolean).join('<br>')
      : esc(none);
    fillGarageSelect();
  }

  // The live list names the garages "S3/B12"; here, and in the requests, they are "S3/12" (the list may write that too). The parking spaces are "A", "B" and "C" everywhere. Available now, or within three months,
  // is free (green, with its date); available from a day further away still counts as rented, with its date.
  function loadLiveList() {
    var L = window.LiveList; if (!L) return loadGaragesFile();
    L.rates('s-park').then(function (r) { if (r.month && r.month !== price) { price = r.month; applyI18n(); } });
    return L.units('s-park').then(function (units) {
      var list = ids.map(function (id) {
        var at = id.split('/'), u = units[at[0] + '/B' + at[1]] || units[id];
        return u && { id: id, status: u.green ? 'free' : 'rented', from: u.availableFrom };
      }).filter(Boolean);
      return list.length ? applyStatuses(list) : loadGaragesFile();
    });
  }
  // the fallback: every garage rented
  function loadGaragesFile() {
    return fetch(C.garagesUrl, { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { applyStatuses(Array.isArray(j) ? j : (j && j.garages) || []); })
      .catch(function () { applyStatuses(null); });   // unknown: show the garages without a status rather than a wrong one
  }

  /* ---------------- map layout: fills wide screens, pans and zooms in a frame elsewhere ---------------- */
  var hero = $('#top'), vp = $('#mapViewport'), stage = $('#mapStage');
  var poster = $('#mapPoster'), heroVideo = $('#mapVideo'), heroPanel = $('#heroPanel'), svgMap = $('#garageMap');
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
    if (reset || !map.W) setZoom(map.zStart, null, null, (A.x0 + A.x1) / 2, (A.y0 + A.y1) / 2);
    else setZoom(map.z);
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
  // Wide screens: the map lies on top of the journey's first frame (V2 starts on the same view from above),
  // so the first scroll fades the map, the garages and the panel away and carries on straight into V2.
  // Phones and narrow windows: the map stays a section of its own above the journey.
  function placeHero(cover) {
    var scene = $('#scene'), main = $('#main');
    if (cover && hero.parentNode !== scene) {
      scene.insertBefore(hero, $('#journeyCopy'));
      hero.classList.add('in-scene');
    } else if (!cover && hero.parentNode !== main) {
      main.insertBefore(hero, $('#explore'));
      hero.classList.remove('in-scene');
      setHeroFade(0);
    }
  }
  function layoutMap(reset) {
    var cover = coverQuery.matches;
    var changed = cover !== map.cover;
    map.cover = cover;
    placeHero(cover);
    hero.classList.toggle('is-cover', cover);
    $('#zoomCtrl').hidden = cover;
    if (cover) layoutCover(); else layoutPanel(reset || changed);
    if (changed) buildTimeline();
    hideTip();
  }

  // pinch, ctrl+wheel (trackpads) and the + / − buttons
  $('#zoomCtrl').addEventListener('click', function (e) {
    var b = e.target.closest('[data-zoom]'); if (!b) return;
    setZoom(map.z * (b.getAttribute('data-zoom') === 'in' ? 1.5 : 1 / 1.5));
  });
  var pinch = null;
  function touchMid(tt, r) { return { x: (tt[0].clientX + tt[1].clientX) / 2 - r.left, y: (tt[0].clientY + tt[1].clientY) / 2 - r.top, d: Math.hypot(tt[0].clientX - tt[1].clientX, tt[0].clientY - tt[1].clientY) }; }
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
    if (s === 'rented') return '<b>' + esc(nameOf(id)) + '</b> · <span class="st">' + esc(t('tip.rented')) + '</span>' +
      (freeFrom[id] ? '<span class="from">' + esc(t('tip.from', { date: fmtDate(freeFrom[id]) })) + '</span>' : '');      // no price for a rented garage
    var st = s === 'free' ? '<span class="st free">' + esc(freeFrom[id] ? t('tip.from', { date: fmtDate(freeFrom[id]) }) : t('tip.free')) + '</span>' : '';
    var cta = '<span class="cta">' + esc(t(hoverQuery.matches ? 'tip.click' : 'tip.tap')) + '</span>';
    return '<b>' + esc(nameOf(id)) + '</b> · ' + esc(priceMonth()) + (st ? ' · ' + st : '') + cta;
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
  svgMap.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch' || heroGone()) return;
    var p = e.target.closest && e.target.closest('.garage');
    if (!p) { hideTip(); return; }
    showTip(p.getAttribute('data-id'), e.clientX, e.clientY);
  });
  svgMap.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') hideTip(); });
  svgMap.addEventListener('click', function (e) {
    var p = e.target.closest && e.target.closest('.garage');
    if (!p || heroGone()) { hideTip(); return; }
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
  var heroVideoOn = false, heroInView = true;
  function startHeroVideo() {
    if (heroVideoOn || reduced() || saveData()) return;
    heroVideoOn = true;
    var q = map.W * dpr() > 1400 ? '1080' : '720';
    heroVideo.addEventListener('playing', function () { heroVideo.classList.add('is-playing'); });
    Loading.video(heroVideo, 'assets/video/' + C.media.hero + '-' + q + '.mp4').then(playHero);
  }
  function playHero() {
    if (!heroVideoOn || document.hidden || !heroInView || heroGone()) { if (heroVideoOn && !heroVideo.paused) heroVideo.pause(); return; }
    if (heroVideo.paused) { var p = heroVideo.play(); if (p && p.catch) p.catch(function () {}); }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      en.forEach(function (x) { heroInView = x.isIntersecting; playHero(); });
    }, { threshold: 0.02 }).observe(hero);
  }

  /* ---------------- Explore: the scroll journey ---------------- */
  // The scroll videos (…-light.mp4) have a keyframe every 12 frames and are held in memory, so they play forwards and backwards smoothly.
  function Scrub(video, src) { this.v = video; this.src = src; this.ready = false; this.loading = null; this.k = 0; }
  // load() is done when the file is in, so that the next one can follow; `shown` when its first picture is there
  Scrub.prototype.load = function () {
    if (this.loading) return this.loading;
    var self = this, v = this.v, src = this.src;
    this.loading = Loading.get(src).then(function (b) { return URL.createObjectURL(b); }, function () { return src; });
    this.shown = this.loading.then(function (url) {
      return new Promise(function (res) {
        v.preload = 'auto';
        v.src = url;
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
        // Safari and iPhone only get the first picture ready when the video is asked to play; it is paused again as soon as it is there
        var go = v.play(); if (go && go.catch) go.catch(function () {});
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
    captions: $$('#journeyCopy [data-seg]'), ui: $('#garageUi'), shade: $('#sceneShade'),
    bar: $('#journeyProgress span'), barWrap: $('#journeyProgress'),
    target: 0, cur: 0, raf: 0, use: 'I1-garage-car', useAt: 0, wasHold: false, segs: [], introEnd: 0, holdStart: 1, lead: 0
  };
  $$('#layers [data-still]').forEach(function (im) { J.stills[im.getAttribute('data-still')] = im; });
  (function buildSegments() {
    var vq = (window.innerWidth * dpr() > 1400 && !saveData()) ? '1080' : '720';
    C.media.journey.forEach(function (j, i) {
      var vEl = $('#layers [data-video="' + i + '"]');
      var seg = { video: null, el: vEl, from: J.stills[j[1]], to: J.stills[j[2]], door: !j[0], match: j[3] || null };
      // scroll length follows each clip's length in seconds
      seg.weight = j[0] ? ({ 'V2-map-to-aerial': 6, 'V3-down-to-street': 8, 'V4-through-the-gate': 10, 'V5-into-the-rows': 6, 'V6-door-opens': 8 }[j[0]] || 8) : 4;
      if (seg.match) vEl.style.transformOrigin = '50% 50%';
      if (j[0]) seg.video = new Scrub(vEl, 'assets/video/' + j[0] + '-' + vq + '-light.mp4');
      J.segs.push(seg);
    });
  })();
  // Where each part starts and ends, as a share of the journey. On wide screens a short first part fades the map into V2.
  function buildTimeline() {
    var intro = map.cover ? 1.4 : 0, hold = 3.5;
    var total = intro + hold + J.segs.reduce(function (a, s) { return a + s.weight; }, 0), at = intro;
    J.introEnd = intro / total;
    J.segs.forEach(function (s) { s.start = at / total; at += s.weight; s.end = at / total; });
    J.holdStart = at / total;
    J.sec.style.height = Math.round(total * 17 + 100) + 'vh';
    placeGarageAnchor();
  }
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
  // one after the other, in the order they are needed; done when they can all be seen
  function videos() { return J.segs.map(function (s) { return s.video; }).filter(Boolean); }
  function loadVideos() {
    return videos().reduce(function (chain, v) { return chain.then(function () { return v.load(); }); }, Promise.resolve())
      .then(function () { return Promise.all(videos().map(function (v) { return v.shown; })); });
  }
  var loadsStarted = false;
  function startLoads() {
    if (loadsStarted) return;
    loadsStarted = true;
    loadStills();
    if (reduced()) return;
    loadVideos();
  }

  // On phones the journey already starts moving while it slides in under the map section.
  function journeyLead() { return map.cover ? 0 : Math.round(window.innerHeight * 0.55); }
  function journeyStart() { return J.sec.offsetTop - journeyLead(); }
  function journeyTotal() { return Math.max(1, J.sec.offsetHeight - J.scene.offsetHeight + journeyLead()); }
  function journeyProgress() { return clamp((window.scrollY - journeyStart()) / journeyTotal(), 0, 1); }
  function yAt(p) { return Math.round(journeyStart() + journeyTotal() * p); }
  function placeGarageAnchor() { $('#garage').style.top = Math.max(0, yAt(J.holdStart + (1 - J.holdStart) * 0.35) - J.sec.offsetTop) + 'px'; }

  // the map on top of the journey (wide screens): 0 = all there, 1 = gone
  var heroFade = 0;
  function heroGone() { return map.cover && heroFade >= 0.35; }
  function setHeroFade(u) {
    u = Math.round(u * 1000) / 1000;
    if (u === heroFade) return;
    var was = heroFade;
    heroFade = u;
    var ui = 1 - smooth(0, 0.4, u);               // panel and garages go first
    var mapA = 1 - smooth(0.2, 1, u);             // then the loop gives way to V2
    heroPanel.style.opacity = ui;
    heroPanel.style.visibility = ui > 0 ? '' : 'hidden';
    svgMap.style.opacity = ui;
    stage.style.opacity = mapA;
    hero.style.visibility = mapA > 0 ? '' : 'hidden';
    hero.classList.toggle('is-leaving', u > 0);
    if (u > 0) hideTip();
    if ((was >= 0.35) !== (u >= 0.35)) playHero();
  }

  function show(el, o, z, tf) {
    var cur = J.next.get(el) || { o: 0 };
    if (o > cur.o || cur.o === 0) J.next.set(el, { o: o, z: z, tf: tf || '' });
  }
  function drawSeg(s, u, alpha, z) {
    if (alpha <= 0) return;
    if (s.video && s.video.ready && !reduced()) {
      show(s.el, alpha, z, s.match ? matchTransform(s.match, smooth(0, 1, u)) : '');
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
  // zoom a clip a little towards the still that follows it (see config.js); e = 0 at its start, 1 at its end
  function matchTransform(m, e) {
    var vw = J.scene.clientWidth, vh = J.scene.clientHeight;
    var w = Math.max(vw, vh * 16 / 9), h = w * 9 / 16;           // size of the picture on screen (cover)
    return 'translate(' + (m.tx * w * e).toFixed(2) + 'px,' + (m.ty * h * e).toFixed(2) + 'px) scale(' +
      (1 + (m.sx - 1) * e).toFixed(5) + ',' + (1 + (m.sy - 1) * e).toFixed(5) + ')';
  }
  function renderJourney(p) {
    J.next = new Map();
    var hold = p >= J.holdStart - 0.0005;
    var segI = -1;
    if (map.cover && hero.classList.contains('in-scene')) setHeroFade(J.introEnd > 0 ? clamp(p / J.introEnd, 0, 1) : 1);
    if (hold) {
      // the garage: the chosen view fades in on top of the other, which goes once the fade is over
      var gEl = J.stills[J.use], other = J.stills[J.use === 'I1-garage-car' ? 'I2-garage-storage' : 'I1-garage-car'];
      show(gEl, 1, 3);
      J.next.set(other, { o: J.wasHold && performance.now() - J.useAt < 650 ? 1 : 0, z: 2, tf: '' });
    } else if (p < J.introEnd) {
      segI = 0;
      drawSeg(J.segs[0], 0, 1, 2);                  // V2's first frame waits under the map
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
      var k = +c.getAttribute('data-seg'), sg = J.segs[k];
      var uu = (p - sg.start) / (sg.end - sg.start);
      c.classList.toggle('is-on', !hold && p >= J.introEnd && k === segI && uu > (k === 0 ? 0.03 : 0.1) && uu < 0.86);
    });
    J.ui.classList.toggle('is-on', hold);
    J.scene.classList.toggle('is-hold', hold);
    J.ui.setAttribute('aria-hidden', hold ? 'false' : 'true');
    // arriving in the garage swaps the last frame for the still at once (they line up); fades are only for the switch
    var fadeOn = hold && J.wasHold;
    J.layers.forEach(function (el) { if (/^I[12]-/.test(el.getAttribute('data-still') || '')) el.classList.toggle('fade', fadeOn); });
    if (hold && !J.wasHold) setTimeout(function () { if (J.wasHold) renderJourney(J.cur); }, 60);
    J.wasHold = hold;
    // the darker edges for the captions only come in once the map has gone
    J.shade.style.opacity = J.introEnd > 0 ? smooth(J.introEnd * 0.85, J.introEnd + 0.015, p) : 1;
    J.bar.style.transform = 'scaleX(' + clamp((p - J.introEnd) / (J.holdStart - J.introEnd), 0, 1) + ')';
    J.barWrap.classList.toggle('is-on', p > J.introEnd + 0.003 && !hold);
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
    if (J.use === b.getAttribute('data-use')) return;
    J.use = b.getAttribute('data-use'); J.useAt = performance.now();
    $$('#useToggle [data-use]').forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
    renderJourney(J.cur);
    setTimeout(function () { renderJourney(J.cur); }, 700);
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
    if (hash === '#explore') return map.cover ? yAt(J.introEnd + 0.012) : J.sec.offsetTop;
    if (hash === '#garage') return yAt(J.holdStart + (1 - J.holdStart) * 0.35);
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
    var sel = $('#f-garage');
    var keep = pick != null ? pick : (sel.selectedIndex > 0 ? sel.options[sel.selectedIndex].getAttribute('data-id') : '');
    var opts = [''].concat(freeIds());
    if (keep && opts.indexOf(keep) < 0) opts.push(keep);
    sel.innerHTML = opts.map(function (o) {
      if (!o) return '<option value="' + esc(t('form.garage.any')) + '" data-id="">' + esc(t('form.garage.any')) + '</option>';
      var label = nameOf(o) + (status[o] === 'free' ? ' · ' + freeText(o) : '');
      return '<option value="' + esc(o) + '" data-id="' + esc(o) + '">' + esc(label) + '</option>';
    }).join('');
    sel.selectedIndex = Math.max(0, opts.indexOf(keep || ''));
  }
  function openRequest(garage) {
    fillGarageSelect(garage || '');
    window.VisitForm.show(state.lang);
    $('#f-garage').closest('.field').classList.toggle('is-picked', !!garage);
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
    ['#f-name', '#f-email', '#f-phone'].forEach(function (s) {
      var f = $(s), bad = !f.value.trim() || (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim())) ||
        (f.type === 'tel' && f.value.replace(/\D/g, '').length < 8);   // enough digits to call back
      f.setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad) { ok = false; first = first || f; }
    });
    var st = $('#formStatus');
    var when = window.VisitForm.check();
    if (!ok) { st.textContent = t('form.invalid'); first.focus(); return; }
    if (!when) { st.textContent = t('form.moments.missing'); $('#f-day1').focus(); return; }
    var btn = $('#formSubmit');
    btn.disabled = true; btn.textContent = t('form.sending'); st.textContent = '';
    // first to our own script; when that doesn't answer or can't take it, the same request goes to Formspree
    var backup = function () {
      return fetch(C.formEndpoint, { method: 'POST', body: window.VisitForm.data(form), headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); });
    };
    var garage = $('#f-garage');
    var fields = {
      action: 'visit', property: 's-park', unit: (garage.options[garage.selectedIndex] || garage).getAttribute('data-id') || '',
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
        form.reset(); applyI18n(); form.hidden = true; $('#requestDone').hidden = false; $('#requestDoneClose').focus();
      })
      .catch(function (e) { st.textContent = t(e.message === 'fields' ? 'form.invalid' : 'form.error'); })
      .then(function () { btn.disabled = false; btn.textContent = t('form.send'); });
  });

  /* ---------------- start ---------------- */
  function init() {
    var urlLang = (location.search.match(/[?&]lang=(\w+)/) || [])[1];
    if (urlLang && C.languages.indexOf(urlLang) < 0) urlLang = null;
    var saved = store.get('lang');
    if (saved && C.languages.indexOf(saved) < 0) saved = null;
    var lang = urlLang || saved || browserLanguage() || C.defaultLanguage;
    if (C.languages.indexOf(lang) < 0) lang = C.languages[0];
    state.lang = lang; dict = I18N[lang] || I18N.en;
    $('#mapsLink').href = C.mapsUrl;
    applyStatuses(null, true);
    applyI18n();
    loadLiveList();
    layoutMap(true);
    if (urlLang) { store.set('lang', urlLang); session.set('langChosen', urlLang); }
    if (gateNeeded(urlLang)) openGate(false);
    else { root.classList.remove('gate-open'); gateResolve(); }

    var rz = 0;
    window.addEventListener('resize', function () {
      cancelAnimationFrame(rz);
      rz = requestAnimationFrame(function () { layoutMap(false); placeGarageAnchor(); onScroll(); });
    });
    if (coverQuery.addEventListener) coverQuery.addEventListener('change', function () { layoutMap(true); onScroll(); });
    // the loading screen: 100% is the hero and all the videos of Explore
    if (Loading.on) {
      Loading.need(poster.decode ? poster.decode().catch(function () {}) : null);
      startHeroVideo();
      Loading.expect(videos().map(function (v) { return v.src; }));
      Loading.need(loadVideos());
      Loading.start();
    }
    var pageLoaded = new Promise(function (r) { if (document.readyState === 'complete') r(); else window.addEventListener('load', r, { once: true }); });
    pageLoaded.then(function () {
      setTimeout(startHeroVideo, 150);
      setTimeout(loadStills, 900);
    });
    // the first scroll goes straight into V2, so have the journey ready once the language is chosen
    Promise.all([pageLoaded, gateClosed, Loading.done]).then(function () { return wait(1500); }).then(function () { if (!saveData()) startLoads(); });
    onScroll();
    renderJourney(journeyProgress());
    if (location.hash && location.hash.length > 1) {
      var y0 = targetY(location.hash);
      if (y0 != null) setTimeout(function () { window.scrollTo(0, y0); onScroll(); startLoads(); }, 0);
    }
  }
  init();
})();

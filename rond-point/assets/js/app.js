/* Résidence Rond-Point – one house, three spaces (built on the Lago di Como page) */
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
    space: null,              // the open space: '2B' | '2A' | '1'
    floor: null,              // the plan it is shown on: 'f2' | 'f1' | 'gf'
    hot: null,                // the space that is pointed at on the hero
    availability: {}
  };

  /* ---------------- data helpers ---------------- */
  var spaces = {}, floors = {};
  D.spaces.forEach(function (s) { spaces[s.code] = s; });
  D.floors.forEach(function (f) { floors[f.id] = f; });
  // the floors of a space, from top to bottom
  D.spaces.forEach(function (s) { s.floors = D.floors.filter(function (f) { return f.shapes[s.code]; }).map(function (f) { return f.id; }); });
  function points(str) { return str.trim().split(/\s+/).map(function (p) { var q = p.split(','); return [+q[0], +q[1]]; }); }
  function box(str) {
    var ps = points(str), xs = ps.map(function (p) { return p[0]; }), ys = ps.map(function (p) { return p[1]; });
    return { x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), y0: Math.min.apply(null, ys), y1: Math.max.apply(null, ys) };
  }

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
  function fmtNum(v) { return num(v, v % 1 ? 1 : 0); }
  function fmtSize(v) { return fmtNum(v) + '\u00a0m²'; }
  // "about 170 m²": the size of a whole space
  function aboutSize(s) { return t('space.about', { n: s.size }).replace(/ (?=\d|m²)/g, '\u00a0'); }
  function floorName(id) { return t('floor.' + id); }
  function spaceName(code) { return t('space.' + code); }
  function spaceText(code, what) { return t('space.' + code + '.' + what); }
  // the facts line of a card: number and unit stay together
  function factsText(code) { return spaceText(code, 'facts').replace(/ (?=m²)|(ca\.|env\.|about) (?=\d)/g, function (m, w) { return (w || '') + '\u00a0'; }); }
  function dot(code) { return '<span class="dot" data-c="' + code + '" aria-hidden="true"></span>'; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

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
  $('#langBtn').addEventListener('click', function () { setHot(null); closePickers(); openGate(true); });
  function gateOpen() { return root.classList.contains('gate-open'); }

  /* ---------------- media paths ---------------- */
  function dpr() { return Math.min(window.devicePixelRatio || 1, 2); }
  function imgWidth(name) {
    if (name.charAt(0) === 'I') return (Math.max(window.innerWidth, window.innerHeight * PANO_RATIO) * dpr() > 2100) ? 4096 : 2048;
    return (window.innerWidth * dpr() > 1400) ? 2560 : 1280;
  }
  // stills that fill the screen (hero, journey), always 1280 or 2560 wide
  function screenSrc(name) { return imgSrc(name, (window.innerWidth * dpr() > 1400) ? 2560 : 1280); }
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
  function scrubSrc(name, kind) { return C.mediaRoot + '/video/' + state.time + '/' + name + '-' + videoQuality() + '-' + kind + '.mp4'; }

  /* ---------------- elements ---------------- */
  var scene = $('#scene');
  var stage = $('#stage');
  var heroFrame = $('#heroFrame');
  var heroPoster = $('#heroPoster');
  var heroVideo = $('#heroVideo');
  var heroCopy = $('#heroCopy');
  var houseSvg = $('#houseShapes');
  var houseLabels = $('#houseLabels');
  var cards = $('#spaceCards');
  var tabs = $('#spaceTabs');
  var clips = [$('#clipA'), $('#clipB')];
  var cutaway = $('#cutaway');
  var cutawayNext = $('#cutawayNext');
  var planSvg = $('#planShapes');
  var planMarks = $('#planMarks');
  var panel = $('#spacePanel');
  var floorUi = $('#floorUi');
  var transitionUi = $('#transitionUi');

  function setMode(m) {
    state.mode = m;
    body.classList.remove('mode-street', 'mode-moving', 'mode-floor');
    body.classList.add('mode-' + m);
    playHero();
  }
  function lockScroll(on) { root.classList.toggle('is-locked', on); }
  function headerH() { return $('#siteHeader').offsetHeight; }
  // three arrangements: 'wide' (cards beside the house; drawing, switch and card beside the plan),
  // 'medium' (the same in one column) and 'compact' (phones and upright tablets: everything below the picture)
  function arrange() {
    var W = scene.clientWidth, H = scene.clientHeight;
    var compact = W / H < (W < 760 ? 1.4 : 1.12);   // a phone on its side is wide enough for the cards beside the house
    body.classList.toggle('is-compact', compact);
    body.classList.toggle('is-medium', !compact && W < 1240);
    body.classList.toggle('is-low', H < 770);
    body.classList.toggle('is-tiny', H < 610);
  }
  function isCompact() { return body.classList.contains('is-compact'); }

  /* ---------------- hero: the corner from the air (A1), with the loop (V1) on top ---------------- */
  // The loop's camera stands still on the A1 view, so the shapes drawn on A1 fit every frame of it.
  var heroVideoOn = false;
  function startHero() {
    heroPoster.src = imgSrc(D.media.hero, 1280);
    heroPoster.srcset = imgSrc(D.media.hero, 1280) + ' 1280w, ' + imgSrc(D.media.hero, 2560) + ' 2560w';
    if (heroVideoOn || reduced() || saveData()) return;
    heroVideoOn = true;
    heroVideo.poster = screenSrc(D.media.hero);
    heroVideo.preload = 'auto';
    heroVideo.addEventListener('playing', function () { heroVideo.classList.add('is-playing'); });
    Loading.video(heroVideo, videoSrc(D.media.heroLoop)).then(playHero);
  }
  // the loop only plays while it can be seen: on the street view, at the top of the journey
  function heroSeen() { return state.mode === 'street' && J && J.cur <= J.introEnd; }
  function playHero() {
    if (!heroVideoOn) return;
    if (document.hidden || !heroSeen()) { if (!heroVideo.paused) heroVideo.pause(); return; }
    if (heroVideo.paused) { var p = heroVideo.play(); if (p && p.catch) p.catch(function () {}); }
  }

  // Picture, shapes and labels are one frame of 2560 x 1440. On most screens it fills the screen; where the house would
  // come under the cards or not fit in height, the frame moves aside or becomes a little smaller and its edge fades out.
  var OUTLINE = points(D.house.outline);
  function coverRect() {
    var W = scene.clientWidth, H = scene.clientHeight, s = Math.max(W / 2560, H / 1440);
    return { x: (W - 2560 * s) / 2, y: (H - 1440 * s) / 2, s: s };
  }
  function heroRect() {
    var W = scene.clientWidth, H = scene.clientHeight, h = D.house.hero, hw = h[2] - h[0], hh = h[3] - h[1];
    var c = coverRect(), s, x, y;
    var sr = scene.getBoundingClientRect(), cr = cards.getBoundingClientRect(), tr = heroCopy.getBoundingClientRect();
    if (isCompact()) {
      var top = tr.bottom - sr.top + 6, room = cr.top - sr.top - 10 - top;
      s = Math.min((W - 14) / hw, Math.max(80, room) / hh);
      x = W / 2 - (h[0] + h[2]) / 2 * s;
      y = top + (room - hh * s) / 2 - h[1] * s;
    } else {
      var right = cr.left - sr.left - 14;            // the house ends before the cards
      // the roof starts below the names in the header (below the logo where the header has no names)
      var head = tabs.offsetWidth ? 57 : Math.min(headerH() - 6, 78);
      var lines = textRects(heroCopy, sr), start = Math.min(c.s, (H - head - 11) / hh, (right - 56) / hw);
      for (var i = 0; i < 16; i++) {                 // and does not touch the title: if needed the picture becomes a little smaller
        s = start * (1 - i * 0.015);
        x = Math.min((W - 2560 * s) / 2, right - h[2] * s);
        y = clamp((H - 1440 * s) / 2, head - h[1] * s, Math.max(head - h[1] * s, H - 11 - h[3] * s));   // roof below the header's names, foot of the house in view
        if (1440 * s < H) y = Math.max(head - h[1] * s, 0);
        if (!lines.some(function (r) { return inHouse((r.x + 12 - x) / s, (r.y0 - y) / s) || inHouse((r.x + 12 - x) / s, (r.y1 - y) / s); })) break;
      }
    }
    return { x: x, y: y, s: s };
  }
  // the right end of every line of text
  function textRects(el, sr) {
    var out = [], range = document.createRange();
    $$('.eyebrow, h1, .tagline, .hero-tip', el).forEach(function (p) {
      range.selectNodeContents(p);
      Array.prototype.forEach.call(range.getClientRects(), function (r) { if (r.width > 1) out.push({ x: r.right - sr.left, y0: r.top - sr.top + r.height * 0.15, y1: r.bottom - sr.top - r.height * 0.1 }); });
    });
    return out;
  }
  function inHouse(px, py) {
    var inside = false;
    for (var i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
      var a = OUTLINE[i], b = OUTLINE[j];
      if ((a[1] > py) !== (b[1] > py) && px < (b[0] - a[0]) * (py - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
    return inside;
  }
  var heroAt = null, heroFull = 0;   // heroFull: 0 = composed with the cards, 1 = filling the screen like the videos
  function placeHero(k) {
    heroFull = k;
    if (!heroAt) return;
    var a = heroAt.rect, b = heroAt.cover, s = a.s + (b.s - a.s) * k, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k;
    heroFrame.style.left = x + 'px'; heroFrame.style.top = y + 'px';
    heroFrame.style.width = 2560 * s + 'px'; heroFrame.style.height = 1440 * s + 'px';
    var W = heroAt.W, H = heroAt.H, fade = clamp(W * 0.09, 40, 170);
    var edge = function (gap) { return (gap > 0.5 ? Math.min(fade, 30 + gap * 1.6) : 0) + 'px'; };
    heroFrame.style.setProperty('--el', edge(x)); heroFrame.style.setProperty('--er', edge(W - x - 2560 * s));
    heroFrame.style.setProperty('--et', edge(y)); heroFrame.style.setProperty('--eb', edge(H - y - 1440 * s));
  }
  function layoutHero() {
    heroAt = { rect: heroRect(), cover: coverRect(), W: scene.clientWidth, H: scene.clientHeight };
    placeHero(heroFull);
  }
  // glide between the two, while the shapes and cards fade
  var heroAnim = 0;
  function glideHero(to, ms) {
    cancelAnimationFrame(heroAnim);
    var from = heroFull, t0 = performance.now();
    if (reduced() || !ms || from === to) { placeHero(to); return Promise.resolve(); }
    return new Promise(function (res) {
      (function step(now) {
        var k = clamp((now - t0) / ms, 0, 1), e = k * k * (3 - 2 * k);
        placeHero(from + (to - from) * e);
        if (k < 1) heroAnim = requestAnimationFrame(step); else res();
      })(t0);
    });
  }

  /* ---------------- the three spaces on the house: shape, label, card and tab belong together ---------------- */
  function svgEl(tag, attrs, parent) {
    var el = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(el);
    return el;
  }
  (function buildHouse() {
    // everything around the house steps back a little, so the three spaces stand out
    svgEl('path', { 'class': 'house-around', 'fill-rule': 'evenodd', d: 'M-20-20H2580V1460H-20Z M' + D.house.outline + 'Z' }, houseSvg);
    D.spaces.forEach(function (s) {
      var g = svgEl('g', { 'class': 'house-space', 'data-space': s.code, 'data-c': s.code, tabindex: 0, role: 'button' }, houseSvg);
      svgEl('polygon', { points: s.zone }, g);
      var l = document.createElement('span');
      l.className = 'space-pill'; l.setAttribute('data-space', s.code); l.setAttribute('data-c', s.code);
      l.style.left = s.label[0] / 25.6 + '%'; l.style.top = s.label[1] / 14.4 + '%';
      houseLabels.appendChild(l);
    });
  })();
  function renderHouse() {
    // what is free (or will be within three months) gives up its own colour for green, everywhere on the page
    D.spaces.forEach(function (s) {
      var green = toneOf(s.code) === 'available';
      ['--c-', '--rgb-'].forEach(function (v) { if (green) root.style.setProperty(v + s.code, 'var(' + (v === '--c-' ? '--free' : '--free-rgb') + ')'); else root.style.removeProperty(v + s.code); });
    });
    $$('.house-space', houseSvg).forEach(function (g) {
      var c = g.getAttribute('data-space');
      g.setAttribute('aria-label', t('space.open', { n: spaceName(c) }) + (statusOf(c) ? ', ' + statusText(c) : ''));
      g.classList.toggle('is-free', toneOf(c) === 'available');
    });
    $$('.space-pill', houseLabels).forEach(function (l) {
      var c = l.getAttribute('data-space'), green = toneOf(c) === 'available';
      l.classList.toggle('is-free', green);
      l.innerHTML = dot(c) + esc(green ? t('free.tag', { n: spaceName(c) }) : spaceName(c));
    });
    var touch = !canHover();
    $('#heroTip').textContent = t(touch ? 'hero.hint.touch' : 'hero.hint');
    cards.innerHTML = '<p class="cards-title eyebrow">' + esc(t('hero.choose')) + '</p>' + D.spaces.map(function (s) {
      var c = s.code;
      return '<button type="button" class="pick-card" data-space="' + c + '" data-c="' + c + '">' +
        '<span class="pick-name">' + dot(c) + esc(spaceName(c)) + '</span>' + statusChip(c) +
        '<span class="pick-line pick-address">' + esc(spaceText(c, 'address')) + '</span>' +
        '<span class="pick-line pick-facts">' + esc(factsText(c)) + '</span>' +
        '<span class="pick-line pick-floors">' + esc(spaceText(c, 'floors')) + '</span>' +
        '<span class="pick-go"><span>' + esc(t(touch ? 'space.explore.touch' : 'space.explore')) + ' →</span></span>' +
        '</button>';
    }).join('');
    setHot(state.hot);
  }
  function atTop() { return window.scrollY <= 8; }
  function all(code) {
    return $$('[data-space="' + code + '"]', houseSvg).concat($$('[data-space="' + code + '"]', houseLabels), $$('[data-space="' + code + '"]', cards), $$('[data-space="' + code + '"]', tabs));
  }
  // one space lights up everywhere at once, the two others step back
  var hotTimer = 0;
  function setHot(code) {
    clearTimeout(hotTimer);
    state.hot = code;
    D.spaces.forEach(function (s) { all(s.code).forEach(function (el) { el.classList.toggle('is-hot', s.code === code); }); });
    scene.classList.toggle('has-hot', !!code);
  }
  function pointAt(code) {
    if (state.mode !== 'street' || !atTop()) return;
    stopIntro();
    setHot(code);
    prepare(videoSrc(floors[spaces[code].start].flyIn), 0);
    preloadImage(imgSrc(floors[spaces[code].start].cutaway));
  }
  function pointAway() { clearTimeout(hotTimer); hotTimer = setTimeout(function () { setHot(null); }, 120); }
  function codeOf(e) { var el = e.target.closest && e.target.closest('[data-space]'); return el ? el.getAttribute('data-space') : null; }
  // after the language screen the mouse already lies on the house: it only counts once it really moves
  var mouseRest = null, mouseMoved = false;
  function moved(e) {
    if (mouseMoved) return true;
    if (!mouseRest) { mouseRest = [e.clientX, e.clientY]; return false; }
    return (mouseMoved = Math.abs(e.clientX - mouseRest[0]) + Math.abs(e.clientY - mouseRest[1]) > 24);
  }
  [houseSvg, houseLabels, cards, tabs].forEach(function (el) {
    ['pointerover', 'pointermove'].forEach(function (type) {
      el.addEventListener(type, function (e) { var c = codeOf(e); if (c && e.pointerType === 'mouse' && moved(e) && (type === 'pointerover' || c !== state.hot)) pointAt(c); });
    });
    el.addEventListener('pointerout', function (e) { if (e.pointerType === 'mouse' && codeOf(e) && state.mode === 'street') pointAway(); });
    el.addEventListener('focusin', function (e) { var c = codeOf(e); if (c && e.target.matches(':focus-visible')) pointAt(c); });
    el.addEventListener('focusout', function () { if (state.mode === 'street') pointAway(); });
    el.addEventListener('click', function (e) {
      var c = codeOf(e); if (!c) return;
      if (el !== tabs && (state.mode !== 'street' || !atTop())) return;
      openSpace(c);
    });
  });
  houseSvg.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var c = codeOf(e); if (!c || state.mode !== 'street' || !atTop()) return;
    e.preventDefault(); openSpace(c);
  });

  // when the page opens, the three spaces light up one after the other, once
  var introDone = false, introTimers = [];
  function lightUp(code) { D.spaces.forEach(function (s) { all(s.code).forEach(function (el) { el.classList.toggle('is-lit', s.code === code); }); }); scene.classList.toggle('has-lit', !!code); }
  function stopIntro() { introDone = true; if (introTimers.length) { introTimers.forEach(clearTimeout); introTimers = []; lightUp(null); } }
  function playIntro() {
    if (introDone || reduced() || !atTop() || state.mode !== 'street') { introDone = true; return; }
    introDone = true;
    D.spaces.forEach(function (s, i) { introTimers.push(setTimeout(function () { lightUp(s.code); }, 350 + i * 700)); });
    introTimers.push(setTimeout(function () { introTimers = []; lightUp(null); }, 350 + D.spaces.length * 700));
  }

  /* ---------------- tabs and picker: the three spaces ---------------- */
  function renderTabs() {
    tabs.setAttribute('aria-label', t('nav.choose'));
    tabs.innerHTML = D.spaces.map(function (s) {
      var on = state.space === s.code;
      return '<button type="button" data-space="' + s.code + '" data-c="' + s.code + '"' + (on ? ' class="is-active" aria-current="true"' : '') + '>' + dot(s.code) + esc(spaceName(s.code)) + '</button>';
    }).join('');
  }
  function pickerItems() {
    return D.spaces.map(function (s) {
      return '<li><button type="button" data-space="' + s.code + '"' + (state.space === s.code ? ' aria-current="true"' : '') + '><b>' + dot(s.code) + esc(spaceName(s.code)) + '</b><span>' + esc(aboutSize(s)) + '</span></button></li>';
    }).join('');
  }
  var pickerBtn = $('#pickerBtn'), pickerList = $('#pickerList');
  function closePickers() { pickerList.hidden = true; pickerBtn.setAttribute('aria-expanded', 'false'); }
  pickerBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    var open = pickerList.hidden;
    closePickers();
    if (open) { pickerList.innerHTML = pickerItems(); pickerList.hidden = false; pickerBtn.setAttribute('aria-expanded', 'true'); var first = pickerList.querySelector('button'); if (first) first.focus({ preventScroll: true }); }
  });
  pickerList.addEventListener('click', function (e) { var c = codeOf(e); if (c) { closePickers(); openSpace(c); } });
  document.addEventListener('click', function (e) { if (!e.target.closest('.picker')) closePickers(); });

  /* ---------------- fly-in videos ---------------- */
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
    floorUi.hidden = true;
    transitionUi.hidden = false;
    if (reduced()) return land(my);
    var i = 0;
    var fromStreet = !visibleClip() && cutaway.classList.contains('is-hidden');
    var v = clipFor(srcs[0]);
    function step() {
      if (my !== seqId) return Promise.resolve();
      if (skipping || i >= srcs.length) return land(my);
      var ready = v.readyState >= 3 || v.error ? Promise.resolve() : (setLoading(true), waitEvent(v, ['canplay', 'error'], 15000));
      return ready.then(function () {
        setLoading(false);
        if (my !== seqId) return;
        if (skipping || v.error) return land(my);
        try { v.currentTime = 0; } catch (e) { /* not seekable yet */ }
        v.playbackRate = 1;   // the fly-ins are already cut to 2.4 s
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
  $('#skipBtn').addEventListener('click', function () { skipping = true; releaseWaiters(); });

  function preloadImage(src) { var im = new Image(); im.decoding = 'async'; im.src = src; return im; }

  // Every way in (shape, label, card, tab, mark, table, journey) comes here. A space opens on its own start floor,
  // or on `floor` when another part of it is asked for.
  function openSpace(code, floor) {
    var s = spaces[code]; if (!s) return Promise.resolve();
    closePickers();
    if (state.mode === 'moving') return Promise.resolve();
    if (state.mode === 'street' && !atTop()) return jumpToTop().then(function () { return openSpace(code, floor); });
    floor = floor || s.start;
    if (state.mode === 'floor') {
      if (state.floor === floor) { if (state.space !== code) showSpace(code); return Promise.resolve(); }
      return changeFloor(floor, code);
    }
    var f = floors[floor];
    stopIntro();
    preloadImage(imgSrc(f.cutaway));
    var src = videoSrc(f.flyIn);
    prepare(src, 0);
    lockScroll(true);
    setHot(null);
    state.space = code; state.floor = floor;
    renderTabs();
    setMode('moving');                       // shapes, labels and cards fade out (0.3 s) while the picture fills the screen
    return Promise.all([glideHero(1, 300), wait(reduced() ? 0 : 300)]).then(function () {
      return runSequence([src], landPlan);
    });
  }
  function goToStreet() {
    if (state.mode !== 'floor') return Promise.resolve();
    var src = videoSrc(floors[state.floor].flyIn, true);
    state.space = state.floor = null;
    renderTabs();
    setMode('moving');
    body.classList.add('is-leaving');         // the house stays out of sight until the video has landed on it
    floorUi.hidden = true;
    pan = 0; planFull = true; layoutPlan();   // the plan first fills the screen again, as in the video
    return wait(reduced() ? 0 : 480).then(function () { return runSequence([src], landStreet); });
  }
  function decode(im) { return im.decode ? im.decode().catch(function () {}) : Promise.resolve(); }
  function landPlan(my) {
    var f = floors[state.floor], src = imgSrc(f.cutaway);
    if (cutaway.getAttribute('src') !== src) cutaway.setAttribute('src', src);
    return decode(cutaway).then(function () {
      if (my !== seqId) return;
      pan = 0; planFull = true; still(); layoutPlan();
      cutaway.classList.remove('is-hidden');
      return wait(reduced() ? 0 : 420);
    }).then(function () {
      if (my !== seqId) return;
      hideClips(false);
      transitionUi.hidden = true;
      arrivePlan();
    });
  }
  function arrivePlan() {
    panel.hidden = false; floorUi.hidden = false;
    renderPlan();
    setMode('floor');
    planFull = false; aimPan(); layoutPlan();
    floorHint();
    prepare(videoSrc(floors[state.floor].flyIn, true), 0);
    $('#floorTitle').focus({ preventScroll: true });
  }
  function landStreet(my) {
    if (my !== seqId) return;
    body.classList.remove('is-leaving');
    cutaway.classList.add('is-hidden');
    panel.hidden = true;
    clearPlan();
    placeHero(1);
    hideClips(true);
    transitionUi.hidden = true;
    floorUi.hidden = true;
    $('#floorTitle').textContent = '';
    setMode('street');
    lockScroll(false);
    layoutHero();
    glideHero(0, 600);
    onScroll();
  }

  /* ---------------- a space on its plans ---------------- */
  var pan = 0, planFull = false;
  var planRect = { x: 0, y: 0, s: 1, maxPan: 0, mid: 0 };
  var planEls = [cutaway, cutawayNext, planSvg, planMarks];
  // The plan stands clear of the drawing, the switch and the card. It has the same frame on every floor,
  // so C1 and C2 lie exactly on each other. `planFull`: filling the screen, as the videos start and end.
  function layoutPlan() {
    var W = scene.clientWidth, H = scene.clientHeight, c = coverRect(), p = D.house.plan, r;
    var hw = p[2] - p[0], hh = p[3] - p[1], cx = (p[0] + p[2]) / 2, cy = (p[1] + p[3]) / 2;
    if (planFull) { r = { x: c.x, y: c.y, s: c.s, maxPan: 0 }; }
    else {
      var pr = panel.getBoundingClientRect(), sr = scene.getBoundingClientRect(), top = headerH() + 4, left, right, bottom;
      if (isCompact()) { left = 0; right = W; bottom = pr.top - sr.top - 8; }
      else { left = $('#backBtn').getBoundingClientRect().left - sr.left; right = pr.left - sr.left - 26; bottom = $('.floor-bar').getBoundingClientRect().top - sr.top - 6; }
      var s = Math.min(c.s, (bottom - top) / (hh + 24));
      if (!isCompact()) s = Math.min(s, (right - left) / (hw + 30));
      else s = Math.max(s, Math.min(W / (hw + 60), c.s));
      var maxPan = isCompact() ? Math.max(0, (hw * s + 40 - W) / 2) : 0;
      pan = clamp(pan, -maxPan, maxPan);
      r = { x: (left + right) / 2 - cx * s + pan, y: (top + bottom) / 2 - cy * s, s: s, maxPan: maxPan, mid: (top + bottom) / 2 };
    }
    planRect = r;
    planEls.forEach(function (el) {
      el.style.left = r.x + 'px'; el.style.top = r.y + 'px';
      el.style.width = 2560 * r.s + 'px'; el.style.height = 1440 * r.s + 'px';
    });
    planMarks.classList.toggle('is-inset', !planFull);
    var pl = $('#panLeft'), pr2 = $('#panRight');
    pl.hidden = pr2.hidden = !(r.maxPan > W * 0.06);
    pl.style.top = pr2.style.top = (r.mid || H / 2) + 'px';
    pl.disabled = pan >= r.maxPan - 1;
    pr2.disabled = pan <= -r.maxPan + 1;
  }
  // place the plan without gliding there
  function still() {
    planEls.forEach(function (el) { el.classList.add('no-glide'); });
    requestAnimationFrame(function () { requestAnimationFrame(function () { planEls.forEach(function (el) { el.classList.remove('no-glide'); }); }); });
  }
  // on a narrow screen: slide the plan so that the open space is in the middle
  function aimPan() {
    if (!isCompact() || !state.space) return;
    var b = box(floors[state.floor].shapes[state.space]), p = D.house.plan;
    layoutPlan();
    pan = ((p[0] + p[2]) / 2 - (b.x0 + b.x1) / 2) * planRect.s;
  }
  function panPlan(dir) { pan += dir * stage.clientWidth * 0.5; layoutPlan(); }

  function clearPlan() { planSvg.innerHTML = ''; planMarks.innerHTML = ''; }
  function renderPlan() {
    var f = floors[state.floor];
    clearPlan();
    var defs = svgEl('defs', {}, planSvg), mask = svgEl('mask', { id: 'planAround', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 2560, height: 1440 }, defs);
    svgEl('rect', { x: 0, y: 0, width: 2560, height: 1440, fill: '#fff' }, mask);
    Object.keys(f.shapes).forEach(function (c) { svgEl('polygon', { points: f.shapes[c], fill: '#000', stroke: '#000', 'stroke-width': 3 }, mask); });
    svgEl('rect', { 'class': 'plan-around', x: 0, y: 0, width: 2560, height: 1440, mask: 'url(#planAround)' }, planSvg);
    D.spaces.forEach(function (s) {
      if (!f.shapes[s.code]) return;
      var g = svgEl('g', { 'class': 'plan-space', 'data-space': s.code, 'data-c': s.code }, planSvg);
      svgEl('polygon', { points: f.shapes[s.code] }, g);
      var at = f.labels[s.code], l = document.createElement('span');
      l.className = 'space-pill plan-pill'; l.setAttribute('data-space', s.code); l.setAttribute('data-c', s.code);
      l.style.left = at[0] / 25.6 + '%'; l.style.top = at[1] / 14.4 + '%';
      l.innerHTML = dot(s.code) + esc(spaceName(s.code));
      planMarks.appendChild(l);
    });
    markSpace();
  }
  // the open space is bright, the others on this floor are dimmed and can be clicked
  function markSpace() {
    var f = floors[state.floor], code = state.space;
    $$('.plan-space', planSvg).forEach(function (g) {
      var c = g.getAttribute('data-space'), on = c === code;
      g.classList.toggle('is-open', on);
      if (on) { g.removeAttribute('tabindex'); g.removeAttribute('role'); g.removeAttribute('aria-label'); planSvg.appendChild(g); }
      else { g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', t('space.open', { n: spaceName(c) })); }
    });
    $$('.plan-pill', planMarks).forEach(function (l) { l.classList.toggle('is-open', l.getAttribute('data-space') === code); });
    $$('.plan-pic, .plan-door', planMarks).forEach(function (b) { b.parentNode.removeChild(b); });
    ((f.pictures || {})[code] || []).forEach(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'plan-pic'; b.setAttribute('data-room', p[0]); b.setAttribute('data-c', code);
      b.style.left = p[1] / 25.6 + '%'; b.style.top = p[2] / 14.4 + '%'; b.style.animationDelay = 250 + i * 90 + 'ms';
      b.setAttribute('aria-label', t('space.inside') + ': ' + t('room.' + p[0]));
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="1.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 3.4 3 3-2.6 4.6 4.1"/></svg><span aria-hidden="true">' + esc(t('room.' + p[0])) + '</span>';
      planMarks.appendChild(b);
    });
    var d = (f.entrances || {})[code];
    if (d) {
      var m = document.createElement('span');
      m.className = 'plan-door to-' + d[2]; m.setAttribute('data-c', code);
      m.style.left = d[0] / 25.6 + '%'; m.style.top = d[1] / 14.4 + '%';
      m.innerHTML = '<i></i><span>' + esc(t('plan.entrance')) + '</span>';
      planMarks.appendChild(m);
    }
    $('#floorTitle').textContent = spaceName(code) + ' · ' + floorName(state.floor);
    $('#pickerSpace').innerHTML = dot(code) + esc(spaceName(code));
    pickerBtn.setAttribute('aria-label', t('nav.choose') + ': ' + spaceName(code));
    renderPanel();
  }
  function showSpace(code) {
    state.space = code;
    renderTabs(); hideHint();
    markSpace(); aimPan(); layoutPlan();
    preloadImage(imgSrc(D.media.interiors[spaces[code].interiors[0]]));
  }

  // from one floor to another: C1 and C2 have the same framing and fade into each other; to and from C0 the camera
  // seems to move back or closer, because C0 is drawn smaller
  function planTransform(id, near) {   // near: 1 = the framing of C1 and C2, 0 = the framing of C0
    var z = floors[id].zoom, any = floors.gf.zoom, dy = (any.centre[1] - 720) / 1440 * 100;
    if (z) return 'translateY(' + (-dy * near) + '%) scale(' + (1 + (z.scale - 1) * near) + ')';
    return 'translateY(' + (dy * (1 - near)) + '%) scale(' + (1 / any.scale + (1 - 1 / any.scale) * near) + ')';
  }
  function changeFloor(id, code) {
    var f = floors[id], from = floors[state.floor], src = imgSrc(f.cutaway), my = ++seqId;
    var zoom = !!f.zoom !== !!from.zoom, ms = reduced() ? 0 : zoom ? 800 : 460;
    hideHint();
    state.space = code || state.space; state.floor = id;
    renderTabs();
    setMode('moving');
    body.classList.add('is-changing');       // the panel stays, only the plan changes
    clearPlan();
    renderPanel();
    cutawayNext.classList.add('is-hidden');
    cutawayNext.setAttribute('src', src);
    return decode(cutawayNext).then(function () {
      if (my !== seqId) return;
      layoutPlan();
      if (!zoom) { cutawayNext.classList.remove('is-hidden'); return wait(ms); }
      // the ground floor plan always lies underneath, so the screen stays filled while the other one fades
      var g = f.zoom ? cutawayNext : cutaway, u = f.zoom ? cutaway : cutawayNext, near = f.zoom ? 1 : 0;
      var gid = f.zoom ? id : from.id, uid = f.zoom ? from.id : id, org = floors[gid].zoom.centre;
      g.style.transformOrigin = org[0] / 25.6 + '% ' + org[1] / 14.4 + '%';
      u.style.transformOrigin = '50% 50%';
      g.style.zIndex = 0; u.style.zIndex = 1;
      [cutaway, cutawayNext].forEach(function (el) { el.classList.add('is-moving'); el.classList.remove('is-hidden'); });
      var t0 = performance.now();
      return new Promise(function (res) {
        (function step(now) {
          var k = ms ? clamp((now - t0) / ms, 0, 1) : 1, e = k * k * (3 - 2 * k), n = near + (1 - 2 * near) * e;
          g.style.transform = planTransform(gid, n); u.style.transform = planTransform(uid, n);
          u.style.opacity = f.zoom ? 1 - smooth(0.1, 0.8, k) : smooth(0.2, 0.9, k);
          if (k < 1 && my === seqId) requestAnimationFrame(step); else res();
        })(t0);
      });
    }).then(function () {
      if (my !== seqId) return;
      cutaway.setAttribute('src', src);
      return decode(cutaway);
    }).then(function () {
      if (my !== seqId) return;
      [cutaway, cutawayNext].forEach(function (el) { el.classList.remove('is-moving'); ['transform', 'transformOrigin', 'opacity', 'zIndex'].forEach(function (p) { el.style[p] = ''; }); });
      cutawayNext.classList.add('is-hidden');      // the same plan is now underneath
      body.classList.remove('is-changing');
      setMode('floor');
      renderPlan(); aimPan(); layoutPlan();
      prepare(videoSrc(f.flyIn, true), 0);
    });
  }

  /* the panel: the small 3D drawing of the house, the floor switch and the card of the space */
  // The three plans above each other, tilted in CSS. On each level only the part of the open space is lit.
  function renderStack() {
    var s = spaces[state.space];
    $('#stack').setAttribute('aria-label', t('floor.stack', { n: spaceName(s.code) }));
    var had = $$('#stack .level');
    if (!had.length) {
      $('#stack').innerHTML = '<div class="stack-3d">' + D.floors.map(function (f, i) {
        var c = f.stack.crop, k = 1533 / c[2];
        var poly = function (cls, p, extra) { return '<polygon class="' + cls + '" points="' + p + '"' + (extra || '') + '/>'; };
        var outline = Object.keys(f.shapes).map(function (q) { return poly('level-base', f.shapes[q]); }).join('');
        return '<button type="button" class="level" data-floor="' + f.id + '" style="--h:' + (c[3] * k / 1533) + ';--i:' + (D.floors.length - 1 - i) + '">' +
          '<svg class="level-side" viewBox="' + c.join(' ') + '" aria-hidden="true">' + outline + '</svg>' +
          '<svg class="level-top" viewBox="' + c.join(' ') + '" aria-hidden="true"><defs><clipPath id="lv-' + f.id + '">' + Object.keys(f.shapes).map(function (q) { return '<polygon points="' + f.shapes[q] + '"/>'; }).join('') + '</clipPath></defs>' +
          '<g clip-path="url(#lv-' + f.id + ')"><image href="' + imgSrc(f.stack.image.replace(/-800$/, ''), 800) + '" x="' + c[0] + '" y="' + c[1] + '" width="' + c[2] + '" height="' + c[3] + '" preserveAspectRatio="none"/>' +
          Object.keys(f.shapes).map(function (q) { return poly('level-part', f.shapes[q], ' data-part="' + q + '" data-c="' + q + '"'); }).join('') + '</g>' +
          '<g class="level-lines">' + Object.keys(f.shapes).map(function (q) { return poly('level-line', f.shapes[q], ' data-part="' + q + '" data-c="' + q + '"'); }).join('') + '</g></svg></button>';
      }).join('') + '</div>';
      had = $$('#stack .level');
    }
    had.forEach(function (b) {
      var id = b.getAttribute('data-floor'), can = s.floors.indexOf(id) > -1, on = id === state.floor;
      b.disabled = !can; b.classList.toggle('is-open', on);
      b.setAttribute('aria-label', floorName(id)); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      $$('[data-part]', b).forEach(function (p) { p.classList.toggle('is-on', p.getAttribute('data-part') === s.code); });
    });
  }
  function renderSwitch() {
    var s = spaces[state.space], box_ = $('#floorSwitch');
    box_.hidden = s.floors.length < 2;
    box_.innerHTML = s.floors.map(function (id) {
      return '<button type="button" data-floor="' + id + '" aria-pressed="' + (id === state.floor) + '">' + esc(floorName(id)) + '</button>';
    }).join('');
  }
  function sizeText(v) {
    if (v == null) return '';
    if (!Array.isArray(v)) return fmtSize(v);
    var n = v.map(fmtNum), last = n.pop();
    return (n.join(', ') + t('space.and') + last).replace(/ /g, '\u00a0').replace(/,\u00a0/g, ', ') + '\u00a0m²';
  }
  function renderPanel() {
    var s = spaces[state.space], c = s.code, a = state.availability[c] || {}, open = $('#spaceCard').classList.contains('is-more');
    panel.setAttribute('data-c', c);
    renderStack(); renderSwitch();
    $('#spaceCard').innerHTML =
      '<div class="sc-head"><h3 class="sc-name">' + dot(c) + esc(spaceName(c)) + '</h3>' + statusChip(c) + '<p class="sc-address">' + esc(spaceText(c, 'address')) + '</p></div>' +
      '<dl class="sc-facts"><div><dt>' + esc(t('space.size')) + '</dt><dd>' + esc(aboutSize(s)) + '</dd></div>' +
        (s.bedrooms ? '<div><dt>' + esc(t('space.bedrooms')) + '</dt><dd>' + s.bedrooms + '</dd></div>' : '') +
        (a.rent ? '<div class="sc-fact-rent"><dt>' + esc(t('spaces.col.rent')) + '</dt><dd>' + esc(rentText(a)) + '</dd></div>' : '') + '</dl>' +
      '<button type="button" class="sc-more" data-more aria-expanded="' + open + '"><span>' + esc(factsText(c)) + (a.rent ? '<span class="sc-rent">' + esc(rentText(a)) + '</span>' : '') + '</span><span class="sr-only">, ' + esc(t('space.details')) + '</span><span aria-hidden="true" class="chev">▾</span></button>' +
      '<div class="sc-rooms">' + s.floors.map(function (id) {
        return '<section' + (id === state.floor ? ' class="is-open"' : '') + '><h4>' + esc(floorName(id)) + '</h4><ul>' + s.rooms[id].map(function (r) {
          return '<li><span>' + esc(t('rooms.' + r[0])) + '</span>' + (r[1] == null ? '' : '<span class="n">' + esc(sizeText(r[1])) + '</span>') + '</li>';
        }).join('') + '</ul></section>';
      }).join('') +
      '<p class="sc-entrance"><b>' + esc(t('space.entrance')) + '</b> ' + esc(spaceText(c, 'entrance')) + '</p>' +
      '<p class="sc-approx">' + esc(t('space.approx')) + '</p></div>' +
      '<div class="sc-actions"><button type="button" class="btn btn-gold" data-inside>' + esc(t('space.inside')) + ' →</button>' +
      '<button type="button" class="btn btn-ghost" data-book data-space-book="' + c + '">' + esc(t('book')) + '</button></div>';
  }
  function chooseFloor(e) {
    var b = e.target.closest('button[data-floor]'); if (!b || b.disabled || state.mode !== 'floor') return;
    var id = b.getAttribute('data-floor'); if (id === state.floor) return;
    var where = b.closest('#stack') ? '#stack' : '#floorSwitch';
    changeFloor(id).then(function () { var n = $(where + ' [data-floor="' + id + '"]'); if (n) n.focus({ preventScroll: true }); });
  }
  $('#stack').addEventListener('click', chooseFloor);
  $('#floorSwitch').addEventListener('click', chooseFloor);
  $('#spaceCard').addEventListener('click', function (e) {
    var b = e.target.closest('[data-inside]');
    if (b) { var r = b.getBoundingClientRect(); openInterior(spaces[state.space], null, r); return; }
    if (e.target.closest('[data-more]')) {
      var on = $('#spaceCard').classList.toggle('is-more');
      e.target.closest('[data-more]').setAttribute('aria-expanded', on);
    }
  });
  planSvg.addEventListener('click', function (e) {
    var c = codeOf(e); if (!c || dragMoved || state.mode !== 'floor' || c === state.space) return;
    showSpace(c);
  });
  planSvg.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var c = codeOf(e); if (!c || c === state.space || state.mode !== 'floor') return;
    e.preventDefault(); showSpace(c); $('#spaceCard [data-inside]').focus({ preventScroll: true });
  });
  // a dimmed space lights up a little under the pointer, with its label
  function planHot(c) { $$('.plan-space', planSvg).concat($$('.plan-pill', planMarks)).forEach(function (el) { el.classList.toggle('is-hot', !!c && el.getAttribute('data-space') === c && c !== state.space); }); }
  planSvg.addEventListener('pointerover', function (e) { if (e.pointerType === 'mouse') planHot(codeOf(e)); });
  planSvg.addEventListener('pointerout', function (e) { if (e.pointerType === 'mouse') planHot(null); });
  planMarks.addEventListener('click', function (e) {
    var b = e.target.closest('.plan-pic'); if (!b || dragMoved) return;
    openInterior(spaces[state.space], b.getAttribute('data-room'), b.getBoundingClientRect(), b);
  });

  // the hint shows briefly above the bar, then gets out of the way of the plan
  var hintTimer = 0;
  function floorHint() {
    var others = Object.keys(floors[state.floor].shapes).length > 1;
    if (isCompact() && planRect.maxPan > 20) showHint(t('floor.hint.touch'));
    else if (others) showHint(t(canHover() ? 'floor.hint' : 'floor.hint.other'));
  }
  function showHint(text) {
    var h = $('#floorHint');
    h.textContent = text;
    h.classList.add('is-on');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(hideHint, 4500);
  }
  function hideHint() { clearTimeout(hintTimer); $('#floorHint').classList.remove('is-on'); }

  // drag the plan sideways where the house is wider than the screen (phones)
  var dragMoved = false;
  (function () {
    var startX = 0, startPan = 0, id = null;
    stage.addEventListener('pointerdown', function (e) {
      if (state.mode !== 'floor' || planRect.maxPan <= 0) return;
      id = e.pointerId; startX = e.clientX; startPan = pan; dragMoved = false;
    });
    stage.addEventListener('pointermove', function (e) {
      if (id !== e.pointerId) return;
      var dx = e.clientX - startX;
      if (!dragMoved && Math.abs(dx) < 6) return;
      dragMoved = true;
      planEls.forEach(function (el) { el.classList.add('no-glide'); });
      pan = startPan + dx;
      layoutPlan();
    });
    function end(e) {
      if (id !== e.pointerId) return;
      id = null;
      planEls.forEach(function (el) { el.classList.remove('no-glide'); });
      setTimeout(function () { dragMoved = false; }, 50);
    }
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
  })();

  $('#backBtn').addEventListener('click', function () { goToStreet(); });
  $('#panLeft').addEventListener('click', function () { panPlan(1); });
  $('#panRight').addEventListener('click', function () { panPlan(-1); });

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
  var PANO_RATIO = 16 / 9;

  // `room`: the picture to start with (the first one of the space when left out)
  function renderInteriorFacts() {
    var s = panoState.unit, c = s.code, a = state.availability[c] || {};
    $('#interiorFacts').innerHTML = '<span>' + esc(aboutSize(s)) + '</span>' +
      (s.bedrooms ? '<span>' + esc(t('space.bedrooms')) + ': ' + s.bedrooms + '</span>' : '') +
      (statusOf(c) ? statusChip(c) : '') + (a.rent ? '<span>' + esc(rentText(a)) + '</span>' : '');
  }
  function openInterior(s, room, origin, from) {
    panoState.unit = s;
    panoState.from = from || document.activeElement;
    room = room || s.interiors[0];
    var c = s.code;
    dlg.setAttribute('data-c', c);
    $('#interiorEyebrow').textContent = spaceText(c, 'address');
    $('#interiorTitle').innerHTML = dot(c) + esc(spaceName(c));
    renderInteriorFacts();
    $('#interiorShop').hidden = !s.note;
    if (s.note) $('#interiorShop').textContent = t(s.note);
    $('#interiorBook').setAttribute('data-space-book', c);
    renderRooms(s, room);
    var r = origin || { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    var ox = clamp(r.left + r.width / 2, 0, innerWidth), oy = clamp(r.top + r.height / 2, 0, innerHeight);
    dlg.style.setProperty('--ox', ox + 'px');
    dlg.style.setProperty('--oy', oy + 'px');
    dlg.classList.remove('is-open', 'is-closing');
    dlg.style.transition = 'none'; panoImg.style.transition = 'none';
    var src = imgSrc(D.media.interiors[room]);
    panoImg.alt = t('room.' + room) + ' – ' + spaceName(s.code);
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
        panoImg.alt = t('room.' + room) + ' – ' + spaceName(panoState.unit.code);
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
      var g = panoState.from;
      if (g && g.isConnected && g.focus) g.focus({ preventScroll: true });
    }, reduced() ? 0 : 340);
  }
  $('#interiorClose').addEventListener('click', closeInterior);
  dlg.addEventListener('cancel', function (e) { e.preventDefault(); closeInterior(); });

  /* ---------------- booking form ---------------- */
  var booking = $('#booking');
  var form = $('#bookingForm');
  var select = $('#f-space');
  // the values in the email are the names, in the visitor's language
  function fillSpaceSelect(code) {
    var keep = code || (select.selectedOptions[0] && select.selectedOptions[0].getAttribute('data-code'));
    select.innerHTML = '<option value="">' + esc(t('form.space.any')) + '</option>' + D.spaces.map(function (s) {
      return '<option value="' + esc(spaceName(s.code)) + '" data-code="' + s.code + '"' + (keep === s.code ? ' selected' : '') + '>' + esc(spaceName(s.code)) + '</option>';
    }).join('');
  }
  // the shop has no question about adults and children
  function askPeople() { window.VisitForm.people(!(select.selectedOptions[0] && select.selectedOptions[0].getAttribute('data-code') === '1')); }
  select.addEventListener('change', askPeople);
  function openBooking(code) {
    fillSpaceSelect(code && spaces[code] ? code : null);
    window.VisitForm.show(state.lang);
    askPeople();
    $('#formStatus').textContent = '';
    form.hidden = false; $('#bookingDone').hidden = true;
    $$('[aria-invalid]', form).forEach(function (el) { el.removeAttribute('aria-invalid'); });
    booking.showModal();
    setTimeout(function () { $('#f-name').focus(); }, 30);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-book]'); if (!b) return;
    e.preventDefault();
    openBooking(b.getAttribute('data-space-book') || (state.mode === 'floor' ? state.space : null));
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
      action: 'visit', property: 'rond-point', unit: (select.options[select.selectedIndex] || select).getAttribute('data-code') || '',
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
        form.reset(); form.hidden = true; $('#bookingDone').hidden = false; $('#bookingDoneClose').focus();
      })
      .catch(function (e) { status.textContent = t(e.message === 'fields' ? 'form.invalid' : 'form.error'); })
      .then(function () { btn.disabled = false; btn.textContent = t('form.send'); });
  });

  /* ---------------- "Three spaces, three entrances": the marks on the doors ---------------- */
  function renderDoors() {
    $('#entrHint').textContent = t(canHover() ? 'entr.hint' : 'entr.hint.touch');
    D.doors.forEach(function (d, i) {
      $('[data-door="' + i + '"]').innerHTML = d.marks.map(function (m) {
        return '<button type="button" class="door-mark" data-space="' + m[0] + '" data-c="' + m[0] + '" style="left:' + m[1] + '%;top:' + m[2] + '%" aria-label="' + esc(t('space.open', { n: spaceName(m[0]) })) + '">' + m[0] + '<span aria-hidden="true">' + esc(spaceName(m[0])) + '</span></button>';
      }).join('');
    });
  }
  $('#entrGrid').addEventListener('click', function (e) { var b = e.target.closest('.door-mark'); if (b) openSpace(b.getAttribute('data-space')); });

  /* ---------------- "Look inside": the six interiors, per space ---------------- */
  function renderInside() {
    $('#insideHint').textContent = t(canHover() ? 'inside.hint' : 'inside.hint.touch');
    $('#insideGroups').innerHTML = D.spaces.slice().reverse().map(function (s) {
      return '<section class="inside-group" data-c="' + s.code + '" data-n="' + s.interiors.length + '"><h3>' + dot(s.code) + esc(spaceName(s.code)) + '</h3><div class="inside-pics">' + s.interiors.map(function (r) {
        var n = D.media.interiors[r];
        return '<button type="button" data-room="' + r + '" data-inside-space="' + s.code + '"><img loading="lazy" src="' + imgSrc(n, 1280) + '" srcset="' + imgSrc(n, 1280) + ' 1280w, ' + imgSrc(n, 2048) + ' 2048w" sizes="(min-width: 900px) 34vw, 100vw" alt="' + esc(t('alt.' + r.toLowerCase())) + '"><span aria-hidden="true">' + esc(t('room.' + r)) + '</span></button>';
      }).join('') + '</div>' + (s.note ? '<p class="inside-note">' + esc(t(s.note)) + '</p>' : '') + '</section>';
    }).join('');
  }
  $('#insideGroups').addEventListener('click', function (e) {
    var b = e.target.closest('[data-inside-space]'); if (!b) return;
    openInterior(spaces[b.getAttribute('data-inside-space')], b.getAttribute('data-room'), b.getBoundingClientRect(), b);
  });

  /* ---------------- the table: three spaces at a glance ---------------- */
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
    var anyStatus = D.spaces.some(function (s) { return statusOf(s.code); });
    var anyEpc = D.spaces.some(function (s) { return s.epc; });
    var cols = 6 + (anyStatus ? 1 : 0) + (anyEpc ? 1 : 0);
    // phones show the short column names; the full ones stay for screen readers
    var th2 = function (key) { return '<span class="th-long">' + esc(t(key)) + '</span><span class="th-short" aria-hidden="true">' + esc(t(key + '.short')) + '</span>'; };
    var html = '<table class="units-table space-table' + (anyStatus ? ' has-status' : '') + '"><thead><tr>' +
      '<th scope="col">' + esc(t('spaces.col.space')) + '</th>' +
      '<th scope="col" class="c-address">' + esc(t('spaces.col.address')) + '</th>' +
      '<th scope="col" class="c-floors">' + esc(t('spaces.col.floors')) + '</th>' +
      '<th scope="col" class="num c-beds">' + th2('spaces.col.bedrooms') + '</th>' +
      '<th scope="col" class="num">' + th2('spaces.col.size') + '</th>' +
      (anyStatus ? '<th scope="col" class="c-status">' + esc(t('spaces.col.status')) + '</th>' : '') +
      (anyEpc ? '<th scope="col" class="c-epc">' + esc(t('epc.col')) + '</th>' : '') +
      '<th scope="col" class="actions"><span class="sr-only">' + esc(t('spaces.col.actions')) + '</span></th>' +
      '</tr></thead><tbody>' + D.spaces.map(function (s) {
        var c = s.code, a = state.availability[c] || {}, live = statusChip(c) + (a.rent ? '<span class="row-rent">' + esc(rentText(a)) + '</span>' : '');
        return '<tr data-row="' + c + '" data-c="' + c + '" class="' + (s.epc ? 'has-epc ' : '') + (live ? 'has-live' : '') + '">' +
          '<th scope="row" class="code">' + dot(c) + '<span>' + esc(spaceName(c)) + '<small>' + esc(spaceText(c, 'address')) + '<br>' + esc(spaceText(c, 'floors')) + '</small></span></th>' +
          '<td class="c-address">' + esc(spaceText(c, 'address')) + '</td>' +
          '<td class="c-floors">' + esc(spaceText(c, 'floors')) + '</td>' +
          '<td class="num c-beds">' + (s.bedrooms ? s.bedrooms : '<span aria-hidden="true">–</span><span class="sr-only">' + esc(t('spaces.noBedrooms')) + '</span>') + '</td>' +
          '<td class="num">' + esc(aboutSize(s)) + '</td>' +
          (anyStatus ? '<td class="c-status">' + live + '</td>' : '') +
          (anyEpc ? '<td class="c-epc">' + (s.epc ? epcHtml(s.epc, spaceName(c)) : '<span aria-hidden="true">–</span><span class="sr-only">' + esc(t('epc.none')) + '</span>') + '</td>' : '') +
          '<td class="actions"><button type="button" class="btn btn-ghost explore-btn" data-show="' + c + '">' + esc(t('space.show')) + '</button>' +
          '<button type="button" class="btn btn-outline" data-book data-space-book="' + c + '">' + esc(t('book.short')) + '</button></td></tr>' +
          (live ? '<tr class="live-row" data-row="' + c + '" data-c="' + c + '"><td colspan="' + cols + '">' + live + '</td></tr>' : '') +
          (s.epc ? '<tr class="epc-row" data-row="' + c + '" data-c="' + c + '"><td colspan="' + cols + '"><span class="epc-name">' + esc(t('epc.col')) + '</span>' + epcHtml(s.epc, spaceName(c)) + '</td></tr>' : '');
      }).join('') + '</tbody></table>';
    $('#spaceTable').innerHTML = html;
  }
  // the button, or anywhere else on the row (on phones the button is hidden), opens the space on its plan
  $('#spaceTable').addEventListener('click', function (e) {
    if (e.target.closest('[data-book], a')) return;
    var b = e.target.closest('[data-show], tr[data-row]'); if (!b) return;
    openSpace(b.getAttribute('data-show') || b.getAttribute('data-row'));
  });

  /* ---------------- the scroll journey: down to the corner, through the shop and the wall, into the courtyard, up under the roof and back to the street ---------------- */
  // The scroll videos (…-light.mp4) have a keyframe every 12 frames and are held in memory, so seeking is instant in every browser.
  // `tail`: how far before its end a video stops; where the next one follows without a stop, on its very last frame.
  function Scrub(video, srcFn, posterFn, tail) { this.tail = tail || 0.05; this.v = video; this.srcFn = srcFn; this.posterFn = posterFn; this.reset(); }
  Scrub.prototype.reset = function () {
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = null; this.ready = false; this.loading = null; this.k = 0;
    this.v.removeAttribute('src'); this.v.removeAttribute('poster');
  };
  // load() is done when the file is in, so that the next one can follow; `shown` when its first picture is there
  Scrub.prototype.load = function () {
    if (this.loading) return this.loading;
    var self = this, v = this.v, src = this.srcFn();
    if (this.posterFn) v.poster = this.posterFn();
    this.loading = Loading.get(src).then(function (b) { return (self.url = URL.createObjectURL(b)); }, function () { return src; });
    this.shown = this.loading.then(function (url) {
      return new Promise(function (res) {
        v.preload = 'auto';
        v.src = url;
        v.addEventListener('loadeddata', function () {
          self.ready = true;
          // iOS only draws seeked frames after the video has played once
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
    var tt = k * (v.duration - this.tail);
    if (force || (!v.seeking && Math.abs(v.currentTime - tt) > 0.03)) { try { v.currentTime = tt; } catch (e) { /* ignore */ } }
  };
  Scrub.prototype.busy = function () { return this.ready && this.v.seeking; };

  // The journey: A1 (the hero) -> V3 -> E1 -> V4 -> I1 -> V5 -> I2 -> V6 -> E2 -> V7 -> I3 -> V8 -> E3.
  // Scrolling down plays each video forwards, scrolling up plays it backwards. Between two videos the
  // still holds for a moment with its caption. The videos start and end on their stills, so the still
  // takes over without a jump; where a video starts elsewhere (`fade` in data.js) it fades in over the still.
  // A small label shows in which space you are; it changes at the moment given in data.js (`space`).
  // Without a video (still loading, failed, or reduced motion) the stills fade into each other instead.
  var smooth = function (a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  var J = {
    sec: $('#explore'),
    wrap: $('#journeyLayers'),
    shade: $('#journeyShade'),
    bar: $('#journeyBar'),
    captions: $$('#journeyCopy [data-seg]'),
    stills: {}, segs: [], applied: new Map(),
    target: 0, cur: 0, raf: 0, introEnd: 0, heroSeen: true
  };
  (function buildJourney() {
    function still(name) {
      if (name === D.media.hero || J.stills[name]) return;
      var im = document.createElement('img');
      im.className = 'layer j-still'; im.alt = ''; im.decoding = 'async'; im.draggable = false;
      im.setAttribute('data-still', name);
      im.addEventListener('load', function () { requestTick(); });
      J.wrap.appendChild(im);
      J.stills[name] = im;
    }
    D.media.journey.forEach(function (j) {
      still(j.from); still(j.to);
      var v = document.createElement('video');
      v.className = 'layer j-video';
      v.muted = true; v.playsInline = true; v.preload = 'none'; v.tabIndex = -1;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      J.wrap.appendChild(v);
      J.segs.push({ el: v, name: j.video, from: j.from, to: j.to, fade: !!j.fade, seconds: j.seconds || 8,
        hold: j.hold == null ? 1 : j.hold, caption: j.caption || null, space: j.space || null,
        video: new Scrub(v, function () { return scrubSrc(j.video, 'light'); }, null, j.hold === 0 ? 0.022 : 0.05) });
    });
  })();
  // where each part starts and ends, as a share of the journey; the scroll length follows each clip's length.
  // HOLD is a normal stop, INTRO the start on the hero, both in seconds of video; one second of video takes
  // 9.2% of the screen height to scroll (8.4% on phones), so the whole journey is about as long as on Maison Blanche.
  var HOLD = 3.2, INTRO = 1.4;
  function buildTimeline() {
    var total = INTRO + J.segs.reduce(function (a, s) { return a + s.seconds + HOLD * s.hold; }, 0), at = INTRO;
    J.introEnd = INTRO / total;
    J.holdShare = HOLD / total;
    J.segs.forEach(function (s) {
      s.start = at / total; at += s.seconds;
      s.end = at / total; at += HOLD * s.hold;
      s.holdEnd = at / total;
    });
    J.sec.style.height = Math.round(total * (window.innerWidth < 900 ? 8.4 : 9.2) + 100) + 'vh';
  }

  // the label of the space you are in
  var spaceNow = $('#spaceNow'), nowCode = null;
  function spaceAt(i, u) {
    for (; i >= 0; i--) { var s = J.segs[i].space; if (s && u >= s[1]) return s[0]; u = 1; }
    return null;
  }
  function showNow(code) {
    if (code === nowCode) return;
    nowCode = code;
    spaceNow.classList.toggle('is-on', !!code);
    if (code) { spaceNow.setAttribute('data-c', code); spaceNow.querySelector('.space-now-name').textContent = spaceName(code); }
  }
  function stillsIn() {
    Object.keys(J.stills).forEach(function (n) {
      var src = screenSrc(n);
      if (J.stills[n].getAttribute('src') !== src) J.stills[n].setAttribute('src', src);
    });
  }
  // one after the other, in the order they are needed; done when they can all be seen
  function loadVideos() {
    return J.segs.reduce(function (chain, s) { return chain.then(function () { return s.video.load(); }); }, Promise.resolve())
      .then(function () { return Promise.all(J.segs.map(function (s) { return s.video.shown; })); });
  }
  var loadsStarted = false;
  function startLoads() {
    if (loadsStarted || gateOpen()) return;
    loadsStarted = true;
    stillsIn();
    if (reduced()) return;
    loadVideos();
  }
  function journeyTotal() { return Math.max(1, J.sec.offsetHeight - scene.offsetHeight); }
  function journeyProgress() { return clamp((window.scrollY - J.sec.offsetTop) / journeyTotal(), 0, 1); }
  function useVideo(s) { return s.video.ready && !s.video.v.error && !reduced(); }
  function renderJourney(p) {
    var want = new Map();
    function show(name, el, o, z) {
      if (!el || o <= 0) return;
      var c = want.get(el);
      if (!c || o > c.o) want.set(el, { o: o, z: z });
    }
    function showStill(name, o, z) { if (name !== D.media.hero) show(name, J.stills[name], o, z); }
    var segI = 0, phase = 'intro', u = 0, h = 0;
    if (p < J.introEnd) {
      // the hero picture first fills the screen; the first video starts on it and comes up over the loop
      var s0 = J.segs[0];
      if (state.mode === 'street') placeHero(smooth(0, 0.55, p / J.introEnd));
      if (useVideo(s0)) { s0.video.seek(0); show(null, s0.el, smooth(0.55, 1, p / J.introEnd), 3); }
    } else {
      for (var i = 0; i < J.segs.length; i++) { if (p < J.segs[i].holdEnd || i === J.segs.length - 1) { segI = i; break; } }
      if (state.mode === 'street' && heroFull < 1) placeHero(1);
      var s = J.segs[segI];
      var n = J.segs[segI + 1], prev = J.segs[segI - 1];
      if (p < s.end) {
        phase = 'video'; u = clamp((p - s.start) / (s.end - s.start), 0, 1);
        if (useVideo(s)) { s.video.seek(u); show(null, s.el, 1, 3); }
        else { showStill(s.from, 1, 2); showStill(s.to, smooth(0.2, 0.85, u), 3); }
        // where two videos meet without a stop, the other one already waits underneath on the frame of the join
        if (n && !s.hold && u > 0.8 && useVideo(n)) { n.video.seek(0); show(null, n.el, 1, 2); }
        if (prev && !prev.hold && u < 0.2 && useVideo(prev)) { prev.video.seek(1); show(null, prev.el, 1, 2); }
      } else {
        phase = 'hold'; h = (p - s.end) / J.holdShare;   // 0 to s.hold
        var v = useVideo(s);
        var here = J.stills[s.to].complete && J.stills[s.to].naturalWidth > 0;      // not in yet: the video stays on its last picture
        if (v && (h < 0.4 || !here)) { s.video.seek(1); show(null, s.el, 1, 2); }
        if (here || !v) showStill(s.to, v ? smooth(0, 0.3, h) : 1, 3);
        if (n && useVideo(n)) {
          // the next video comes in over the still: quickly when it starts on it, slowly when it does not
          var k = smooth(s.hold - (n.fade ? 0.65 : 0.2), s.hold, h);
          if (k > 0) { n.video.seek(0); show(null, n.el, k, 4); }
        }
      }
    }
    showNow(phase === 'intro' ? null : spaceAt(segI, phase === 'video' ? u : 1));
    J.wrap.querySelectorAll('.layer').forEach(function (el) {
      var w = want.get(el) || { o: 0, z: 1 }, had = J.applied.get(el) || {};
      var o = Math.round(w.o * 1000) / 1000;
      if (had.o !== o) { el.style.opacity = o; el.style.visibility = o > 0 ? 'visible' : 'hidden'; }
      if (had.z !== w.z) el.style.zIndex = w.z;
      J.applied.set(el, { o: o, z: w.z });
    });
    // each caption belongs to the still its video ends on: it comes in near the end of the video and stays through the hold;
    // where there is no stop (`caption` in data.js) it stays a moment into the next video
    J.captions.forEach(function (c) {
      var k = +c.getAttribute('data-seg'), g = J.segs[k];
      var on = k === segI && ((phase === 'video' && u > (g.caption ? g.caption[0] : 0.62)) || (phase === 'hold' && (h < g.hold - 0.14 || k === J.segs.length - 1)));
      if (g.caption && k === segI - 1 && phase === 'video' && u * J.segs[segI].seconds < g.caption[1]) on = true;
      if (c.classList.contains('is-on') !== !!on) c.classList.toggle('is-on', on);
    });
    var seen = p <= J.introEnd;
    if (seen !== J.heroSeen) { J.heroSeen = seen; playHero(); }
    J.shade.style.opacity = smooth(0, J.introEnd, p);
    J.bar.style.transform = 'scaleX(' + clamp((p - J.introEnd) / (1 - J.introEnd), 0, 1) + ')';
    J.bar.parentNode.classList.toggle('is-on', p > J.introEnd + 0.003 && p < 0.999);
  }
  function tick() {
    J.raf = 0;
    var dd = J.target - J.cur;
    J.cur = Math.abs(dd) < 0.0003 ? J.target : J.cur + dd * (reduced() ? 1 : 0.14);
    renderJourney(J.cur);
    var busy = J.segs.some(function (s) { return s.video.busy(); });
    if (J.cur !== J.target || busy) J.raf = requestAnimationFrame(tick);
  }
  function requestTick() { if (!J.raf) J.raf = requestAnimationFrame(tick); }

  function onScroll() {
    var y = window.scrollY;
    body.classList.toggle('is-away', y > 8);
    body.classList.toggle('is-scrolled', y > J.sec.offsetTop + J.sec.offsetHeight - headerH() - 2);
    if (state.mode === 'street') { J.target = journeyProgress(); requestTick(); }
    if (y > 8) { stopIntro(); if (state.hot) setHot(null); startLoads(); }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', function () {
    playHero();
    if (!document.hidden) requestTick();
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
    // to the first stop of the journey: the corner, with its caption
    var s0 = J.segs[0];
    var top = J.sec.offsetTop + journeyTotal() * (s0.end + (s0.holdEnd - s0.end) * 0.4);
    window.scrollTo({ top: top, behavior: reduced() ? 'auto' : 'smooth' });
  });
  $('.brand').addEventListener('click', function (e) {
    if (state.mode === 'floor') { e.preventDefault(); goToStreet(); }
  });

  // under the last caption: the three spaces as small buttons
  function renderCaptionSpaces() {
    $('#captionSpaces').innerHTML = D.spaces.map(function (s) { return '<button type="button" class="space-pill" data-space="' + s.code + '" data-c="' + s.code + '">' + dot(s.code) + esc(spaceName(s.code)) + '</button>'; }).join('');
  }
  $('#captionSpaces').addEventListener('click', function (e) { var c = codeOf(e); if (c) openSpace(c); });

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
    if (state.floor) cutaway.setAttribute('src', imgSrc(floors[state.floor].cutaway));
    J.segs.forEach(function (s) { s.video.reset(); });
    heroVideoOn = false; heroVideo.classList.remove('is-playing'); heroVideo.removeAttribute('src'); startHero();
    loadsStarted = false; startLoads();
    renderSwitches();
  }

  /* ---------------- keyboard and resize ---------------- */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (gateOpen()) { if (gateReopened) closeGate(); return; }
    if (dlg.open || booking.open) return;
    if (!pickerList.hidden) { closePickers(); return; }
    if (state.mode === 'floor') goToStreet();
  });
  var resizeRaf = 0;
  window.addEventListener('resize', function () {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(function () {
      arrange();
      layoutHero();
      if (state.mode === 'floor') { still(); aimPan(); layoutPlan(); }
      if (dlg.open) layoutPano(false);
      buildTimeline();
      onScroll();
    });
  });

  /* ---------------- start ---------------- */
  function renderAll() {
    renderTabs(); renderHouse(); renderDoors(); renderInside(); renderTable(); renderSwitches(); fillSpaceSelect(); renderCaptionSpaces();
    if (nowCode) { var c = nowCode; nowCode = null; showNow(c); }
    if (state.mode === 'floor' && state.space) { renderPlan(); layoutPlan(); }
    if (state.mode === 'street') layoutHero();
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
    arrange();
    buildTimeline();
    setMode('street');
    startHero();
    state.lang = lang; dict = window.LM_I18N[lang] || window.LM_I18N.en;
    applyI18n();
    renderAll();
    if (urlLang) { store.set('lang', urlLang); session.set('langChosen', urlLang); }
    if (gateNeeded(urlLang)) openGate(false);
    else { root.classList.remove('gate-open'); gateResolve(); }
    onScroll();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (state.mode === 'street') layoutHero(); });
    // the picture and the language screen first, then the three spaces light up one by one
    Promise.all([decode(heroPoster), gateClosed, Loading.done]).then(function () { body.classList.remove('hero-wait'); return wait(450); }).then(playIntro);
    // load the scroll videos once the first view is settled and the language is chosen
    // the loading screen: 100% is the hero and all the videos of Explore
    if (Loading.on) {
      Loading.need(heroPoster.decode ? heroPoster.decode().catch(function () {}) : null);
      Loading.expect(J.segs.map(function (s) { return s.video.srcFn(); }));
      Loading.need(loadVideos());
      Loading.start();
    }
    var pageLoaded = new Promise(function (r) { if (document.readyState === 'complete') r(); else window.addEventListener('load', r, { once: true }); });
    Promise.all([pageLoaded, gateClosed, Loading.done]).then(function () { return wait(saveData() ? 0 : 1200); }).then(function () { if (!saveData()) startLoads(); });
    Promise.resolve(window.loadAvailability ? window.loadAvailability() : {}).then(function (data) {
      if (!data || !Object.keys(data).length) return;
      state.availability = data;
      renderAll();
      if (panoState.unit) renderInteriorFacts();
    }).catch(function () { /* the list can't be read: show no prices and no statuses */ });
  }
  init();
})();

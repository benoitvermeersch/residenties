/* Hub: our properties on one map */
(function () {
  'use strict';

  var D = window.HUB;
  var I18N = window.HUB_I18N;
  var LANGS = ['nl', 'fr', 'en'];
  var LANG_NAMES = { nl: 'Nederlands', fr: 'Français', en: 'English' };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var root = document.documentElement;
  var body = document.body;
  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  var reduced = function () { return motionQuery.matches; };
  var canHover = function () { return hoverQuery.matches; };
  // The same keys as the Lago Maggiore site, so the language chosen here carries over.
  var store = {
    get: function (k) { try { return window.localStorage.getItem('lm.' + k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem('lm.' + k, v); } catch (e) { /* private mode */ } }
  };
  var session = {
    get: function (k) { try { return window.sessionStorage.getItem('lm.' + k); } catch (e) { return null; } },
    set: function (k, v) { try { window.sessionStorage.setItem('lm.' + k, v); } catch (e) { /* private mode */ } }
  };

  var state = { lang: 'en', statuses: null, free: {}, open: null, narrow: false, phone: false, s: 1 };

  /* ---------------- text ---------------- */
  function t(key) {
    var d = I18N[state.lang] || I18N.en;
    return d[key] != null ? d[key] : (I18N.en[key] != null ? I18N.en[key] : key);
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function propName(p) { return p.name[state.lang] || p.name.en; }
  function propAddress(p) { return p.address[state.lang] || p.address.en; }
  function applyI18n() {
    root.lang = state.lang;
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    document.title = t('meta.title');
    $('.footer-names').textContent = Object.keys(window.HUB.properties).map(function (id) { return propName(window.HUB.properties[id]); }).join(' · ');
    var md = $('meta[name="description"]'); if (md) md.content = t('meta.description');
    var lb = $('#langBtn');
    lb.querySelector('use').setAttribute('href', '#flag-' + state.lang);
    lb.querySelector('.lang-code').textContent = state.lang.toUpperCase();
    lb.setAttribute('aria-label', t('lang.label') + ': ' + LANG_NAMES[state.lang]);
    $('#hubHint').textContent = t(canHover() ? 'hero.hint' : 'hero.hint.touch');
  }
  function setLanguage(lang, remember) {
    if (LANGS.indexOf(lang) < 0) return;
    state.lang = lang;
    if (remember) store.set('lang', lang);
    applyI18n();
    renderAll();
  }
  function browserLanguage() {
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < list.length; i++) {
      var code = String(list[i]).slice(0, 2).toLowerCase();
      if (LANGS.indexOf(code) > -1) return code;
    }
    return null;
  }

  /* ---------------- language screen ---------------- */
  var gate = $('#langGate');
  var gateReopened = false;
  function setInert(on) {
    ['#siteHeader', 'main', '.site-footer'].forEach(function (s) {
      var el = $(s); if (!el) return;
      if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert');
    });
  }
  function gateOpen() { return root.classList.contains('gate-open'); }
  function openGate(reopen) {
    gateReopened = !!reopen;
    $('#gateClose').hidden = !reopen;
    gate.classList.remove('is-leaving');
    root.classList.add('gate-open');
    setInert(true);
    var pick = reopen ? state.lang : (store.get('lang') || browserLanguage() || state.lang);
    $$('#gateChoices [data-lang]').forEach(function (b) { b.classList.toggle('is-current', b.getAttribute('data-lang') === pick); });
    var first = $('#gateChoices .is-current') || $('#gateChoices button');
    setTimeout(function () { first.focus({ preventScroll: true }); }, 60);
  }
  function closeGate() {
    if (!gateOpen()) return;
    gate.classList.add('is-leaving');
    setInert(false);
    setTimeout(function () {
      root.classList.remove('gate-open');
      gate.classList.remove('is-leaving');
      if (gateReopened) $('#langBtn').focus({ preventScroll: true });
      reveal();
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
  $('#langBtn').addEventListener('click', function () { closeCard(); openGate(true); });

  /* ---------------- statuses (status.json, kept up to date by the CRM) ---------------- */
  // A property with a garages file (S-Park) shows how many garages are free; the others use status.json.
  function statusOf(id) {
    var n = state.free[id];
    if (n != null) return n > 0
      ? { cls: 'available', text: t(n === 1 ? 'status.garagesFree.one' : 'status.garagesFree').replace('{n}', n) }
      : { cls: 'full', text: t('status.Fully booked') };
    var s = state.statuses && state.statuses[id];
    return s ? { cls: D.statusStyles[s] || 'full', text: t('status.' + s) } : null;
  }
  function statusHTML(id, compact) {
    var s = statusOf(id); if (!s) return '';
    return '<span class="status ' + s.cls + (compact ? ' compact' : '') + '"><span class="dot ' + s.cls + '" aria-hidden="true"></span>' + esc(s.text) + '</span>';
  }
  function getJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function loadStatuses() {
    var jobs = [getJSON('status.json')
      .then(function (j) { state.statuses = j; })
      .catch(function () { state.statuses = null; /* unknown: show no status rather than a wrong one */ })];
    Object.keys(D.properties).forEach(function (id) {
      var f = D.properties[id].garagesFile; if (!f) return;
      jobs.push(getJSON(f)
        .then(function (list) { state.free[id] = (Array.isArray(list) ? list : []).filter(function (g) { return g && g.status === 'free'; }).length; })
        .catch(function () { delete state.free[id]; /* falls back to status.json */ }));
    });
    return Promise.all(jobs);
  }

  /* ---------------- links ---------------- */
  function linkFor(p) {
    if (!p.link) return null;
    if (p.link.internal) return { href: p.link.internal + '?lang=' + state.lang, external: false };
    return { href: p.link[state.lang] || p.link.en, external: true };
  }
  // "Explore", or as long as a property has no page (no `link`, but a `mail` in hub-data.js) a button that opens an email
  function exploreHTML(p, cls) {
    var l = linkFor(p);
    if (!l) {
      return p.mail ? '<a class="btn btn-gold ' + (cls || '') + '" href="' + esc('mailto:' + p.mail.to + '?subject=' + encodeURIComponent(p.mail.subject)) + '">' +
        esc(t('card.ask')) + ' <span aria-hidden="true">→</span></a>' : '';
    }
    return '<a class="btn btn-gold ' + (cls || '') + '" href="' + esc(l.href) + '"' +
      (l.external ? ' target="_blank" rel="noopener" aria-label="' + esc(t('card.explore') + ' ' + propName(p) + ' – ' + t('card.external')) + '"' : '') + '>' +
      esc(t('card.explore')) + (l.external ? ' <span aria-hidden="true">↗</span>' : ' <span aria-hidden="true">→</span>') + '</a>';
  }
  function townName(p) { return t('map.' + p.town); }

  /* ---------------- map ---------------- */
  var stage = $('#stage');
  var mapEl = $('#map');
  var mapImg = $('#mapImg');
  var markersBox = $('#markers');
  var labelsBox = $('#mapLabels');
  var card = $('#propCard');
  function pct(v, total) { return (v / total * 100) + '%'; }

  function renderLabels() {
    labelsBox.innerHTML = D.labels.map(function (l) {
      var at = state.phone && l.atPhone ? l.atPhone : l.at;
      return '<span class="map-label ' + l.kind + (l.wideOnly ? ' wide-only' : '') + '" style="left:' + pct(at[0], D.map.width) + ';top:' + pct(at[1], D.map.height) +
        (l.rotate ? ';--rot:' + l.rotate + 'deg' : '') + '">' + esc(t(l.key)) + '</span>';
    }).join('');
  }

  function renderMarkers() {
    var openId = state.open;
    markersBox.innerHTML = '';
    D.markers.forEach(function (m, i) {
      var props = m.props.map(function (id) { return D.properties[id]; });
      var place = state.phone && m.phone ? m.phone : m;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'marker marker-' + m.id + ' name-' + place.name + (props.length > 1 ? ' is-group' : '');
      b.setAttribute('data-id', m.id);
      b.style.left = pct(m.point[0], D.map.width);
      b.style.top = pct(m.point[1], D.map.height);
      b.style.setProperty('--delay', (i * 140) + 'ms');
      b.style.setProperty('--shift', place.shift || 0);
      var label = props.map(function (p, k) {
        return propName(p) + (statusOf(m.props[k]) ? ', ' + statusOf(m.props[k]).text : '');
      }).join('; ');
      b.setAttribute('aria-label', (m.title ? t(m.title) + ': ' : '') + label);
      b.setAttribute('aria-expanded', openId === m.id ? 'true' : 'false');
      b.setAttribute('aria-controls', 'propCard');
      var icons = props.map(function (p, k) {
        return '<img class="m-icon m-icon-' + m.props[k] + '" src="' + esc(p.icon) + '" alt="" draggable="false">';
      }).join('');
      var rows = props.map(function (p, k) {
        return '<span class="m-row"><span class="m-name">' + esc(p.short) + '</span>' + statusHTML(m.props[k], true) + '</span>';
      }).join('');
      var text = '<span class="m-text" aria-hidden="true">' + (m.title ? '<span class="m-title">' + esc(t(m.title)) + '</span>' : '') + rows + '</span>';
      // the name always comes under the building: under the dot ('below') or between building and dot ('stack')
      b.innerHTML =
        '<span class="m-above" aria-hidden="true"><span class="m-icons"><span class="m-glow"></span>' + icons + '</span>' + (place.name === 'stack' ? text : '') + '</span>' +
        '<span class="m-pin" aria-hidden="true"></span>' +
        (place.name === 'stack' ? '' : text);
      if (openId === m.id) b.classList.add('is-active');
      markersBox.appendChild(b);
      // nameLeft / nameRight: the edge of the name decides, and the building stands centred above it
      var half = $('.m-text', b).offsetWidth / 2;
      if (place.nameLeft != null) b.style.setProperty('--dx', (place.nameLeft + half) + 'px');
      else if (place.nameRight != null) b.style.setProperty('--dx', (place.nameRight - half) + 'px');
    });
  }

  // Fit the map: cover the screen on wide screens; on narrow (phone) screens zoom out until every marker fits.
  function layout() {
    var W = stage.clientWidth, H = stage.clientHeight;
    var MW = D.map.width, MH = D.map.height;
    // narrow: phones, portrait tablets and short landscape phones
    var narrow = W < 760 || W < H * 0.95 || H < 560;
    var short = narrow && W > H;
    var phone = narrow && (W < 700 || short);
    var changed = narrow !== state.narrow || phone !== state.phone;
    state.narrow = narrow;
    state.phone = phone;
    body.classList.toggle('is-narrow', narrow);
    body.classList.toggle('is-short', short);
    var xs = D.markers.map(function (m) { return m.point[0]; }), ys = D.markers.map(function (m) { return m.point[1]; });
    var bx0 = Math.min.apply(null, xs), bx1 = Math.max.apply(null, xs), by0 = Math.min.apply(null, ys), by1 = Math.max.apply(null, ys);
    var headerH = $('#siteHeader').offsetHeight;
    var top = headerH, bottom = H;
    if (narrow) {
      var copy = $('.hub-copy'), legend = $('#legend');
      top = short ? headerH + 6 : copy.offsetTop + copy.offsetHeight + 8;
      bottom = legend.offsetTop - 8;
    }
    // Buildings grow and shrink with the map (k = 1 is their size on a laptop screen).
    // pads: room needed around the dots for the buildings and their names, in screen pixels
    var sCover = Math.max(W / MW, H / MH);
    var k, pad, s;
    if (narrow) {
      k = 0.42;
      for (var i = 0; i < 8; i++) {
        pad = phone
          ? { l: Math.max(51 + 67 * k, 10 + 130 * k), r: 66, t: 82 + 84 * k, b: 72 }
          : { l: 10 + 124 * k, r: Math.max(106, 8 + 126 * k), t: 20 + 100 * k, b: 72 };
        var sFit = Math.min((W - pad.l - pad.r) / (bx1 - bx0), (bottom - top - pad.t - pad.b) / (by1 - by0));
        s = Math.min(sCover, sFit);
        k = clamp(s / 0.29, 0.42, 1);
      }
    } else {
      s = Math.max(sCover, 0.235); // never smaller than on a 1280 px screen, so that all names keep their room
      k = clamp(s / 0.294, 0.85, 1.35);
      pad = { l: 150 * k, r: 220 * k, t: 190 * k, b: 120 * k };
    }
    body.style.setProperty('--mk', k.toFixed(3));
    var mw = MW * s, mh = MH * s;
    var cx = (bx0 + bx1) / 2 * s + (pad.r - pad.l) / 2;
    var cy = (by0 + by1) / 2 * s + (pad.b - pad.t) / 2;
    var ox = W / 2 - cx;
    var oy = (top + bottom) / 2 - cy;
    if (!narrow) {
      // wide screens: the map always fills the screen
      ox = mw >= W ? clamp(ox, W - mw, 0) : (W - mw) / 2;
      // low windows: move the map up a little when the name of the lowest marker would touch the title (or the small line above it)
      var hubCopy = $('.hub-copy'), small = $('.eyebrow', hubCopy), range = document.createRange();
      range.selectNodeContents(small);
      var beside = xs[ys.indexOf(by1)] * s + ox - 90 > range.getBoundingClientRect().right;
      oy = Math.min(oy, hubCopy.offsetTop + (beside ? $('h1', hubCopy) : small).offsetTop - 76 - by1 * s);
      oy = mh >= H ? clamp(oy, H - mh, 0) : oy;
    }
    // narrow screens keep every marker in view; the map edges then fade into the background
    state.s = s;
    mapEl.style.width = mw + 'px';
    mapEl.style.height = mh + 'px';
    mapEl.style.transform = 'translate(' + Math.round(ox) + 'px,' + Math.round(oy) + 'px)';
    mapEl.classList.toggle('is-floating', narrow || mh < H - 1);
    mapImg.sizes = Math.ceil(mw) + 'px';
    if (changed) { renderLabels(); renderMarkers(); }
    if (state.open) positionCard();
  }

  /* ---------------- property card ---------------- */
  function itemHTML(id, headingId) {
    var p = D.properties[id];
    var media = p.photo
      ? '<img src="' + esc(p.photo) + '" alt="' + esc(propName(p)) + '" loading="lazy">'
      : '<span class="pc-model"><img src="' + esc(p.icon) + '" alt="' + esc(propName(p)) + '" loading="lazy"></span>';
    return '<article class="pc-item">' +
      '<div class="pc-media">' + media + '</div>' +
      '<div class="pc-body">' +
        '<p class="eyebrow">' + esc(townName(p)) + '</p>' +
        '<h3' + (headingId ? ' id="' + headingId + '" tabindex="-1"' : '') + '>' + esc(propName(p)).replace(/S-Park|Rond-Point/, '<span class="nowrap">$&</span>') + '</h3>' +
        '<p class="pc-address"><span class="sr-only">' + esc(t('card.address')) + ': </span>' + esc(propAddress(p)).replace(/(\d{4}) /, '$1&nbsp;') + '</p>' +
        statusHTML(id) +
        '<div class="pc-actions">' + exploreHTML(p) + '</div>' +
      '</div>' +
    '</article>';
  }
  function openCard(id, focus) {
    var m = D.markers.filter(function (x) { return x.id === id; })[0]; if (!m) return;
    state.open = id;
    card.classList.toggle('is-group', m.props.length > 1);
    card.innerHTML =
      '<button type="button" class="btn-icon pc-close" aria-label="' + esc(t('card.close')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>' +
      (m.title ? '<p class="pc-group-title" id="propCardTitle" tabindex="-1">' + esc(t(m.title)) + '</p>' : '') +
      '<div class="pc-items">' + m.props.map(function (pid, k) { return itemHTML(pid, !m.title && k === 0 ? 'propCardTitle' : null); }).join('') + '</div>';
    card.hidden = false;
    card.classList.remove('is-in'); void card.offsetWidth; card.classList.add('is-in');
    $$('.marker').forEach(function (b) {
      var on = b.getAttribute('data-id') === id;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    body.classList.add('has-card');
    positionCard();
    if (focus !== false) { var h = $('#propCardTitle'); if (h) h.focus({ preventScroll: true }); }
  }
  function closeCard(returnFocus) {
    if (!state.open) return;
    var id = state.open;
    state.open = null;
    card.hidden = true;
    body.classList.remove('has-card');
    $$('.marker').forEach(function (b) { b.classList.remove('is-active'); b.setAttribute('aria-expanded', 'false'); });
    if (returnFocus) { var mk = $('.marker[data-id="' + id + '"]'); if (mk) mk.focus({ preventScroll: true }); }
  }
  // Beside the marker on wide screens; a sheet at the bottom on phones (CSS).
  function positionCard() {
    if (!state.open || card.hidden) return;
    if (state.narrow) { card.style.left = card.style.top = ''; return; }
    var mk = $('.marker[data-id="' + state.open + '"]'); if (!mk) return;
    var sr = stage.getBoundingClientRect(), pr = mk.querySelector('.m-pin').getBoundingClientRect();
    var py = pr.top + pr.height / 2 - sr.top;
    // the whole marker: building, dot and name
    var x0 = Infinity, x1 = -Infinity;
    $$('.m-above, .m-pin, .m-text', mk).forEach(function (el) { var r = el.getBoundingClientRect(); x0 = Math.min(x0, r.left - sr.left); x1 = Math.max(x1, r.right - sr.left); });
    var W = stage.clientWidth, H = stage.clientHeight;
    var cw = card.offsetWidth, ch = card.offsetHeight;
    var gap = 22, edge = 20;
    var minTop = $('#siteHeader').offsetHeight + 12;
    var left;
    if (x1 + gap + cw <= W - edge) left = x1 + gap;
    else if (x0 - gap - cw >= edge) left = x0 - gap - cw;
    else left = clamp((x0 + x1) / 2 - cw / 2, edge, W - cw - edge);
    card.style.left = left + 'px';
    card.style.top = clamp(py - ch / 2 - 30, minTop, Math.max(minTop, H - ch - edge)) + 'px';
  }
  markersBox.addEventListener('click', function (e) {
    var b = e.target.closest('.marker'); if (!b) return;
    var id = b.getAttribute('data-id');
    if (state.open === id) closeCard(); else openCard(id);
  });
  card.addEventListener('click', function (e) { if (e.target.closest('.pc-close')) closeCard(true); });
  stage.addEventListener('click', function (e) { if (!e.target.closest('.marker')) closeCard(); });

  /* ---------------- list of all properties ---------------- */
  function renderList() {
    $('#listGrid').innerHTML = Object.keys(D.properties).map(function (id) {
      var marker = D.markers.filter(function (m) { return m.props.indexOf(id) > -1; })[0];
      return '<div class="list-card">' + itemHTML(id) +
        '<button type="button" class="text-link show-on-map" data-marker="' + esc(marker.id) + '">' + esc(t('list.showOnMap')) + '</button></div>';
    }).join('');
  }
  $('#listGrid').addEventListener('click', function (e) {
    var b = e.target.closest('[data-marker]'); if (!b) return;
    var id = b.getAttribute('data-marker');
    window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
    var tries = 0;
    (function waitTop() {
      if (window.scrollY > 4 && tries++ < 60) return setTimeout(waitTop, 50);
      openCard(id);
    })();
  });

  /* ---------------- page ---------------- */
  function renderAll() {
    renderLabels(); renderMarkers(); renderList();
    if (state.open) openCard(state.open, false);
  }
  function onScroll() {
    body.classList.toggle('is-scrolled', window.scrollY > $('#hub').offsetHeight - $('#siteHeader').offsetHeight - 2);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  var resizeRaf = 0;
  window.addEventListener('resize', function () {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(function () { layout(); onScroll(); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (gateOpen()) { if (gateReopened) closeGate(); return; }
    closeCard(true);
  });
  $('.brand').addEventListener('click', function () { closeCard(); });

  var revealed = false;
  function reveal() {
    if (revealed || gateOpen()) return;
    revealed = true;
    var go = function () { requestAnimationFrame(function () { body.classList.add('is-ready'); }); };
    if (mapImg.complete) go(); else { mapImg.addEventListener('load', go, { once: true }); setTimeout(go, 1500); }
  }

  function init() {
    var urlLang = (location.search.match(/[?&]lang=(\w+)/) || [])[1];
    if (LANGS.indexOf(urlLang) < 0) urlLang = null;
    var lang = urlLang || store.get('lang') || browserLanguage() || 'en';
    if (LANGS.indexOf(lang) < 0) lang = 'en';
    state.lang = lang;
    if (urlLang) { store.set('lang', urlLang); session.set('langChosen', urlLang); }
    applyI18n();
    renderLabels();
    layout();
    renderMarkers();
    renderList();
    onScroll();
    if (!urlLang && !session.get('langChosen')) openGate(false);
    else { root.classList.remove('gate-open'); reveal(); }
    loadStatuses().then(function () { renderAll(); layout(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { renderMarkers(); });
  }
  init();
})();

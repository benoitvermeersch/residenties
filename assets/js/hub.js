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

  var state = { lang: 'en', statuses: null, live: {}, waiting: true, free: {}, open: null, narrow: false, phone: false, s: 1 };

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

  /* ---------------- statuses (from the live list; status.json for what isn't in it, or when it can't be read) ---------------- */
  // In the live list: 0 available = "Fully booked", 1 to 3 = "Few left", 4 or more = "Available"; S-Park shows how many garages are free now.
  // Not in the live list: the line in status.json, and for S-Park its garages.json.
  function statusOf(id) {
    var n = state.free[id];
    if (n != null) return n > 0
      ? { cls: 'available', text: t(n === 1 ? 'status.garagesFree.one' : 'status.garagesFree').replace('{n}', n) }
      : { cls: 'full', text: t('status.Fully booked') };
    var a = state.live[id];
    var s = a != null ? (a === 0 ? 'Fully booked' : a < 4 ? 'Few left' : 'Available') : state.statuses && state.statuses[id];
    // a long text can have a shorter one for the labels on phones (status.short.… in hub-i18n.js)
    return s ? { cls: D.statusStyles[s] || 'full', text: t('status.' + s), short: (I18N[state.lang] || {})['status.short.' + s] } : null;
  }
  function statusHTML(id, compact) {
    // while the list is on its way the labels on the map already keep the room for it
    if (state.waiting) return compact ? '<span class="status compact is-waiting"><span class="dot"></span>' + esc(t('status.Fully booked')) + '</span>' : '';
    var s = statusOf(id); if (!s) return '';
    return '<span class="status ' + s.cls + (compact ? ' compact' : '') + '"><span class="dot ' + s.cls + '" aria-hidden="true"></span>' + esc(compact && state.phone && s.short || s.text) + '</span>';
  }
  function getJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  // Nothing is shown until the live list is there (or can't be read), so that no old status flashes by first.
  function loadStatuses() {
    var ids = Object.keys(D.properties);
    var file = getJSON('status.json').catch(function () { return null; /* unknown: show no status rather than a wrong one */ });
    var live = window.LiveList
      ? Promise.all(ids.map(function (id) { return window.LiveList.units(id); })).catch(function () { return []; })
      : Promise.resolve([]);
    return Promise.all([live, file]).then(function (r) {
      state.statuses = r[1];
      return Promise.all(ids.map(function (id, i) {
        var units = r[0][i] || {}, codes = Object.keys(units), garages = D.properties[id].garagesFile;
        var open = codes.filter(function (c) { return units[c].status === 'available'; });
        if (codes.length) {
          if (garages) state.free[id] = open.filter(function (c) { return !units[c].availableFrom; }).length;   // free today
          else state.live[id] = open.length;
          return null;
        }
        return !garages ? null : getJSON(garages)
          .then(function (list) { state.free[id] = (Array.isArray(list) ? list : []).filter(function (g) { return g && g.status === 'free'; }).length; })
          .catch(function () { delete state.free[id]; /* falls back to status.json */ });
      }));
    });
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

  function markerLabel(m) {
    return (m.title ? t(m.title) + ': ' : '') + m.props.map(function (id) {
      var s = statusOf(id); return propName(D.properties[id]) + (s ? ', ' + s.text : '');
    }).join('; ');
  }
  function markerText(m) {
    return (m.title ? '<span class="m-title">' + esc(t(m.title)) + '</span>' : '') + m.props.map(function (id) {
      return '<span class="m-row"><span class="m-name">' + esc(D.properties[id].short) + '</span>' + statusHTML(id, true) + '</span>';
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
      b.setAttribute('aria-label', markerLabel(m));
      b.setAttribute('aria-expanded', openId === m.id ? 'true' : 'false');
      b.setAttribute('aria-controls', 'propCard');
      var icons = props.map(function (p, k) {
        return '<img class="m-icon m-icon-' + m.props[k] + '" src="' + esc(p.icon) + '" alt="" draggable="false">';
      }).join('');
      var text = '<span class="m-text" aria-hidden="true">' + markerText(m) + '</span>';
      // the name always comes under the building: under the dot ('below') or between building and dot ('stack')
      b.innerHTML =
        '<span class="m-above" aria-hidden="true"><span class="m-icons"><span class="m-glow"></span>' + icons + '</span>' + (place.name === 'stack' ? text : '') + '</span>' +
        '<span class="m-pin" aria-hidden="true"></span>' +
        (place.name === 'stack' ? '' : text);
      if (openId === m.id) b.classList.add('is-active');
      markersBox.appendChild(b);
    });
    placeNames();
  }
  // How far the building and its name stand to the side of their dot (hub-data.js). The name is always centred under the building,
  // so where a text gets longer (another status or language) the two move together. The dots never move.
  function placeNames() {
    D.markers.forEach(function (m) {
      var b = $('.marker[data-id="' + m.id + '"]'); if (!b) return;
      var place = state.phone && m.phone ? m.phone : m;
      var half = $('.m-text', b).offsetWidth / 2, x = m.point[0] * state.s + state.ox;
      var dx = place.nameLeft != null ? place.nameLeft + half : place.nameRight != null ? place.nameRight - half : (place.shift || 0) * 128 * state.k;
      if (place.nameMax != null) dx = Math.min(dx, place.nameMax - half);
      dx = Math.max(6 + half - x, Math.min(stage.clientWidth - 6 - half - x, dx));     // never off the screen
      b.style.setProperty('--dx', dx.toFixed(1) + 'px');
    });
  }
  // the statuses have arrived: fill them in where they belong, without playing the entrance of the markers or the card again
  function refreshStatuses() {
    D.markers.forEach(function (m) {
      var b = $('.marker[data-id="' + m.id + '"]'); if (!b) return;
      b.setAttribute('aria-label', markerLabel(m));
      $('.m-text', b).innerHTML = markerText(m);
      b.classList.add('has-news');
    });
    placeNames();
    $$('[data-status-of]').forEach(function (el) { el.innerHTML = statusHTML(el.getAttribute('data-status-of')); });
    if (state.open) positionCard();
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
    state.s = s; state.k = k; state.ox = ox;
    mapEl.style.width = mw + 'px';
    mapEl.style.height = mh + 'px';
    mapEl.style.transform = 'translate(' + Math.round(ox) + 'px,' + Math.round(oy) + 'px)';
    mapEl.classList.toggle('is-floating', narrow || mh < H - 1);
    mapImg.sizes = Math.ceil(mw) + 'px';
    if (changed) { renderLabels(); renderMarkers(); } else placeNames();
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
        '<span class="status-slot" data-status-of="' + esc(id) + '">' + statusHTML(id) + '</span>' +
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
    loadStatuses().then(function () { state.waiting = false; refreshStatuses(); layout(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { renderMarkers(); });
  }
  init();
})();

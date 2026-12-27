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
    set: function (k, v) { try { window.localStorage.setItem('lm.' + k, v); } catch (e) { /* private mode */ } },
    remove: function (k) { try { window.localStorage.removeItem('lm.' + k); } catch (e) { /* private mode */ } }
  };
  var session = {
    get: function (k) { try { return window.sessionStorage.getItem('lm.' + k); } catch (e) { return null; } },
    set: function (k, v) { try { window.sessionStorage.setItem('lm.' + k, v); } catch (e) { /* private mode */ } }
  };

  var state = { lang: 'en', statuses: null, live: {}, later: {}, units: {}, parking: {}, garagePrice: null, read: false, waiting: true, free: {}, spaces: {}, facts: {}, open: null, narrow: false, phone: false, s: 1 };

  /* ---------------- text ---------------- */
  function t(key, vars) {
    var d = I18N[state.lang] || I18N.en;
    var s = d[key] != null ? d[key] : (I18N.en[key] != null ? I18N.en[key] : key);
    return vars ? s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; }) : s;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function propName(p) { return p.name[state.lang] || p.name.en; }
  function propAddress(p) { return p.address[state.lang] || p.address.en; }
  function applyI18n() {
    root.lang = state.lang;
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-html]').forEach(function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    $$('[data-i18n-placeholder]').forEach(function (el) { el.placeholder = t(el.getAttribute('data-i18n-placeholder')); });
    $$('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    document.title = t('meta.title');
    $('.footer-names').textContent = Object.keys(window.HUB.properties).map(function (id) { return propName(window.HUB.properties[id]); }).join(' · ');
    var md = $('meta[name="description"]'); if (md) md.content = t('meta.description');
    ['#langBtn', '#welcomeLang'].forEach(function (s) {
      var lb = $(s);
      lb.querySelector('use').setAttribute('href', '#flag-' + state.lang);
      lb.querySelector('.lang-code').textContent = state.lang.toUpperCase();
      lb.setAttribute('aria-label', t('lang.label') + ': ' + LANG_NAMES[state.lang]);
    });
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
  var gateReopened = false, gateFrom = null;
  // what lies under the language screen or the first screen can't be reached
  function setInert(gateOn) {
    [['#siteHeader', gateOn || welcomeOpen()], ['main', gateOn || welcomeOpen()], ['.site-footer', gateOn || welcomeOpen()], ['#welcome', gateOn]].forEach(function (x) {
      if (x[1]) $(x[0]).setAttribute('inert', ''); else $(x[0]).removeAttribute('inert');
    });
  }
  function gateOpen() { return root.classList.contains('gate-open'); }
  function openGate(reopen) {
    gateReopened = !!reopen;
    gateFrom = reopen ? document.activeElement : null;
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
    if (!gateReopened) openWelcome();       // first the language, then what is available, then the map
    setInert(false);
    setTimeout(function () {
      root.classList.remove('gate-open');
      gate.classList.remove('is-leaving');
      if (gateReopened) (gateFrom || $('#langBtn')).focus({ preventScroll: true });
      else if (welcomeOpen()) $('#welcomeTitle').focus({ preventScroll: true });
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
  $('#welcomeLang').addEventListener('click', function () { openGate(true); });

  /* ---------------- first screen: what is available, and an email address for who wants to be kept informed ---------------- */
  // Shown once per visit, after the language. The button "Available" at the top of the map opens it again.
  // Everything on it comes from the live list; floors, sizes and bedrooms from the data.js of the property's page.
  var welcome = $('#welcome'), mailForm = $('#mailForm'), mailInput = $('#m-email'), situation = $('#m-situation');
  var welcomeFrom = null, letGo = false;
  function welcomeOpen() { return root.classList.contains('welcome-open'); }
  function openWelcome(from) {
    welcomeFrom = from || null;
    session.set('welcome', '1');
    welcome.hidden = false;
    welcome.classList.remove('is-leaving');
    root.classList.add('welcome-open');
    $('#welcomeScroll').scrollTop = 0;
    if (from) { setInert(false); setTimeout(function () { $('#welcomeTitle').focus({ preventScroll: true }); }, 60); }
    seeMail();
  }
  function closeWelcome() {
    if (!welcomeOpen()) return;
    root.classList.remove('welcome-open');
    welcome.classList.add('is-leaving');
    setInert(false);
    setTimeout(function () {
      welcome.classList.remove('is-leaving');
      welcome.hidden = true;
      if (welcomeFrom) welcomeFrom.focus({ preventScroll: true });
      reveal();
    }, reduced() ? 0 : 500);
  }

  // whole amounts without decimals, others with two; never rounded
  function money(v) {
    var d = Math.round(v * 100) % 100 ? 2 : 0;
    return new Intl.NumberFormat(state.lang, { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
  }
  function fmtDate(iso) {
    var s = new Intl.DateTimeFormat(state.lang === 'en' ? 'en-GB' : state.lang, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso + 'T12:00:00'));
    return (state.lang === 'fr' ? s.replace(/^1 /, '1er ') : s).replace(/ /g, '\u00a0');
  }
  function rentText(rent, costs, vat) {
    if (!rent) return '';
    return '<span>' + esc(t('rent.month', { rent: money(rent) })) + '</span>' + (costs || vat ? ' <span class="w-extra">' + esc(costs ? t('rent.costs', { costs: money(costs) }) : t(vat)) + '</span>' : '');
  }
  function unitName(code) {
    var own = 'unit.' + code;       // Rond-Point: "Triplex 2B"
    return I18N.en[own] ? t(own) : t('unit.apartment', { n: code.replace('GV', t('unit.ground')) });
  }
  function unitFacts(id, code) {
    var u = (state.facts[id] || {})[code]; if (!u) return '';
    var size = u.size == null ? '' : u.about ? t('unit.about', { n: u.size })
      : new Intl.NumberFormat(state.lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(u.size) + ' m²';
    return [u.floor && I18N.en['floor.' + u.floor] ? t('floor.' + u.floor) : '',
      u.bedrooms ? t(u.bedrooms === 1 ? 'unit.bedrooms.one' : 'unit.bedrooms.other', { n: u.bedrooms }) : '',
      size.replace(/ /g, '\u00a0')].filter(Boolean).join(' · ');
  }
  // S-Park: an outdoor parking space ("A", "B" or "C"), not a garage ("S3/B12")
  function isSpace(code) { return /^[ABC]$/.test(code); }
  // [{ id, first, rows: [{ name, facts, from, when, price }] }], what is available soonest first
  function offers() {
    var number = function (a, b) { return a.localeCompare(b, undefined, { numeric: true }); };
    return Object.keys(D.properties).map(function (id, order) {
      var p = D.properties[id], units = state.units[id] || {}, rows = [];
      var open = Object.keys(units).filter(function (c) { return units[c].status === 'available'; });
      if (p.garagesFile) {
        // garages: one line for the ones that are free now, and one for each later day; then the same for the outdoor parking spaces
        [open.filter(function (c) { return !isSpace(c); }), open.filter(isSpace)].forEach(function (some, spaces) {
          var byDay = {};
          some.sort(number).forEach(function (c) { var d = units[c].availableFrom || ''; (byDay[d] = byDay[d] || []).push(c.replace('/B', '/')); });
          Object.keys(byDay).sort().forEach(function (d) {
            var list = byDay[d], one = list.length === 1;
            rows.push({ from: d, green: units[Object.keys(units).filter(function (c) { return c.replace('/B', '/') === list[0]; })[0]].green, name: t((spaces ? 'space' : 'garage') + (one ? '.one' : '.other'), { n: list.length, list: list[0] }), facts: one ? '' : list.join(', '),
              when: d ? t('from.garage', { date: fmtDate(d) }) : t('now'), price: rentText(state.garagePrice || units[some[0]].rent, 0, one ? 'rent.vat' : 'rent.vat.each') });
          });
        });
      } else {
        open.sort(function (a, b) { return number(units[a].availableFrom || '', units[b].availableFrom || '') || number(a, b); }).forEach(function (c) {
          var u = units[c];
          rows.push({ from: u.availableFrom || '', green: u.green, name: unitName(c), facts: unitFacts(id, c), when: u.availableFrom ? t('from', { date: fmtDate(u.availableFrom) }) : t('now'), price: rentText(u.rent, u.costs) });
        });
      }
      var first = rows.length ? rows.map(function (r) { return r.from; }).sort()[0] : '9';
      if (p.parking) ['underground', 'covered', 'outside'].forEach(function (k) {
        var x = (state.parking[id] || {})[k];
        if (x && x.free) rows.push({ from: '', green: true, name: t('parking.' + k), facts: '', when: t(x.free === 1 ? 'parking.free.one' : 'parking.free.other', { n: x.free }), price: rentText(x.rent) });
      });
      return { id: id, order: order, first: first, rows: rows };
    }).filter(function (o) { return o.rows.length; }).sort(function (a, b) { return a.first < b.first ? -1 : a.first > b.first ? 1 : a.order - b.order; });
  }
  function renderWelcome() {
    var box = $('#welcomeList');
    if (state.waiting) { box.innerHTML = '<p class="w-note">' + esc(t('welcome.loading')) + '</p>'; return; }
    var list = offers(), shown = list.map(function (o) { return o.id; });
    var full = Object.keys(D.properties).filter(function (id) { var s = statusOf(id); return shown.indexOf(id) < 0 && s && s.cls === 'full'; });
    box.innerHTML = !state.read ? '<p class="w-note">' + esc(t('welcome.unreadable')) + '</p>'
      : (list.length ? '' : '<p class="w-note">' + esc(t('welcome.none')) + '</p>') + list.map(function (o) {
        var p = D.properties[o.id];
        return '<article class="w-prop"><img class="w-photo" src="' + esc(p.photo) + '" alt="" width="960" height="640">' +
          '<div class="w-units"><h3>' + esc(propName(p)) + ' <span class="w-town">' + esc(townName(p)) + '</span></h3><ul>' + o.rows.map(function (r) {
            return '<li><a href="' + esc(p.link.internal + '?lang=' + state.lang + (p.units || '')) + '">' +
              '<span class="w-name">' + esc(r.name) + '</span>' +
              '<span class="w-when' + (r.green ? '' : ' is-later') + '"><span class="dot ' + (r.green ? 'available' : 'later') + '" aria-hidden="true"></span>' + esc(r.when) + '</span>' +
              (r.facts ? '<span class="w-facts">' + esc(r.facts) + '</span>' : '') +
              (r.price ? '<span class="w-price">' + r.price + '</span>' : '') +
              '<span class="w-arrow" aria-hidden="true">→</span></a></li>';
          }).join('') + '</ul></div></article>';
      }).join('') + (list.length && full.length ? '<p class="w-full">' + esc(t('welcome.full', { list: full.map(function (id) { return propName(D.properties[id]); }).join(' · ') })) + '</p>' : '');
    // the button on the map: "Available", or "Notify me" when there is nothing to show
    $('#availBtn').hidden = false;
    $('#availBtn').classList.toggle('is-mail', !list.length);
    $('.avail-text').textContent = t(list.length ? 'welcome.open' : 'welcome.open.none');
    $('#mailTitle').textContent = t(list.length ? 'mail.title' : 'mail.title.none');
  }
  // Floors, sizes and bedrooms of the properties with something available. Each data.js puts its data in window.LM_DATA, so they load one by one.
  function loadFacts() {
    var ids = Object.keys(D.properties).filter(function (id) {
      var u = state.units[id] || {};
      return D.properties[id].units && Object.keys(u).some(function (c) { return u[c].status === 'available'; });
    });
    return ids.reduce(function (before, id) {
      return before.then(function () {
        return new Promise(function (done) {
          var s = document.createElement('script');
          s.src = D.properties[id].link.internal + 'assets/js/data.js';
          s.onload = function () {
            var d = window.LM_DATA || {}, out = {};
            (d.units || []).forEach(function (u) { out[u.code] = { floor: u.floor, size: u.size, bedrooms: u.bedrooms }; });
            (d.spaces || []).forEach(function (u) { out[u.code] = { size: u.size, bedrooms: u.bedrooms, about: true }; });
            window.LM_DATA = undefined; state.facts[id] = out; done();
          };
          s.onerror = done;           // then the list simply doesn't say it
          document.head.appendChild(s);
        });
      });
    }, Promise.resolve());
  }

  // The email address goes to our own script (LiveList.post). The browser only remembers THAT an address was left, never which one:
  // 'sent' = the email with the link is on its way, 'on' = confirmed through that link in this browser.
  function nextLabel() { $('.w-next-text').textContent = t(mailInput.value.trim() && !mailForm.hidden && !letGo ? 'welcome.next.send' : 'welcome.next'); }
  function mailDone(on, quiet) {
    var confirmed = store.get('mail') === 'on';
    [['#mailDoneTitle', confirmed ? 'mail.on.title' : 'mail.done.title'], ['#mailDoneText', confirmed ? 'mail.on.text' : 'mail.done.text']].forEach(function (x) {
      $(x[0]).setAttribute('data-i18n', x[1]); $(x[0]).textContent = t(x[1]);
    });
    mailForm.hidden = on; $('#mailDone').hidden = !on;
    welcome.classList.toggle('has-mail', on);
    if (!quiet) { (on ? $('#mailDoneTitle') : mailInput).focus({ preventScroll: true }); showMail(); }
    nextLabel();
  }
  // brings the form, or the text after it, into view: on phones it stands under the list
  function showMail() {
    var box = $('#welcomeScroll'), v = box.getBoundingClientRect(), m = (mailForm.hidden ? $('#mailDone') : $('.w-field')).getBoundingClientRect();
    if (m.top >= v.top && m.bottom <= v.bottom) return;
    box.scrollTo({ top: box.scrollTop + $('#welcomeMail').getBoundingClientRect().top - box.getBoundingClientRect().top - 12, behavior: reduced() ? 'auto' : 'smooth' });
  }
  function sendMail() {
    var say = function (k) { $('#mailStatus').textContent = k ? t(k) : ''; };
    var value = mailInput.value.trim(), ok = value && mailInput.checkValidity();
    mailInput.setAttribute('aria-invalid', ok ? 'false' : 'true');
    if (!ok) { say(value ? 'mail.invalid' : 'mail.empty'); mailInput.focus(); return Promise.resolve(false); }
    var btn = $('#mailSend');
    btn.disabled = $('#welcomeNext').disabled = true; btn.textContent = t('mail.sending'); say('');
    return sendToScript({
      action: 'subscribe', email: value, lang: state.lang,
      want: $$('[name="want"]:checked', mailForm).map(function (el) { return el.value; }).join(', '),
      situation: situation.value.trim(), _gotcha: $('#m-gotcha').value
    }).then(function (answer) {
      btn.disabled = $('#welcomeNext').disabled = false; btn.textContent = t('mail.send');
      if (!answer.ok) { mailInput.setAttribute('aria-invalid', answer.error === 'fields' ? 'true' : 'false'); say(answer.error === 'fields' ? 'mail.invalid' : 'mail.error'); return false; }
      store.set('mail', 'sent'); mailForm.reset(); mailDone(true);
      return true;
    });
  }
  function sendToScript(fields) { return window.LiveList ? window.LiveList.post(fields) : Promise.resolve({ ok: false }); }
  mailForm.addEventListener('submit', function (e) { e.preventDefault(); sendMail(); });
  situation.addEventListener('input', function () { letGo = false; });
  mailInput.addEventListener('input', function () { letGo = false; mailInput.setAttribute('aria-invalid', 'false'); $('#mailStatus').textContent = ''; nextLabel(); });
  $('#mailAgain').addEventListener('click', function () { mailDone(false); });
  // Next: an address that was typed in is sent too, and the button says so. The screen then stays, so that the visitor can read
  // that a link is on its way; the next click goes to the map. That is also so when sending didn't work.
  $('#welcomeNext').addEventListener('click', function () {
    // with only the situation filled in, the email address is asked for once
    if (mailForm.hidden || !(mailInput.value.trim() || situation.value.trim()) || letGo) { closeWelcome(); return; }
    sendMail().then(function (sent) { if (!sent) { letGo = true; nextLabel(); } });
  });
  $('#toMail').addEventListener('click', function () {
    showMail();
    mailInput.focus({ preventScroll: true });
  });
  // on phones the bar at the bottom offers the form as long as it isn't on the screen
  function seeMail() {
    var box = $('#welcomeScroll').getBoundingClientRect(), f = (mailForm.hidden ? $('#mailDone') : $('.w-field')).getBoundingClientRect();
    welcome.classList.toggle('sees-mail', f.top < box.bottom - 30);
  }
  $('#welcomeScroll').addEventListener('scroll', seeMail, { passive: true });
  $('#availBtn').addEventListener('click', function () { closeCard(); openWelcome(this); });

  /* ---------------- the links in the emails: ?lang=nl&mail=confirm&t=CODE and ?lang=nl&mail=stop&t=CODE ---------------- */
  // Mail programs open links by themselves, so nothing is sent before the visitor clicks the button.
  var linkBox = $('#mailLink'), linkGo = $('#mailLinkGo'), link = null, linkNext = null;
  function readMailLink() {
    var q = new URLSearchParams(location.search), what = q.get('mail');
    return what === 'confirm' || what === 'stop' ? { what: what, code: q.get('t') || '' } : null;
  }
  // the code has done its work, or never will again: out of the address bar
  function forgetMailLink() {
    var u = new URL(location.href);
    u.searchParams.delete('mail'); u.searchParams.delete('t');
    try { history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) { /* then it stays */ }
  }
  function showLink(title, text, button, next) {
    [['#mailLinkTitle', title], ['#mailLinkText', text], ['#mailLinkGo', button]].forEach(function (x) { $(x[0]).setAttribute('data-i18n', x[1]); $(x[0]).textContent = t(x[1]); });
    linkNext = next;
  }
  function linkIsOld() {
    if (link.what === 'confirm') { store.remove('mail'); mailDone(false, true); }       // so that the form is there to sign up again
    forgetMailLink();
    if (link.what === 'confirm') showLink('link.old.title', 'link.old.text', 'mail.send', function () { linkBox.close(); openWelcome($('#availBtn')); showMail(); });
    else showLink('link.old.title', 'link.old.text', 'welcome.next', function () { linkBox.close(); });
  }
  function openMailLink(l) {
    link = l;
    if (link.code) showLink('link.' + link.what + '.title', 'link.' + link.what + '.text', 'link.' + link.what + '.go', useMailLink); else linkIsOld();
    linkBox.showModal();
    $('#mailLinkTitle').focus({ preventScroll: true });
  }
  function useMailLink() {
    linkGo.disabled = true; linkGo.textContent = t('link.busy'); $('#mailLinkStatus').textContent = '';
    sendToScript({ action: link.what, t: link.code }).then(function (answer) {
      linkGo.disabled = false;
      if (answer.ok) {
        if (link.what === 'confirm') { store.set('mail', 'on'); mailDone(true, true); }
        else { store.remove('mail'); mailDone(false, true); }
        forgetMailLink();
        var done = link.what === 'confirm' ? 'mail.on' : 'link.stopped';
        showLink(done + '.title', done + '.text', 'welcome.next', function () { linkBox.close(); });
      } else if (answer.error === 'unknown') linkIsOld();
      else { linkGo.textContent = t('link.' + link.what + '.go'); $('#mailLinkStatus').textContent = t('mail.error'); linkGo.focus(); return; }      // the button is there to try again
      $('#mailLinkTitle').focus({ preventScroll: true });
    });
  }
  linkGo.addEventListener('click', function () { linkNext(); });
  $('#mailLinkClose').addEventListener('click', function () { linkBox.close(); });

  /* ---------------- statuses (from the live list; status.json for what isn't in it, or when it can't be read) ---------------- */
  // Green = something is free now or within three months: 1 to 3 = "Few left", 4 or more = "Available"; S-Park shows how many garages.
  // Amber = something comes free on a day further away: "Available later". Grey = "Fully booked".
  // Not in the live list: the line in status.json, and for S-Park its garages.json.
  function statusOf(id) {
    var n = state.free[id];
    if (n > 0) {
      var m = state.spaces[id] || 0, key = !m ? 'status.garagesFree' : m === n ? 'status.spacesFree' : 'status.placesFree';       // only garages, only parking spaces, or both
      return { cls: 'available', text: t(n === 1 ? key + '.one' : key).replace('{n}', n) };
    }
    var a = n != null ? 0 : state.live[id];
    var s = a != null ? (a > 3 ? 'Available' : a > 0 ? 'Few left' : state.later[id] ? 'Available later' : 'Fully booked') : state.statuses && state.statuses[id];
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
    var L = window.LiveList;
    var live = L ? Promise.all(ids.map(function (id) { return L.units(id); })).catch(function () { return []; }) : Promise.resolve([]);
    // the rest of the first screen: free parking and the price of a garage
    if (L) {
      L.load().then(function (list) { state.read = !!list; });
      ids.forEach(function (id) {
        L.parking(id).then(function (p) { state.parking[id] = p; });
        if (D.properties[id].garagesFile) L.rates(id).then(function (r) { state.garagePrice = r.month || null; });
      });
    }
    return Promise.all([live, file]).then(function (r) {
      state.statuses = r[1];
      return Promise.all(ids.map(function (id, i) {
        var units = state.units[id] = r[0][i] || {}, codes = Object.keys(units), garages = D.properties[id].garagesFile;
        if (codes.length) {
          var green = codes.filter(function (c) { return units[c].green; }).length;      // free now, or within three months
          state[garages ? 'free' : 'live'][id] = green;
          if (garages) state.spaces[id] = codes.filter(function (c) { return isSpace(c) && units[c].green; }).length;
          state.later[id] = !green && codes.some(function (c) { return units[c].status === 'available'; });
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
    renderLabels(); renderMarkers(); renderList(); renderWelcome(); nextLabel();
    if (state.open) openCard(state.open, false);
  }
  function onScroll() {
    body.classList.toggle('is-scrolled', window.scrollY > $('#hub').offsetHeight - $('#siteHeader').offsetHeight - 2);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  var resizeRaf = 0;
  window.addEventListener('resize', function () {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(function () { layout(); onScroll(); seeMail(); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (gateOpen()) { if (gateReopened) closeGate(); return; }
    if (welcomeOpen()) { closeWelcome(); return; }
    closeCard(true);
  });
  $('.brand').addEventListener('click', function () { closeCard(); });

  var revealed = false;
  function reveal() {
    if (revealed || gateOpen() || welcomeOpen()) return;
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
    renderWelcome();
    onScroll();
    if (['sent', 'on'].indexOf(store.get('mail')) > -1) mailDone(true, true);
    var fromMail = readMailLink();
    // Who comes back from one of the property pages goes straight to the map.
    var fromHere = document.referrer.indexOf(location.origin + '/') === 0;
    if (fromMail) { root.classList.remove('gate-open'); reveal(); openMailLink(fromMail); }
    else if (!urlLang && !session.get('langChosen')) openGate(false);
    else {
      root.classList.remove('gate-open');
      if (!session.get('welcome') && !fromHere) openWelcome($('#availBtn')); else reveal();
    }
    loadStatuses().then(loadFacts).then(function () { state.waiting = false; refreshStatuses(); renderWelcome(); seeMail(); layout(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { renderMarkers(); });
  }
  init();
})();

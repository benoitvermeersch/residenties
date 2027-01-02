/*
 * The live list of prices and availability, and the forms: shared by the hub and the five property pages.
 *
 * THE LINK STANDS HERE AND NOWHERE ELSE. The list comes from the Google Sheet and is refreshed every
 * 10 minutes. Prices and statuses are only changed in the sheet, never on the website.
 * The same link takes the email addresses of the first screen and the viewing requests, see post().
 *
 *   {
 *     "units":   { "maison-blanche": { "1.04": { "status": "available", "rent": 725, "costs": 65, "availableFrom": "2027-02-01" } } },
 *     "parking": { "maison-blanche": { "covered": { "rent": 60, "free": 1 } } },
 *     "rates":   { "s-park": { "month": 65 } },
 *     "spots":   { "lago-di-como": { "P16": { "status": "available", "rent": 60 } }, "lago-maggiore": { "P01": { "status": "let" }, "P20": { "status": "available", "rent": 60, "availableFrom": "2027-03-01" } } }
 *   }
 *
 * Properties have the names of their folders, units the codes of data.js (garages: "S3/B12").
 * status: "available", "option" or "let". A unit or a property that isn't in the list has no status.
 * "spots" are the underground parking spaces of Lago Maggiore and Lago di Como, one by one. They aren't units: the hub doesn't count them.
 *
 * Pages never wait for the list: they open first, and fill in what it says when it arrives.
 * When it can't be read, load() gives null and the others give nothing: no old prices, no old statuses.
 */
window.LiveList = (function () {
  'use strict';
  var LINK = 'https://script.google.com/macros/s/AKfycbyEloUv9bjCdNHIs0XW_7hKN9TWmOIzutZ86L37YAAaIIY1tVAPE11eEn9eqi79BVb_mQ/exec';
  var GIVE_UP = 8000;                 // milliseconds, for the list
  var WAIT_FORM = 20000;              // milliseconds, for a form
  var KEEP = 5 * 60 * 1000;           // the same visitor gets the same list for 5 minutes
  var KEY = 'lysliving.list';
  var loading = null;

  function isObject(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function amount(v) { return typeof v === 'number' && isFinite(v) && v > 0 ? v : null; }

  function kept() {
    try {
      var k = JSON.parse(window.sessionStorage.getItem(KEY)), age = Date.now() - k.at;
      return age >= 0 && age < KEEP && isObject(k.list) ? k.list : null;
    } catch (e) { return null; }
  }
  function keep(list) {
    try { window.sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), list: list })); } catch (e) { /* private mode */ }
  }

  function fetchList() {
    var stop = window.AbortController ? new AbortController() : null, timer;
    var late = new Promise(function (ok, no) {
      timer = setTimeout(function () { if (stop) stop.abort(); no(new Error('too slow')); }, GIVE_UP);
    });
    var answer = fetch(LINK, { credentials: 'omit', redirect: 'follow', signal: stop ? stop.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    return Promise.race([answer, late]).then(function (list) {
      clearTimeout(timer);
      if (!isObject(list) || !isObject(list.units)) throw new Error('not the list');
      keep(list);
      return list;
    }, function (e) { clearTimeout(timer); throw e; });
  }

  // the whole list, or null when it can't be read
  function load() {
    if (!loading) {
      var k = kept();
      loading = k ? Promise.resolve(k) : fetchList().catch(function () { return null; });
    }
    return loading;
  }

  // Sends a form to the script: post({ action: 'subscribe', email: … }). Always ends in an answer:
  // { ok: true } or { ok: false, error: 'fields' | 'busy' | 'server' | 'unknown' }, and error 'silent' when the script
  // doesn't answer (no internet, longer than 20 seconds, or something that isn't an answer).
  function post(fields) {
    var silent = { ok: false, error: 'silent' };
    var stop = window.AbortController ? new AbortController() : null, timer;
    var late = new Promise(function (done) {
      timer = setTimeout(function () { if (stop) stop.abort(); done(silent); }, WAIT_FORM);
    });
    var answer = fetch(LINK, { method: 'POST', body: new URLSearchParams(fields), credentials: 'omit', redirect: 'follow', signal: stop ? stop.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (a) { return isObject(a) && a.ok === true ? { ok: true } : isObject(a) && a.error ? { ok: false, error: String(a.error) } : silent; })
      .catch(function () { return silent; });
    return Promise.race([answer, late]).then(function (a) { clearTimeout(timer); return a; });
  }

  function isoDay(d) {
    var two = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
  }
  function today() { return isoDay(new Date()); }

  // A unit that comes free on a later day turns green this many months before that day. Until then the website shows
  // it with its date, in amber.
  var GREEN_FROM = 3;
  function monthsBefore(iso, n) {
    var d = new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1 - n + 1, 0);      // the last day of that month
    d.setDate(Math.min(d.getDate(), Number(iso.slice(8, 10))));
    return isoDay(d);
  }

  // One unit as the pages may show it: no price or date once it is let, and no date that has already passed.
  // green: free now, or within three months.
  function clean(u) {
    if (!isObject(u) || ['available', 'option', 'let'].indexOf(u.status) < 0) return null;
    var out = { status: u.status };
    if (u.status === 'let') return out;
    if (amount(u.rent)) {
      out.rent = u.rent;
      if (amount(u.costs)) out.costs = u.costs;
    }
    var from = String(u.availableFrom || '').slice(0, 10);
    if (u.status === 'available' && /^\d{4}-\d{2}-\d{2}$/.test(from) && from > today()) out.availableFrom = from;
    if (u.status === 'available') out.green = !out.availableFrom || monthsBefore(from, GREEN_FROM) <= today();
    return out;
  }

  // { code: { status, rent, costs, availableFrom, green } } of one property; {} when there is nothing
  function units(property) {
    return load().then(function (list) {
      var from = list && list.units[property], out = {};
      if (isObject(from)) Object.keys(from).forEach(function (code) { var u = clean(from[code]); if (u) out[code] = u; });
      return out;
    });
  }
  // the parking spaces that are in the list one by one: the same as units(), by their number; {} when the list has none
  function spots(property) {
    return load().then(function (list) {
      var from = list && isObject(list.spots) && list.spots[property], out = {};
      if (isObject(from)) Object.keys(from).forEach(function (id) { var s = clean(from[id]); if (s) out[id] = s; });
      return out;
    });
  }
  // { underground | covered | outside: { rent, free } }; {} when there is nothing
  function parking(property) {
    return load().then(function (list) {
      var from = list && isObject(list.parking) && list.parking[property], out = {};
      if (isObject(from)) Object.keys(from).forEach(function (kind) {
        var p = from[kind]; if (!isObject(p) || !amount(p.rent)) return;
        out[kind] = { rent: p.rent, free: amount(p.free) || 0 };
      });
      return out;
    });
  }
  // { month } of one property; {} when there is nothing
  function rates(property) {
    return load().then(function (list) {
      var r = list && isObject(list.rates) && list.rates[property];
      return isObject(r) && amount(r.month) ? { month: r.month } : {};
    });
  }

  return { load: load, units: units, spots: spots, parking: parking, rates: rates, post: post };
})();

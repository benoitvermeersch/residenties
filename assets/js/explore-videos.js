/*
 * The scroll videos of Explore on the five property pages: which files a visitor gets, and playing them along with the scrolling.
 *
 * Every video is there in two kinds, both with a keyframe every 12 frames, and they are held in memory while the page is open:
 *   sharp   …-1440-sharp.mp4 (2560 wide, big screens) and …-1080-sharp.mp4 (1920 wide, phones and other screens). H.265 (HEVC).
 *   light   …-1080-light.mp4 and …-720-light.mp4. H.264, which every browser can play.
 *
 * A browser that can't play H.265 gets the light files. For the others the loading screen measures how fast the files come in:
 *   - fast: the sharp files, as long as everything can be in within LIMIT seconds. This is looked at again before every video.
 *   - slow: the light files, so that nobody waits longer. Once the page is open the sharp ones come in quietly, one by one,
 *     and take over while their video is out of sight. Not with data saving, or when that would take longer than LATER seconds.
 *
 * To see one kind while testing, add ?videos=sharp or ?videos=light (or &videos=…) to the address.
 *
 * For app.js:
 *   new ExploreVideos.Scrub(video, { light: function () { return url; }, sharp: function (size) { return url; }, … })
 *   ExploreVideos.load(list, before)   loads the list, one after the other; promise: they can all be seen
 *   ExploreVideos.tick                 set to a function that draws the journey again
 *   ExploreVideos.covered              set to a function: is something lying over the videos right now?
 *   ExploreVideos.canSharp(60)         promise: can this browser play the sharp files, also at 60 pictures a second? (for floor-videos.js)
 *   ExploreVideos.size()               which sharp files belong to this screen: '1440' or '1080'
 */
window.ExploreVideos = (function () {
  'use strict';
  var LIMIT = 20, LATER = 90;
  var asked = (location.search.match(/[?&]videos=(sharp|light)\b/) || [])[1];
  var saving = !!(navigator.connection && navigator.connection.saveData);
  var api = { tick: function () {}, covered: function () { return false; } };
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function store(v) { try { if (v) sessionStorage.setItem('lm.sharp', v); return sessionStorage.getItem('lm.sharp'); } catch (e) { return null; /* storage blocked */ } }

  /* ---------------- can this browser play the sharp files? ---------------- */
  // one dark picture in the same kind of H.265 as the sharp files: some browsers say they can play it and then show nothing
  var TINY = 'data:video/mp4;base64,AAAAHGZ0eXBpc29tAAACAGlzb21pc28ybXA0MQAAA1ptb292AAAAbG12aGQAAAAAAAAAAAAAAAAAAAPoAAAAVAABAAABAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAACqXRyYWsAAABcdGtoZAAAAAMAAAAAAAAAAAAAAAEAAAAAAAAAVAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAABQAAAALQAAAAAACRlZHRzAAAAHGVsc3QAAAAAAAAAAQAAAFQAAAAAAAEAAAAAAiFtZGlhAAAAIG1kaGQAAAAAAAAAAAAAAAAAADAAAAAEAFXEAAAAAAAtaGRscgAAAAAAAAAAdmlkZQAAAAAAAAAAAAAAAFZpZGVvSGFuZGxlcgAAAAHMbWluZgAAABR2bWhkAAAAAQAAAAAAAAAAAAAAJGRpbmYAAAAcZHJlZgAAAAAAAAABAAAADHVybCAAAAABAAABjHN0YmwAAAEMc3RzZAAAAAAAAAABAAAA/Gh2YzEAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAABQAC0AEgAAABIAAAAAAAAAAEMTGF2YyBsaWJ4MjY1AAAAAAAAAAAAAAAAAAAAAAAAAAAY//8AAAB4aHZjQwECIAAAAJAAAAAAADzwAPz9+voAAA8DoAABABhAAQwB//8CIAAAAwCQAAADAAADADyWgJChAAEAK0IBAQIgAAADAJAAAAMAAAMAPKAKCAufbZZakkyvAWgIAAADAAgAAAMAwECiAAEAB0QBwXK0YkAAAAAKZmllbAEAAAAAEHBhc3AAAAABAAAAAQAAABRidHJ0AAAAAAAAG8AAABvAAAAAGHN0dHMAAAAAAAAAAQAAAAIAAAIAAAAAFHN0c3MAAAAAAAAAAQAAAAEAAAAcc3RzYwAAAAAAAAABAAAAAQAAAAIAAAABAAAAHHN0c3oAAAAAAAAAAAAAAAIAAAAyAAAAGAAAABRzdGNvAAAAAAAAAAEAAAOGAAAAPXVkdGEAAAA1bWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAbWRpcmFwcGwAAAAAAAAAAAAAAAAIaWxzdAAAAAhmcmVlAAAAUm1kYXQAAAAuKAGvBNZNeP0BJ//ucScrD5QbwvlFooUwizJavuCTAAAHKAAQIAAAAwAAAwAesAAAABQCAdAJfhDGCa2n+QSk+blQdJo29A==';
  var can = null, KIND = 'video/mp4; codecs="hvc1.2.4.L150.B0"';
  // does the browser itself say that it goes smoothly?
  function smooth(fps) {
    var mc = navigator.mediaCapabilities;
    if (!mc || !mc.decodingInfo) return Promise.resolve(true);
    return mc.decodingInfo({ type: 'file', video: { contentType: KIND, width: size() === '1440' ? 2560 : 1920, height: +size(), bitrate: 12000000, framerate: fps } }).then(function (r) { return r.supported && r.smooth; }, function () { return true; });
  }
  function canSharp(fps) {
    if (fps) return canSharp().then(function (yes) { return yes && smooth(fps); });
    if (can) return can;
    var v = document.createElement('video');
    if (asked === 'light' || (saving && !asked) || !v.canPlayType || !v.canPlayType(KIND)) return (can = Promise.resolve(false));
    var says = smooth(24);
    var shows = new Promise(function (res) {
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.addEventListener('loadeddata', function () { res(v.videoWidth > 0); }); v.addEventListener('error', function () { res(false); });
      setTimeout(function () { res(false); }, 1500);
      v.src = TINY; v.load(); var p = v.play(); if (p && p.catch) p.catch(function () {});
    });
    return (can = Promise.all([says, shows]).then(function (r) { v.removeAttribute('src'); return !!(r[0] && r[1]); }));
  }
  function size() { return window.innerWidth >= 900 && window.innerWidth * (window.devicePixelRatio || 1) > 1950 ? '1440' : '1080'; }

  /* ---------------- one video that follows the scrolling ---------------- */
  // `tail`: how far before its end it stops; `step`: the smallest move in seconds that counts; `poster`: picture until it is there
  function Scrub(video, o) {
    this.v = video; this.light = o.light; this.sharp = o.sharp; this.poster = o.poster; this.tail = o.tail || 0.05; this.step = o.step || 0.03; this.reset();
  }
  Scrub.prototype.reset = function () {
    if (this.url) URL.revokeObjectURL(this.url);
    this.turn = (this.turn || 0) + 1; this.url = null; this.ready = false; this.isSharp = false; this.k = 0; this.shown = null;
    this.v.removeAttribute('src'); this.v.removeAttribute('poster');
  };
  // gives the video its file; promise: true when its first picture is there, false when it can't be played
  Scrub.prototype.show = function (url, sharp) {
    var self = this, v = this.v, before = this.url, turn = this.turn;
    if (this.poster && !v.poster) v.poster = this.poster();
    this.ready = false;
    return new Promise(function (res) {
      function end(ok) { v.removeEventListener('loadeddata', there); v.removeEventListener('error', fails); res(ok); }
      function there() {
        if (turn !== self.turn) return end(true);
        self.ready = true; self.isSharp = !!sharp; self.url = url;
        if (before) URL.revokeObjectURL(before);
        // iOS only draws seeked frames after the video has played once
        var p = v.play();
        if (p && p.then) p.then(function () { v.pause(); self.seek(self.k, true); }).catch(function () {});
        self.seek(self.k, true);
        end(true);
        api.tick();
      }
      function fails() { end(false); }
      v.addEventListener('loadeddata', there); v.addEventListener('error', fails);
      v.preload = 'auto'; v.src = url; v.load();
      // Safari and iPhone only get the first picture ready when the video is asked to play; it is paused again as soon as it is there
      var go = v.play(); if (go && go.catch) go.catch(function () {});
    });
  };
  Scrub.prototype.seek = function (k, force) {
    this.k = k;
    var v = this.v;
    if (!this.ready || !v.duration || !isFinite(v.duration)) return;
    var tt = k * (v.duration - this.tail);
    if (force || (!v.seeking && Math.abs(v.currentTime - tt) > this.step)) { try { v.currentTime = tt; } catch (e) { /* ignore */ } }
  };
  Scrub.prototype.busy = function () { return this.ready && this.v.seeking; };
  // on the screen right now?
  Scrub.prototype.inSight = function () {
    if (document.hidden || api.covered()) return false;
    var r = this.v.getBoundingClientRect(), s = getComputedStyle(this.v);
    return r.bottom > 0 && r.top < window.innerHeight && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.01;
  };

  /* ---------------- loading them all, one after the other ---------------- */
  function blobUrl(b) { return URL.createObjectURL(b); }
  function sum(a, from) { return a.slice(from).reduce(function (x, y) { return x + y; }, 0); }
  // `before`: something else that has to come in first
  function load(list, before) {
    if (list[0].going && list[0].going.turn === list[0].turn) return list[0].going;      // asked for already
    var light = list.map(function (s) { return s.light(); }), turns = list.map(function (s) { return s.turn; }), screen = Loading.on;
    var sizes = Loading.expect(light), sharp = null, big = null, last = true;
    var ready = canSharp().then(function (yes) {
      if (!yes) return;
      sharp = list.map(function (s) { return s.sharp(size()); });
      if (!screen) return;
      return Promise.all([sizes, Loading.sizes(sharp)]).then(function (r) { light.size = r[0]; big = r[1]; plan(0, true); });
    });
    // from video i on: which files the circle has to count
    function plan(i, yes) { for (var j = i; j < list.length; j++) Loading.instead(list[j], light[j], yes ? sharp[j] : light[j], yes ? big[j] : light.size[j]); }
    // sharp or light for video i?
    function choose(i) {
      if (!sharp) return false;
      if (asked) return true;
      if (!screen) return store() === '1';                                 // in this visit they were all in already
      var t = Loading.on ? LIMIT - Loading.time() : 6, speed = Loading.speed(), yes = !!speed && (sum(big, i) + Loading.left()) / speed <= t;
      if (yes !== last) { plan(i, yes); last = yes; }
      return yes;
    }
    function one(i) {
      var s = list[i], turn = turns[i], yes = choose(i), url = yes ? sharp[i] : light[i];
      function get(u) { return Loading.get(u, s).then(blobUrl, function () { return u; }); }
      return get(url).then(function (src) {                                // the file is in: the next one can follow, `shown` when its first picture is there
        if (turn !== s.turn) return;
        s.shown = s.show(src, yes).then(function (ok) {
          if (ok || !yes || turn !== s.turn) return;
          sharp = null; can = Promise.resolve(false);                      // it can't play them after all
          return get(light[i]).then(function (u) { return turn === s.turn && s.show(u, false); });
        });
      });
    }
    var first = ready.then(function () { return before && before(); }).then(function () { return sharp && screen && !asked ? known() : 0; });
    var going = list.reduce(function (chain, s, i) { return chain.then(function () { return one(i); }); }, first)
      .then(function () { return Promise.all(list.map(function (s) { return s.shown; })); })
      .then(function () { Loading.done.then(function () { if (sharp && asked !== 'light') later(list, turns, sharp); }); });
    going.turn = turns[0]; list[0].going = going;
    return going;
  }
  // the first choice waits a moment, until it is clear how fast the files come in
  function known() {
    var t = performance.now();
    return (function look() { return Loading.speed() || !Loading.on || performance.now() - t > 2500 ? 0 : wait(80).then(look); })();
  }

  /* ---------------- afterwards: the sharp files that aren't there yet ---------------- */
  function later(list, turns, sharp) {
    var todo = list.map(function (s, i) { return i; }).filter(function (i) { return !list[i].isSharp; }), done = 0, spent = 0;
    if (!todo.length) { store('1'); return; }
    function still(i) { return turns[i] === list[i].turn; }
    // takes the place of the light one as soon as nobody is looking at it
    function swap(i, b) {
      var s = list[i];
      if (!still(i)) return;
      if (s.inSight()) return wait(400).then(function () { return swap(i, b); });
      var old = s.url, u = blobUrl(b); s.url = null;                       // keep the light one until the sharp one shows
      return s.show(u, true).then(function (ok) {
        if (ok) { if (old) URL.revokeObjectURL(old); return; }
        todo = []; can = Promise.resolve(false); URL.revokeObjectURL(u); s.url = null; if (old && still(i)) return s.show(old, false);
      });
    }
    // someone who is still at the opening picture may click a floor: the animations to the floors go first
    function turn() { var f = window.FloorVideos; return !f || f.idle() || window.scrollY > window.innerHeight * 0.5 ? Promise.resolve() : wait(400).then(turn); }
    (function next() {
      var i = todo.shift(), t;
      if (i === undefined || !still(i)) return;
      turn().then(function () { t = performance.now(); return fetch(sharp[i], { priority: 'low' }); }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (b) {
        done++; spent += (performance.now() - t) / 1000;
        swap(i, b);
        if (!todo.length) store('1');
        else if (todo.length * spent / done < LATER) next();               // otherwise it is too slow: the light ones stay
      }).catch(function () { /* no connection: the light ones stay */ });
    })();
  }

  api.Scrub = Scrub; api.load = load; api.canSharp = canSharp; api.size = size;
  return api;
})();

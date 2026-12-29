/*
 * The short animations between the opening picture and the floors, on the four residence pages.
 *
 * They are not part of the loading screen. They come in quietly once the page is open, one after the other, and are held in memory.
 * An animation is only played when its whole file is in. Until then a click goes straight from the picture to the floor (and back):
 * app.js asks FloorVideos.src(url), and gets nothing as long as the file isn't completely there.
 * Opened from the computer itself (double-click on index.html, file://) nothing has to come in: the browser plays the file from the disk.
 *
 * Every animation is there in H.265 (…-1440-sharp.mp4 for big screens, …-1080-sharp.mp4 for phones and other screens; backwards: …-rev-sharp.mp4)
 * and in H.264 (…-1080.mp4, …-720.mp4, -rev) for the browsers that can't play H.265.
 *
 *   FloorVideos.choose()      finds out which kind this browser gets; promise: ready
 *   FloorVideos.url(…)        the address of an animation. base: folder and name; quality: of the H.264 file; back: the way back; max: the largest sharp file there is
 *   FloorVideos.plain()       the sharp files don't play after all: from now on the H.264 ones
 *   FloorVideos.load(urls)    puts these files in line
 *   FloorVideos.first(url)    this one is wanted now: it goes before the others; promise: the same as src(url)
 *   FloorVideos.src(url)      the file, when it is completely in; otherwise null
 *   FloorVideos.idle()        true when nothing is on its way or in line
 */
window.FloorVideos = (function () {
  'use strict';
  var files = {}, line = [], busy = 0, sharp = 0, chosen = null, disk = location.protocol === 'file:';      // from the disk: fetch() isn't allowed there, and isn't needed
  function choose() {
    return chosen || (chosen = ExploreVideos.canSharp(60).then(function (yes) { sharp = yes ? +ExploreVideos.size() : 0; }, function () { /* the H.264 ones */ }));
  }
  function url(base, quality, back, max) {
    return base + '-' + (sharp ? Math.min(sharp, max || sharp) : quality) + (back ? '-rev' : '') + (sharp ? '-sharp' : '') + '.mp4';
  }
  function plain() { sharp = 0; }
  function file(url) { return files[url] || (files[url] = { src: null, coming: null }); }
  function src(url) { return disk ? url : file(url).src; }
  function idle() { return !busy && !line.length; }
  function get(url) {
    if (disk) return Promise.resolve(url);
    var f = file(url);
    if (f.src) return Promise.resolve(f.src);
    if (f.coming) return f.coming;
    line = line.filter(function (u) { return u !== url; });
    busy++;
    return (f.coming = fetch(url, { priority: 'low' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(function (b) { f.src = URL.createObjectURL(b); }, function () { /* didn't come in: the page simply goes on without this animation */ })
      .then(function () { f.coming = null; busy--; next(); return f.src; }));
  }
  function next() { if (!busy && line.length) get(line[0]); }
  function load(urls) {
    if (disk) return;
    urls.forEach(function (u) { var f = file(u); if (!f.src && !f.coming && line.indexOf(u) < 0) line.push(u); });
    next();
  }
  function first(url) { return get(url); }
  return { choose: choose, url: url, plain: plain, load: load, first: first, src: src, idle: idle };
})();

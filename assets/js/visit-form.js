/*
 * The part of the viewing request that is the same on the five property pages: up to three moments, how many adults and
 * children, and the motivation. The fields themselves stand in the page; this file has their texts in the three
 * languages (it adds them to those of the page, so it loads after those and before app.js), the days to choose from,
 * and what is sent.
 *
 * Only one moment is required. A garage and a shop have no question about adults and children: the page leaves
 * those two fields out, or hides them with people(false).
 */
window.VisitForm = (function () {
  'use strict';
  var DAYS = 42;                      // how far ahead a visitor can choose, starting tomorrow
  var MOMENTS = 3;
  var PARTS = ['any', 'morning', 'afternoon', 'evening'];
  var TEXT = {
    nl: {
      'form.motivation': 'Motivatie',
      'form.moments': 'Wanneer kunt u komen kijken?',
      'form.moments.help': 'Geef 3 momenten op (minstens 1).',
      'form.moments.missing': 'Kies minstens één dag waarop u kunt komen kijken.',
      'form.day': 'Dag',
      'form.day.choose': 'Kies een dag',
      'form.part': 'Deel van de dag',
      'form.part.any': 'Hele dag',
      'form.part.morning': 'Voormiddag',
      'form.part.afternoon': 'Namiddag',
      'form.part.evening': 'Avond',
      'form.adults': 'Volwassenen',
      'form.children': 'Kinderen'
    },
    fr: {
      'form.motivation': 'Motivation',
      'form.moments': 'Quand pouvez-vous venir\u00a0?',
      'form.moments.help': 'Indiquez 3 moments (au moins 1).',
      'form.moments.missing': 'Choisissez au moins un jour où vous pouvez venir.',
      'form.day': 'Jour',
      'form.day.choose': 'Choisissez un jour',
      'form.part': 'Moment de la journée',
      'form.part.any': 'Toute la journée',
      'form.part.morning': 'Matin',
      'form.part.afternoon': 'Après-midi',
      'form.part.evening': 'Soir',
      'form.adults': 'Adultes',
      'form.children': 'Enfants'
    },
    en: {
      'form.motivation': 'Motivation',
      'form.moments': 'When can you come?',
      'form.moments.help': 'Please give 3 moments (at least 1).',
      'form.moments.missing': 'Choose at least one day when you can come.',
      'form.day': 'Day',
      'form.day.choose': 'Choose a day',
      'form.part': 'Time of day',
      'form.part.any': 'Any time',
      'form.part.morning': 'Morning',
      'form.part.afternoon': 'Afternoon',
      'form.part.evening': 'Evening',
      'form.adults': 'Adults',
      'form.children': 'Children'
    }
  };
  [window.LM_I18N, window.SP_I18N].forEach(function (texts) {
    if (texts) Object.keys(TEXT).forEach(function (l) { Object.keys(TEXT[l]).forEach(function (k) { if (texts[l]) texts[l][k] = TEXT[l][k]; }); });
  });

  function el(id) { return document.getElementById(id); }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function fill(select, options) {
    var keep = select.value;
    select.textContent = '';
    options.forEach(function (o) { select.appendChild(new Option(o[1], o[0])); });
    if (options.some(function (o) { return o[0] === keep; })) select.value = keep;
  }

  // The choices in the language of the page. Called again when the language changes and when the form opens (it may be a day later).
  function show(lang) {
    var t = TEXT[lang] || TEXT.en, now = new Date(), days = [['', t['form.day.choose']]], i;
    var name = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang, { weekday: 'short', day: 'numeric', month: 'long' });
    for (i = 1; i <= DAYS; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
      days.push([d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()), name.format(d).replace(',', '').replace(/ 1 /, lang === 'fr' ? ' 1er ' : ' 1 ')]);
    }
    for (i = 1; i <= MOMENTS; i++) {
      fill(el('f-day' + i), days);
      fill(el('f-part' + i), PARTS.map(function (p) { return [p, t['form.part.' + p]]; }));
      el('f-day' + i).setAttribute('aria-label', t['form.day'] + ' ' + i);
      el('f-part' + i).setAttribute('aria-label', t['form.part'] + ' ' + i);
    }
    [['f-adults', 1], ['f-children', 0]].forEach(function (x) {
      if (!el(x[0])) return;
      var o = [['', '–']];
      for (var n = x[1]; n < 6; n++) o.push([String(n), String(n)]);
      fill(el(x[0]), o.concat([['6+', '6+']]));
    });
  }

  function people(on) {
    Array.prototype.forEach.call(document.querySelectorAll('.visit-people'), function (f) { f.hidden = !on; });
  }

  // "2026-12-28 morning", as chosen and each only once
  function moments() {
    var out = [];
    for (var i = 1; i <= MOMENTS; i++) {
      var day = el('f-day' + i).value, m = day + ' ' + el('f-part' + i).value;
      if (day && out.indexOf(m) < 0) out.push(m);
    }
    return out;
  }
  // marks the first day when nothing is chosen
  function check() {
    var ok = moments().length > 0;
    el('f-day1').setAttribute('aria-invalid', ok ? 'false' : 'true');
    return ok;
  }

  // The office reads Dutch, whatever the language of the visitor
  function inDutch(m) { return m.slice(8, 10) + '/' + m.slice(5, 7) + '/' + m.slice(0, 4) + ' ' + TEXT.nl['form.part.' + m.slice(11)].toLowerCase(); }
  function count(id) { var f = el(id); return f && !f.closest('[hidden]') ? f.value : ''; }

  // for our own script; `message` has the same in one text
  function add(fields) {
    var list = moments(), adults = count('f-adults'), children = count('f-children'), text = [];
    fields.motivation = el('f-motivation').value.trim();
    list.forEach(function (m, i) { fields['moment' + (i + 1)] = m; });
    if (adults) fields.adults = adults;
    if (children) fields.children = children;
    if (fields.motivation) text.push('Motivatie: ' + fields.motivation);
    if (list.length) text.push('Momenten: ' + list.map(inDutch).join(' / '));
    if (adults || children) text.push('Volwassenen: ' + (adults || '?') + ', kinderen: ' + (children || '?'));
    fields.message = text.join('\n');
    return fields;
  }
  // for Formspree, the backup
  function data(form) {
    var d = new FormData(form), f = add({});
    if (f.moment1) d.append('moments', moments().map(inDutch).join(' / '));
    if (f.adults) d.append('adults', f.adults);
    if (f.children) d.append('children', f.children);
    return d;
  }

  return { show: show, people: people, check: check, add: add, data: data };
})();

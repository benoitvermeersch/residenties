/*
 * Site settings. Change these, not app.js.
 *
 * Languages: the texts live in assets/js/i18n/nl.js, fr.js and en.js (same keys
 * in each). `languages` sets which ones are offered and in what order. Every
 * language listed here needs its file and a <script> tag in index.html.
 *
 * Language choice: before entering, visitors pick a language on a screen with
 * flags. `languageGate` sets when that screen appears:
 *   'session' – at the start of every visit (default)
 *   'first'   – only on the first visit; later visits open in the language chosen before
 *   false     – never; the site opens in the browser's language, or `defaultLanguage`
 * A link with ?lang=nl, ?lang=fr or ?lang=en always opens in that language without the screen.
 * The choice is shared with the other residences on this site.
 *
 * Daytime images: put files with exactly the same names in assets/img/day/ and
 * assets/video/day/ (e.g. assets/img/day/A1-hero-2560.webp), then add 'day'
 * to `times`. A sunset/daytime switch then appears in the header by itself.
 */
window.LM_CONFIG = {
  mediaRoot: 'assets',
  languages: ['nl', 'fr', 'en'],
  defaultLanguage: 'en',
  languageGate: 'session',
  times: ['sunset'],
  defaultTime: 'sunset',

  // The backup for viewing requests (Formspree): only used when our own script (../assets/js/live-list.js) doesn't answer.
  formEndpoint: 'https://formspree.io/f/xzegjjod',

  contact: {
    email: 'cv@groupverman.com',
    phone: '+32 479 30 60 00',
    phoneHref: '+32479306000',
    address: 'Ten Brielensteenweg 58, 7780 Komen',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Ten+Brielensteenweg+58%2C+7780+Komen%2C+Belgium'
  }
};

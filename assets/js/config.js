/*
 * Site settings. Change these, not app.js.
 *
 * Languages: English is built in. To add Dutch or French, copy
 * assets/js/i18n/en.js to nl.js / fr.js, translate the values (keep the keys),
 * and add the code here, e.g. languages: ['en', 'nl', 'fr']. A language switch
 * then appears in the header by itself.
 *
 * Daytime images: put files with exactly the same names in assets/img/day/ and
 * assets/video/day/ (e.g. assets/img/day/E1-hero-2560.webp), then add 'day' to
 * `times`. A sunset/daytime switch then appears in the header by itself.
 */
window.LM_CONFIG = {
  mediaRoot: 'assets',
  languages: ['en'],
  defaultLanguage: 'en',
  times: ['sunset'],
  defaultTime: 'sunset',

  // Viewing requests are posted here and arrive at info@residentie-lago-maggiore.be.
  formEndpoint: 'https://formspree.io/f/xzegjjod',

  contact: {
    email: 'info@residentie-lago-maggiore.be',
    phone: '+32 479 30 60 00',
    phoneHref: '+32479306000',
    address: 'Leiekaai 5–17, 8940 Wervik',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Leiekaai+5%2C+8940+Wervik%2C+Belgium'
  }
};

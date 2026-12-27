/*
 * S-Park settings. Change these, not app.js.
 *
 * Availability and price come from the live list (../assets/js/live-list.js, filled in in the Google Sheet).
 * Only when that list can't be read, the page uses garages.json (every garage rented) and the price below.
 *
 * Where the garages sit on the map: assets/js/garage-shapes.js.
 *
 * Videos live in assets/video, each in two sizes (-1080 and -720):
 *   hero:    the loop behind the map (V1)
 *   journey: the scroll videos, in order. Each one is there as …-sharp.mp4 and …-light.mp4, which can be
 *            played backwards as visitors scroll up. null = no video yet: the page then fades
 *            between the stills on either side of that step instead.
 * A fourth item { sx, sy, tx, ty } lines a video's last frame up with the still that follows it: the
 * videos come out a touch wider than the stills, so the page zooms the clip gently towards the still
 * (scale sx × sy, shift tx / ty of the picture's width / height) and the hand-over shows no jump.
 */
window.SP_CONFIG = {
  // Languages: the texts live in assets/js/i18n/nl.js, fr.js and en.js (same keys in each).
  // The language screen works as on Lago Maggiore: 'session' = at the start of every visit unless a
  // language was already chosen on the hub or Lago Maggiore; 'first' = first visit only; false = never.
  // A link with ?lang=nl, ?lang=fr or ?lang=en opens the page in that language without the screen.
  languages: ['nl', 'fr', 'en'],
  defaultLanguage: 'en',
  languageGate: 'session',

  property: 'S-Park',
  price: 65,                       // € a month, VAT included: only the fallback, the real price comes from the live list
  garagesUrl: 'garages.json',
  // The backup for viewing requests (Formspree): only used when our own script (../assets/js/live-list.js) doesn't answer.
  formEndpoint: 'https://formspree.io/f/xzegjjod',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Rue+de+la+Gare+13%2C+7780+Komen-Waasten%2C+Belgium',

  media: {
    hero: 'V1-hero-map-loop',
    // [video, still at its start, still at its end]
    journey: [
      ['V2-map-to-aerial',    'A2-top-down',     'A1-aerial'],
      ['V3-down-to-street',   'A1-aerial',       'E1-entrance'],
      ['V4-through-the-gate', 'E1-entrance',     'E3-inside-gate'],
      ['V5-into-the-rows',    'E3-inside-gate',  'E4-between-rows'],
      ['V6-door-opens',       'E4-between-rows', 'I1-garage-car',
        { sx: 1.01161, sy: 1.03285, tx: 0.00929, ty: 0.01604 }]       // measured: V6's last frame onto I1
    ]
  }
};

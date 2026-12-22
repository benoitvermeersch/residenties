/*
 * S-Park settings. Change these, not app.js.
 *
 * Availability: garages.json (next to index.html) holds one entry per garage:
 *   { "row": "S2", "number": 7, "status": "free" }
 * "status" is "free" or "rented". Anything else counts as rented. A CRM can rewrite that
 * file at any time; visitors see the change on their next page load. The hub (../index.html)
 * reads the same file to show how many garages are free.
 *
 * Where the garages sit on the map: assets/js/garage-shapes.js.
 *
 * Videos live in assets/video, each in two sizes (-1080 and -720):
 *   hero:    the loop behind the map (V1)
 *   journey: the scroll videos, in order. Every frame is a keyframe (…-scrub.mp4), so they can be
 *            played backwards as visitors scroll up. null = no video yet: the page then fades
 *            between the stills on either side of that step instead.
 * The fifth step (a door opens) has no video yet: V6-door-opens.mp4 was not in s-park/renders.
 * When it exists, encode it like the others and put 'V6-door-opens' in place of null.
 */
window.SP_CONFIG = {
  property: 'S-Park',
  price: 65,                       // € a month, VAT included
  garagesUrl: 'garages.json',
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
      [null,                  'E4-between-rows', 'I1-garage-car']   // V6-door-opens
    ]
  }
};

/*
 * The five properties on the map. Change names, addresses and links here.
 * Statuses are NOT here: they come from the live list (live-list.js), and from /status.json for what isn't in it.
 *
 * Positions are in pixels of the original map (assets/map/hub-map, 5440 x 3060),
 * taken from the coloured dots in "hub-map copy.png".
 */
window.HUB = {
  map: { width: 5440, height: 3060, file: 'assets/map/hub-map' },

  // Where the email addresses of the first screen go: the same Formspree form as the viewing requests.
  mailEndpoint: 'https://formspree.io/f/xzegjjod',

  // Colours for each value allowed in status.json
  statusStyles: {
    'Available': 'available',
    'Garages available': 'available',
    'Few left': 'few',
    'Fully booked': 'full'
  },

  // units:   the place on the property's page with the table of its units; the first screen links to it.
  //          Floors, sizes and bedrooms come from the data.js of that page.
  // parking: show free parking spaces of this property on the first screen
  properties: {
    'lago-maggiore': {
      name: { nl: 'Residentie Lago Maggiore', fr: 'Résidence Lago Maggiore', en: 'Residence Lago Maggiore' },
      short: 'Lago Maggiore',
      town: 'wervik',
      address: { nl: 'Leiekaai 5–17, 8940 Wervik', fr: 'Leiekaai 5–17, 8940 Wervicq', en: 'Leiekaai 5–17, 8940 Wervik' },
      icon: 'assets/map/icon-lago-maggiore.webp',
      photo: 'assets/photos/lago-maggiore-960.webp',
      // our new site, in the same language
      link: { internal: 'lago-maggiore/' },
      units: '#apartments',
      parking: true
    },
    'lago-di-como': {
      name: { nl: 'Residentie Lago di Como', fr: 'Résidence Lago di Como', en: 'Residence Lago di Como' },
      short: 'Lago di Como',
      town: 'wervik',
      address: { nl: 'Speiestraat 122, 8940 Wervik', fr: 'Speiestraat 122, 8940 Wervicq', en: 'Speiestraat 122, 8940 Wervik' },
      icon: 'assets/map/icon-lago-di-como.webp',
      photo: 'assets/photos/lago-di-como-960.webp',
      link: { internal: 'lago-di-como/' },
      units: '#apartments',
      parking: true
    },
    'maison-blanche': {
      name: { nl: 'Residentie Maison Blanche', fr: 'Résidence Maison Blanche', en: 'Residence Maison Blanche' },
      short: 'Maison Blanche',
      town: 'komen',
      address: { nl: 'Ten Brielensteenweg 58, 7780 Komen', fr: 'Chaussée de Ten-Brielen 58, 7780 Comines', en: 'Ten Brielensteenweg 58, 7780 Komen' },
      icon: 'assets/map/icon-maison-blanche.webp',
      photo: 'assets/photos/maison-blanche-960.webp',
      link: { internal: 'maison-blanche/' },
      units: '#apartments',
      parking: true
    },
    'rond-point': {
      name: { nl: 'Residentie Rond-Point', fr: 'Résidence Rond-Point', en: 'Residence Rond-Point' },
      short: 'Rond-Point',
      town: 'komen',
      address: { nl: 'Ten Brielensteenweg 1, 7780 Komen', fr: 'Chaussée de Ten-Brielen 1, 7780 Comines', en: 'Ten Brielensteenweg 1, 7780 Komen' },
      icon: 'assets/map/icon-rond-point.webp',
      photo: 'assets/photos/rond-point-960.webp',
      link: { internal: 'rond-point/' },
      units: '#spaces'      // no `parking` here: nothing is said about parking at Rond-Point
    },
    's-park': {
      name: { nl: 'S-Park garagecomplex', fr: 'Complexe de garages S-Park', en: 'S-Park garage complex' },
      short: 'S-Park',      // on the map
      town: 'komen',
      address: { nl: 'Stationstraat 13, 7780 Komen', fr: 'Rue de la Gare 13, 7780 Comines', en: 'Stationstraat 13, 7780 Komen' },
      icon: 'assets/map/icon-s-park.webp',
      photo: 'assets/photos/s-park-960.webp',
      link: { internal: 's-park/' },
      // the status reads "3 garages free", counted in the live list; when that can't be read, in this file
      garagesFile: 's-park/garages.json'
    }
  },

  // Markers: point = the dot on the map. Lago Maggiore and Lago di Como share one marker.
  // The name always stands under its building, centred. To keep neighbours apart, building and name can move sideways together:
  //   shift      by a number of building widths (-0.5 = half a building to the left of the dot), or
  //   nameLeft   so that the name starts this many pixels right of the dot (nameRight: so that it ends there).
  // nameMax: the name never comes further than this many pixels right of the dot; with a long status it moves to the left.
  // name: 'below' = under the dot (building, dot, name), 'stack' = above the dot (building, name, dot).
  // `phone` holds what is different on phones.
  markers: [
    { id: 'wervik', point: [4010, 1355], props: ['lago-maggiore', 'lago-di-como'], title: 'marker.wervik', name: 'below',
      phone: { name: 'stack', nameRight: 60 } },
    { id: 'maison-blanche', point: [1816, 1309], props: ['maison-blanche'], name: 'below', nameLeft: -4,
      phone: { name: 'stack', shift: 0.72 } },
    { id: 'rond-point', point: [1742, 1531], props: ['rond-point'], name: 'below', shift: -0.47, nameMax: 12,
      phone: { name: 'below', shift: -0.52 } },
    { id: 's-park', point: [1879, 2069], props: ['s-park'], name: 'below', shift: 0.34,
      phone: { name: 'below', shift: 0.86 } }
  ],

  // Text on the map (in map pixels). Rotation in degrees. atPhone: the place on phones.
  labels: [
    { key: 'map.wervik', at: [3330, 1010], atPhone: [3220, 1490], kind: 'town' },
    { key: 'map.komen', at: [2330, 1690], atPhone: [2380, 1520], kind: 'town' },
    { key: 'map.leie', at: [2960, 1772], atPhone: [3090, 1748], kind: 'river', rotate: -10 },
    { key: 'map.leie', at: [4960, 1650], kind: 'river', rotate: 4, wideOnly: true }
  ]
};

/*
 * The four properties on the map. Change names, addresses and links here.
 * Statuses are NOT here: they live in /status.json so a CRM can update them.
 *
 * Positions are in pixels of the original map (assets/map/hub-map, 5440 x 3060),
 * taken from the coloured dots in "hub-map copy.png".
 */
window.HUB = {
  map: { width: 5440, height: 3060, file: 'assets/map/hub-map' },

  // Colours for each value allowed in status.json
  statusStyles: {
    'Available': 'available',
    'Garages available': 'available',
    'Few left': 'few',
    'Fully booked': 'full'
  },

  properties: {
    'lago-maggiore': {
      name: { nl: 'Residentie Lago Maggiore', fr: 'Résidence Lago Maggiore', en: 'Residentie Lago Maggiore' },
      short: 'Lago Maggiore',
      town: 'wervik',
      address: 'Leiekaai 5–17, 8940 Wervik',
      icon: 'assets/map/icon-lago-maggiore.webp',
      photo: 'assets/photos/lago-maggiore-960.webp',
      // our new site, in the same language
      link: { internal: 'lago-maggiore/' }
    },
    'lago-di-como': {
      name: { nl: 'Residentie Lago di Como', fr: 'Résidence Lago di Como', en: 'Residentie Lago di Como' },
      short: 'Lago di Como',
      town: 'wervik',
      address: 'Speiestraat 122, 8940 Wervik',
      icon: 'assets/map/icon-lago-di-como.webp',
      photo: 'assets/photos/lago-di-como-960.webp',
      // current website (Dutch and French only)
      link: {
        nl: 'https://www.residentie-lago-di-como.be/index.html',
        fr: 'https://www.residentie-lago-di-como.be/index_fr.html',
        en: 'https://www.residentie-lago-di-como.be/index.html'
      }
    },
    'maison-blanche': {
      name: { nl: 'Residentie Maison Blanche', fr: 'Résidence Maison Blanche', en: 'Résidence Maison Blanche' },
      short: 'Maison Blanche',
      town: 'komen',
      address: 'Ten Brielensteenweg 58, 7780 Komen',
      icon: 'assets/map/icon-maison-blanche.webp',
      photo: 'assets/photos/maison-blanche-960.webp',
      link: {
        nl: 'https://www.residence-maison-blanche.be/index.html',
        fr: 'https://www.residence-maison-blanche.be/index_fr.html',
        en: 'https://www.residence-maison-blanche.be/index.html'
      }
    },
    's-park': {
      name: { nl: 'S-Park', fr: 'S-Park', en: 'S-Park' },
      short: 'S-Park',
      kind: 'garages',
      town: 'komen',
      address: 'Rue de la Gare 13, 7780 Komen',
      icon: 'assets/map/icon-s-park.webp',
      photo: null,      // no photo yet: the card shows the building model instead
      link: { internal: 's-park/' },
      // the status reads "3 garages free" from this file (the page's own availability list)
      garagesFile: 's-park/garages.json'
    }
  },

  // Markers: point = the dot on the map. Lago Maggiore and Lago di Como share one marker.
  markers: [
    { id: 'wervik', point: [4010, 1355], props: ['lago-maggiore', 'lago-di-como'], title: 'marker.wervik', text: 'below' },
    { id: 'maison-blanche', point: [1816, 1309], props: ['maison-blanche'], text: 'below', textNarrow: 'right' },
    { id: 's-park', point: [1879, 2069], props: ['s-park'], text: 'right', textNarrow: 'below' }
  ],

  // Text on the map (in map pixels). Rotation in degrees.
  labels: [
    { key: 'map.wervik', at: [3330, 1010], kind: 'town' },
    { key: 'map.komen', at: [2330, 1690], kind: 'town' },
    { key: 'map.leie', at: [2960, 1772], kind: 'river', rotate: -10 },
    { key: 'map.leie', at: [4960, 1650], kind: 'river', rotate: 4, wideOnly: true }
  ]
};

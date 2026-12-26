/*
 * Building data for Résidence Rond-Point, Ten Brielensteenweg 1 and Kastelenlaan 2A–2B, 7780 Komen.
 * One house with three spaces for rent. Sizes, rooms, bedrooms and entrances as given by the owner.
 *
 * A floor is not the same as a space: on the ground floor there is a part of all three.
 * Visitors choose a space; the floors only come in once a space is open.
 *
 * All shapes and points are in pixels of a 2560 x 1440 frame:
 *  - space `zone` and `label`: the space on the hero picture (A1, also every frame of the hero loop)
 *  - floor `shapes`, `labels`, `rooms`, `entrances`: on the plan of that floor (C2, C1, C0)
 * Marks in the "Three entrances" section are in % of the picture (left, top).
 * Text for names, addresses and rooms lives in assets/js/i18n/<lang>.js; the colours are in assets/css/rond-point.css.
 */
window.LM_DATA = {
  // Shot codes of the images and videos (files live in assets/img/<time>/ and assets/video/<time>/)
  media: {
    hero: 'A1-hero',                    // the corner from the air; the spaces are chosen here
    heroLoop: 'V1-hero-loop',           // the same view, looping
    // the scroll journey, in order: each video runs from one still to the next, and holds there for a moment.
    // `space`: from this share of the video on, the small label names this space (null = no label).
    // `fade`: the video does not start exactly on the still before it, so it fades in over that still
    //         (V6 starts in a warmer light than I2).
    journey: [
      { video: 'V3-down-to-the-corner', from: 'A1-hero', to: 'E1-corner', seconds: 8 },
      { video: 'V4-into-the-shop', from: 'E1-corner', to: 'I1-shop', seconds: 10, space: ['1', 0.5] },
      { video: 'V5-through-the-wall', from: 'I1-shop', to: 'I2-duplex-living', seconds: 10, space: ['2A', 0.5] },
      { video: 'V6-into-the-courtyard', from: 'I2-duplex-living', to: 'E2-courtyard', seconds: 12, space: [null, 0.45], fade: true },
      { video: 'V7-into-the-triplex', from: 'E2-courtyard', to: 'I3-triplex-kitchen', seconds: 12, space: ['2B', 0.45] },
      { video: 'V8-back-over-the-street', from: 'I3-triplex-kitchen', to: 'E3-evening', seconds: 12, space: [null, 0.3] }
    ],
    interiors: {
      I1: 'I1-shop',
      I2: 'I2-duplex-living',
      I3: 'I3-triplex-kitchen',
      I4: 'I4-duplex-bedroom',
      I5: 'I5-duplex-bathroom',
      I6: 'I6-triplex-living'
    }
  },

  // The whole house: its outline and box (left, top, right, bottom) on the hero picture, and its box on the plans.
  // Used to keep it clear of the cards, the title and the panel.
  house: {
    outline: '561,732 579,996 1131,1345 1404,1353 1821,1131 2033,935 2057,603 1843,719 1853,537 1892,530 1892,503 1302,79 852,96 520,454 544,475',
    hero: [520, 79, 2057, 1353],
    plan: [513, 91, 2046, 1356]
  },

  // The three spaces, in the same order everywhere (as they lie on the house, from top to bottom).
  // `start`: the floor where a click lands. `size`: about, in m². `bedrooms`: null for none.
  // `rooms`: per floor, from top to bottom: [text key room.*, size or sizes in m² (or nothing)].
  // `interiors`: renders shown for it, the first one opens first. `note`: extra line in "Step inside".
  spaces: [
    { code: '2B', start: 'f2', size: 120, bedrooms: 3, interiors: ['I3', 'I6'],
      epc: { label: 'B', score: 97, total: 16854, nr: '20231206012866', pdf: '2b.pdf' },
      zone: '561,732 712,798 697,506 1100,623 1429,627 1890,530 1892,503 1302,79 852,96 520,454 544,475', label: [1270, 505],
      rooms: {
        f2: [['kitchenDining', 30.6], ['living', 19.4], ['bedrooms2', [17.1, 14.9]], ['toiletLaundry']],
        f1: [['bedroom', 15], ['bathroom', 5.5]],
        gf: [['hall', 11]]
      } },
    { code: '2A', start: 'f1', size: 121, bedrooms: 3, interiors: ['I2', 'I4', 'I5'],
      epc: { label: 'B', score: 119, total: 18282, nr: '20231206012949', pdf: '2a.pdf' },
      zone: '712,798 1126,980 1408,986 1837,827 1821,1131 2033,935 2057,603 1843,719 1853,537 1429,627 1100,623 697,506', label: [1268, 947],
      rooms: {
        f1: [['bedrooms3', [18.8, 18.6, 13.3]], ['bathroom', 8.3]],
        gf: [['livingDining', 35.1], ['kitchen', 16.2], ['laundry', 5.4], ['toilet']]
      } },
    { code: '1', start: 'gf', size: 73, bedrooms: null, interiors: ['I1'], note: 'interior.note.shop',
      zone: '561,732 712,798 1126,980 1408,986 1837,827 1821,1131 1404,1353 1131,1345 579,996', label: [1268, 1088],
      rooms: {
        gf: [['shop', 52.6], ['secondRoom', 15.9], ['toilet']]
      } }
  ],

  // The plans, from top to bottom. `flyIn`: the video from the hero picture to this plan.
  // `pictures`: the small round buttons, per space: [render, x, y]. `entrances`: per space, where you come in.
  // `stack`: the cropped picture for the small 3D drawing, and the part of the plan it shows (x, y, width, height).
  floors: [
    { id: 'f2', order: 2, flyIn: 'V2a-to-attic', cutaway: 'C2-attic',
      stack: { image: 'C2-stack-800', crop: [513, 230, 1533, 980] },
      shapes: { '2B': '513,1210 1863,1210 2046,1008 1933,230 513,230' },
      labels: { '2B': [1230, 720] },
      pictures: { '2B': [['I3', 800, 752], ['I6', 1280, 680]] } },
    { id: 'f1', order: 1, flyIn: 'V2b-to-first-floor', cutaway: 'C1-first-floor',
      stack: { image: 'C1-stack-800', crop: [513, 230, 1533, 980] },
      shapes: {
        '2B': '513,1210 975,1210 975,230 513,230',
        '2A': '975,1210 1863,1210 2046,1008 1933,230 975,230'
      },
      labels: { '2B': [744, 720], '2A': [1440, 720] },
      pictures: { '2A': [['I4', 1880, 790], ['I5', 1224, 475]] } },
    { id: 'gf', order: 0, flyIn: 'V2c-to-ground-floor', cutaway: 'C0-ground-floor',
      // C0 is drawn smaller than C1 and C2: enlarged `scale` times around `centre` it has the same framing
      zoom: { scale: 1.4595, centre: [1280, 1021] },
      stack: { image: 'C0-stack-800', crop: [755, 91.25, 1050.4, 1264.75] },
      shapes: {
        '2B': '755,685 966,684 966,1022 755,1022',
        '2A': '1070,684 1070,1028 1309,1028 1420,938 1402,787 1701,719 1733,719 1728,685 1522,91 1278,177 1348,369 1258,402 1062,466 1062,685',
        '1': '755,1022 966,1022 966,684 1070,684 1070,1028 1309,1028 1420,938 1402,787 1701,719 1733,719 1805,1218 1680,1356 755,1356'
      },
      labels: { '2B': [860, 853], '2A': [1390, 560], '1': [1330, 1190] },
      pictures: { '2A': [['I2', 1136, 700]], '1': [['I1', 1536, 1024]] },
      entrances: { '1': [1735, 1283, 'right'], '2A': [1113, 460, 'left'], '2B': [869, 685, 'top'] } }
  ],

  // "Three spaces, three entrances": the doors on the pictures, in % (left, top)
  doors: [
    { image: 'E1-corner', text: 'entr.corner', marks: [['1', 50, 77]] },
    { image: 'E2-courtyard', text: 'entr.courtyard', marks: [['2A', 41.5, 75], ['2B', 62, 75.5]] }
  ]
};

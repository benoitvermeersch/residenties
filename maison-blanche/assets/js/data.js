/*
 * Building data for Résidence Maison Blanche, Ten Brielensteenweg 58, 7780 Komen.
 * Apartments, floors, sizes, bedrooms and terraces as given by the owner.
 *
 * All shapes are in pixels of a 2560 x 1440 frame:
 *  - floor `zone`: the floor on the hero picture (A1, also the first frame of the hero loop
 *    and of the fly-ins)
 *  - unit `hero`: how far to the right the apartment is on the hero picture, for its green label when it is free
 *    (none: it is on the side you can't see there)
 *  - unit `shape`: the apartment on its floor plan (C0, C1, C2; the garden is at the bottom)
 * Door numbers in the "Your own front door" section are in % of the picture (left, top).
 * Text for names and descriptions lives in assets/js/i18n/<lang>.js.
 */
window.LM_DATA = {
  // Shot codes of the images and videos (files live in assets/img/<time>/ and assets/video/<time>/)
  media: {
    hero: 'A1-hero',                    // the garden side from the air; the floors are chosen here
    heroLoop: 'V1-hero-loop',           // the same view, looping
    // the scroll journey, in order: each video runs from one still to the next.
    // `fade`: the video does not start exactly on the still before it, so it fades in over that still.
    journey: [
      { video: 'V3-over-the-roof', from: 'A1-hero', to: 'E1-street', seconds: 10 },
      { video: 'V4-through-the-gate', from: 'E1-street', to: 'E3-courtyard', seconds: 12 },
      { video: 'V5-up-the-stairs', from: 'E3-courtyard', to: 'E5-walkway-first-floor', seconds: 10, fade: true },
      { video: 'V6-into-apartment-4', from: 'E5-walkway-first-floor', to: 'I1-living', seconds: 10, fade: true },
      { video: 'V7-onto-the-terrace', from: 'I1-living', to: 'E7-terrace-view', seconds: 6 },
      { video: 'V8-down-to-the-garden', from: 'E7-terrace-view', to: 'E8-garden', seconds: 10 }
    ],
    interiors: {
      I1: 'I1-living',
      I2: 'I2-bedroom',
      I3: 'I3-bathroom'
    }
  },

  // Top to bottom as they appear in the picker; `order` is the physical level.
  floors: [
    { id: 'f2', order: 3, flyIn: 'V2a-to-second-floor', cutaway: 'C2-second-floor',
      zone: '2052,629 633,742 625,649 600,359 1931,306 2069,548' },
    { id: 'f1', order: 2, flyIn: 'V2b-to-first-floor', cutaway: 'C1-first-floor',
      zone: '2034,815 650,957 633,742 2052,629' },
    { id: 'gf', order: 1, flyIn: 'V2c-to-ground-floor', cutaway: 'C0-ground-floor',
      zone: '2018,982 666,1148 650,957 2034,815' }
  ],

  // Every apartment. side: 'street' | 'garden' | 'through' (street to garden).
  // `code`: the name of the apartment. GV (ground floor) is shown per language: `unit.code.GV` in the i18n files (GV, RDC, GF).
  // `interiors`: renders shown for it, the first one opens first. `terrace`: m², or null for none.
  // `pdf`: the apartment's plan, a file in pdf/ (null hides the link). The files still carry
  // the old numbers 1 to 9, and so does the video V6-into-apartment-4 (now 1.01).
  units: [
    { code: 'GV', floor: 'gf', hero: 1880, side: 'through', bedrooms: 2, size: 137.03, terrace: 12.67, interiors: ['I2', 'I3'], pdf: 'app_1.pdf',
      epc: { label: 'B', score: 122, total: 15362, nr: '20230425031661', pdf: 'gv.pdf' },
      shape: '1313,125 1907,125 1907,619 1899,619 1899,1421 1600,1421 1600,1255 1616,1255 1616,741 1803,741 1803,637 1313,637' },
    { code: '1.04', floor: 'f1', side: 'street', bedrooms: 1, size: 81.15, terrace: null, interiors: ['I2', 'I3'], pdf: 'app_2.pdf',
      epc: { label: 'A', score: 76, total: 6104, nr: '20230425032856', pdf: '1-04.pdf' },
      shape: '1336,125 1917,125 1917,637 1336,637' },
    { code: '1.03', floor: 'f1', side: 'street', bedrooms: 1, size: 78.17, terrace: null, interiors: ['I2', 'I3'], pdf: 'app_3.pdf',
      epc: { label: 'B', score: 111, total: 8512, nr: '20230425032706', pdf: '1-03.pdf' },
      shape: '771,125 1336,125 1336,637 771,637' },
    { code: '1.01', floor: 'f1', hero: 1640, side: 'garden', bedrooms: 2, size: 96.73, terrace: 8.38, interiors: ['I1', 'I2', 'I3'], pdf: 'app_4.pdf',
      epc: { label: 'B', score: 104, total: 9364, nr: '20230425031850', pdf: '1-01.pdf' },
      shape: '1275,741 1901,741 1901,1255 1615,1255 1615,1363 1312,1363 1312,1255 1275,1255' },
    { code: '1.02', floor: 'f1', hero: 1165, side: 'garden', bedrooms: 2, size: 96.56, terrace: 8.38, interiors: ['I1', 'I2', 'I3'], pdf: 'app_5.pdf',
      epc: { label: 'B', score: 122, total: 10645, nr: '20230425032505', pdf: '1-02.pdf' },
      shape: '647,741 1275,741 1275,1255 1237,1255 1237,1363 935,1363 935,1255 647,1255' },
    { code: '2.04', floor: 'f2', side: 'street', bedrooms: 1, size: 81.15, terrace: null, interiors: ['I2', 'I3'], pdf: 'app_6.pdf',
      epc: { label: 'B', score: 117, total: 8290, nr: '20230425034329', pdf: '2-04.pdf' },
      shape: '1336,125 1917,125 1917,637 1336,637' },
    { code: '2.03', floor: 'f2', side: 'street', bedrooms: 1, size: 78.17, terrace: null, interiors: ['I2', 'I3'], pdf: 'app_7.pdf',
      epc: { label: 'B', score: 116, total: 8066, nr: '20230425034137', pdf: '2-03.pdf' },
      shape: '771,125 1336,125 1336,637 771,637' },
    { code: '2.01', floor: 'f2', hero: 1640, side: 'garden', bedrooms: 2, size: 89.90, terrace: 8.38, interiors: ['I1', 'I2', 'I3'], pdf: 'app_8.pdf',
      epc: { label: 'A+', score: 43, total: 3530, nr: '20230425033281', pdf: '2-01.pdf' },
      shape: '1275,741 1901,741 1901,1255 1615,1255 1615,1363 1312,1363 1312,1255 1275,1255' },
    { code: '2.02', floor: 'f2', hero: 1165, side: 'garden', bedrooms: 2, size: 89.76, terrace: 8.38, interiors: ['I1', 'I2', 'I3'], pdf: 'app_9.pdf',
      epc: { label: 'A+', score: 41, total: 3283, nr: '20230425033741', pdf: '2-02.pdf' },
      shape: '647,741 1275,741 1275,1255 1237,1255 1237,1363 935,1363 935,1255 647,1255' }
  ],

  // "Your own front door": the walkway picture of each floor, with the apartment numbers on the front doors
  doors: {
    gf: { image: 'E3-courtyard', marks: [['GV', 37, 50]] },
    f1: { image: 'E5-walkway-first-floor', marks: [['1.01', 11, 45], ['1.02', 39, 53], ['1.03', 60.5, 53], ['1.04', 90, 47]] },
    f2: { image: 'E6-walkway-second-floor', marks: [['2.01', 11, 45], ['2.02', 39, 53], ['2.03', 60.5, 53], ['2.04', 90, 47]] }
  },

  // Whole-floor plans in pdf/ (leave a floor out to hide its link)
  floorPlans: {
    gf: 'verdieping0.pdf',
    f1: 'verdieping1.pdf',
    f2: 'verdieping2.pdf'
  }
};

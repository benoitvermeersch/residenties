/*
 * Building data for Residentie Lago di Como, Speiestraat 122, 8940 Wervik.
 * Apartments, floors, sizes, bedrooms and terraces as given by the owner.
 *
 * All shapes are in pixels of a 2560 x 1440 frame:
 *  - floor `zone`: the floor on the hero picture (A1, also the first frame of the hero loop
 *    and of the fly-ins); for the garage it is the ramp, and its `hero` is how far to the right the
 *    green label of the garage stands: at the door at the top of the ramp
 *  - unit `hero`: how far to the right the apartment is on the hero picture, for its green label when it is free
 *    (none: it is on the side you can't see there)
 *  - unit `shape`: the apartment with its terrace on its floor plan (C0 to C4; the pond is at the bottom)
 *  - `planLabels`: small names on the garage plan (C5), not clickable
 *  - `spots`: the underground parking spaces, along the white lines of C5, and where their number stands
 *  - `lift.counter`: the middle of the floor counter above the lift doors on E5
 * Text for names and descriptions lives in assets/js/i18n/<lang>.js.
 */
window.LM_DATA = {
  // Shot codes of the images and videos (files live in assets/img/<time>/ and assets/video/<time>/)
  media: {
    hero: 'A1-hero',                    // the pond side from the air; the floors are chosen here
    heroLoop: 'V1-hero-loop',           // the same view, looping
    // the scroll journey, in order: each video runs from one still to the next, and holds there for a moment.
    // `hold`: how long that stop is, 1 = as everywhere else, 0 = no stop (straight on into the next video).
    // `caption`: [from, until] when the caption shows other than usual: from a share of its own video,
    //            until a number of seconds into the next video.
    // `lift`: the floor counter runs during this stop.
    // `fade`: for a video that does not start exactly on the still before it (none here).
    journey: [
      { video: 'V3-down-to-the-pond', from: 'A1-hero', to: 'E1-pond', seconds: 8 },
      { video: 'V4-the-dive', from: 'E1-pond', to: 'E2-under-water', seconds: 6, hold: 0, caption: [0.5, 1] },
      { video: 'V5-out-of-the-water', from: 'E2-under-water', to: 'E3-ramp', seconds: 9.8 },
      { video: 'V6-into-the-garage', from: 'E3-ramp', to: 'E4-garage', seconds: 10 },
      { video: 'V7-to-the-lift', from: 'E4-garage', to: 'E5-lift', seconds: 8, hold: 2.2, lift: true },
      { video: 'V8-into-the-penthouse', from: 'E5-lift', to: 'I1-penthouse-living', seconds: 10 },
      { video: 'V9-onto-the-terrace', from: 'I1-penthouse-living', to: 'E6-terrace-view', seconds: 8 },
      { video: 'V10-evening', from: 'E6-terrace-view', to: 'E7-garden-evening', seconds: 12 }
    ],
    lift: { floors: ['−1', '0', '1', '2', '3', '4'], counter: [1280, 176] },
    interiors: {
      I1: 'I1-penthouse-living',
      I2: 'I2-living',
      I3: 'I3-bedroom',
      I4: 'I4-bathroom'
    }
  },

  // Top to bottom as they appear in the picker; `order` is the physical level.
  floors: [
    { id: 'ph', order: 5, flyIn: 'V2a-to-penthouse', cutaway: 'C4-penthouse',
      zone: '1028,278 1489,278 1489,323 1482,365 1587,365 1587,415 890,415 890,364 1040,364 1040,323 1028,323' },
    { id: 'f3', order: 4, flyIn: 'V2b-to-third-floor', cutaway: 'C3-third-floor',
      zone: '623,416 1849,416 1849,473 1872,476 1969,502 1986,550 1549,550 1549,584 1314,584 1314,575 958,571 531,571 529,509 638,490 638,459 623,456' },
    { id: 'f2', order: 3, flyIn: 'V2c-to-second-floor', cutaway: 'C2-second-floor',
      zone: '531,571 958,571 1314,575 1314,584 1549,584 1549,550 1986,550 1976,606 2096,654 2096,701 1818,717 1638,711 1545,713 1312,713 1272,698 958,696 797,698 540,698' },
    { id: 'f1', order: 2, flyIn: 'V2d-to-first-floor', cutaway: 'C1-first-floor',
      zone: '540,698 797,698 958,696 1272,698 1312,713 1545,713 1638,711 1818,717 2096,701 2084,845 1813,844 1542,841 1312,841 1272,820 813,818 548,818' },
    { id: 'gf', order: 1, flyIn: 'V2e-to-ground-floor', cutaway: 'C0-ground-floor',
      zone: '652,818 813,818 1272,820 1312,841 1542,841 1813,844 1965,846 1951,924 1329,921 1272,901 666,896' },
    { id: 'garage', order: 0, flyIn: 'V2f-to-garage', cutaway: 'C5-garage', slowFade: true, hero: 360,
      zone: '293,878 487,878 470,905 0,1200 0,1062 300,912' }
  ],

  // Every apartment, in the order used everywhere on the page (first digit = floor).
  // `side`: text key unit.side.*. The letter in front of the number is the street entrance: A = 122A, B = 122B.
  // `interiors`: renders shown for it, the first one opens first. `terrace`: m².
  // `pdf`: the apartment's plan, a file in pdf/ (null hides the link).
  units: [
    { code: 'A/01', floor: 'gf', side: 'streetWest', bedrooms: 1, size: 64.20, terrace: 28.20, interiors: ['I3', 'I4'], pdf: 'A01.pdf',
      shape: '369,59 759,59 759,158 870,158 870,537 445,537 445,497 369,497' },
    { code: 'A/02', floor: 'gf', hero: 760, side: 'pondWest', bedrooms: 2, size: 94.10, terrace: 35.70, interiors: ['I2', 'I3', 'I4'], pdf: 'A02.pdf',
      shape: '445,537 870,537 870,570 962,570 962,993 871,993 871,1093 369,1093 369,582 445,582' },
    { code: 'A/03', floor: 'gf', hero: 1160, side: 'through', bedrooms: 2, size: 92.60, terrace: 10.70, interiors: ['I3', 'I4'], pdf: 'A03.pdf',
      shape: '1003,158 1300,158 1300,243 1281,243 1281,993 1256,993 1256,1093 990,1093 990,993 962,993 962,719 1069,719 1069,380 1003,380' },
    { code: 'B/01', floor: 'gf', hero: 1430, side: 'through', bedrooms: 2, size: 92.70, terrace: 11.00, interiors: ['I3', 'I4'], pdf: 'B01.pdf',
      shape: '1281,243 1560,243 1560,480 1492,480 1492,818 1600,818 1600,1093 1570,1093 1570,1191 1300,1191 1300,1093 1256,1093 1256,993 1281,993' },
    { code: 'B/02', floor: 'gf', side: 'streetEast', bedrooms: 1, size: 64.20, terrace: 29.60, interiors: ['I3', 'I4'], pdf: 'B02.pdf',
      shape: '1690,243 1700,243 1700,192 1886,192 1886,158 2191,158 2191,597 2116,597 2116,637 1690,637' },
    { code: 'B/03', floor: 'gf', hero: 1850, side: 'pondEast', bedrooms: 2, size: 93.70, terrace: 35.80, interiors: ['I2', 'I3', 'I4'], pdf: 'B03.pdf',
      shape: '1690,637 2116,637 2116,682 2191,682 2191,1191 1689,1191 1689,1093 1600,1093 1600,668 1690,668' },
    { code: 'A/11', floor: 'f1', side: 'streetWest', bedrooms: 2, size: 80.80, terrace: 34.90, interiors: ['I3', 'I4'], pdf: 'A11.pdf',
      shape: '371,60 667,60 667,95 980,95 980,158 1003,158 1003,380 968,380 968,478 870,478 870,537 371,537' },
    { code: 'A/12', floor: 'f1', hero: 760, side: 'pondWest', bedrooms: 2, size: 94.10, terrace: 34.90, interiors: ['I2', 'I3', 'I4'], pdf: 'A12.pdf',
      shape: '371,537 870,537 870,570 962,570 962,993 667,993 667,1091 371,1091' },
    { code: 'A/13', floor: 'f1', hero: 1160, side: 'through', bedrooms: 2, size: 92.60, terrace: 10.70, interiors: ['I3', 'I4'], pdf: 'A13.pdf',
      shape: '1003,158 1300,158 1300,243 1281,243 1281,993 1254,993 1254,1091 991,1091 991,993 962,993 962,719 1069,719 1069,380 1003,380' },
    { code: 'B/11', floor: 'f1', hero: 1430, side: 'through', bedrooms: 2, size: 92.70, terrace: 11.00, interiors: ['I3', 'I4'], pdf: 'B11.pdf',
      shape: '1281,243 1560,243 1560,480 1492,480 1492,818 1600,818 1600,1093 1565,1093 1565,1190 1306,1190 1306,1093 1256,1093 1256,993 1281,993' },
    { code: 'B/12', floor: 'f1', side: 'streetEast', bedrooms: 2, size: 80.80, terrace: 26.10, interiors: ['I3', 'I4'], pdf: 'B12.pdf',
      shape: '1560,243 1696,243 1696,194 1893,194 1893,160 2188,160 2188,466 2116,466 2116,637 1690,637 1690,579 1588,579 1588,480 1560,480' },
    { code: 'B/13', floor: 'f1', hero: 1850, side: 'pondEast', bedrooms: 2, size: 93.70, terrace: 29.40, interiors: ['I2', 'I3', 'I4'], pdf: 'B13.pdf',
      shape: '1690,637 2116,637 2116,804 2188,804 2188,1190 1893,1190 1893,1155 1696,1155 1696,1093 1600,1093 1600,668 1690,668' },
    { code: 'A/21', floor: 'f2', side: 'streetWest', bedrooms: 2, size: 80.80, terrace: 30.10, interiors: ['I3', 'I4'], pdf: 'A21.pdf',
      shape: '371,60 667,60 667,95 980,95 980,158 1003,158 1003,380 968,380 968,478 870,478 870,537 445,537 445,366 371,366' },
    { code: 'A/22', floor: 'f2', hero: 760, side: 'pondWest', bedrooms: 2, size: 94.10, terrace: 28.90, interiors: ['I2', 'I3', 'I4'], pdf: 'A22.pdf',
      shape: '445,537 870,537 870,570 962,570 962,993 865,993 865,1056 667,1056 667,1091 371,1091 371,706 445,706' },
    { code: 'A/23', floor: 'f2', hero: 1160, side: 'through', bedrooms: 2, size: 92.60, terrace: 10.70, interiors: ['I3', 'I4'], pdf: 'A23.pdf',
      shape: '1003,158 1300,158 1300,243 1281,243 1281,993 1254,993 1254,1091 991,1091 991,993 962,993 962,719 1069,719 1069,380 1003,380' },
    { code: 'B/21', floor: 'f2', hero: 1430, side: 'through', bedrooms: 2, size: 92.70, terrace: 11.00, interiors: ['I3', 'I4'], pdf: 'B21.pdf',
      shape: '1281,243 1560,243 1560,480 1492,480 1492,818 1600,818 1600,1093 1565,1093 1565,1190 1306,1190 1306,1093 1256,1093 1256,993 1281,993' },
    { code: 'B/22', floor: 'f2', side: 'streetEast', bedrooms: 2, size: 80.70, terrace: 26.50, interiors: ['I3', 'I4'], pdf: 'B22.pdf',
      shape: '1560,243 1696,243 1696,194 1893,194 1893,160 2188,160 2188,466 2116,466 2116,637 1690,637 1690,579 1588,579 1588,480 1560,480' },
    { code: 'B/23', floor: 'f2', hero: 1850, side: 'pondEast', bedrooms: 2, size: 93.70, terrace: 29.40, interiors: ['I2', 'I3', 'I4'], pdf: 'B23.pdf',
      shape: '1690,637 2116,637 2116,804 2188,804 2188,1190 1893,1190 1893,1155 1696,1155 1696,1093 1600,1093 1600,668 1690,668' },
    { code: 'A/31', floor: 'f3', side: 'streetWest', bedrooms: 2, size: 80.70, terrace: 30.10, interiors: ['I3', 'I4'], pdf: 'A31.pdf',
      shape: '371,60 667,60 667,95 980,95 980,158 1003,158 1003,380 968,380 968,478 870,478 870,537 445,537 445,366 371,366' },
    { code: 'A/32', floor: 'f3', hero: 760, side: 'pondWest', bedrooms: 2, size: 94.10, terrace: 28.90, interiors: ['I2', 'I3', 'I4'], pdf: 'A32.pdf',
      shape: '445,537 870,537 870,570 962,570 962,993 865,993 865,1056 667,1056 667,1091 371,1091 371,706 445,706' },
    { code: 'A/33', floor: 'f3', hero: 1160, side: 'through', bedrooms: 2, size: 92.60, terrace: 10.70, interiors: ['I3', 'I4'], pdf: 'A33.pdf',
      shape: '1003,158 1300,158 1300,243 1281,243 1281,993 1254,993 1254,1091 991,1091 991,993 962,993 962,719 1069,719 1069,380 1003,380' },
    { code: 'B/31', floor: 'f3', hero: 1430, side: 'through', bedrooms: 2, size: 92.70, terrace: 15.20, interiors: ['I3', 'I4'], pdf: 'B31.pdf',
      shape: '1300,213 1560,213 1560,480 1492,480 1492,818 1600,818 1600,1093 1565,1093 1565,1190 1306,1190 1306,1093 1256,1093 1256,993 1281,993 1281,243 1300,243' },
    { code: 'B/32', floor: 'f3', hero: 1790, side: 'east', bedrooms: 2, size: 104.90, terrace: 41.20, interiors: ['I3', 'I4'], pdf: 'B32.pdf',
      shape: '1560,213 1925,213 1925,420 1895,420 1895,629 2098,629 2098,795 2073,795 2073,1081 1700,1081 1700,1093 1600,1093 1600,480 1560,480' },
    { code: 'A/41', floor: 'ph', hero: 1240, side: 'penthouse', bedrooms: 2, size: 119.20, terrace: 84.50, interiors: ['I1', 'I3', 'I4'], pdf: 'A41.pdf',
      shape: '951,163 1000,163 1000,173 1288,173 1288,243 1511,243 1511,744 1616,744 1616,1083 1273,1083 1273,993 778,993 778,727 1075,727 1075,372 951,372' }
  ],

  // Small names on a plan, not clickable (text keys plan.*)
  planLabels: {
    garage: [
      { key: 'liftA', x: 1190, y: 410 },
      { key: 'liftB', x: 1770, y: 510 },
      { key: 'bicycles', x: 2070, y: 235 },
      { key: 'storage', x: 1820, y: 130 }
    ]
  },

  // The underground parking spaces P01 to P28 on the garage picture (C5-garage), in pixels of the 2560 x 1440 frame. Not apartments:
  // they stay out of `units`. Their status comes from the live list ("spots"). The numbers run like this on the plan: P25 to P19 from
  // left to right, then P18 to P12, and P28, P27, P26 in the bottom corner.
  spots: {
    P01: { shape: '561,213 678,213 676,444 519,444', label: [608, 328] },
    P02: { shape: '678,213 809,213 808,444 676,444', label: [743, 328] },
    P03: { shape: '809,213 930,213 930,444 808,444', label: [869, 328] },
    P04: { shape: '930,213 1048,213 1047,444 930,444', label: [989, 328] },
    P05: { shape: '1251,214 1415,214 1414,444 1252,444', label: [1333, 329] },
    P06: { shape: '1415,214 1535,214 1536,444 1414,444', label: [1475, 329] },
    P07: { shape: '1535,214 1716,214 1716,352 1652,352 1651,444 1536,444', label: [1612, 329] },
    P08: { shape: '1856,309 1974,309 1974,538 1858,538', label: [1916, 424] },
    P09: { shape: '1974,309 2095,309 2095,538 1974,538', label: [2034, 424] },
    P10: { shape: '2095,309 2226,309 2227,538 2095,538', label: [2161, 424] },
    P11: { shape: '2226,309 2356,309 2355,538 2227,538', label: [2291, 424] },
    P12: { shape: '2226,874 2355,874 2355,1161 2226,1161', label: [2290, 1018] },
    P13: { shape: '2097,874 2226,874 2226,1161 2097,1161', label: [2162, 1018] },
    P14: { shape: '1966,874 2097,874 2097,1161 1966,1161', label: [2032, 1018] },
    P15: { shape: '1838,874 1966,874 1966,1158 1838,1158', label: [1902, 1016] },
    P16: { shape: '1707,874 1838,874 1838,1158 1707,1158', label: [1772, 1016] },
    P17: { shape: '1581,874 1707,874 1707,1158 1580,1158', label: [1644, 1016] },
    P18: { shape: '1449,874 1581,874 1580,1158 1455,1158 1455,1063 1449,1063', label: [1516, 1016] },
    P19: { shape: '1320,779 1448,779 1448,1063 1320,1063', label: [1384, 921] },
    P20: { shape: '1192,779 1320,779 1320,1063 1192,1063', label: [1256, 921] },
    P21: { shape: '1062,779 1192,779 1192,1063 1062,1063', label: [1127, 921] },
    P22: { shape: '933,779 1062,779 1062,1063 933,1063', label: [998, 921] },
    P23: { shape: '806,779 933,779 933,1063 806,1063', label: [870, 921] },
    P24: { shape: '678,779 806,779 806,1063 678,1063', label: [742, 921] },
    P25: { shape: '501,779 678,779 678,1063 451,1063 464,1024 462,1000 474,990 475,950 461,942', label: [578, 921] },
    P26: { shape: '2226,1161 2356,1161 2367,1400 2226,1400', label: [2294, 1280] },
    P27: { shape: '2097,1161 2226,1161 2226,1400 2097,1400', label: [2162, 1280] },
    P28: { shape: '1989,1161 2097,1161 2097,1400 1989,1400', label: [2043, 1280] }
  },

  // Whole-floor plans in pdf/ (a floor that is not listed shows no link; none for now)
  floorPlans: {}
};

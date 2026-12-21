/*
 * Building data. Sources: the doc "Lago Maggiore – Higgsfield shot list and
 * prompts" (front apartments) and residentie-lago-maggiore.be (rear apartments
 * 17/GV03, 17/0103, 17/0203, 17/0303, 15/GV01, 15/0101, 15/0201, 15/0301).
 *
 * Block 17 is the west (left) half of the building, block 15 the east half.
 * Positions are fractions of the image (0 = left/top, 1 = right/bottom):
 *  - floor `zone`: polygon on the street view (the V1 hero video), in 2560 x 1440 pixels
 *  - unit `dot`:   [x, y] on the floor's cut-away image (C1–C4)
 * Text for names and descriptions lives in assets/js/i18n/<lang>.js.
 */
window.LM_DATA = {
  // Shot codes of the images and videos (files live in assets/img/<time>/ and assets/video/<time>/)
  media: {
    hero: 'V1-hero-loop-poster',
    heroLoop: 'V1-hero-loop',
    approach: 'V2-approach',
    orbit: 'V10-orbit',
    interiors: {
      I1: 'I1-living-107',
      I2: 'I2-master-bedroom',
      I3: 'I3-living-114',
      I4: 'I4-penthouse',
      I5: 'I5-ground-floor'
    }
  },

  // Top to bottom as they appear in the picker; `order` is the physical level.
  floors: [
    {
      id: 'ph', order: 5, flyIn: 'V5-fly-in-penthouse', cutaway: 'C3-floor-4-angled',
      zone: '853,407 1020,407 1020,323 1480,323 1480,407 1589,407 1589,440 853,440'
    },
    {
      id: 'f3', order: 4, flyIn: 'V4a-fly-in-floor-3', cutaway: 'C2-floors-1-3',
      zone: '709,440 1843,440 1843,500 1891,500 1891,571 620,571 620,500 709,500'
    },
    {
      id: 'f2', order: 3, flyIn: 'V4b-fly-in-floor-2', cutaway: 'C2-floors-1-3',
      zone: '709,571 1843,571 1843,600 1891,600 1891,673 620,673 620,600 709,600'
    },
    {
      id: 'f1', order: 2, flyIn: 'V4c-fly-in-floor-1', cutaway: 'C2-floors-1-3',
      zone: '709,673 1843,673 1843,709 1891,709 1891,763 620,763 620,709 709,709'
    },
    {
      id: 'gf', order: 1, flyIn: 'V3-fly-in-ground-floor', cutaway: 'C1-ground-floor',
      zone: '709,763 1843,763 1843,860 629,860 629,812 709,812'
    },
    {
      id: 'garage', order: 0, flyIn: 'V6-fly-in-garage', cutaway: 'C4-garage',
      zone: '680,860 1847,860 1847,940 680,940'
    }
  ],

  // Every apartment. `interiors`: renders shown for it, first one opens first.
  // pdf: file name in /pdf/.
  units: [
    // Ground floor (C1)
    { code: '17/GV03', block: '17', floor: 'gf', size: 56.39,  side: 'rear',  dot: [0.140, 0.200], interiors: ['I2'],       pdf: '17-gv03.pdf' },
    { code: '17/GV02', block: '17', floor: 'gf', size: 103.42, side: 'front', dot: [0.170, 0.800], interiors: ['I5', 'I2'], pdf: '17-gv02.pdf' },
    { code: '17/GV01', block: '17', floor: 'gf', size: 94.70,  side: 'front', dot: [0.450, 0.800], interiors: ['I5', 'I2'], pdf: '17-gv01.pdf' },
    { code: '15/GV03', block: '15', floor: 'gf', size: 97.82,  side: 'front', dot: [0.560, 0.790], interiors: ['I5', 'I2'], pdf: '15-gv03.pdf' },
    { code: '15/GV02', block: '15', floor: 'gf', size: 107.51, side: 'front', dot: [0.880, 0.780], interiors: ['I5', 'I2'], pdf: '15-gv02.pdf' },
    { code: '15/GV01', block: '15', floor: 'gf', size: 65.45,  side: 'rear',  dot: [0.870, 0.200], interiors: ['I2'],       pdf: '15-gv01.pdf' },

    // Floor 1 (C2)
    { code: '17/0103', block: '17', floor: 'f1', size: 85.40,  side: 'rear',  dot: [0.140, 0.220], interiors: ['I2'],       pdf: '17-0103.pdf' },
    { code: '17/0102', block: '17', floor: 'f1', size: 114.22, side: 'front', dot: [0.180, 0.780], interiors: ['I3', 'I2'], pdf: '17-0102.pdf' },
    { code: '17/0101', block: '17', floor: 'f1', size: 107.53, side: 'front', dot: [0.455, 0.790], interiors: ['I1', 'I2'], pdf: '17-0101.pdf' },
    { code: '15/0103', block: '15', floor: 'f1', size: 107.53, side: 'front', dot: [0.565, 0.790], interiors: ['I1', 'I2'], pdf: '15-0103.pdf' },
    { code: '15/0102', block: '15', floor: 'f1', size: 119.22, side: 'front', dot: [0.875, 0.760], interiors: ['I3', 'I2'], pdf: '15-0102.pdf' },
    { code: '15/0101', block: '15', floor: 'f1', size: 88.82,  side: 'rear',  dot: [0.870, 0.210], interiors: ['I2'],       pdf: '15-0101.pdf' },

    // Floor 2 (C2)
    { code: '17/0203', block: '17', floor: 'f2', size: 85.40,  side: 'rear',  dot: [0.140, 0.220], interiors: ['I2'],       pdf: '17-0203.pdf' },
    { code: '17/0202', block: '17', floor: 'f2', size: 114.22, side: 'front', dot: [0.180, 0.780], interiors: ['I3', 'I2'], pdf: '17-0202.pdf' },
    { code: '17/0201', block: '17', floor: 'f2', size: 107.53, side: 'front', dot: [0.455, 0.790], interiors: ['I1', 'I2'], pdf: '17-0201.pdf' },
    { code: '15/0203', block: '15', floor: 'f2', size: 107.53, side: 'front', dot: [0.565, 0.790], interiors: ['I1', 'I2'], pdf: '15-0203.pdf' },
    { code: '15/0202', block: '15', floor: 'f2', size: 119.22, side: 'front', dot: [0.875, 0.760], interiors: ['I3', 'I2'], pdf: '15-0202.pdf' },
    { code: '15/0201', block: '15', floor: 'f2', size: 88.82,  side: 'rear',  dot: [0.870, 0.210], interiors: ['I2'],       pdf: '15-0201.pdf' },

    // Floor 3 (C2)
    { code: '17/0303', block: '17', floor: 'f3', size: 85.40,  side: 'rear',  dot: [0.140, 0.220], interiors: ['I2'],       pdf: '17-0303.pdf' },
    { code: '17/0302', block: '17', floor: 'f3', size: 114.22, side: 'front', dot: [0.180, 0.780], interiors: ['I3', 'I2'], pdf: '17-0302.pdf' },
    { code: '17/0301', block: '17', floor: 'f3', size: 107.53, side: 'front', dot: [0.455, 0.790], interiors: ['I1', 'I2'], pdf: '17-0301.pdf' },
    { code: '15/0303', block: '15', floor: 'f3', size: 107.53, side: 'front', dot: [0.565, 0.790], interiors: ['I1', 'I2'], pdf: '15-0303.pdf' },
    { code: '15/0302', block: '15', floor: 'f3', size: 119.22, side: 'front', dot: [0.875, 0.760], interiors: ['I3', 'I2'], pdf: '15-0302.pdf' },
    { code: '15/0301', block: '15', floor: 'f3', size: 88.82,  side: 'rear',  dot: [0.870, 0.210], interiors: ['I2'],       pdf: '15-0301.pdf' },

    // Penthouse, floor 4 (C3)
    { code: '17/0401', block: '17', floor: 'ph', size: 189.25, side: 'front', dot: [0.430, 0.660], interiors: ['I4', 'I2'], pdf: '17-0401.pdf' }
  ],

  // Whole-floor plans in /pdf/
  floorPlans: {
    garage: 'kelder.pdf',
    gf: 'gelijkvloers.pdf',
    f1: 'verdieping1.pdf',
    f2: 'verdieping2.pdf',
    f3: 'verdieping3.pdf',
    ph: 'verdieping4.pdf'
  }
};

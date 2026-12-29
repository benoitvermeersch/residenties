/*
 * Building data. Sources: the doc "Lago Maggiore – Higgsfield shot list and
 * prompts" (front apartments) and residentie-lago-maggiore.be (rear apartments
 * 17/GV03, 17/0103, 17/0203, 17/0303, 15/GV01, 15/0101, 15/0201, 15/0301).
 * Which apartment is where was checked against the key plans in the PDFs.
 *
 * Block 17 is the west (left) half of the building, block 15 the east half.
 * All shapes are in pixels of a 2560 x 1440 frame:
 *  - floor `zone`: the floor on the aerial street view (E2, first frame of the fly-ins), its edges
 *    following the floor lines of the facade in perspective
 *  - unit `hero`: how far to the right the apartment is on the hero picture, for its green label when it is free
 *    (none: it is on the side you can't see there)
 *  - unit `shape`: the apartment, with its terraces, on its floor's cut-away (C1–C3)
 *  - unit `label`: where its name sits on the cut-away, as fractions (0 = left/top, 1 = right/bottom)
 * Text for names and descriptions lives in assets/js/i18n/<lang>.js.
 */
window.LM_DATA = {
  // Shot codes of the images and videos (files live in assets/img/<time>/ and assets/video/<time>/)
  media: {
    hero: 'E2-hero-frame',              // aerial view; the floors are chosen here
    descent: 'V2-approach',             // scrolled backwards: aerial view -> river view (E1)
    riverLoop: 'V1-hero-loop',          // the river view, looping
    orbit: 'V10-orbit',                 // scrolled: once around the building, ending on the aerial view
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
      zone: '872,532 876,500 1000,492 994,450 1075,431 1130,420 1452,420 1460,434 1460,488 1560,493 1560,575 1350,562 1350,588 1005,565 1005,541'
    },
    {
      id: 'f3', order: 4, flyIn: 'V4a-fly-in-floor-3', cutaway: 'C2-floors-1-3',
      zone: '702,522 1005,541 1005,565 1350,588 1350,562 1750,587 1750,718 702,629'
    },
    {
      id: 'f2', order: 3, flyIn: 'V4b-fly-in-floor-2', cutaway: 'C2-floors-1-3',
      zone: '702,629 1005,655 1750,718 1750,815 702,707'
    },
    {
      id: 'f1', order: 2, flyIn: 'V4c-fly-in-floor-1', cutaway: 'C2-floors-1-3',
      zone: '702,707 1005,738 1750,815 1750,909 702,783'
    },
    {
      id: 'gf', order: 1, flyIn: 'V3-fly-in-ground-floor', cutaway: 'C1-ground-floor',
      zone: '702,783 1005,819 1750,909 1750,1004 702,857'
    },
    {
      id: 'garage', order: 0, flyIn: 'V6-fly-in-garage', flyMax: 1080, cutaway: 'C4-garage',
      zone: '756,865 1005,900 1750,1004 1750,1068 756,923'
    }
  ],

  // Every apartment. `interiors`: renders shown for it, the first one opens first. pdf: file in /pdf/.
  units: [
    { code: '17/GV03', block: '17', floor: 'gf', size: 56.39, side: 'rear', label: [0.140, 0.200], interiors: ['I2'], pdf: '17-gv03.pdf',
      epc: { label: 'B', score: 119, nr: '20260916-0003955690-RES-1', pdf: '17-gv03.pdf' },
      shape: '194,110 700,110 700,670 194,670' },
    { code: '17/GV02', block: '17', floor: 'gf', hero: 850, size: 103.42, side: 'front', label: [0.170, 0.800], interiors: ['I5',  'I2'], pdf: '17-gv02.pdf',
      epc: { label: 'B', score: 114, nr: '20260916-0003954999-RES-2', pdf: '17-gv02.pdf' },
      shape: '194,670 700,670 700,880 830,880 830,1150 920,1150 920,1400 44,1400 44,1030 194,1030' },
    { code: '17/GV01', block: '17', floor: 'gf', hero: 1092, size: 94.70, side: 'front', label: [0.450, 0.800], interiors: ['I5',  'I2'], pdf: '17-gv01.pdf',
      epc: { label: 'A', score: 100, nr: '20260916-0003954963-RES-2', pdf: '17-gv01.pdf' },
      shape: '820,100 1304,100 1304,1400 920,1400 920,1160 1000,1160 1000,390 820,390' },
    { code: '15/GV03', block: '15', floor: 'gf', hero: 1258, size: 97.82, side: 'front', label: [0.560, 0.790], interiors: ['I5',  'I2'], pdf: '15-gv03.pdf',
      epc: { label: 'A', score: 98, nr: '20260916-0003954882-RES-2', pdf: '15-gv03.pdf' },
      shape: '1304,100 1780,100 1780,390 1610,390 1610,930 1696,930 1696,1400 1304,1400' },
    { code: '15/GV02', block: '15', floor: 'gf', hero: 1550, size: 107.51, side: 'front', label: [0.880, 0.780], interiors: ['I5',  'I2'], pdf: '15-gv02.pdf',
      epc: { label: 'B', score: 110, nr: '20260915-0003954764-RES-1', pdf: '15-gv02.pdf' },
      shape: '1890,670 2510,670 2510,1400 1696,1400 1696,930 1760,930 1760,790 1890,790' },
    { code: '15/GV01', block: '15', floor: 'gf', size: 65.45, side: 'rear', label: [0.870, 0.200], interiors: ['I2'], pdf: '15-gv01.pdf',
      epc: { label: 'B', score: 114, nr: '20260915-0003954727-RES-1', pdf: '15-gv01.pdf' },
      shape: '1880,110 2510,110 2510,670 1880,670' },
    { code: '17/0103', block: '17', floor: 'f1', size: 85.40, side: 'rear', label: [0.140, 0.220], interiors: ['I2'], pdf: '17-0103.pdf',
      epc: { label: 'A', score: 79, nr: '20260916-0003955720-RES-1', pdf: '17-0103.pdf' },
      shape: '190,30 470,30 470,96 836,96 836,676 194,676' },
    { code: '17/0102', block: '17', floor: 'f1', hero: 850, size: 114.22, side: 'front', label: [0.180, 0.780], interiors: ['I3',  'I2'], pdf: '17-0102.pdf',
      epc: { label: 'A', score: 78, nr: '20260916-0003955014-RES-2', pdf: '17-0102.pdf' },
      shape: '194,676 716,676 716,790 840,790 840,935 916,935 916,1400 44,1400 44,1040 194,1040' },
    { code: '17/0101', block: '17', floor: 'f1', hero: 1092, size: 107.53, side: 'front', label: [0.455, 0.790], interiors: ['I1',  'I2'], pdf: '17-0101.pdf',
      epc: { label: 'A', score: 68, nr: '20260916-0003954972-RES-2', pdf: '17-0101.pdf' },
      shape: '836,96 1304,96 1304,1400 916,1400 916,935 1000,935 1000,390 836,390' },
    { code: '15/0103', block: '15', floor: 'f1', hero: 1258, size: 107.53, side: 'front', label: [0.565, 0.790], interiors: ['I1',  'I2'], pdf: '15-0103.pdf',
      epc: { label: 'A', score: 67, nr: '20260916-0003954893-RES-2', pdf: '15-0103.pdf' },
      shape: '1304,96 1770,96 1770,390 1610,390 1610,935 1700,935 1700,1400 1304,1400' },
    { code: '15/0102', block: '15', floor: 'f1', hero: 1550, size: 119.22, side: 'front', label: [0.875, 0.760], interiors: ['I3',  'I2'], pdf: '15-0102.pdf',
      epc: { label: 'A', score: 76, nr: '20260915-0003954780-RES-1', pdf: '15-0102.pdf' },
      shape: '1890,676 2510,676 2510,1040 2556,1040 2556,1400 1700,1400 1700,935 1760,935 1760,790 1890,790' },
    { code: '15/0101', block: '15', floor: 'f1', size: 88.82, side: 'rear', label: [0.870, 0.210], interiors: ['I2'], pdf: '15-0101.pdf',
      epc: { label: 'A', score: 73, nr: '20260915-0003954743-RES-1', pdf: '15-0101.pdf' },
      shape: '1770,96 2510,96 2510,676 1770,676' },
    { code: '17/0203', block: '17', floor: 'f2', size: 85.40, side: 'rear', label: [0.140, 0.220], interiors: ['I2'], pdf: '17-0203.pdf',
      epc: { label: 'A', score: 76, nr: '20260916-0003955746-RES-1', pdf: '17-0203.pdf' },
      shape: '190,30 470,30 470,96 836,96 836,676 194,676' },
    { code: '17/0202', block: '17', floor: 'f2', hero: 850, size: 114.22, side: 'front', label: [0.180, 0.780], interiors: ['I3',  'I2'], pdf: '17-0202.pdf',
      epc: { label: 'A', score: 78, nr: '20260916-0003955021-RES-2', pdf: '17-0202.pdf' },
      shape: '194,676 716,676 716,790 840,790 840,935 916,935 916,1400 44,1400 44,1040 194,1040' },
    { code: '17/0201', block: '17', floor: 'f2', hero: 1092, size: 107.53, side: 'front', label: [0.455, 0.790], interiors: ['I1',  'I2'], pdf: '17-0201.pdf',
      epc: { label: 'A', score: 68, nr: '20260916-0003954986-RES-2', pdf: '17-0201.pdf' },
      shape: '836,96 1304,96 1304,1400 916,1400 916,935 1000,935 1000,390 836,390' },
    { code: '15/0203', block: '15', floor: 'f2', hero: 1258, size: 107.53, side: 'front', label: [0.565, 0.790], interiors: ['I1',  'I2'], pdf: '15-0203.pdf',
      epc: { label: 'A', score: 68, nr: '20260916-0003954921-RES-2', pdf: '15-0203.pdf' },
      shape: '1304,96 1770,96 1770,390 1610,390 1610,935 1700,935 1700,1400 1304,1400' },
    { code: '15/0202', block: '15', floor: 'f2', hero: 1550, size: 119.22, side: 'front', label: [0.875, 0.760], interiors: ['I3',  'I2'], pdf: '15-0202.pdf',
      epc: { label: 'A', score: 73, nr: '20260915-0003954786-RES-1', pdf: '15-0202.pdf' },
      shape: '1890,676 2510,676 2510,1040 2556,1040 2556,1400 1700,1400 1700,935 1760,935 1760,790 1890,790' },
    { code: '15/0201', block: '15', floor: 'f2', size: 88.82, side: 'rear', label: [0.870, 0.210], interiors: ['I2'], pdf: '15-0201.pdf',
      epc: { label: 'A', score: 73, nr: '20260915-0003954749-RES-1', pdf: '15-0201.pdf' },
      shape: '1770,96 2510,96 2510,676 1770,676' },
    { code: '17/0303', block: '17', floor: 'f3', size: 85.40, side: 'rear', label: [0.140, 0.220], interiors: ['I2'], pdf: '17-0303.pdf',
      epc: { label: 'B', score: 101, nr: '20260916-0003955748-RES-1', pdf: '17-0303.pdf' },
      shape: '190,30 470,30 470,96 836,96 836,676 194,676' },
    { code: '17/0302', block: '17', floor: 'f3', hero: 850, size: 114.22, side: 'front', label: [0.180, 0.780], interiors: ['I3',  'I2'], pdf: '17-0302.pdf',
      epc: { label: 'B', score: 105, nr: '20260916-0003955024-RES-2', pdf: '17-0302.pdf' },
      shape: '194,676 716,676 716,790 840,790 840,935 916,935 916,1400 44,1400 44,1040 194,1040' },
    { code: '17/0301', block: '17', floor: 'f3', hero: 1092, size: 107.53, side: 'front', label: [0.455, 0.790], interiors: ['I1',  'I2'], pdf: '17-0301.pdf',
      epc: { label: 'A', score: 75, nr: '20260916-0003954989-RES-2', pdf: '17-0301.pdf' },
      shape: '836,96 1304,96 1304,1400 916,1400 916,935 1000,935 1000,390 836,390' },
    { code: '15/0303', block: '15', floor: 'f3', hero: 1258, size: 107.53, side: 'front', label: [0.565, 0.790], interiors: ['I1',  'I2'], pdf: '15-0303.pdf',
      epc: { label: 'A', score: 77, nr: '20260916-0003954923-RES-2', pdf: '15-0303.pdf' },
      shape: '1304,96 1770,96 1770,390 1610,390 1610,935 1700,935 1700,1400 1304,1400' },
    { code: '15/0302', block: '15', floor: 'f3', hero: 1550, size: 119.22, side: 'front', label: [0.875, 0.760], interiors: ['I3',  'I2'], pdf: '15-0302.pdf',
      epc: { label: 'A', score: 96, nr: '20260915-0003954794-RES-1', pdf: '15-0302.pdf' },
      shape: '1890,676 2510,676 2510,1040 2556,1040 2556,1400 1700,1400 1700,935 1760,935 1760,790 1890,790' },
    { code: '15/0301', block: '15', floor: 'f3', size: 88.82, side: 'rear', label: [0.870, 0.210], interiors: ['I2'], pdf: '15-0301.pdf',
      epc: { label: 'A', score: 92, nr: '20260915-0003954753-RES-1', pdf: '15-0301.pdf' },
      shape: '1770,96 2510,96 2510,676 1770,676' },
    { code: '17/0401', block: '17', floor: 'ph', hero: 1230, size: 189.25, side: 'front', label: [0.430, 0.660], interiors: ['I4',  'I2'], pdf: '17-0401.pdf',
      epc: { label: 'B', score: 112, nr: '20260916-0003955758-RES-1', pdf: '17-0401.pdf' },
      shape: '920,310 1280,310 1280,380 1656,380 1656,644 1856,644 1856,800 2184,800 2184,1200 1770,1200 1770,1400 780,1400 780,1200 200,1200 200,796 690,796 690,780 920,780' }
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

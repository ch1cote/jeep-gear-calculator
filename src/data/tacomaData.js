export const TACOMA_AXLE_RATIOS = [3.58, 3.91, 4.1, 4.3, 4.56, 4.88, 5.29];

export const TACOMA_PLATFORMS = [
  {
    id: 'tacoma-3g',
    make: 'Toyota',
    name: 'Toyota Tacoma (3rd Gen)',
    years: '2016–2023',
    trims: [
      { id: 'tacoma-3g-sr5', name: 'SR5 / TRD Sport', stockTire: 30.6, stockAxle: 3.91, tcaseId: 'vf2bm' },
      { id: 'tacoma-3g-or', name: 'TRD Off-Road / Pro (Auto)', stockTire: 30.6, stockAxle: 3.91, tcaseId: 'vf2bm' },
      { id: 'tacoma-3g-mt', name: 'TRD Off-Road / Pro (Manual)', stockTire: 30.6, stockAxle: 4.3, tcaseId: 'vf2bm' }
    ]
  },
  {
    id: 'tacoma-4g',
    make: 'Toyota',
    name: 'Toyota Tacoma (4th Gen)',
    years: '2024–Present',
    trims: [
      { id: 'tacoma-4g-sr5', name: 'SR5 / TRD Sport', stockTire: 30.6, stockAxle: 3.58, tcaseId: 'vf2bm' },
      { id: 'tacoma-4g-or', name: 'TRD Off-Road', stockTire: 31.7, stockAxle: 3.58, tcaseId: 'vf2bm' },
      { id: 'tacoma-4g-pro', name: 'TRD Pro / Trailhunter', stockTire: 32.6, stockAxle: 3.58, tcaseId: 'vf2bm' }
    ]
  }
];

export const TACOMA_TRANSFER_CASES = [
  { id: 'vf2bm', make: 'Toyota', name: 'Toyota VF2BM / VF4CM Part-Time', lowRatio: 2.57 }
];

export const TACOMA_ENGINES = [
  { id: '3.5-2gr', name: '3.5L V6 (2GR-FKS)', platforms: ['tacoma-3g'], cruiseRpmMin: 1900, cruiseRpmMax: 2400, redline: 6200 },
  { id: '2.4-iforce', name: '2.4L Turbo I4 (i-FORCE)', platforms: ['tacoma-4g'], cruiseRpmMin: 1700, cruiseRpmMax: 2200, redline: 5800 },
  { id: '2.4-iforce-max', name: '2.4L Turbo Hybrid (i-FORCE MAX)', platforms: ['tacoma-4g'], cruiseRpmMin: 1600, cruiseRpmMax: 2100, redline: 5600 }
];

export const TACOMA_TRANSMISSIONS = [
  {
    id: 'ac60f',
    name: '6-Speed Automatic (AC60F)',
    platforms: ['tacoma-3g'],
    gears: [
      { gear: '1st', ratio: 3.6 },
      { gear: '2nd', ratio: 2.09 },
      { gear: '3rd', ratio: 1.49 },
      { gear: '4th', ratio: 1.0 },
      { gear: '5th', ratio: 0.69 },
      { gear: '6th', ratio: 0.58 }
    ]
  },
  {
    id: 'rc62f',
    name: '6-Speed Manual (RC62F)',
    platforms: ['tacoma-3g'],
    gears: [
      { gear: '1st', ratio: 3.98 },
      { gear: '2nd', ratio: 2.02 },
      { gear: '3rd', ratio: 1.32 },
      { gear: '4th', ratio: 1.0 },
      { gear: '5th', ratio: 0.85 },
      { gear: '6th', ratio: 0.71 }
    ]
  },
  {
    id: 'al80f',
    name: '8-Speed Automatic (AL80F)',
    platforms: ['tacoma-4g'],
    engines: ['2.4-iforce', '2.4-iforce-max'],
    gears: [
      { gear: '1st', ratio: 4.41 },
      { gear: '2nd', ratio: 2.81 },
      { gear: '3rd', ratio: 1.95 },
      { gear: '4th', ratio: 1.51 },
      { gear: '5th', ratio: 1.27 },
      { gear: '6th', ratio: 1.0 },
      { gear: '7th', ratio: 0.79 },
      { gear: '8th', ratio: 0.65 }
    ]
  },
  {
    id: 'rc60f',
    name: '6-Speed Manual (RC60F)',
    platforms: ['tacoma-4g'],
    engines: ['2.4-iforce'],
    gears: [
      { gear: '1st', ratio: 4.78 },
      { gear: '2nd', ratio: 2.42 },
      { gear: '3rd', ratio: 1.44 },
      { gear: '4th', ratio: 1.0 },
      { gear: '5th', ratio: 0.78 },
      { gear: '6th', ratio: 0.64 }
    ]
  }
];

export const TACOMA_TORQUE_CURVES = {
  '3.5-2gr': {
    id: '3.5-2gr',
    shortLabel: '3.5L V6 (Tacoma)',
    label: '3.5L 2GR-FKS V6 (approx. crank)',
    peakLbFt: 265,
    peakRpm: 4600,
    redline: 6200,
    points: [
      { rpm: 1000, lbFt: 195 },
      { rpm: 1500, lbFt: 210 },
      { rpm: 2000, lbFt: 225 },
      { rpm: 2500, lbFt: 235 },
      { rpm: 3000, lbFt: 245 },
      { rpm: 3500, lbFt: 255 },
      { rpm: 4000, lbFt: 260 },
      { rpm: 4600, lbFt: 265 },
      { rpm: 5000, lbFt: 260 },
      { rpm: 5500, lbFt: 240 },
      { rpm: 6200, lbFt: 220 }
    ]
  },
  '2.4-iforce': {
    id: '2.4-iforce',
    shortLabel: '2.4L i-FORCE',
    label: '2.4L i-FORCE Turbo I4 (approx. crank)',
    peakLbFt: 317,
    peakRpm: 1700,
    redline: 5800,
    points: [
      { rpm: 1000, lbFt: 220 },
      { rpm: 1700, lbFt: 317 },
      { rpm: 2500, lbFt: 310 },
      { rpm: 3500, lbFt: 290 },
      { rpm: 4500, lbFt: 270 },
      { rpm: 5000, lbFt: 250 },
      { rpm: 5800, lbFt: 220 }
    ]
  },
  '2.4-iforce-max': {
    id: '2.4-iforce-max',
    shortLabel: '2.4L i-FORCE MAX',
    label: '2.4L i-FORCE MAX Hybrid (approx. crank)',
    peakLbFt: 465,
    peakRpm: 1700,
    redline: 5600,
    points: [
      { rpm: 1000, lbFt: 300 },
      { rpm: 1700, lbFt: 465 },
      { rpm: 2500, lbFt: 440 },
      { rpm: 3500, lbFt: 400 },
      { rpm: 4500, lbFt: 350 },
      { rpm: 5000, lbFt: 300 },
      { rpm: 5600, lbFt: 250 }
    ]
  }
};

import jeepJson from './jeep.json';

export const DEFAULT_ENGINE_ID = '3.6l-pentastar';

export const ENGINE_TORQUE_CURVES = {
  '3.6l-pentastar': {
    label: '3.6L Pentastar (approx. crank)',
    peakLbFt: 260,
    peakRpm: 4800,
    points: [
      { rpm: 1000, lbFt: 195 },
      { rpm: 1500, lbFt: 222 },
      { rpm: 2000, lbFt: 235 },
      { rpm: 2500, lbFt: 242 },
      { rpm: 3000, lbFt: 246 },
      { rpm: 3500, lbFt: 250 },
      { rpm: 4000, lbFt: 255 },
      { rpm: 4500, lbFt: 259 },
      { rpm: 4800, lbFt: 260 },
      { rpm: 5500, lbFt: 248 },
      { rpm: 6200, lbFt: 225 },
    ],
  },
};

export default jeepJson;

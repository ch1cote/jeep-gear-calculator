import jeepJson from './jeep.json';
import {
  TACOMA_AXLE_RATIOS,
  TACOMA_PLATFORMS,
  TACOMA_TRANSFER_CASES,
  TACOMA_ENGINES,
  TACOMA_TRANSMISSIONS,
  TACOMA_TORQUE_CURVES,
} from './tacomaData';

export const DEFAULT_ENGINE_ID = '3.6-v6';

const PENTASTAR_CURVE = {
  id: '3.6-v6',
  shortLabel: '3.6L Pentastar',
  label: '3.6L Pentastar V6 (approx. crank)',
  peakLbFt: 260,
  peakRpm: 4800,
  redline: 6200,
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
};

const TURBO_I4_CURVE = {
  id: '2.0-t',
  shortLabel: '2.0L Turbo',
  label: '2.0L Turbo I4 (approx. crank)',
  peakLbFt: 295,
  peakRpm: 3000,
  redline: 5800,
  points: [
    { rpm: 1000, lbFt: 155 },
    { rpm: 1500, lbFt: 215 },
    { rpm: 2000, lbFt: 268 },
    { rpm: 2500, lbFt: 290 },
    { rpm: 3000, lbFt: 295 },
    { rpm: 3500, lbFt: 290 },
    { rpm: 4000, lbFt: 278 },
    { rpm: 4500, lbFt: 264 },
    { rpm: 5000, lbFt: 246 },
    { rpm: 5500, lbFt: 226 },
    { rpm: 5800, lbFt: 212 },
  ],
};

const ECODIESEL_CURVE = {
  id: '3.0-diesel',
  shortLabel: '3.0L EcoDiesel',
  label: '3.0L EcoDiesel V6 (approx. crank)',
  peakLbFt: 442,
  peakRpm: 2000,
  redline: 4600,
  points: [
    { rpm: 1000, lbFt: 285 },
    { rpm: 1400, lbFt: 442 },
    { rpm: 1800, lbFt: 442 },
    { rpm: 2200, lbFt: 442 },
    { rpm: 2800, lbFt: 442 },
    { rpm: 3200, lbFt: 415 },
    { rpm: 3600, lbFt: 375 },
    { rpm: 4000, lbFt: 330 },
    { rpm: 4400, lbFt: 278 },
    { rpm: 4600, lbFt: 250 },
  ],
};

const JK_38_CURVE = {
  id: '3.8-v6',
  shortLabel: '3.8L V6 (JK)',
  label: '3.8L V6 JK (approx. crank)',
  peakLbFt: 237,
  peakRpm: 4000,
  redline: 5600,
  points: [
    { rpm: 1000, lbFt: 165 },
    { rpm: 1500, lbFt: 192 },
    { rpm: 2000, lbFt: 210 },
    { rpm: 2500, lbFt: 222 },
    { rpm: 3000, lbFt: 228 },
    { rpm: 3500, lbFt: 233 },
    { rpm: 4000, lbFt: 237 },
    { rpm: 4500, lbFt: 228 },
    { rpm: 5000, lbFt: 212 },
    { rpm: 5600, lbFt: 188 },
  ],
};

export const ENGINE_TORQUE_CURVES = {
  '3.6-v6': PENTASTAR_CURVE,
  '3.6l-pentastar': PENTASTAR_CURVE,
  '2.0-t': TURBO_I4_CURVE,
  '3.0-diesel': ECODIESEL_CURVE,
  '3.8-v6': JK_38_CURVE,
  ...TACOMA_TORQUE_CURVES,
};

export const VEHICLE_MAKES = ['Jeep', 'Toyota'];

const JEEP_PLATFORMS = jeepJson.platforms.map((p) => ({ ...p, make: 'Jeep' }));
const JEEP_TRANSFER_CASES = jeepJson.transferCases.map((tc) => ({ ...tc, make: 'Jeep' }));

export const ALL_DATA = {
  platforms: [...JEEP_PLATFORMS, ...TACOMA_PLATFORMS],
  transmissions: [...jeepJson.transmissions, ...TACOMA_TRANSMISSIONS],
  transferCases: [...JEEP_TRANSFER_CASES, ...TACOMA_TRANSFER_CASES],
  engines: [...jeepJson.engines, ...TACOMA_ENGINES],
  axleRatios: [...new Set([...jeepJson.axleRatios, ...TACOMA_AXLE_RATIOS])].sort((a, b) => a - b),
};

export const getMakeForPlatform = (platformId) =>
  ALL_DATA.platforms.find((p) => p.id === platformId)?.make || 'Jeep';

export const getPlatformsForMake = (make) =>
  ALL_DATA.platforms.filter((p) => p.make === make);

export const getTransferCasesForPlatform = (platformId) => {
  const make = getMakeForPlatform(platformId);
  return ALL_DATA.transferCases.filter((tc) => tc.make === make);
};

export const getAxleRatiosForPlatform = (platformId) =>
  getMakeForPlatform(platformId) === 'Toyota' ? TACOMA_AXLE_RATIOS : jeepJson.axleRatios;

export const getEngineTorqueCurve = (engineId) =>
  ENGINE_TORQUE_CURVES[engineId] || ENGINE_TORQUE_CURVES[DEFAULT_ENGINE_ID];

export const getEnginesForPlatform = (platformId) =>
  ALL_DATA.engines.filter(
    (eng) => !eng.platforms || eng.platforms.includes(platformId)
  );

export const getTransmissionsFor = (platformId, engineId) =>
  ALL_DATA.transmissions.filter((t) => {
    const platformMatch = !t.platforms || t.platforms.includes(platformId);
    const engineMatch = !t.engines || !engineId || t.engines.includes(engineId);
    return platformMatch && engineMatch;
  });

export default ALL_DATA;

import {
  calcRpm,
  calcSpeedForRpm,
  calcCrawlRatio,
  calcEffectiveRatio,
  getTransmissionRpmProfile,
  calculateGearSpeedRange,
  calcWheelTorqueAtSpeed,
} from './gearMath';
import jeepData, { getEngineTorqueCurve } from '../data/jeepData';

export const escapeCsvCell = (val) => {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (/[,"\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const formatOrdinal = (n) => {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
};

const getPlatformTrimLabel = (cfg) => {
  const platform = jeepData.platforms.find((p) => p.id === cfg.platformId);
  const trim = platform?.trims.find((t) => t.id === cfg.trimId);
  if (platform && trim) return `${platform.name} - ${trim.name}`;
  return platform?.name || cfg.platformId || '—';
};

export const buildComparisonCsv = (scenarios = [], cruiseMph = 70) => {
  const validSetups = scenarios.filter((s) => s?.config?.transmission?.gears?.length);
  if (validSetups.length === 0) return '';

  const headerRow = [
    'Metric',
    ...validSetups.map((s, i) => s.title || `Setup ${String.fromCharCode(65 + i)}`),
  ];
  const rows = [headerRow.map(escapeCsvCell).join(',')];

  const summaryRows = [
    { label: 'Platform / Trim', get: (cfg) => getPlatformTrimLabel(cfg) },
    { label: 'Engine', get: (cfg) => getEngineTorqueCurve(cfg.engineId).shortLabel },
    { label: 'Transmission', get: (cfg) => cfg.transmission.name || cfg.transmissionId || '—' },
    { label: 'Axle Ratio', get: (cfg) => Number(cfg.axleRatio).toFixed(2) },
    { label: 'Actual Tire (in)', get: (cfg) => String(cfg.actualTireDiameter) },
    {
      label: 'Nominal Tire (in)',
      get: (cfg) => String(cfg.nominalTireDiameter ?? cfg.actualTireDiameter),
    },
    {
      label: 'Effective Ratio',
      get: (cfg) =>
        `${calcEffectiveRatio(
          cfg.axleRatio,
          cfg.nominalTireDiameter || cfg.actualTireDiameter,
          cfg.actualTireDiameter
        ).toFixed(2)}:1`,
    },
    {
      label: 'Crawl Ratio',
      get: (cfg) =>
        `${calcCrawlRatio(
          cfg.transmission.gears[0].ratio,
          cfg.transmission.tcaseLowRatio,
          cfg.axleRatio
        ).toFixed(2)}:1`,
    },
    {
      label: '4-Low (@ 1k RPM)',
      get: (cfg) =>
        `${calcSpeedForRpm(
          1000,
          cfg.axleRatio,
          cfg.transmission.gears[0].ratio * cfg.transmission.tcaseLowRatio,
          cfg.actualTireDiameter
        ).toFixed(2)} MPH`,
    },
  ];

  summaryRows.forEach(({ label, get }) => {
    const cells = [label, ...validSetups.map((s) => get(s.config))];
    rows.push(cells.map(escapeCsvCell).join(','));
  });

  const maxGears = Math.max(...validSetups.map((s) => s.config.transmission.gears.length));

  for (let gIdx = 0; gIdx < maxGears; gIdx++) {
    const ord = formatOrdinal(gIdx + 1);
    const ratioRow = [`Gear ${ord} Ratio`];
    const rangeRow = [`Gear ${ord} Usable Range`];
    const rpmRow = [`Gear ${ord} RPM @ ${cruiseMph} MPH`];
    const torqueRow = [`Gear ${ord} Wheel Torque @ ${cruiseMph} MPH`];

    validSetups.forEach((s) => {
      const cfg = s.config;
      const gear = cfg.transmission.gears[gIdx];
      if (!gear) {
        ratioRow.push('—');
        rangeRow.push('—');
        rpmRow.push('—');
        torqueRow.push('—');
        return;
      }

      ratioRow.push(gear.ratio.toFixed(2));

      const { minMph, maxUsableMph, redlineMph } = calculateGearSpeedRange(
        gear.ratio,
        cfg.axleRatio,
        cfg.actualTireDiameter,
        cfg.transmissionId,
        gIdx,
        cfg.engineId
      );
      rangeRow.push(
        `${Math.round(minMph)}-${Math.round(maxUsableMph)} mph (max ${Math.round(redlineMph)})`
      );

      const profile = getTransmissionRpmProfile(cfg.transmissionId, cfg.engineId);
      const rpm = Math.round(calcRpm(cruiseMph, cfg.axleRatio, gear.ratio, cfg.actualTireDiameter));
      rpmRow.push(rpm <= profile.redline ? `${rpm} RPM` : '—');

      const points = getEngineTorqueCurve(cfg.engineId).points;
      const tq = calcWheelTorqueAtSpeed(
        cruiseMph,
        cfg.axleRatio,
        gear.ratio,
        cfg.actualTireDiameter,
        points
      );
      torqueRow.push(tq ? `${Math.round(tq.wheelLbFt)} lb-ft` : '—');
    });

    rows.push(ratioRow.map(escapeCsvCell).join(','));
    rows.push(rangeRow.map(escapeCsvCell).join(','));
    rows.push(rpmRow.map(escapeCsvCell).join(','));
    rows.push(torqueRow.map(escapeCsvCell).join(','));
  }

  return rows.join('\n');
};

export const downloadComparisonCsv = (
  scenarios,
  cruiseMph = 70,
  filename = 'jeep-gear-comparison.csv'
) => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return '';

  const csvContent = buildComparisonCsv(scenarios, cruiseMph);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return csvContent;
};

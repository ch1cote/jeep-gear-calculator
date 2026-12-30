import { describe, it, expect } from 'vitest';
import allData, {
  VEHICLE_MAKES,
  getMakeForPlatform,
  getPlatformsForMake,
  getEnginesForPlatform,
  getTransmissionsFor,
  getTransferCasesForPlatform,
  getAxleRatiosForPlatform,
  getEngineTorqueCurve,
} from './jeepData';
import { getTransmissionRpmProfile } from '../utils/gearMath';

describe('multi-make vehicle data (Toyota Tacoma)', () => {
  it('exposes Jeep and Toyota makes', () => {
    expect(VEHICLE_MAKES).toEqual(['Jeep', 'Toyota']);
  });

  it('resolves make from platform id', () => {
    expect(getMakeForPlatform('tacoma-3g')).toBe('Toyota');
    expect(getMakeForPlatform('tacoma-4g')).toBe('Toyota');
    expect(getMakeForPlatform('jt')).toBe('Jeep');
    expect(getMakeForPlatform(undefined)).toBe('Jeep');
  });

  it('filters platforms by make', () => {
    expect(getPlatformsForMake('Toyota').map((p) => p.id)).toEqual(['tacoma-3g', 'tacoma-4g']);
    expect(getPlatformsForMake('Jeep').map((p) => p.id)).toEqual(['jt', 'jl', 'jk']);
  });

  it('scopes engines and transmissions to the Tacoma platforms', () => {
    expect(getEnginesForPlatform('tacoma-4g').map((e) => e.id)).toEqual([
      '2.4-iforce',
      '2.4-iforce-max',
    ]);
    expect(getEnginesForPlatform('tacoma-3g').map((e) => e.id)).toEqual(['3.5-2gr']);
    expect(getTransmissionsFor('tacoma-4g', '2.4-iforce-max').map((t) => t.id)).toEqual(['al80f']);
    expect(getTransmissionsFor('tacoma-4g', '2.4-iforce').map((t) => t.id)).toEqual([
      'al80f',
      'rc60f',
    ]);
    expect(getTransmissionsFor('tacoma-3g', '3.5-2gr').map((t) => t.id)).toEqual(['ac60f', 'rc62f']);
    expect(getTransmissionsFor('jl', '3.6-v6').some((t) => t.id.startsWith('a'))).toBe(false);
  });

  it('scopes transfer cases and axle ratios per make', () => {
    const tacomaCases = getTransferCasesForPlatform('tacoma-3g');
    expect(tacomaCases).toHaveLength(1);
    expect(tacomaCases[0].lowRatio).toBe(2.57);
    expect(getTransferCasesForPlatform('jl').map((tc) => tc.id)).toEqual([
      'command-trac',
      'rock-trac',
    ]);
    expect(getAxleRatiosForPlatform('tacoma-3g')).toEqual(
      expect.arrayContaining([3.91, 5.29])
    );
    expect(getAxleRatiosForPlatform('jt')).toContain(5.38);
    expect(getAxleRatiosForPlatform('jt')).not.toContain(5.29);
  });

  it('merges Tacoma data into the default export', () => {
    expect(allData.platforms.every((p) => p.make)).toBe(true);
    expect(allData.engines.every((e) => e.name)).toBe(true);
    expect(allData.axleRatios).toEqual([...allData.axleRatios].sort((a, b) => a - b));
  });

  it('provides Tacoma torque curves and RPM profiles', () => {
    expect(getEngineTorqueCurve('2.4-iforce-max').peakLbFt).toBe(465);
    expect(getEngineTorqueCurve('3.5-2gr').peakRpm).toBe(4600);
    expect(getTransmissionRpmProfile('al80f', '2.4-iforce-max').redline).toBe(5600);
    expect(getTransmissionRpmProfile('rc60f', '2.4-iforce').redline).toBe(5800);
  });
});

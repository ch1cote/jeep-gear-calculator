import { describe, it, expect, vi, afterEach } from 'vitest';
import { escapeCsvCell, buildComparisonCsv, downloadComparisonCsv } from './csvExport';
import jeepData from '../data/jeepData';

const auto8 = {
  ...jeepData.transmissions.find((t) => t.id === '850re'),
  tcaseLowRatio: 2.72,
};

const manual6 = {
  ...jeepData.transmissions.find((t) => t.id === 'd478'),
  tcaseLowRatio: 4.0,
};

const setupA = {
  title: 'Setup A',
  config: {
    platformId: 'jt',
    trimId: 'jt-sport',
    engineId: '3.6-v6',
    transmissionId: '850re',
    transmission: auto8,
    axleRatio: 3.73,
    actualTireDiameter: 31.5,
    nominalTireDiameter: 31.5,
  },
};

const setupB = {
  title: 'Setup B',
  config: {
    platformId: 'jl',
    trimId: 'jl-rubicon',
    engineId: '3.6-v6',
    transmissionId: 'd478',
    transmission: manual6,
    axleRatio: 4.1,
    actualTireDiameter: 33,
    nominalTireDiameter: 33,
  },
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('csvExport', () => {
  it('escapes null, undefined, commas, quotes, and newlines properly', () => {
    expect(escapeCsvCell(null)).toBe('');
    expect(escapeCsvCell(undefined)).toBe('');
    expect(escapeCsvCell('plain')).toBe('plain');
    expect(escapeCsvCell('a,b')).toBe('"a,b"');
    expect(escapeCsvCell('35" tire')).toBe('"35"" tire"');
    expect(escapeCsvCell('line1\nline2')).toBe('"line1\nline2"');
  });

  it('builds comparison CSV with summary rows, redline dashes, and missing-gear dashes', () => {
    const csv = buildComparisonCsv([setupA, setupB], 70);
    const lines = csv.split('\n');

    expect(lines[0]).toBe('Metric,Setup A,Setup B');
    expect(csv).toContain('Platform / Trim,Jeep Gladiator (JT) - Sport / Overland,Jeep Wrangler (JL) - Rubicon');
    expect(csv).toContain('Effective Ratio,3.73:1,4.10:1');
    expect(csv).toContain('Crawl Ratio,47.79:1,84.13:1');
    expect(csv).toContain('4-Low (@ 1k RPM),1.96 MPH,1.17 MPH');
    expect(csv).toContain('Gear 1st RPM @ 70 MPH,—,—');
    expect(csv).toContain('Gear 8th Ratio,0.67,—');
    expect(csv).toContain('Gear 8th RPM @ 70 MPH,1866 RPM,—');
    expect(csv).toContain('Gear 6th Wheel Torque @ 70 MPH,');
    expect(csv).toContain('lb-ft');
  });

  it('creates, clicks, and revokes a download link in jsdom', () => {
    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    const createMock = vi.fn(() => 'blob:mock-url');
    const revokeMock = vi.fn();
    URL.createObjectURL = createMock;
    URL.revokeObjectURL = revokeMock;

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    try {
      const result = downloadComparisonCsv([setupA], 70, 'test-gears.csv');
      expect(result).toContain('Metric,Setup A');
      expect(createMock).toHaveBeenCalledTimes(1);
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(revokeMock).toHaveBeenCalledWith('blob:mock-url');
    } finally {
      URL.createObjectURL = origCreate;
      URL.revokeObjectURL = origRevoke;
    }
  });
});

import { describe, it, expect } from 'vitest';
import { parseVoiceCommand } from './voiceParser';

const jeepData = {
  platforms: [
    {
      id: 'gladiator-jt',
      name: 'Jeep Gladiator (JT)',
      trims: [
        {
          id: 'gladiator-jt-rubicon',
          name: 'Rubicon',
          stockAxle: 4.10,
          stockTire: 33,
          tcaseId: 'tcase-jt-rubicon'
        },
        {
          id: 'gladiator-jt-sport',
          name: 'Sport',
          stockAxle: 3.73,
          stockTire: 31,
          tcaseId: 'tcase-jt-sport'
        }
      ]
    },
    {
      id: 'wrangler-jl',
      name: 'Jeep Wrangler (JL)',
      trims: [
        {
          id: 'wrangler-jl-rubicon',
          name: 'Rubicon',
          stockAxle: 4.56,
          stockTire: 35,
          tcaseId: 'tcase-jl-rubicon'
        }
      ]
    }
  ]
};

describe('parseVoiceCommand', () => {
  it('should parse platform and trim', () => {
    const input = 'Jeep Gladiator Rubicon';
    const result = parseVoiceCommand(input, jeepData);
    expect(result.platformId).toBe('gladiator-jt');
    expect(result.trimId).toBe('gladiator-jt-rubicon');
    expect(result.axleRatio).toBe(4.10);
    expect(result.nominalTireDiameter).toBe(33);
    expect(result.actualTireDiameter).toBe(33);
    expect(result.tcaseId).toBe('tcase-jt-rubicon');
  });

  it('should parse platform and trim with different case', () => {
    const input = 'jeep gladiator sport';
    const result = parseVoiceCommand(input, jeepData);
    expect(result.platformId).toBe('gladiator-jt');
    expect(result.trimId).toBe('gladiator-jt-sport');
    expect(result.axleRatio).toBe(3.73);
    expect(result.nominalTireDiameter).toBe(31);
    expect(result.actualTireDiameter).toBe(31);
    expect(result.tcaseId).toBe('tcase-jt-sport');
  });

  it('should parse tire size', () => {
    const input = '37s';
    const result = parseVoiceCommand(input, jeepData);
    expect(result.nominalTireDiameter).toBe(37);
    expect(result.actualTireDiameter).toBe(37);
  });

  it('should parse tire size with variants', () => {
    expect(parseVoiceCommand('35 inch', jeepData).nominalTireDiameter).toBe(35);
    expect(parseVoiceCommand('35in', jeepData).nominalTireDiameter).toBe(35);
    expect(parseVoiceCommand('35 diameter', jeepData).nominalTireDiameter).toBe(35);
  });

  it('should parse axle ratio', () => {
    const input = '4.56 gears';
    const result = parseVoiceCommand(input, jeepData);
    expect(result.axleRatio).toBe(4.56);
  });

  it('should parse axle ratio with variants', () => {
    expect(parseVoiceCommand('4.88 gear', jeepData).axleRatio).toBe(4.88);
    expect(parseVoiceCommand('5.13 ratio', jeepData).axleRatio).toBe(5.13);
  });

  it('should handle partial phrases', () => {
    // Only platform
    const input1 = 'Jeep Gladiator';
    const result1 = parseVoiceCommand(input1, jeepData);
    expect(result1.platformId).toBe('gladiator-jt');
    expect(result1.trimId).toBeUndefined();

    // Only tire
    const input2 = '35s';
    const result2 = parseVoiceCommand(input2, jeepData);
    expect(result2.nominalTireDiameter).toBe(35);
    expect(result2.platformId).toBeUndefined();

    // Only axle
    const input3 = '4.10 ratio';
    const result3 = parseVoiceCommand(input3, jeepData);
    expect(result3.axleRatio).toBe(4.10);
    expect(result3.platformId).toBeUndefined();
  });
});

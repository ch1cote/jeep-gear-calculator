import { describe, it, expect } from "vitest";
import {
  calcRpm,
  calcSpeedForRpm,
  calcCrawlRatio,
  calcEffectiveRatio,
  buildGearTable,
  getTransmissionRpmProfile,
  calculateGearSpeedRange,
  interpolateEngineTorque,
  calcWheelTorque,
  calcTractiveForce,
  calcWheelTorqueAtSpeed,
} from "./gearMath";
import {
  ENGINE_TORQUE_CURVES,
  getEnginesForPlatform,
  getTransmissionsFor,
} from "../data/jeepData";

const jtRubicon8Sp = {
  transmission: {
    gears: [
      { gear: 1, ratio: 4.71 },
      { gear: 2, ratio: 3.15 },
      { gear: 3, ratio: 2.10 },
      { gear: 4, ratio: 1.60 },
      { gear: 5, ratio: 1.25 },
      { gear: 6, ratio: 1.00 },
      { gear: 7, ratio: 0.84 },
      { gear: 8, ratio: 0.67 }
    ],
    tcaseLowRatio: 2.72
  }
};

describe("gearMath", () => {
  it("calculates RPM correctly", () => {
    // RPM = (MPH * axleRatio * gearRatio * 336) / tireDiameter
    // 70 MPH, 4.10 axle, 0.67 gear, 36.2 tire
    const rpm = calcRpm(70, 4.10, 0.67, 36.2);
    expect(rpm).toBeCloseTo(1784.79, 1);
  });

  it("calculates speed for RPM correctly", () => {
    // Speed = (RPM * tireDiameter) / (axleRatio * gearRatio * 336)
    // 1784.72 RPM, 4.10 axle, 0.67 gear, 36.2 tire
    const speed = calcSpeedForRpm(1784.72, 4.10, 0.67, 36.2);
    expect(speed).toBeCloseTo(70, 0);
  });

  it("calculates crawl ratio correctly", () => {
    // Crawl Ratio = firstGearRatio * tcaseLowRatio * axleRatio
    // 4.71 * 2.72 * 4.10 = 52.53
    const crawlRatio = calcCrawlRatio(4.71, 2.72, 4.10);
    expect(crawlRatio).toBeCloseTo(52.53, 1);
  });

  it("calculates effective ratio correctly", () => {
    // Effective Ratio = (stockTireDiameter / newTireDiameter) * axleRatio
    // (32.8 / 36.2) * 4.10 = 3.71
    const effectiveRatio = calcEffectiveRatio(4.10, 32.8, 36.2);
    expect(effectiveRatio).toBeCloseTo(3.71, 2);
  });

  it("builds gear table correctly for JT Rubicon 4.10", () => {
    const result = buildGearTable(70, 4.10, jtRubicon8Sp.transmission, 36.2);

    // Gear 8 RPM: (70 * 4.10 * 0.67 * 336) / 36.2 = 1784.79
    expect(result.gearRpmList[7]).toBeCloseTo(1784.79, 1);

    // 4-Low crawl speed at 1000 RPM
    // gearRatio = 4.71 * 2.72 = 12.8112
    // speed = (1000 * 36.2) / (4.10 * 12.8112 * 336) = 36200 / 17671.1 = 2.048
    const expectedCrawlSpeed = calcSpeedForRpm(1000, 4.10, 4.71 * 2.72, 36.2);
    expect(result.crawlSpeedAt1000Rpm).toBeCloseTo(expectedCrawlSpeed, 1);
  });

  it("compares 4.10 vs 4.88 for JT Rubicon at 70 MPH", () => {
    const result410 = buildGearTable(70, 4.10, jtRubicon8Sp.transmission, 36.2);
    const result488 = buildGearTable(70, 4.88, jtRubicon8Sp.transmission, 36.2);

    // Gear 8 RPM 4.10: 1784.79
    // Gear 8 RPM 4.88: (70 * 4.88 * 0.67 * 336) / 36.2 = 2124.31
    expect(result410.gearRpmList[7]).toBeCloseTo(1784.79, 1);
    expect(result488.gearRpmList[7]).toBeCloseTo(2124.31, 1);
    expect(result488.gearRpmList[7]).toBeGreaterThan(result410.gearRpmList[7]);
  });

  it("gets correct transmission RPM profile", () => {
    expect(getTransmissionRpmProfile('850re')).toEqual({ shiftLow: 1500, shiftHigh: 3500, redline: 6200 });
    expect(getTransmissionRpmProfile('diesel')).toEqual({ shiftLow: 1400, shiftHigh: 3000, redline: 4600 });
    expect(getTransmissionRpmProfile('8hp75')).toEqual({ shiftLow: 1400, shiftHigh: 3000, redline: 4600 });
    expect(getTransmissionRpmProfile('unknown')).toEqual({ shiftLow: 1500, shiftHigh: 3500, redline: 6200 });
  });

  it("calculates gear speed range correctly", () => {
    const gearRatio = 1.0;
    const axleRatio = 4.0;
    const tireDiameter = 35.0;
    const transmissionId = '850re'; // profile: { shiftLow: 1500, shiftHigh: 3500, redline: 6200 }

    // Gear 0: minMph = 0
    // maxUsableMph = calcSpeedForRpm(3500, 4.0, 1.0, 35.0) = (3500 * 35) / (4 * 1 * 336) = 122500 / 1344 = 91.1458
    // redlineMph = calcSpeedForRpm(6200, 4.0, 1.0, 35.0) = (6200 * 35) / 1344 = 217000 / 1344 = 161.4583
    const range0 = calculateGearSpeedRange(gearRatio, axleRatio, tireDiameter, transmissionId, 0);
    expect(range0.minMph).toBe(0);
    expect(range0.maxUsableMph).toBeCloseTo(91.1458, 2);
    expect(range0.redlineMph).toBeCloseTo(161.4583, 2);

    // Gear 1: minMph = calcSpeedForRpm(1500, 4.0, 1.0, 35.0) = (1500 * 35) / 1344 = 52500 / 1344 = 39.0625
    const range1 = calculateGearSpeedRange(gearRatio, axleRatio, tireDiameter, transmissionId, 1);
    expect(range1.minMph).toBeCloseTo(39.0625, 2);
    expect(range1.maxUsableMph).toBeCloseTo(91.1458, 2);
    expect(range1.redlineMph).toBeCloseTo(161.4583, 2);
  });

  it("interpolates 3.6L Pentastar crank torque and computes wheel torque & road thrust", () => {
    const pts = ENGINE_TORQUE_CURVES["3.6l-pentastar"].points;
    expect(interpolateEngineTorque(900, pts)).toBeNull();
    expect(interpolateEngineTorque(6500, pts)).toBeNull();
    expect(interpolateEngineTorque(1000, pts)).toBe(195);
    expect(interpolateEngineTorque(4800, pts)).toBe(260);
    // Midpoint 1750 RPM between 1500 (222) and 2000 (235) => 228.5
    expect(interpolateEngineTorque(1750, pts)).toBeCloseTo(228.5, 2);

    // Wheel torque: 260 * 0.67 * 4.88 = 850.096
    const wheelTq = calcWheelTorque(260, 0.67, 4.88);
    expect(wheelTq).toBeCloseTo(850.096, 2);

    // Tractive force on 36" tire (radius 1.5 ft): 850.096 / 1.5 = 566.73
    expect(calcTractiveForce(wheelTq, 36)).toBeCloseTo(566.73, 2);

    // At 70 MPH, 3.73 axle, 0.67 8th gear, 31.5" tire => ~1866 RPM (in 1000..6200 band)
    const at70 = calcWheelTorqueAtSpeed(70, 3.73, 0.67, 31.5, pts);
    expect(at70).not.toBeNull();
    expect(at70.rpm).toBeCloseTo(1865.99, 2);
    expect(at70.wheelLbFt).toBeGreaterThan(570);
  });

  it("supports 2.0L Turbo (JL only) and 3.0L EcoDiesel (JL & JT) curves and RPM profiles", () => {
    const jtEngines = getEnginesForPlatform("jt").map((e) => e.id);
    const jlEngines = getEnginesForPlatform("jl").map((e) => e.id);
    expect(jtEngines).toEqual(["3.6-v6", "3.0-diesel"]);
    expect(jlEngines).toEqual(["3.6-v6", "2.0-t", "3.0-diesel"]);

    const turboPts = ENGINE_TORQUE_CURVES["2.0-t"].points;
    expect(interpolateEngineTorque(3000, turboPts)).toBe(295);
    expect(interpolateEngineTorque(6000, turboPts)).toBeNull();
    expect(getTransmissionRpmProfile("850re", "2.0-t").redline).toBe(5800);

    const dieselPts = ENGINE_TORQUE_CURVES["3.0-diesel"].points;
    expect(interpolateEngineTorque(2000, dieselPts)).toBe(442);
    expect(interpolateEngineTorque(4800, dieselPts)).toBeNull();
    expect(getTransmissionRpmProfile("850re", "3.0-diesel")).toEqual({
      shiftLow: 1400,
      shiftHigh: 3000,
      redline: 4600,
    });
  });

  it("maps JK models, 3.8L V6, and JT/JL/JK manual & auto transmissions accurately", () => {
    const jkEngines = getEnginesForPlatform("jk").map((e) => e.id);
    expect(jkEngines).toEqual(["3.6-v6", "3.8-v6"]);

    expect(getTransmissionsFor("jt", "3.6-v6").map((t) => t.id)).toEqual(["850re", "d478"]);
    expect(getTransmissionsFor("jl", "3.6-v6").map((t) => t.id)).toEqual(["850re", "d478"]);
    expect(getTransmissionsFor("jl", "2.0-t").map((t) => t.id)).toEqual(["850re"]);
    expect(getTransmissionsFor("jt", "3.0-diesel").map((t) => t.id)).toEqual(["850re"]);
    expect(getTransmissionsFor("jk", "3.6-v6").map((t) => t.id)).toEqual(["w5a580", "nsg370"]);
    expect(getTransmissionsFor("jk", "3.8-v6").map((t) => t.id)).toEqual(["nsg370", "42rle"]);

    const jk38Pts = ENGINE_TORQUE_CURVES["3.8-v6"].points;
    expect(interpolateEngineTorque(4000, jk38Pts)).toBe(237);
    expect(interpolateEngineTorque(5800, jk38Pts)).toBeNull();
    expect(getTransmissionRpmProfile("42rle", "3.8-v6").redline).toBe(5600);
  });
});

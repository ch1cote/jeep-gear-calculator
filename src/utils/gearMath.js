export const calcRpm = (mph, axleRatio, gearRatio, tireDiameter) => {
  if (tireDiameter === 0) return 0;
  return (mph * axleRatio * gearRatio * 336) / tireDiameter;
};

export const calcSpeedForRpm = (rpm, axleRatio, gearRatio, tireDiameter) => {
  if (tireDiameter === 0 || axleRatio === 0 || gearRatio === 0) return 0;
  return (rpm * tireDiameter) / (axleRatio * gearRatio * 336);
};

export const calcCrawlRatio = (firstGearRatio, tcaseLowRatio, axleRatio) => {
  return firstGearRatio * tcaseLowRatio * axleRatio;
};

export const calcEffectiveRatio = (axleRatio, stockTireDiameter, newTireDiameter) => {
  if (newTireDiameter === 0) return 0;
  return (stockTireDiameter / newTireDiameter) * axleRatio;
};

export const buildGearTable = (mph, axleRatio, transmission, tireDiameter) => {
  const gearRpmList = transmission.gears.map((g) =>
    calcRpm(mph, axleRatio, g.ratio, tireDiameter)
  );

  const firstGearRatio = transmission.gears[0].ratio;
  const tcaseLowRatio = transmission.tcaseLowRatio;
  const crawlSpeedAt1000Rpm = calcSpeedForRpm(
    1000,
    axleRatio,
    firstGearRatio * tcaseLowRatio,
    tireDiameter
  );

  return {
    gearRpmList,
    crawlSpeedAt1000Rpm,
  };
};

export const getTransmissionRpmProfile = (transmissionId, engineId) => {
  if (
    engineId === '3.0-diesel' ||
    transmissionId === '8hp75' ||
    transmissionId === 'diesel'
  ) {
    return { shiftLow: 1400, shiftHigh: 3000, redline: 4600 };
  }
  if (engineId === '3.8-v6') {
    return { shiftLow: 1500, shiftHigh: 3400, redline: 5600 };
  }
  if (engineId === '2.0-t') {
    return { shiftLow: 1500, shiftHigh: 3400, redline: 5800 };
  }
  if (engineId === '2.4-iforce-max') {
    return { shiftLow: 1500, shiftHigh: 3300, redline: 5600 };
  }
  if (engineId === '2.4-iforce') {
    return { shiftLow: 1500, shiftHigh: 3400, redline: 5800 };
  }
  return { shiftLow: 1500, shiftHigh: 3500, redline: 6200 };
};

export const calculateGearSpeedRange = (
  gearRatio,
  axleRatio,
  tireDiameter,
  transmissionId,
  gearIndex,
  engineId
) => {
  const profile = getTransmissionRpmProfile(transmissionId, engineId);
  const minMph =
    gearIndex === 0 ? 0 : calcSpeedForRpm(profile.shiftLow, axleRatio, gearRatio, tireDiameter);
  const maxUsableMph = calcSpeedForRpm(profile.shiftHigh, axleRatio, gearRatio, tireDiameter);
  const redlineMph = calcSpeedForRpm(profile.redline, axleRatio, gearRatio, tireDiameter);

  return { minMph, maxUsableMph, redlineMph };
};

export const interpolateEngineTorque = (rpm, points) => {
  if (!points || points.length === 0) return null;
  const minPoint = points[0];
  const maxPoint = points[points.length - 1];
  if (rpm < minPoint.rpm || rpm > maxPoint.rpm) return null;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    if (rpm >= p0.rpm && rpm <= p1.rpm) {
      const span = p1.rpm - p0.rpm;
      if (span === 0) return p0.lbFt;
      const t = (rpm - p0.rpm) / span;
      return p0.lbFt + t * (p1.lbFt - p0.lbFt);
    }
  }
  return maxPoint.lbFt;
};

export const calcWheelTorque = (engineLbFt, gearRatio, axleRatio) => {
  if (engineLbFt === null || engineLbFt === undefined) return null;
  if (gearRatio <= 0 || axleRatio <= 0) return 0;
  return engineLbFt * gearRatio * axleRatio;
};

export const calcTractiveForce = (wheelTorqueLbFt, tireDiameterInches) => {
  if (wheelTorqueLbFt === null || wheelTorqueLbFt === undefined) return null;
  if (!tireDiameterInches || tireDiameterInches <= 0) return 0;
  const tireRadiusFt = tireDiameterInches / 24;
  return wheelTorqueLbFt / tireRadiusFt;
};

export const calcWheelTorqueAtSpeed = (mph, axleRatio, gearRatio, tireDiameter, points) => {
  if (!tireDiameter || tireDiameter <= 0 || axleRatio <= 0 || gearRatio <= 0) return null;
  const rpm = calcRpm(mph, axleRatio, gearRatio, tireDiameter);
  const engineLbFt = interpolateEngineTorque(rpm, points);
  if (engineLbFt === null) return null;
  const wheelLbFt = calcWheelTorque(engineLbFt, gearRatio, axleRatio);
  const tractiveLbs = calcTractiveForce(wheelLbFt, tireDiameter);
  return { rpm, engineLbFt, wheelLbFt, tractiveLbs };
};

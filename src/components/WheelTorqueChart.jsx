import React, { useState, useEffect } from 'react';
import {
  calcSpeedForRpm,
  calcWheelTorque,
  calcTractiveForce,
  calcWheelTorqueAtSpeed,
  interpolateEngineTorque,
} from '../utils/gearMath';
import { DEFAULT_ENGINE_ID, getEngineTorqueCurve } from '../data/jeepData';
import GearPillButton, { SETUP_COLORS, getMatchingSetupsForGear } from './GearPillButton';

const DASH_STYLES = ['', '8 4', '2 4', '8 3 2 3'];
const DYNO_MIN_RPM = 1000;
const DYNO_MAX_RPM = 6500;
const DYNO_RPM_TICKS = [1000, 2000, 3000, 4000, 5000, 6000];

const formatOrdinal = (n) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);

const getDefaultGears = (gearCount, scenarioCount) => {
  if (!gearCount) return [1];
  if (scenarioCount >= 2 && gearCount >= 2) return [gearCount - 1, gearCount];
  return Array.from({ length: gearCount }, (_, i) => i + 1);
};

const getGearPresets = (gearCount) => {
  const all = Array.from({ length: gearCount }, (_, i) => i + 1);
  if (gearCount <= 4) {
    return [
      { label: `Highway ${gearCount - 1}-${gearCount}`, gears: [gearCount - 1, gearCount] },
      { label: 'Low 1-2', gears: [1, 2] },
      { label: 'All', gears: all },
    ];
  }
  return [
    { label: `Highway ${gearCount - 1}-${gearCount}`, gears: [gearCount - 1, gearCount] },
    { label: `Passing ${gearCount - 3}-${gearCount - 2}`, gears: [gearCount - 3, gearCount - 2] },
    {
      label: `Low 1-${Math.min(4, gearCount - 2)}`,
      gears: Array.from({ length: Math.min(4, gearCount - 2) }, (_, i) => i + 1),
    },
    { label: 'All', gears: all },
  ];
};

const getNiceCeiling = (rawMax) => {
  if (!rawMax || rawMax <= 0) return 1000;
  const steps = [300, 400, 500, 600, 800, 1000, 1200, 1500, 2000, 2500, 3000, 4000, 5000, 6000, 7500, 9000];
  return steps.find((s) => s >= rawMax * 1.06) || Math.ceil((rawMax * 1.1) / 1000) * 1000;
};

const WheelTorqueChart = ({
  transmission,
  maxSpeed = 100,
  scenarios = [],
  activeIndex = 0,
  engineId = DEFAULT_ENGINE_ID,
}) => {
  const maxGearCount = Math.max(
    transmission?.gears?.length || 0,
    ...scenarios.map((s) => (s.config?.transmission || s.transmission)?.gears?.length || 0)
  );
  const [hoverState, setHoverState] = useState(null);
  const [metricMode, setMetricMode] = useState('torque'); // 'torque' | 'force' | 'dyno'
  const [selectedGears, setSelectedGears] = useState(() =>
    getDefaultGears(maxGearCount, scenarios.length)
  );

  useEffect(() => {
    if (maxGearCount > 0) {
      setSelectedGears(getDefaultGears(maxGearCount, scenarios.length));
    }
  }, [scenarios.length, maxGearCount]);

  if (!transmission || !transmission.gears) return null;

  const isDyno = metricMode === 'dyno';
  const padding = { top: 16, right: 18, bottom: 34, left: 52 };
  const width = 880;
  const height = 390;
  const plotW = width - padding.left - padding.right;
  const plotH = height - padding.top - padding.bottom;

  const sortedSelectedGears = [...selectedGears].sort((a, b) => b - a);
  const isAllSelected = selectedGears.length === maxGearCount;

  // Compute raw points per setup (using each setup's own engine curve) and dynamic Y ceiling
  let peakPlottedValue = 0;
  const engineSeenCount = new Map();

  const rawSeries = scenarios.map((rawSetup, sIndex) => {
    const cfg = rawSetup.config || rawSetup;
    const trans = cfg.transmission || transmission;
    const setupCurve = getEngineTorqueCurve(cfg.engineId || engineId);
    const setupLabel = `Setup ${String.fromCharCode(65 + sIndex)}`;
    const color = SETUP_COLORS[sIndex % SETUP_COLORS.length];

    const dupIdx = engineSeenCount.get(setupCurve.id) || 0;
    engineSeenCount.set(setupCurve.id, dupIdx + 1);
    const dynoDash = DASH_STYLES[dupIdx % DASH_STYLES.length] || '';

    if (isDyno) {
      setupCurve.points.forEach((pt) => {
        if (pt.lbFt > peakPlottedValue) peakPlottedValue = pt.lbFt;
      });
    }

    const gearCurves = trans.gears
      .map((gear, i) => {
        const gearNum = i + 1;
        if (!selectedGears.includes(gearNum)) return null;
        const rank = sortedSelectedGears.indexOf(gearNum);
        const dasharray = DASH_STYLES[rank] || '';

        const samples = setupCurve.points.map((pt) => {
          const mph = calcSpeedForRpm(pt.rpm, cfg.axleRatio, gear.ratio, cfg.actualTireDiameter);
          const wheelLbFt = calcWheelTorque(pt.lbFt, gear.ratio, cfg.axleRatio);
          const tractiveLbs = calcTractiveForce(wheelLbFt, cfg.actualTireDiameter);
          const value = metricMode === 'force' ? tractiveLbs : wheelLbFt;
          if (!isDyno && mph <= maxSpeed && value > peakPlottedValue) peakPlottedValue = value;
          return { mph, rpm: pt.rpm, value, isPeak: pt.rpm === setupCurve.peakRpm };
        });

        return {
          gearNum,
          gearLabel: formatOrdinal(gearNum),
          ratio: gear.ratio,
          rank,
          dasharray,
          samples,
        };
      })
      .filter(Boolean);

    return {
      sIndex,
      setupLabel,
      cfg,
      setupCurve,
      dynoDash,
      color,
      opacity: !isDyno && isAllSelected && scenarios.length > 1 && sIndex !== activeIndex ? 0.3 : 1,
      gearCurves,
    };
  });

  const maxY = getNiceCeiling(peakPlottedValue);
  const getX = (speed) => padding.left + (speed / maxSpeed) * plotW;
  const getDynoX = (rpm) =>
    padding.left + ((rpm - DYNO_MIN_RPM) / (DYNO_MAX_RPM - DYNO_MIN_RPM)) * plotW;
  const getY = (val) => padding.top + plotH - (val / maxY) * plotH;
  const unitLabel = metricMode === 'force' ? 'lbs' : 'lb-ft';

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * width;
    const svgY = ((e.clientY - rect.top) / rect.height) * height;
    if (
      svgX < padding.left ||
      svgX > padding.left + plotW ||
      svgY < padding.top ||
      svgY > padding.top + plotH
    ) {
      setHoverState(null);
      return;
    }
    const frac = (svgX - padding.left) / plotW;
    if (isDyno) {
      const rawRpm = DYNO_MIN_RPM + frac * (DYNO_MAX_RPM - DYNO_MIN_RPM);
      const hoverRpm = Math.max(
        DYNO_MIN_RPM,
        Math.min(DYNO_MAX_RPM, Math.round(rawRpm / 50) * 50)
      );
      setHoverState({ mode: 'dyno', hoverRpm, cursorY: svgY });
    } else {
      const hoverMph = Math.max(0, Math.min(maxSpeed, Math.round(frac * maxSpeed)));
      setHoverState({ mode: 'speed', hoverMph, cursorY: svgY });
    }
  };

  let hoverData = null;
  if (hoverState !== null) {
    if (isDyno && hoverState.mode === 'dyno') {
      const { hoverRpm, cursorY } = hoverState;
      const hoverX = getDynoX(hoverRpm);
      const activePts = [];

      rawSeries.forEach((s) => {
        const lbFt = interpolateEngineTorque(hoverRpm, s.setupCurve.points);
        if (lbFt === null) return;
        const y = getY(lbFt);
        activePts.push({
          key: `${s.sIndex}-dyno`,
          setupLabel: s.setupLabel,
          gearLabel: s.setupCurve.shortLabel,
          color: s.color,
          rpm: hoverRpm,
          val: lbFt,
          y,
          dist: Math.abs(y - cursorY),
        });
      });

      const sortedByDist = [...activePts].sort((a, b) => a.dist - b.dist);
      const focused = sortedByDist[0] || null;
      const others = activePts
        .filter((p) => !focused || p.key !== focused.key)
        .sort((a, b) => b.val - a.val);
      const anchorY = focused ? focused.y : cursorY;

      hoverData = {
        mode: 'dyno',
        header: `${hoverRpm} RPM`,
        hoverX,
        leftPct: (hoverX / width) * 100,
        topPct: Math.max(16, Math.min(82, (anchorY / height) * 100)),
        flipLeft: hoverRpm > 4400,
        focused,
        others,
        activePts,
      };
    } else if (!isDyno && hoverState.mode === 'speed') {
      const { hoverMph, cursorY } = hoverState;
      const hoverX = getX(hoverMph);
      const activePts = [];

      rawSeries.forEach((s) => {
        s.gearCurves.forEach((gc) => {
          const res = calcWheelTorqueAtSpeed(
            hoverMph,
            s.cfg.axleRatio,
            gc.ratio,
            s.cfg.actualTireDiameter,
            s.setupCurve.points
          );
          if (!res) return;
          const val = metricMode === 'force' ? res.tractiveLbs : res.wheelLbFt;
          const y = getY(val);
          activePts.push({
            key: `${s.sIndex}-${gc.gearNum}`,
            setupLabel: s.setupLabel,
            gearLabel: gc.gearLabel,
            color: s.color,
            rpm: res.rpm,
            engineLbFt: res.engineLbFt,
            wheelLbFt: res.wheelLbFt,
            tractiveLbs: res.tractiveLbs,
            val,
            y,
            dist: Math.abs(y - cursorY),
          });
        });
      });

      const sortedByDist = [...activePts].sort((a, b) => a.dist - b.dist);
      const focused = sortedByDist[0] || null;
      const others = activePts
        .filter((p) => !focused || p.key !== focused.key)
        .sort((a, b) => b.val - a.val);
      const anchorY = focused ? focused.y : cursorY;

      hoverData = {
        mode: 'speed',
        header: `${hoverMph} MPH`,
        hoverX,
        leftPct: (hoverX / width) * 100,
        topPct: Math.max(16, Math.min(82, (anchorY / height) * 100)),
        flipLeft: hoverMph > 65,
        focused,
        others,
        activePts,
      };
    }
  }

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((p) => Math.round(p * maxY));
  const legendRanks = sortedSelectedGears.slice(0, DASH_STYLES.length);
  const uniqueCurves = Array.from(
    new Map(rawSeries.map((s) => [s.setupCurve.id, s.setupCurve])).values()
  );
  const showEngineInLegend = uniqueCurves.length > 1 || isDyno;

  return (
    <div className="w-full flex flex-col items-center bg-transparent">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-3 w-full">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
          <div className={`flex flex-wrap items-center gap-1.5 transition-opacity ${isDyno ? 'opacity-35 pointer-events-none' : ''}`}>
            {getGearPresets(maxGearCount).map((preset) => {
              const isActive =
                selectedGears.length === preset.gears.length &&
                selectedGears.every((g, i) => g === preset.gears[i]);
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setSelectedGears(preset.gears)}
                  className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                    isActive
                      ? 'bg-[#D9F95B] text-[#0B0D12] font-semibold'
                      : 'bg-white/10 text-slate-300 hover:bg-white/20'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="inline-flex bg-black/25 border border-white/10 p-0.5 rounded-full text-[11px] ml-1">
            <button
              type="button"
              onClick={() => {
                setMetricMode('torque');
                setHoverState(null);
              }}
              className={`px-2.5 py-0.5 rounded-full transition-colors ${
                metricMode === 'torque'
                  ? 'bg-white/20 text-white font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Wheel lb-ft
            </button>
            <button
              type="button"
              onClick={() => {
                setMetricMode('force');
                setHoverState(null);
              }}
              className={`px-2.5 py-0.5 rounded-full transition-colors ${
                metricMode === 'force'
                  ? 'bg-white/20 text-white font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Road Thrust lbs
            </button>
            <button
              type="button"
              onClick={() => {
                setMetricMode('dyno');
                setHoverState(null);
              }}
              className={`px-2.5 py-0.5 rounded-full transition-colors ${
                metricMode === 'dyno'
                  ? 'bg-[#D9F95B] text-[#0B0D12] font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Engine Dyno
            </button>
          </div>
        </div>

        <div className={`flex justify-center gap-1.5 flex-wrap transition-opacity ${isDyno ? 'opacity-35 pointer-events-none' : ''}`}>
          {Array.from({ length: maxGearCount }, (_, i) => {
            const gearNum = i + 1;
            const isSelected = selectedGears.includes(gearNum);
            return (
              <GearPillButton
                key={gearNum}
                gearNum={gearNum}
                isSelected={isSelected}
                matchingSetups={getMatchingSetupsForGear(scenarios, transmission, gearNum)}
                onClick={() => {
                  if (isSelected) {
                    if (selectedGears.length > 1) {
                      setSelectedGears(selectedGears.filter((g) => g !== gearNum));
                    }
                  } else {
                    setSelectedGears([...selectedGears, gearNum].sort((a, b) => a - b));
                  }
                }}
              />
            );
          })}
        </div>
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block cursor-crosshair select-none"
          onMouseMove={handlePointerMove}
          onMouseLeave={() => setHoverState(null)}
        >
          <defs>
            <clipPath id="torque-plot-clip">
              <rect x={padding.left} y={padding.top} width={plotW} height={plotH} />
            </clipPath>
          </defs>

          {isDyno
            ? DYNO_RPM_TICKS.map((rpm) => (
                <line
                  key={`dv-${rpm}`}
                  x1={getDynoX(rpm)}
                  y1={padding.top}
                  x2={getDynoX(rpm)}
                  y2={padding.top + plotH}
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="1"
                />
              ))
            : [0, 0.25, 0.5, 0.75, 1].map((p) => (
                <line
                  key={`v-${p}`}
                  x1={getX(p * maxSpeed)}
                  y1={padding.top}
                  x2={getX(p * maxSpeed)}
                  y2={padding.top + plotH}
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="1"
                />
              ))}
          {yTicks.map((t) => (
            <line
              key={`h-${t}`}
              x1={padding.left}
              y1={getY(t)}
              x2={padding.left + plotW}
              y2={getY(t)}
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="1"
            />
          ))}

          <g clipPath="url(#torque-plot-clip)">
            {isDyno
              ? rawSeries.map((s) => {
                  const pts = s.setupCurve.points;
                  const d = `M ${pts
                    .map((pt) => `${getDynoX(pt.rpm)},${getY(pt.lbFt)}`)
                    .join(' L ')}`;
                  const peakPt =
                    pts.find((pt) => pt.rpm === s.setupCurve.peakRpm) ||
                    pts.reduce((best, p) => (p.lbFt > best.lbFt ? p : best), pts[0]);
                  const peakX = getDynoX(peakPt.rpm);
                  const peakY = getY(peakPt.lbFt);
                  return (
                    <g key={s.sIndex}>
                      <path
                        d={d}
                        fill="none"
                        stroke={s.color}
                        strokeWidth="2.6"
                        strokeDasharray={s.dynoDash || undefined}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle
                        cx={peakX}
                        cy={peakY}
                        r="6.5"
                        fill={s.color}
                        fillOpacity="0.22"
                      />
                      <circle
                        cx={peakX}
                        cy={peakY}
                        r="3.4"
                        fill={s.color}
                        stroke="#0B0D12"
                        strokeWidth="1.2"
                      />
                      <text
                        x={peakX}
                        y={peakY - 10}
                        textAnchor={peakPt.rpm > 4500 ? 'end' : 'middle'}
                        fontSize="10.5"
                        fontWeight="600"
                        fill={s.color}
                      >
                        {s.setupCurve.peakLbFt} lb-ft
                      </text>
                    </g>
                  );
                })
              : rawSeries.map((s) => (
                  <g key={s.sIndex} style={{ opacity: s.opacity }}>
                    {s.gearCurves.map((gc) => {
                      const d = `M ${gc.samples
                        .map((pt) => `${getX(pt.mph)},${getY(pt.value)}`)
                        .join(' L ')}`;
                      const peakSample = gc.samples.find((pt) => pt.isPeak);
                      return (
                        <g key={gc.gearNum}>
                          <path
                            d={d}
                            fill="none"
                            stroke={s.color}
                            strokeWidth={gc.rank < 4 ? '2.2' : '1.6'}
                            strokeDasharray={gc.dasharray || undefined}
                          />
                          {peakSample && peakSample.mph <= maxSpeed && (
                            <circle
                              cx={getX(peakSample.mph)}
                              cy={getY(peakSample.value)}
                              r="2.6"
                              fill={s.color}
                              stroke="#0B0D12"
                              strokeWidth="1"
                            />
                          )}
                        </g>
                      );
                    })}
                  </g>
                ))}
          </g>

          <line
            x1={padding.left}
            y1={padding.top + plotH}
            x2={padding.left + plotW}
            y2={padding.top + plotH}
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1.5"
          />
          <line
            x1={padding.left}
            y1={padding.top}
            x2={padding.left}
            y2={padding.top + plotH}
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1.5"
          />

          {isDyno
            ? DYNO_RPM_TICKS.map((rpm) => (
                <text
                  key={rpm}
                  x={getDynoX(rpm)}
                  y={padding.top + plotH + 22}
                  textAnchor="middle"
                  fontSize="11.5"
                  fill="rgba(226,232,240,0.65)"
                >
                  {rpm}
                </text>
              ))
            : [0, 25, 50, 75, 100].map((s) => (
                <text
                  key={s}
                  x={getX(s)}
                  y={padding.top + plotH + 22}
                  textAnchor="middle"
                  fontSize="11.5"
                  fill="rgba(226,232,240,0.65)"
                >
                  {s}
                </text>
              ))}

          {yTicks.map((t) => (
            <text
              key={t}
              x={padding.left - 8}
              y={getY(t) + 4}
              textAnchor="end"
              fontSize="11.5"
              fill="rgba(226,232,240,0.65)"
            >
              {t}
            </text>
          ))}

          {hoverData && (
            <g pointerEvents="none">
              <line
                x1={hoverData.hoverX}
                y1={padding.top}
                x2={hoverData.hoverX}
                y2={padding.top + plotH}
                stroke="rgba(255,255,255,0.32)"
                strokeWidth="1"
              />
              {hoverData.focused && (
                <line
                  x1={padding.left}
                  y1={hoverData.focused.y}
                  x2={hoverData.hoverX}
                  y2={hoverData.focused.y}
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
              )}
              {hoverData.activePts.map((pt) => {
                if (hoverData.focused && pt.key === hoverData.focused.key) return null;
                return (
                  <circle
                    key={pt.key}
                    cx={hoverData.hoverX}
                    cy={pt.y}
                    r="3.2"
                    fill={pt.color}
                    stroke="#0B0D12"
                    strokeWidth="1"
                  />
                );
              })}
              {hoverData.focused && (
                <g>
                  <circle
                    cx={hoverData.hoverX}
                    cy={hoverData.focused.y}
                    r="9"
                    fill={hoverData.focused.color}
                    fillOpacity="0.26"
                  />
                  <circle
                    cx={hoverData.hoverX}
                    cy={hoverData.focused.y}
                    r="4.8"
                    fill={hoverData.focused.color}
                    stroke="#0B0D12"
                    strokeWidth="1.6"
                  />
                </g>
              )}
            </g>
          )}
        </svg>

        {hoverData && (
          <div
            className="pointer-events-none absolute z-20 bg-[#0B0D12]/95 border border-white/15 rounded-2xl px-3 py-2 shadow-2xl backdrop-blur-md min-w-[204px]"
            style={{
              left: `${hoverData.leftPct}%`,
              top: `${hoverData.topPct}%`,
              transform: hoverData.flipLeft
                ? 'translate(calc(-100% - 12px), -50%)'
                : 'translate(12px, -50%)',
            }}
          >
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1 tabular-nums">
              {hoverData.header}
            </div>
            {hoverData.focused ? (
              <>
                <div className="flex items-center justify-between gap-3 text-xs font-bold text-white py-0.5">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white/25"
                      style={{ backgroundColor: hoverData.focused.color }}
                    />
                    <span>
                      {hoverData.focused.setupLabel} • {hoverData.focused.gearLabel}
                    </span>
                  </span>
                  <span className="tabular-nums">
                    {Math.round(hoverData.focused.val)} {unitLabel}
                  </span>
                </div>
                {hoverData.mode === 'speed' && (
                  <div className="text-[11px] text-slate-400 tabular-nums pl-4">
                    {Math.round(hoverData.focused.rpm)} RPM •{' '}
                    {Math.round(hoverData.focused.engineLbFt)} lb-ft crank •{' '}
                    {metricMode === 'force'
                      ? `${Math.round(hoverData.focused.wheelLbFt)} lb-ft hub`
                      : `${Math.round(hoverData.focused.tractiveLbs)} lbs thrust`}
                  </div>
                )}
                {hoverData.others.length > 0 && (
                  <div className="mt-1 pt-1 border-t border-white/10 space-y-0.5">
                    {hoverData.others.map((pt) => (
                      <div
                        key={pt.key}
                        className="flex items-center justify-between gap-3 text-[11px] text-slate-300"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: pt.color }}
                          />
                          <span>
                            {pt.setupLabel} • {pt.gearLabel}
                          </span>
                        </span>
                        <span className="tabular-nums text-slate-200">
                          {Math.round(pt.val)} {unitLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="text-xs text-slate-400">Outside engine operating RPM band</div>
            )}
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
        {rawSeries.map((s) => (
          <div key={s.sIndex} className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: s.color }}
            />
            <span className="text-xs font-medium text-slate-200">
              {showEngineInLegend
                ? `${s.setupLabel} · ${s.setupCurve.shortLabel}`
                : s.setupLabel}
            </span>
          </div>
        ))}
        {!isDyno && legendRanks.length > 0 && (
          <>
            <div className="h-3.5 w-px bg-white/15 mx-1" />
            {legendRanks.map((gearNum, rankIdx) => (
              <div key={gearNum} className="flex items-center gap-1.5">
                <svg width="24" height="4" aria-hidden="true">
                  <line
                    x1="0"
                    y1="2"
                    x2="24"
                    y2="2"
                    stroke="rgba(226,232,240,0.75)"
                    strokeWidth="2"
                    strokeDasharray={DASH_STYLES[rankIdx] || undefined}
                  />
                </svg>
                <span className="text-xs text-slate-300">{formatOrdinal(gearNum)}</span>
              </div>
            ))}
          </>
        )}
      </div>

      <p className="mt-2 text-[11px] text-slate-400/80 text-center">
        {uniqueCurves
          .map((c) => `${c.label} (${c.peakLbFt} lb-ft @ ${c.peakRpm} RPM)`)
          .join(' vs ')}{' '}
        • {isDyno ? 'Crank torque (lb-ft) vs engine RPM.' : 'Dots mark gear peak torque.'}
      </p>
    </div>
  );
};

export default WheelTorqueChart;

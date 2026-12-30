import React, { useState, useEffect } from 'react';
import {
  calcSpeedForRpm,
  calcWheelTorque,
  calcTractiveForce,
  calcWheelTorqueAtSpeed,
} from '../utils/gearMath';
import { DEFAULT_ENGINE_ID, getEngineTorqueCurve } from '../data/jeepData';

const SETUP_COLORS = ['#D9F95B', '#38BDF8', '#FB7185', '#FBBF24', '#C084FC'];
const DASH_STYLES = ['', '8 4', '2 4', '8 3 2 3'];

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
    { label: `Low 1-${Math.min(4, gearCount - 2)}`, gears: Array.from({ length: Math.min(4, gearCount - 2) }, (_, i) => i + 1) },
    { label: 'All', gears: all },
  ];
};

const getNiceCeiling = (rawMax) => {
  if (!rawMax || rawMax <= 0) return 1000;
  const steps = [600, 800, 1000, 1200, 1500, 2000, 2500, 3000, 4000, 5000, 6000, 7500, 9000];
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
  const [metricMode, setMetricMode] = useState('torque'); // 'torque' (lb-ft) | 'force' (lbs)
  const [selectedGears, setSelectedGears] = useState(() =>
    getDefaultGears(maxGearCount, scenarios.length)
  );

  useEffect(() => {
    if (maxGearCount > 0) {
      setSelectedGears(getDefaultGears(maxGearCount, scenarios.length));
    }
  }, [scenarios.length, maxGearCount]);

  if (!transmission || !transmission.gears) return null;

  const padding = { top: 16, right: 18, bottom: 34, left: 52 };
  const width = 880;
  const height = 390;
  const plotW = width - padding.left - padding.right;
  const plotH = height - padding.top - padding.bottom;

  const sortedSelectedGears = [...selectedGears].sort((a, b) => b - a);
  const isAllSelected = selectedGears.length === maxGearCount;

  // Compute raw points per setup (using each setup's own engine curve) and dynamic Y ceiling
  let peakPlottedValue = 0;
  const rawSeries = scenarios.map((rawSetup, sIndex) => {
    const cfg = rawSetup.config || rawSetup;
    const trans = cfg.transmission || transmission;
    const setupCurve = getEngineTorqueCurve(cfg.engineId || engineId);
    const setupLabel = `Setup ${String.fromCharCode(65 + sIndex)}`;
    const color = SETUP_COLORS[sIndex % SETUP_COLORS.length];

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
          if (mph <= maxSpeed && value > peakPlottedValue) peakPlottedValue = value;
          return { mph, rpm: pt.rpm, value, isPeak: pt.rpm === setupCurve.peakRpm };
        });

        return { gearNum, gearLabel: formatOrdinal(gearNum), ratio: gear.ratio, rank, dasharray, samples };
      })
      .filter(Boolean);

    return {
      sIndex,
      setupLabel,
      cfg,
      setupCurve,
      color,
      opacity: isAllSelected && scenarios.length > 1 && sIndex !== activeIndex ? 0.3 : 1,
      gearCurves,
    };
  });

  const maxY = getNiceCeiling(peakPlottedValue);
  const getX = (speed) => padding.left + (speed / maxSpeed) * plotW;
  const getY = (val) => padding.top + plotH - (val / maxY) * plotH;
  const unitLabel = metricMode === 'force' ? 'lbs' : 'lb-ft';

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * width;
    const svgY = ((e.clientY - rect.top) / rect.height) * height;
    if (svgX < padding.left || svgX > padding.left + plotW || svgY < padding.top || svgY > padding.top + plotH) {
      setHoverState(null);
      return;
    }
    const hoverMph = Math.max(0, Math.min(maxSpeed, Math.round(((svgX - padding.left) / plotW) * maxSpeed)));
    setHoverState({ hoverMph, cursorY: svgY });
  };

  let hoverData = null;
  if (hoverState !== null) {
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
    const others = activePts.filter((p) => !focused || p.key !== focused.key).sort((a, b) => b.val - a.val);
    const anchorY = focused ? focused.y : cursorY;

    hoverData = {
      hoverMph,
      hoverX,
      leftPct: (hoverX / width) * 100,
      topPct: Math.max(16, Math.min(82, (anchorY / height) * 100)),
      flipLeft: hoverMph > 65,
      focused,
      others,
      activePts,
    };
  }

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((p) => Math.round(p * maxY));
  const legendRanks = sortedSelectedGears.slice(0, DASH_STYLES.length);
  const uniqueCurves = Array.from(
    new Map(rawSeries.map((s) => [s.setupCurve.id, s.setupCurve])).values()
  );

  return (
    <div className="w-full flex flex-col items-center bg-transparent">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-3 w-full">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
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

          <div className="inline-flex bg-black/25 border border-white/10 p-0.5 rounded-full text-[11px] ml-1">
            <button
              type="button"
              onClick={() => setMetricMode('torque')}
              className={`px-2.5 py-0.5 rounded-full transition-colors ${
                metricMode === 'torque' ? 'bg-white/20 text-white font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Wheel lb-ft
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('force')}
              className={`px-2.5 py-0.5 rounded-full transition-colors ${
                metricMode === 'force' ? 'bg-white/20 text-white font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Road Thrust lbs
            </button>
          </div>
        </div>

        <div className="flex justify-center gap-1 flex-wrap">
          {Array.from({ length: maxGearCount }, (_, i) => {
            const gearNum = i + 1;
            const isSelected = selectedGears.includes(gearNum);
            return (
              <button
                key={gearNum}
                type="button"
                onClick={() => {
                  if (isSelected) {
                    if (selectedGears.length > 1) setSelectedGears(selectedGears.filter((g) => g !== gearNum));
                  } else {
                    setSelectedGears([...selectedGears, gearNum].sort((a, b) => a - b));
                  }
                }}
                className={`w-7 h-7 flex items-center justify-center text-xs font-bold rounded-full transition-colors ${
                  isSelected
                    ? 'bg-[#D9F95B] text-[#0B0D12]'
                    : 'bg-white/10 text-slate-300 border border-white/15 hover:border-white/35'
                }`}
              >
                {gearNum}
              </button>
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

          {[0, 0.25, 0.5, 0.75, 1].map((p) => (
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
            {rawSeries.map((s) => (
              <g key={s.sIndex} style={{ opacity: s.opacity }}>
                {s.gearCurves.map((gc) => {
                  const d = `M ${gc.samples.map((pt) => `${getX(pt.mph)},${getY(pt.value)}`).join(' L ')}`;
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

          {[0, 25, 50, 75, 100].map((s) => (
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
            className="pointer-events-none absolute z-20 bg-[#0B0D12]/95 border border-white/15 rounded-2xl px-3 py-2 shadow-2xl backdrop-blur-md min-w-[196px]"
            style={{
              left: `${hoverData.leftPct}%`,
              top: `${hoverData.topPct}%`,
              transform: hoverData.flipLeft
                ? 'translate(calc(-100% - 12px), -50%)'
                : 'translate(12px, -50%)',
            }}
          >
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1 tabular-nums">
              {hoverData.hoverMph} MPH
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
                <div className="text-[11px] text-slate-400 tabular-nums pl-4">
                  {Math.round(hoverData.focused.rpm)} RPM •{' '}
                  {metricMode === 'force'
                    ? `${Math.round(hoverData.focused.wheelLbFt)} lb-ft hub`
                    : `${Math.round(hoverData.focused.tractiveLbs)} lbs thrust`}
                </div>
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
        {scenarios.map((_, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: SETUP_COLORS[i % SETUP_COLORS.length] }}
            />
            <span className="text-xs font-medium text-slate-200">
              Setup {String.fromCharCode(65 + i)}
            </span>
          </div>
        ))}
        {legendRanks.length > 0 && <div className="h-3.5 w-px bg-white/15 mx-1" />}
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
      </div>

      <p className="mt-2 text-[11px] text-slate-400/80 text-center">
        {uniqueCurves
          .map((c) => `${c.label} (${c.peakLbFt} lb-ft @ ${c.peakRpm} RPM)`)
          .join(' vs ')}{' '}
        • Dots mark gear peak torque.
      </p>
    </div>
  );
};

export default WheelTorqueChart;

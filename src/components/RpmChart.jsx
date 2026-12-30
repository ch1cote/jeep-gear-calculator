import React, { useState, useEffect } from 'react';
import { calcRpm, interpolateEngineTorque } from '../utils/gearMath';
import { DEFAULT_ENGINE_ID, getEngineTorqueCurve } from '../data/jeepData';

const SETUP_COLORS = ['#D9F95B', '#38BDF8', '#FB7185', '#FBBF24', '#C084FC'];
const DASH_STYLES = ['', '8 4', '2 4', '8 3 2 3'];

const formatOrdinal = (n) => {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
};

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
    { label: 'All', gears: all },
  ];
};

const RpmChart = ({
  transmission,
  maxSpeed = 100,
  maxRpm = 5000,
  scenarios = [],
  activeIndex = 0,
  engineId = DEFAULT_ENGINE_ID,
}) => {
  const maxGearCount = Math.max(
    transmission?.gears?.length || 0,
    ...scenarios.map((s) => (s.config?.transmission || s.transmission)?.gears?.length || 0)
  );
  const [hoverState, setHoverState] = useState(null);
  const [selectedGears, setSelectedGears] = useState(() =>
    getDefaultGears(maxGearCount, scenarios.length)
  );

  useEffect(() => {
    if (maxGearCount > 0) {
      setSelectedGears(getDefaultGears(maxGearCount, scenarios.length));
    }
  }, [scenarios.length, maxGearCount]);

  if (!transmission || !transmission.gears) return null;

  const padding = { top: 16, right: 18, bottom: 34, left: 46 };
  const width = 880;
  const height = 390;
  const plotW = width - padding.left - padding.right;
  const plotH = height - padding.top - padding.bottom;

  const getX = (speed) => padding.left + (speed / maxSpeed) * plotW;
  const getY = (rpm) => padding.top + plotH - (rpm / maxRpm) * plotH;

  // Build vertical engine torque silhouette along the left Y-axis (1000..min(redline, maxRpm))
  const activeSetupCfg = scenarios[activeIndex]?.config || scenarios[activeIndex];
  const torqueCurve = getEngineTorqueCurve(activeSetupCfg?.engineId || engineId);
  const silMaxW = plotW * 0.2;
  const minCurveLbFt = Math.min(...torqueCurve.points.map((pt) => pt.lbFt));
  const silBaseLbFt = minCurveLbFt * 0.65;
  const getSilX = (lbFt) => {
    const ratio = Math.max(
      0,
      Math.min(1, (lbFt - silBaseLbFt) / (torqueCurve.peakLbFt - silBaseLbFt))
    );
    return padding.left + ratio * silMaxW;
  };

  const silSamples = torqueCurve.points.filter((pt) => pt.rpm <= maxRpm);
  const topLbFt = interpolateEngineTorque(maxRpm, torqueCurve.points);
  if (topLbFt !== null && silSamples[silSamples.length - 1]?.rpm < maxRpm) {
    silSamples.push({ rpm: maxRpm, lbFt: topLbFt });
  }

  const silEdgePoints = silSamples.map((pt) => `${getSilX(pt.lbFt)},${getY(pt.rpm)}`);
  const silAreaPath =
    silSamples.length >= 2
      ? `M ${padding.left},${getY(silSamples[0].rpm)} L ${silEdgePoints.join(' L ')} L ${padding.left},${getY(silSamples[silSamples.length - 1].rpm)} Z`
      : '';
  const silStrokePath = silSamples.length >= 2 ? `M ${silEdgePoints.join(' L ')}` : '';
  const peakInView = torqueCurve.peakRpm <= maxRpm;

  const sortedSelectedGears = [...selectedGears].sort((a, b) => b - a);
  const isAllSelected = selectedGears.length === maxGearCount;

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

    const rawMph = ((svgX - padding.left) / plotW) * maxSpeed;
    const hoverMph = Math.max(0, Math.min(maxSpeed, Math.round(rawMph)));
    setHoverState({ hoverMph, cursorY: svgY });
  };

  const setupSeries = scenarios.map((rawSetup, sIndex) => {
    const cfg = rawSetup.config || rawSetup;
    const trans = cfg.transmission || transmission;
    const setupLabel = `Setup ${String.fromCharCode(65 + sIndex)}`;
    const color = SETUP_COLORS[sIndex % SETUP_COLORS.length];

    const gearPaths = trans.gears
      .map((gear, i) => {
        const gearNum = i + 1;
        if (!selectedGears.includes(gearNum)) return null;
        const rank = sortedSelectedGears.indexOf(gearNum);
        const dasharray = DASH_STYLES[rank] || '';
        const endRpm = calcRpm(maxSpeed, cfg.axleRatio, gear.ratio, cfg.actualTireDiameter);
        return {
          gearNum,
          gearLabel: formatOrdinal(gearNum),
          ratio: gear.ratio,
          dasharray,
          rank,
          path: `M ${getX(0)},${getY(0)} L ${getX(maxSpeed)},${getY(endRpm)}`,
        };
      })
      .filter(Boolean);

    return {
      sIndex,
      setupLabel,
      cfg,
      color,
      opacity: isAllSelected && scenarios.length > 1 && sIndex !== activeIndex ? 0.28 : 1,
      gearPaths,
    };
  });

  let hoverData = null;
  if (hoverState !== null) {
    const { hoverMph, cursorY } = hoverState;
    const hoverX = getX(hoverMph);
    const allPoints = [];

    setupSeries.forEach((s) => {
      const setupCurve = getEngineTorqueCurve(s.cfg.engineId || engineId);
      s.gearPaths.forEach((gp) => {
        const rpm = calcRpm(hoverMph, s.cfg.axleRatio, gp.ratio, s.cfg.actualTireDiameter);
        const crankLbFt = interpolateEngineTorque(rpm, setupCurve.points);
        const y = getY(rpm);
        const inPlot = rpm >= 0 && rpm <= maxRpm;
        allPoints.push({
          key: `${s.sIndex}-${gp.gearNum}`,
          setupLabel: s.setupLabel,
          gearNum: gp.gearNum,
          gearLabel: gp.gearLabel,
          color: s.color,
          rpm,
          crankLbFt,
          y,
          inPlot,
          dist: Math.abs(y - cursorY),
        });
      });
    });

    const visiblePoints = allPoints.filter((p) => p.inPlot);
    const candidates = visiblePoints.length > 0 ? visiblePoints : allPoints;
    const sortedByDist = [...candidates].sort((a, b) => a.dist - b.dist);
    const focused = sortedByDist[0] || null;
    const others = visiblePoints
      .filter((p) => !focused || p.key !== focused.key)
      .sort((a, b) => b.rpm - a.rpm);

    const anchorY = focused && focused.inPlot ? focused.y : cursorY;
    const clampedTopPct = Math.max(16, Math.min(82, (anchorY / height) * 100));

    hoverData = {
      hoverMph,
      hoverX,
      leftPct: (hoverX / width) * 100,
      topPct: clampedTopPct,
      flipLeft: hoverMph > 65,
      focused,
      others,
      visiblePoints,
    };
  }

  const sweetSpotYMin = getY(1500);
  const sweetSpotYMax = getY(2500);
  const legendRanks = sortedSelectedGears.slice(0, DASH_STYLES.length);

  return (
    <div className="w-full flex flex-col items-center bg-transparent">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-3 w-full">
        <div className="flex flex-wrap justify-center sm:justify-start gap-1.5">
          {getGearPresets(maxGearCount).map((preset) => {
            const isActivePreset =
              selectedGears.length === preset.gears.length &&
              selectedGears.every((g, i) => g === preset.gears[i]);
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => setSelectedGears(preset.gears)}
                className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                  isActivePreset
                    ? 'bg-[#D9F95B] text-[#0B0D12] font-semibold'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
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
                    if (selectedGears.length > 1) {
                      setSelectedGears(selectedGears.filter((g) => g !== gearNum));
                    }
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
            <clipPath id="rpm-plot-clip">
              <rect x={padding.left} y={padding.top} width={plotW} height={plotH} />
            </clipPath>
            <linearGradient id="pentastar-torque-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.03" />
              <stop offset="100%" stopColor="#FBBF24" stopOpacity="0.16" />
            </linearGradient>
          </defs>

          <rect
            x={padding.left}
            y={sweetSpotYMax}
            width={plotW}
            height={Math.max(1, Math.abs(sweetSpotYMin - sweetSpotYMax))}
            fill="rgba(52, 211, 153, 0.12)"
          />

          {silAreaPath && (
            <g clipPath="url(#rpm-plot-clip)" data-testid="torque-silhouette">
              <path d={silAreaPath} fill="url(#pentastar-torque-grad)" />
              <path
                d={silStrokePath}
                fill="none"
                stroke="rgba(251, 191, 36, 0.32)"
                strokeWidth="1.25"
                strokeDasharray="3 3"
              />
              {peakInView && (
                <g>
                  <circle
                    cx={getSilX(torqueCurve.peakLbFt)}
                    cy={getY(torqueCurve.peakRpm)}
                    r="2.8"
                    fill="#FBBF24"
                    fillOpacity="0.65"
                  />
                  <text
                    x={getSilX(torqueCurve.peakLbFt) + 6}
                    y={getY(torqueCurve.peakRpm) + 3}
                    fontSize="9.5"
                    fill="rgba(251, 191, 36, 0.65)"
                  >
                    {torqueCurve.peakLbFt} lb-ft peak
                  </text>
                </g>
              )}
            </g>
          )}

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
          {[0, 0.2, 0.4, 0.6, 0.8, 1].map((p) => (
            <line
              key={`h-${p}`}
              x1={padding.left}
              y1={getY(p * maxRpm)}
              x2={padding.left + plotW}
              y2={getY(p * maxRpm)}
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="1"
            />
          ))}

          <g clipPath="url(#rpm-plot-clip)">
            {setupSeries.map((s) => (
              <g key={s.sIndex} style={{ opacity: s.opacity }}>
                {s.gearPaths.map((gp) => (
                  <path
                    key={gp.gearNum}
                    d={gp.path}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={gp.rank < 4 ? '2.2' : '1.6'}
                    strokeDasharray={gp.dasharray || undefined}
                  />
                ))}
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

          {[0, 1000, 2000, 3000, 4000, 5000].map((r) => (
            <text
              key={r}
              x={padding.left - 8}
              y={getY(r) + 4}
              textAnchor="end"
              fontSize="11.5"
              fill="rgba(226,232,240,0.65)"
            >
              {r}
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
              {hoverData.focused && hoverData.focused.inPlot && (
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
              {hoverData.visiblePoints.map((pt) => {
                const isFocused = hoverData.focused && pt.key === hoverData.focused.key;
                if (isFocused) return null;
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
              {hoverData.focused && hoverData.focused.inPlot && (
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

        {hoverData && hoverData.focused && (
          <div
            className="pointer-events-none absolute z-20 bg-[#0B0D12]/95 border border-white/15 rounded-2xl px-3 py-2 shadow-2xl backdrop-blur-md min-w-[184px]"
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
              <span className="tabular-nums">{Math.round(hoverData.focused.rpm)} RPM</span>
            </div>
            {hoverData.focused.crankLbFt !== null && (
              <div className="text-[11px] text-amber-300/90 tabular-nums pl-4">
                ~{Math.round(hoverData.focused.crankLbFt)} lb-ft crank torque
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
                    <span className="tabular-nums text-slate-200">{Math.round(pt.rpm)} RPM</span>
                  </div>
                ))}
              </div>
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
        <div className="h-3.5 w-px bg-white/15 mx-1" />
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-400/35 border border-amber-400/60" />
          <span className="text-xs text-amber-200/80">{torqueCurve.shortLabel} Torque</span>
        </div>
      </div>

      <p className="mt-2 text-[11px] text-slate-400/80 text-center">
        Emerald band: 1500–2500 RPM cruise sweet spot • Amber left silhouette: {torqueCurve.label}.
      </p>
    </div>
  );
};

export default RpmChart;
